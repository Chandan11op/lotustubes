import {
  INDUSTRIES_CONFIG,
  WIPE_VARIANTS,
  clamp01,
  computeCoverFocalRect,
  easeInOutCubic,
  smoothstep,
  type ForegroundWipeVariant,
} from './industries.data';
import { getDecodedSize, type DecodedFrame } from './frameCache';

export interface ForegroundWipeParams {
  wipeProgress: number;
  wipeIndex: number;
  width: number;
  height: number;
  isMobile: boolean;
  outgoingFrame: DecodedFrame | null;
  outgoingFocal: [number, number];
  incomingFrame: DecodedFrame | null;
  incomingFocal: [number, number];
}

const VERT_SHADER = /* glsl */ `
  attribute vec2 aPos;
  void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

/**
 * Pure WebGL1 Cinematic Foreground Wipe / Hidden Cut shader:
 * - Zero external dependencies (no Three.js, no circular portals, no speed lines).
 * - Outgoing and incoming environments meet strictly underneath the moving
 *   architectural stainless steel foreground structure (seam mathematically hidden).
 * - 3-layer camera parallax with automatic overscan (zero empty edges).
 * - 9-tap horizontal directional motion blur on actual scene pixels during peak whip.
 * - Shallow-DoF defocused foreground bevel edges + cast ambient edge occlusion.
 * - Dynamic defocused reflections from BOTH live industry frames onto the passing steel.
 */
const FRAG_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uOutTex;
  uniform sampler2D uInTex;
  uniform vec2 uResolution;
  uniform vec4 uOutRect;
  uniform vec4 uInRect;
  uniform float uHasOut;
  uniform float uHasIn;
  uniform float uWipeT;
  uniform float uDir;
  uniform float uWidthFrac;
  uniform float uTilt;
  uniform float uProfile;
  uniform float uBlurAmt;
  uniform vec3 uLeadTint;
  uniform vec3 uTrailTint;
  uniform float uReflectMix;

  vec2 toTexUv(vec2 screenPx, vec4 rect) {
    float topDownY = uResolution.y - screenPx.y;
    float u = (screenPx.x - rect.x) / rect.z;
    float v = (topDownY - rect.y) / rect.w;
    return clamp(vec2(u, v), 0.001, 0.999);
  }

  // Adaptive 9-tap desktop / 5-tap mobile horizontal motion blur (silky zero comb-ghosting)
  vec3 sampleBlurredHoriz(sampler2D tex, vec2 frag, vec4 rect, float pxSpan) {
    if (pxSpan < 0.35) {
      return texture2D(tex, toTexUv(frag, rect)).rgb;
    }
    if (uBlurAmt < 0.32) {
      vec3 s = texture2D(tex, toTexUv(frag, rect)).rgb * 0.28;
      s += texture2D(tex, toTexUv(frag + vec2(-pxSpan * 0.45, 0.0), rect)).rgb * 0.22;
      s += texture2D(tex, toTexUv(frag + vec2( pxSpan * 0.45, 0.0), rect)).rgb * 0.22;
      s += texture2D(tex, toTexUv(frag + vec2(-pxSpan * 0.95, 0.0), rect)).rgb * 0.14;
      s += texture2D(tex, toTexUv(frag + vec2( pxSpan * 0.95, 0.0), rect)).rgb * 0.14;
      return s;
    }
    vec3 c = texture2D(tex, toTexUv(frag, rect)).rgb * 0.2;
    c += texture2D(tex, toTexUv(frag + vec2(-pxSpan * 0.22, 0.0), rect)).rgb * 0.15;
    c += texture2D(tex, toTexUv(frag + vec2( pxSpan * 0.22, 0.0), rect)).rgb * 0.15;
    c += texture2D(tex, toTexUv(frag + vec2(-pxSpan * 0.46, 0.0), rect)).rgb * 0.12;
    c += texture2D(tex, toTexUv(frag + vec2( pxSpan * 0.46, 0.0), rect)).rgb * 0.12;
    c += texture2D(tex, toTexUv(frag + vec2(-pxSpan * 0.72, 0.0), rect)).rgb * 0.08;
    c += texture2D(tex, toTexUv(frag + vec2( pxSpan * 0.72, 0.0), rect)).rgb * 0.08;
    c += texture2D(tex, toTexUv(frag + vec2(-pxSpan * 1.00, 0.0), rect)).rgb * 0.05;
    c += texture2D(tex, toTexUv(frag + vec2( pxSpan * 1.00, 0.0), rect)).rgb * 0.05;
    return c;
  }

  // Tight 3-tap defocused environment glow sampled only inside the steel mask
  vec3 sampleEnvGlow(sampler2D tex, float vNorm, float sideU, vec4 rect) {
    vec2 basePx = vec2(sideU * uResolution.x, (1.0 - vNorm) * uResolution.y);
    float dy = uResolution.y * 0.085;
    vec3 sum = texture2D(tex, toTexUv(basePx, rect)).rgb * 0.44;
    sum += texture2D(tex, toTexUv(basePx + vec2(0.0,  dy), rect)).rgb * 0.28;
    sum += texture2D(tex, toTexUv(basePx + vec2(0.0, -dy), rect)).rgb * 0.28;
    return sum;
  }

  // Fine vertical brushed 316L stainless grain softened by foreground motion blur
  float brushedGrain(float lx, float vNorm, float soften) {
    float g1 = sin(lx * 210.0 + sin(vNorm * 3.1) * 0.8);
    float g2 = sin(lx * 470.0 + 1.4);
    float g3 = cos(lx * 95.0 - 0.5);
    float raw = (g1 * 0.45 + g2 * 0.25 + g3 * 0.30);
    return raw * mix(0.055, 0.018, soften);
  }

  // Computes photographic stainless steel surface shading for the 5 industrial profiles
  vec3 shadeSteelOccluder(float lx, float vNorm, float blurAmt, vec3 outGlow, vec3 inGlow) {
    // Base neutral charcoal-to-silver vertical overhead studio falloff
    float vertLight = mix(0.76, 1.08, 1.0 - smoothstep(0.0, 0.88, vNorm))
                    + smoothstep(0.72, 1.0, vNorm) * 0.14;

    float tone = 0.48;
    float spec = 0.0;
    float groove = 1.0;

    if (uProfile < 0.5) {
      // 0: Cleanroom glass partition + stainless steel door frame with subtle glass sheen
      float glassZone = smoothstep(0.08, 0.22, lx) * (1.0 - smoothstep(0.72, 0.88, lx));
      tone = mix(0.46, 0.34, glassZone);
      spec += exp(-pow((lx + 0.56) / 0.2, 2.0)) * 0.44;
      spec += exp(-pow((lx - 0.86) / 0.09, 2.0)) * 0.42;
      // Frosted cool cleanroom diagonal sheen across glass pane
      spec += glassZone * (0.14 + 0.16 * exp(-pow((lx - 0.44 + (vNorm - 0.5) * 0.16) / 0.18, 2.0)));
      float sealW = mix(0.04, 0.08, blurAmt);
      groove -= exp(-pow((lx + 0.08) / sealW, 2.0)) * 0.65;
      spec += exp(-pow((lx + 0.02) / 0.05, 2.0)) * 0.32;
      tone -= smoothstep(0.75, 1.0, abs(lx)) * 0.16;
    } else if (uProfile < 1.5) {
      // 1: Close-up curved stainless steel tank exterior with broader softer cylindrical rolloff
      float nx = clamp(lx * 0.88, -1.0, 1.0);
      float nz = sqrt(max(0.06, 1.0 - nx * nx));
      float ndl = max(0.0, nx * -0.35 + nz * 0.94);
      tone = 0.24 + pow(ndl, 1.05) * 0.44;
      spec += exp(-pow((lx + 0.16) / 0.36, 2.0)) * 0.48;
      spec += exp(-pow((lx - 0.52) / 0.24, 2.0)) * 0.22;
      float seamW = mix(0.016, 0.036, blurAmt);
      groove -= exp(-pow((vNorm - 0.72) / seamW, 2.0)) * 0.16;
      tone *= mix(0.68, 1.0, nz);
    } else if (uProfile < 2.5) {
      // 2: Polished machinery support column (twin chamfered bevels)
      float edgeBevel = smoothstep(0.62, 0.88, abs(lx));
      tone = mix(0.52, 0.28, edgeBevel);
      spec += exp(-pow((lx + 0.68) / 0.12, 2.0)) * 0.48;
      spec += exp(-pow((lx - 0.66) / 0.12, 2.0)) * 0.44;
      spec += exp(-pow((lx - 0.06) / 0.34, 2.0)) * 0.32;
      float creaseW = mix(0.032, 0.072, blurAmt);
      groove -= exp(-pow((abs(lx) - 0.56) / creaseW, 2.0)) * 0.32;
    } else if (uProfile < 3.5) {
      // 3: Brushed equipment casing receiving warm copper brewery reflection
      float shoulder = smoothstep(0.55, 1.0, abs(lx));
      tone = mix(0.46, 0.22, shoulder);
      // Curved broad satin highlight + subtle recessed panel seam
      spec += exp(-pow((lx + 0.32) / 0.32, 2.0)) * 0.42;
      spec += exp(-pow((lx - 0.44) / 0.24, 2.0)) * 0.48;
      float seamW = mix(0.028, 0.07, blurAmt);
      groove -= exp(-pow((lx - 0.18) / seamW, 2.0)) * 0.52;
      spec += exp(-pow((lx - 0.12) / 0.05, 2.0)) * 0.24;
    } else {
      // 4: Cleanroom structural partition edge (twin vertical flange reveal)
      tone = 0.44;
      float fW = mix(0.036, 0.078, blurAmt);
      groove -= exp(-pow((lx + 0.42) / fW, 2.0)) * 0.5;
      groove -= exp(-pow((lx - 0.42) / fW, 2.0)) * 0.5;
      spec += exp(-pow((lx) / 0.36, 2.0)) * 0.34;
      spec += exp(-pow((lx + 0.72) / 0.15, 2.0)) * 0.36;
      spec += exp(-pow((lx - 0.72) / 0.15, 2.0)) * 0.36;
    }

    // Subtle organic vertical light variation + brushed stainless grain
    float grain = brushedGrain(lx, vNorm, blurAmt);
    float bandNoise = sin(lx * 14.0 + vNorm * 0.6) * 0.035;

    // Cross-fade leading (outgoing) and trailing (incoming) environmental colour reflections
    float sideMix = smoothstep(-0.75, 0.75, lx);
    vec3 tint = mix(uLeadTint, uTrailTint, sideMix);
    vec3 liveRefl = mix(outGlow, inGlow, sideMix);
    vec3 envColor = mix(tint, liveRefl * 1.15 + tint * 0.25, uReflectMix);

    float luminance = max(0.04, (tone + bandNoise + grain) * groove * vertLight);
    vec3 steel = envColor * luminance + vec3(0.96, 0.97, 0.99) * spec * groove * mix(0.65, 0.92, vertLight);

    // Subtle darkening right at outermost defocused bevel thickness
    steel *= mix(0.72, 1.0, 1.0 - pow(smoothstep(0.55, 1.02, abs(lx)), 1.6));
    return clamp(steel, 0.0, 1.0);
  }

  void main() {
    vec2 frag = gl_FragCoord.xy;
    float u = frag.x / max(1.0, uResolution.x);
    float v = 1.0 - frag.y / max(1.0, uResolution.y);

    float halfW = uWidthFrac * 0.5;
    float travelSpan = 1.0 + uWidthFrac + 0.26;
    float startX = uDir > 0.0 ? (1.0 + halfW + 0.13) : (-halfW - 0.13);
    float centerX = startX - uDir * uWipeT * travelSpan;

    // Slight architectural perspective slant (object close to lens)
    float slant = (v - 0.5) * uTilt;
    float signedDist = (u + slant - centerX) * uDir;
    float absDist = abs(signedDist);

    // Hidden cut sits dead center beneath the solid steel foreground structure
    float blurPx = uBlurAmt * uResolution.x * 0.011;
    vec3 outCol = uHasOut > 0.5 ? sampleBlurredHoriz(uOutTex, frag, uOutRect, blurPx) : vec3(0.027, 0.075, 0.129);
    vec3 inCol = uHasIn > 0.5 ? sampleBlurredHoriz(uInTex, frag, uInRect, blurPx) : vec3(0.027, 0.075, 0.129);

    float isIncoming = smoothstep(-0.01, 0.01, signedDist);
    vec3 bg = mix(outCol, inCol, isIncoming);

    // Subtle ambient occlusion shadow cast by foreground structure immediately next to lens
    float nearDist = max(0.0, absDist - halfW);
    float edgeShadow = 1.0 - (0.28 + 0.1 * uBlurAmt) * exp(-pow(nearDist / 0.085, 1.6));
    bg *= edgeShadow;

    // Shallow-DoF bokeh feathering across leading and trailing edges of the steel object
    float edgeSoft = 0.045 + 0.075 * uBlurAmt;
    float mask = 1.0 - smoothstep(halfW - edgeSoft * 0.35, halfW + edgeSoft, absDist);

    vec3 finalColor = bg;
    if (mask > 0.001) {
      float lx = clamp(signedDist / max(0.001, halfW), -1.0, 1.0);
      vec3 outGlow = uHasOut > 0.5 ? sampleEnvGlow(uOutTex, v, clamp(centerX - uDir * (halfW + 0.08), 0.04, 0.96), uOutRect) : uLeadTint * 0.5;
      vec3 inGlow = uHasIn > 0.5 ? sampleEnvGlow(uInTex, v, clamp(centerX + uDir * (halfW + 0.08), 0.04, 0.96), uInRect) : uTrailTint * 0.5;
      vec3 steel = shadeSteelOccluder(lx, v, uBlurAmt, outGlow, inGlow);
      // Subtle frosted cleanroom glass refraction on Transition 01 trailing pane
      if (uProfile < 0.5 && lx > 0.1 && lx < 0.84) {
        float gMask = smoothstep(0.1, 0.22, lx) * (1.0 - smoothstep(0.72, 0.84, lx));
        vec2 refractShift = vec2(sin(lx * 9.0) * uResolution.x * 0.008, 0.0);
        vec3 throughGlass = mix(
          uHasIn > 0.5 ? sampleBlurredHoriz(uInTex, frag + refractShift, uInRect, blurPx * 1.4 + 4.0) : steel,
          steel,
          0.56
        );
        steel = mix(steel, throughGlass, gMask * 0.72);
      }
      finalColor = mix(bg, steel, mask);
    }

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create WebGL shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Shader compile failed';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

/**
 * Pure WebGL1 cinematic foreground wipe renderer with zero external library overhead.
 * Reuses a single WebGL context & pair of textures across all five industry transitions.
 */
export class ForegroundWipeEngine {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private quadBuf: WebGLBuffer;
  private outTex: WebGLTexture;
  private inTex: WebGLTexture;
  private lastOutRef: DecodedFrame | null = null;
  private lastInRef: DecodedFrame | null = null;
  private outSize: [number, number] = [1280, 720];
  private inSize: [number, number] = [1280, 720];
  private uniforms: Record<string, WebGLUniformLocation | null>;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private disposed = false;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SHADER);
    const prog = gl.createProgram();
    if (!prog) throw new Error('Unable to link WebGL program');
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(prog) || 'Program link failed';
      gl.deleteProgram(prog);
      throw new Error(info);
    }
    this.program = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    if (!buf) throw new Error('Unable to create WebGL buffer');
    this.quadBuf = buf;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.outTex = this.createLinearTex();
    this.inTex = this.createLinearTex();

    const names = [
      'uOutTex',
      'uInTex',
      'uResolution',
      'uOutRect',
      'uInRect',
      'uHasOut',
      'uHasIn',
      'uWipeT',
      'uDir',
      'uWidthFrac',
      'uTilt',
      'uProfile',
      'uBlurAmt',
      'uLeadTint',
      'uTrailTint',
      'uReflectMix',
    ];
    this.uniforms = {};
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    }
    gl.uniform1i(this.uniforms.uOutTex, 0);
    gl.uniform1i(this.uniforms.uInTex, 1);
  }

  private createLinearTex(): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) throw new Error('Unable to create WebGL texture');
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  private syncFrameTex(frame: DecodedFrame | null, isIncoming: boolean) {
    if (!frame) return;
    const prev = isIncoming ? this.lastInRef : this.lastOutRef;
    if (frame === prev) return;

    const [fw, fh] = getDecodedSize(frame);
    if (!fw || !fh) return;

    const gl = this.gl;
    gl.activeTexture(isIncoming ? gl.TEXTURE1 : gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, isIncoming ? this.inTex : this.outTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);

    if (isIncoming) {
      this.lastInRef = frame;
      this.inSize = [fw, fh];
    } else {
      this.lastOutRef = frame;
      this.outSize = [fw, fh];
    }
  }

  resize(cssWidth: number, cssHeight: number, isMobile: boolean) {
    if (this.disposed) return;
    // Cap WebGL wipe DPR slightly lower (indistinguishable under motion blur, ~2x fewer fragment calls on Intel UHD)
    const maxDpr = isMobile ? 1.0 : 1.25;
    const maxW = isMobile
      ? INDUSTRIES_CONFIG.canvas.maxWidthMobile
      : INDUSTRIES_CONFIG.canvas.maxWidthDesktop;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr, maxW / Math.max(1, cssWidth));
    if (cssWidth === this.width && cssHeight === this.height && dpr === this.dpr) return;

    this.width = Math.max(1, cssWidth);
    this.height = Math.max(1, cssHeight);
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(this.width * dpr));
    this.canvas.height = Math.max(1, Math.round(this.height * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  render(params: ForegroundWipeParams) {
    if (this.disposed) return;
    const {
      wipeProgress,
      wipeIndex,
      width,
      height,
      isMobile,
      outgoingFrame,
      outgoingFocal,
      incomingFrame,
      incomingFocal,
    } = params;

    const variant: ForegroundWipeVariant = WIPE_VARIANTS[wipeIndex] ?? WIPE_VARIANTS[0];
    this.resize(width, height, isMobile);
    this.syncFrameTex(outgoingFrame, false);
    this.syncFrameTex(incomingFrame, true);

    const t = easeInOutCubic(clamp01(wipeProgress));
    const s = smoothstep(clamp01(wipeProgress));
    const blurAmt = Math.sin(Math.PI * s) * (isMobile ? 0.55 : 0.92);

    // Subtle dolly scale & edge-safe 3-layer camera parallax (zero empty borders)
    const outScale = 1.0 + 0.095 * s;
    const inScale = 1.095 - 0.095 * s;

    const baseOut = computeCoverFocalRect(
      this.outSize[0],
      this.outSize[1],
      width,
      height,
      outScale,
      outgoingFocal[0],
      outgoingFocal[1]
    );
    const outMaxPan = Math.max(0, (baseOut.dw - width) * 0.46);
    const outPanX = Math.max(-outMaxPan, Math.min(outMaxPan, -variant.direction * width * 0.044 * s));

    const baseIn = computeCoverFocalRect(
      this.inSize[0],
      this.inSize[1],
      width,
      height,
      inScale,
      incomingFocal[0],
      incomingFocal[1]
    );
    const inMaxPan = Math.max(0, (baseIn.dw - width) * 0.46);
    const inPanX = Math.max(-inMaxPan, Math.min(inMaxPan, variant.direction * width * 0.044 * (1 - s)));

    const gl = this.gl;
    const dpr = this.dpr;
    const u = this.uniforms;
    const leadRgb = hexToRgbTuple(variant.leadTintHex);
    const trailRgb = hexToRgbTuple(variant.trailTintHex);

    gl.useProgram(this.program);
    gl.uniform2f(u.uResolution, this.canvas.width, this.canvas.height);
    gl.uniform4f(u.uOutRect, (baseOut.dx + outPanX) * dpr, baseOut.dy * dpr, baseOut.dw * dpr, baseOut.dh * dpr);
    gl.uniform4f(u.uInRect, (baseIn.dx + inPanX) * dpr, baseIn.dy * dpr, baseIn.dw * dpr, baseIn.dh * dpr);
    gl.uniform1f(u.uHasOut, this.lastOutRef ? 1 : 0);
    gl.uniform1f(u.uHasIn, this.lastInRef ? 1 : 0);
    gl.uniform1f(u.uWipeT, t);
    gl.uniform1f(u.uDir, variant.direction);
    gl.uniform1f(u.uWidthFrac, isMobile ? Math.min(0.35, variant.widthFrac * 1.24) : variant.widthFrac);
    gl.uniform1f(u.uTilt, variant.tilt);
    gl.uniform1f(u.uProfile, variant.profileIndex);
    gl.uniform1f(u.uBlurAmt, blurAmt);
    gl.uniform3f(u.uLeadTint, leadRgb[0], leadRgb[1], leadRgb[2]);
    gl.uniform3f(u.uTrailTint, trailRgb[0], trailRgb[1], trailRgb[2]);
    gl.uniform1f(u.uReflectMix, variant.sceneReflectMix);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    gl.deleteTexture(this.outTex);
    gl.deleteTexture(this.inTex);
    gl.deleteBuffer(this.quadBuf);
    gl.deleteProgram(this.program);
  }
}

/** Lightweight Canvas2D hidden-cut fallback (zero heavy shaders, exact seam hiding). */
export function renderForegroundWipeFallback2D(
  ctx: CanvasRenderingContext2D,
  params: ForegroundWipeParams
) {
  const {
    wipeProgress,
    wipeIndex,
    width: w,
    height: h,
    isMobile,
    outgoingFrame,
    outgoingFocal,
    incomingFrame,
    incomingFocal,
  } = params;
  const variant = WIPE_VARIANTS[wipeIndex] ?? WIPE_VARIANTS[0];
  const t = easeInOutCubic(clamp01(wipeProgress));
  const s = smoothstep(clamp01(wipeProgress));
  const widthFrac = isMobile ? Math.min(0.35, variant.widthFrac * 1.24) : variant.widthFrac;
  const objW = w * widthFrac;
  const startX = variant.direction > 0 ? w + objW * 0.5 + w * 0.08 : -objW * 0.5 - w * 0.08;
  const span = w + objW + w * 0.16;
  const cx = startX - variant.direction * t * span;

  if (outgoingFrame) {
    const [sw, sh] = getDecodedSize(outgoingFrame);
    const r = computeCoverFocalRect(sw, sh, w, h, 1 + 0.08 * s, outgoingFocal[0], outgoingFocal[1]);
    ctx.drawImage(outgoingFrame, r.dx, r.dy, r.dw, r.dh);
  }
  if (incomingFrame) {
    const [sw, sh] = getDecodedSize(incomingFrame);
    const r = computeCoverFocalRect(sw, sh, w, h, 1.08 - 0.08 * s, incomingFocal[0], incomingFocal[1]);
    ctx.save();
    ctx.beginPath();
    if (variant.direction > 0) ctx.rect(cx, 0, Math.max(0, w - cx), h);
    else ctx.rect(0, 0, Math.max(0, cx), h);
    ctx.clip();
    ctx.drawImage(incomingFrame, r.dx, r.dy, r.dw, r.dh);
    ctx.restore();
  }

  const grad = ctx.createLinearGradient(cx - objW * 0.5, 0, cx + objW * 0.5, 0);
  grad.addColorStop(0, 'rgba(18,22,28,0)');
  grad.addColorStop(0.14, variant.leadTintHex);
  grad.addColorStop(0.42, '#5E646C');
  grad.addColorStop(0.55, '#E4E8EC');
  grad.addColorStop(0.86, variant.trailTintHex);
  grad.addColorStop(1, 'rgba(18,22,28,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - objW * 0.5, 0, objW, h);
}
