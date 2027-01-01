import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  INDUSTRIES_CONFIG,
  INDUSTRIES_DATA,
  bandProgress,
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  smoothstep,
} from './industries.data';

export interface OCounterMetrics {
  centerX: number;
  centerY: number;
  halfW: number;
  halfH: number;
  radius: number;
}

export interface OZoomState {
  active: boolean;
  zoomProgress: number;
  backdropClipPath: string;
  backdropOpacity: number;
  backdropScale: number;
}

export interface IntroLayerHandle {
  update: (introProgress: number, viewportW: number, viewportH: number) => OZoomState;
  remeasureO: () => void;
  pauseAllVideos: () => void;
}

interface CachedWordMask {
  cw: number;
  ch: number;
  dpr: number;
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  maskCanvas: HTMLCanvasElement;
  strokeCanvas: HTMLCanvasElement;
}

const WHITE_RGB: [number, number, number] = [255, 255, 255];
const NAVY_RGB: [number, number, number] = [7, 19, 33];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function lerpRgb(from: [number, number, number], to: [number, number, number], t: number): string {
  return `rgb(${Math.round(lerp(from[0], to[0], t))}, ${Math.round(
    lerp(from[1], to[1], t)
  )}, ${Math.round(lerp(from[2], to[2], t))})`;
}

/** Measures the live rendered "O" glyph counter at 2x font scale. */
function measureOGlyphCounter(el: HTMLElement | null): OCounterMetrics | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return null;

  const cs = window.getComputedStyle(el);
  const fontSize = parseFloat(cs.fontSize) || rect.height;
  const scale = 2;
  const scaledFontPx = fontSize * scale;
  const fontStr = `${cs.fontStyle} ${cs.fontWeight} ${scaledFontPx}px ${cs.fontFamily}`;

  const cw = Math.ceil(rect.width * scale) + 32;
  const ch = Math.ceil(rect.height * scale) + 32;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.font = fontStr;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('O', cw * 0.5, ch * 0.5);

  const img = ctx.getImageData(0, 0, cw, ch).data;
  const alphaAt = (x: number, y: number) =>
    x < 0 || x >= cw || y < 0 || y >= ch ? 255 : img[(y * cw + x) * 4 + 3];

  let topGlyph = ch;
  let bottomGlyph = 0;
  let leftGlyph = cw;
  let rightGlyph = 0;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (alphaAt(x, y) > 128) {
        if (y < topGlyph) topGlyph = y;
        if (y > bottomGlyph) bottomGlyph = y;
        if (x < leftGlyph) leftGlyph = x;
        if (x > rightGlyph) rightGlyph = x;
      }
    }
  }
  if (bottomGlyph <= topGlyph || rightGlyph <= leftGlyph) return null;

  const midX = Math.round((leftGlyph + rightGlyph) * 0.5);
  const midY = Math.round((topGlyph + bottomGlyph) * 0.5);
  let inL = midX;
  while (inL > 0 && alphaAt(inL, midY) < 128) inL--;
  let inR = midX;
  while (inR < cw - 1 && alphaAt(inR, midY) < 128) inR++;
  let inT = midY;
  while (inT > 0 && alphaAt(midX, inT) < 128) inT--;
  let inB = midY;
  while (inB < ch - 1 && alphaAt(midX, inB) < 128) inB++;

  const pxFactor = 1 / scale;
  const relCenterX = (inL + inR) * 0.5 - (leftGlyph + rightGlyph) * 0.5;
  const relCenterY = (inT + inB) * 0.5 - (topGlyph + bottomGlyph) * 0.5;

  const metrics = ctx.measureText('O');
  const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.72;
  const descent = metrics.actualBoundingBoxDescent || 0;
  const lineH = parseFloat(cs.lineHeight) || fontSize * 0.92;
  const baselineOffset = (lineH + ascent - descent) * 0.5;
  const visualCenterYInSpan = baselineOffset - (ascent - descent) * 0.5;

  const halfW = Math.max(4, inR - inL) * pxFactor * 0.5;
  const halfH = Math.max(4, inB - inT) * pxFactor * 0.5;
  const safeHalfW = halfW + Math.min(6, halfW * 0.22);
  const safeHalfH = halfH + Math.min(10, halfH * 0.22);

  return {
    centerX: rect.left + rect.width * 0.5 + relCenterX * pxFactor,
    centerY: rect.top + visualCenterYInSpan + relCenterY * pxFactor - fontSize * 0.036,
    halfW: safeHalfW,
    halfH: safeHalfH,
    radius: Math.min(safeHalfW * 0.98, safeHalfH * 0.78),
  };
}

/** Builds cached solid-alpha & crisp-rim-stroke canvases once per resize/font load. */
function buildWordMaskCache(
  text: string,
  cw: number,
  ch: number,
  dpr: number
): CachedWordMask {
  const pw = Math.max(1, Math.round(cw * dpr));
  const ph = Math.max(1, Math.round(ch * dpr));

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = pw;
  maskCanvas.height = ph;
  const mctx = maskCanvas.getContext('2d')!;
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const upper = text.toUpperCase();
  const baseFontPx = Math.min(ch * 0.9, cw * 0.25);
  mctx.font = `400 ${baseFontPx}px 'LotusBebas', 'Barlow Condensed', sans-serif`;
  const measured = mctx.measureText(upper);
  const maxWidth = cw * 0.95;
  const fitScale = measured.width > maxWidth ? maxWidth / measured.width : 1;
  const finalFontPx = Math.max(36, baseFontPx * fitScale);

  mctx.font = `400 ${finalFontPx}px 'LotusBebas', 'Barlow Condensed', sans-serif`;
  mctx.textAlign = 'center';
  mctx.textBaseline = 'middle';
  mctx.fillStyle = '#FFFFFF';
  mctx.fillText(upper, cw * 0.5, ch * 0.53);

  const m2 = mctx.measureText(upper);
  const boxW = Math.max(cw * 0.42, m2.width * 1.06);
  const boxH = finalFontPx * 1.04;
  const boxX = (cw - boxW) * 0.5;
  const boxY = ch * 0.52 - boxH * 0.5;

  const strokeCanvas = document.createElement('canvas');
  strokeCanvas.width = pw;
  strokeCanvas.height = ph;
  const sctx = strokeCanvas.getContext('2d')!;
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sctx.font = mctx.font;
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.strokeStyle = 'rgba(232, 240, 248, 0.36)';
  sctx.lineWidth = Math.max(0.85, finalFontPx * 0.0085);
  sctx.strokeText(upper, cw * 0.5, ch * 0.53);

  return { cw, ch, dpr, boxX, boxY, boxW, boxH, maskCanvas, strokeCanvas };
}

type VideoWithRVFC = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: () => void) => number;
  cancelVideoFrameCallback?: (id: number) => void;
};

/**
 * Editorial kinetic typography intro (Scenes 01..05) with:
 * - Zero dead scroll: 18/64/18 statement timing & 20/60/20 word timing with prompt overlap
 * - Crisp translateY (28–36px) + opacity + subtle scale (no excessive clip/rotateX/blur)
 * - Cached text alpha masks + requestVideoFrameCallback + duplicate-frame skipping
 */
export const IndustrialStoryIntro = forwardRef<IntroLayerHandle>(
  function IndustrialStoryIntro(_, ref) {
    const introLayerRef = useRef<HTMLDivElement | null>(null);
    const bgRef = useRef<HTMLDivElement | null>(null);
    const sheenRef = useRef<HTMLDivElement | null>(null);

    const s1Ref = useRef<HTMLDivElement | null>(null);
    const s1L1Ref = useRef<HTMLSpanElement | null>(null);
    const s1L2Ref = useRef<HTMLSpanElement | null>(null);
    const steelGradRef = useRef<SVGLinearGradientElement | null>(null);
    const softboxRef = useRef<SVGRectElement | null>(null);

    const s2Ref = useRef<HTMLDivElement | null>(null);
    const s2HeadingRef = useRef<HTMLHeadingElement | null>(null);
    const s2L1Ref = useRef<HTMLSpanElement | null>(null);
    const s2L2Ref = useRef<HTMLSpanElement | null>(null);

    const s3Ref = useRef<HTMLDivElement | null>(null);
    const s3PrefixRef = useRef<HTMLParagraphElement | null>(null);
    const s3MetaRef = useRef<HTMLDivElement | null>(null);
    const s3IdxTextRef = useRef<HTMLSpanElement | null>(null);
    const s3NameTextRef = useRef<HTMLSpanElement | null>(null);
    const s3ProgFillRef = useRef<HTMLDivElement | null>(null);
    const s3SlotRefs = useRef<Array<HTMLDivElement | null>>([]);
    const s3CanvasRefs = useRef<Array<HTMLCanvasElement | null>>([]);

    const s4Ref = useRef<HTMLDivElement | null>(null);
    const s4RigRef = useRef<HTMLDivElement | null>(null);
    const s4L1Ref = useRef<HTMLSpanElement | null>(null);
    const s4RestL2Ref = useRef<HTMLSpanElement | null>(null);
    const s4OGlyphRef = useRef<HTMLSpanElement | null>(null);

    const oMetricsRef = useRef<OCounterMetrics | null>(null);
    const maskCacheRef = useRef<Map<number, CachedWordMask>>(new Map());
    const lastDrawnTimeRef = useRef<Map<number, number>>(new Map());
    const slotSizeRef = useRef({ w: 0, h: 0, dpr: 1 });

    // Active HTML5 MP4 video pool (1 playing + 1 adjacent buffered; releases offscreen decoders)
    const videoPoolRef = useRef<Map<number, VideoWithRVFC>>(new Map());
    const videoStateRef = useRef<{
      activeIdx: number;
      s3Visible: boolean;
      pumpRafId: number;
      rvfcId: number;
      rvfcVideo: VideoWithRVFC | null;
      mounted: boolean;
    }>({
      activeIdx: -1,
      s3Visible: false,
      pumpRafId: 0,
      rvfcId: 0,
      rvfcVideo: null,
      mounted: true,
    });

    const getOrBuildMask = (idx: number, canvas: HTMLCanvasElement): CachedWordMask | null => {
      const spec = INDUSTRIES_DATA[idx];
      if (!spec) return null;
      const cw = slotSizeRef.current.w || canvas.clientWidth;
      const ch = slotSizeRef.current.h || canvas.clientHeight;
      if (!cw || !ch) return null;
      const dpr = slotSizeRef.current.dpr || Math.min(window.devicePixelRatio || 1, 1.5);
      const cached = maskCacheRef.current.get(idx);
      if (cached && cached.cw === cw && cached.ch === ch && cached.dpr === dpr) {
        return cached;
      }
      const built = buildWordMaskCache(spec.phrase, cw, ch, dpr);
      maskCacheRef.current.set(idx, built);
      return built;
    };

    const drawActiveVideoWord = (idx: number, force = false) => {
      const canvas = s3CanvasRefs.current[idx];
      const spec = INDUSTRIES_DATA[idx];
      if (!canvas || !spec) return;
      const video = videoPoolRef.current.get(idx) ?? null;
      const hasVideo = video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0;
      const curTime = hasVideo ? video.currentTime : -1;

      if (!force && hasVideo && lastDrawnTimeRef.current.get(idx) === curTime) {
        return;
      }

      const mask = getOrBuildMask(idx, canvas);
      if (!mask) return;
      const { cw, ch, dpr, boxX, boxY, boxW, boxH, maskCanvas, strokeCanvas } = mask;
      const pw = maskCanvas.width;
      const ph = maskCanvas.height;
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pw, ph);

      // Blit cached solid alpha mask (zero fillText / measureText per frame)
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(maskCanvas, 0, 0);

      ctx.globalCompositeOperation = 'source-in';
      if (hasVideo) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const sw = video.videoWidth;
        const sh = video.videoHeight;
        const scale = Math.max(boxW / sw, boxH / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        const dx = boxX + (boxW - dw) * spec.videoFocal[0];
        const dy = boxY + (boxH - dh) * spec.videoFocal[1];

        ctx.drawImage(video, dx, dy, dw, dh);
        // Lightweight GPU-friendly exposure lift without expensive per-frame ctx.filter CPU stalls
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(225, 236, 248, 0.14)';
        ctx.fillRect(0, 0, cw, ch);
        lastDrawnTimeRef.current.set(idx, curTime);
      } else {
        const grad = ctx.createLinearGradient(0, 0, pw, ph);
        grad.addColorStop(0, '#3C4D63');
        grad.addColorStop(0.5, spec.accentColor);
        grad.addColorStop(1, '#1E2D40');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, pw, ph);
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(strokeCanvas, 0, 0);
    };

    const stopVideoPump = () => {
      const vs = videoStateRef.current;
      if (vs.pumpRafId) {
        cancelAnimationFrame(vs.pumpRafId);
        vs.pumpRafId = 0;
      }
      if (vs.rvfcId && vs.rvfcVideo?.cancelVideoFrameCallback) {
        vs.rvfcVideo.cancelVideoFrameCallback(vs.rvfcId);
        vs.rvfcId = 0;
        vs.rvfcVideo = null;
      }
    };

    const startVideoPump = () => {
      const vs = videoStateRef.current;
      if (!vs.mounted || !vs.s3Visible || vs.activeIdx < 0) {
        stopVideoPump();
        return;
      }

      const activeVid = videoPoolRef.current.get(vs.activeIdx) ?? null;
      if (activeVid && typeof activeVid.requestVideoFrameCallback === 'function') {
        if (vs.rvfcVideo === activeVid && vs.rvfcId) return;
        stopVideoPump();
        vs.rvfcVideo = activeVid;
        const onFrame = () => {
          if (!vs.mounted || !vs.s3Visible || videoStateRef.current.rvfcVideo !== activeVid) return;
          drawActiveVideoWord(vs.activeIdx);
          vs.rvfcId = activeVid.requestVideoFrameCallback!(onFrame);
        };
        vs.rvfcId = activeVid.requestVideoFrameCallback(onFrame);
        drawActiveVideoWord(vs.activeIdx, true);
        return;
      }

      if (vs.pumpRafId) return;
      const tick = () => {
        if (!vs.mounted || !vs.s3Visible) {
          vs.pumpRafId = 0;
          return;
        }
        drawActiveVideoWord(vs.activeIdx);
        vs.pumpRafId = requestAnimationFrame(tick);
      };
      vs.pumpRafId = requestAnimationFrame(tick);
    };

    const syncVideoPool = (centerIdx: number, prewarmOnly: boolean) => {
      const pool = videoPoolRef.current;
      const vs = videoStateRef.current;

      // Lean pool: keep active + next (max 2 decoders active)
      const keep = new Set<number>();
      if (prewarmOnly) {
        keep.add(0);
      } else {
        keep.add(centerIdx);
        if (centerIdx + 1 < INDUSTRIES_DATA.length) keep.add(centerIdx + 1);
      }

      for (const [k, vid] of pool.entries()) {
        if (!keep.has(k)) {
          if (vs.rvfcVideo === vid && vs.rvfcId && vid.cancelVideoFrameCallback) {
            vid.cancelVideoFrameCallback(vs.rvfcId);
            vs.rvfcId = 0;
            vs.rvfcVideo = null;
          }
          vid.pause();
          pool.delete(k);
          lastDrawnTimeRef.current.delete(k);
          // Defer hardware decoder teardown off the active scroll frame
          globalThis.setTimeout(() => {
            vid.removeAttribute('src');
            vid.load();
          }, 80);
        }
      }

      keep.forEach((k) => {
        if (!pool.has(k)) {
          const spec = INDUSTRIES_DATA[k];
          const v = document.createElement('video') as VideoWithRVFC;
          v.muted = true;
          v.loop = true;
          v.playsInline = true;
          v.setAttribute('playsinline', '');
          v.setAttribute('muted', '');
          v.preload = 'auto';
          v.src = spec.videoUrl;
          v.addEventListener('loadeddata', () => {
            if (vs.mounted && vs.s3Visible && vs.activeIdx === k) {
              drawActiveVideoWord(k, true);
              startVideoPump();
            }
          });
          pool.set(k, v);
        }
      });

      pool.forEach((vid, k) => {
        if (!prewarmOnly && k === centerIdx) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      });
    };

    const pauseAllVideos = () => {
      videoStateRef.current.s3Visible = false;
      videoStateRef.current.activeIdx = -1;
      stopVideoPump();
      videoPoolRef.current.forEach((vid) => vid.pause());
    };

    const remeasureO = () => {
      const rig = s4RigRef.current;
      const prevTransform = rig ? rig.style.transform : '';
      if (rig) rig.style.transform = 'none';
      const measured = measureOGlyphCounter(s4OGlyphRef.current);
      if (rig) rig.style.transform = prevTransform;
      if (measured) oMetricsRef.current = measured;
    };

    useEffect(() => {
      videoStateRef.current.mounted = true;

      const updateSlotSize = () => {
        const roller = s3SlotRefs.current[0]?.parentElement;
        if (roller && roller.clientWidth > 0 && roller.clientHeight > 0) {
          slotSizeRef.current = {
            w: roller.clientWidth,
            h: roller.clientHeight,
            dpr: Math.min(window.devicePixelRatio || 1, 1.5),
          };
        }
      };

      const onResize = () => {
        oMetricsRef.current = null;
        maskCacheRef.current.clear();
        updateSlotSize();
        remeasureO();
        if (videoStateRef.current.activeIdx >= 0) {
          drawActiveVideoWord(videoStateRef.current.activeIdx, true);
        }
      };
      window.addEventListener('resize', onResize);

      let cancelled = false;
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (cancelled) return;
          oMetricsRef.current = null;
          maskCacheRef.current.clear();
          updateSlotSize();
          remeasureO();
          if (videoStateRef.current.activeIdx >= 0) {
            drawActiveVideoWord(videoStateRef.current.activeIdx, true);
          }
        });
      }

      return () => {
        cancelled = true;
        videoStateRef.current.mounted = false;
        window.removeEventListener('resize', onResize);
        stopVideoPump();
        videoPoolRef.current.forEach((vid) => {
          vid.pause();
          vid.removeAttribute('src');
          vid.load();
        });
        videoPoolRef.current.clear();
        maskCacheRef.current.clear();
      };
    }, []);

    useImperativeHandle(ref, () => ({
      remeasureO,
      pauseAllVideos,
      update(introProgress: number, viewportW: number, viewportH: number): OZoomState {
        const p = clamp01(introProgress);
        const bands = INDUSTRIES_CONFIG.introBands;

        const introLayer = introLayerRef.current;
        if (introLayer) {
          introLayer.style.display = p >= 0.999 ? 'none' : 'block';
        }

        const navyT = easeInOutCubic(bandProgress(p, [0.16, 0.27]));
        if (bgRef.current) {
          bgRef.current.style.backgroundColor = lerpRgb(WHITE_RGB, NAVY_RGB, navyT);
          bgRef.current.style.opacity = '1';
        }

        if (sheenRef.current) {
          const sheenT = bandProgress(p, [0.15, 0.34]);
          sheenRef.current.style.opacity = String(
            p >= 0.15 && p <= 0.34 ? Math.sin(Math.PI * sheenT) * 0.72 : 0
          );
          sheenRef.current.style.transform = `translate3d(${((sheenT - 0.5) * 38).toFixed(1)}%, 0, 0)`;
        }

        // ── SCENE 01: "It begins / with steel." (18% enter / 64% rest / 18% exit; overlaps S2)
        const s1 = s1Ref.current;
        const s1L1 = s1L1Ref.current;
        const s1L2 = s1L2Ref.current;
        if (s1 && s1L1 && s1L2) {
          const visible = p <= 0.22;
          s1.style.display = visible ? 'flex' : 'none';
          if (visible) {
            const t = bandProgress(p, bands.s1Steel);
            const inE = easeOutCubic(clamp01(t / 0.18));
            const outE = t > 0.82 ? easeInOutCubic(clamp01((t - 0.82) / 0.18)) : 0;
            const op = inE * (1 - outE);

            s1.style.opacity = String(op);
            s1.style.transform = `translate3d(0, ${((1 - inE) * 30 - outE * 26).toFixed(
              1
            )}px, 0) scale(${(0.985 + 0.015 * inE + 0.01 * outE).toFixed(4)})`;

            const l2In = easeOutCubic(clamp01((t - 0.04) / 0.18));
            s1L1.style.transform = `translate3d(0, ${((1 - inE) * 18).toFixed(1)}px, 0)`;
            s1L2.style.transform = `translate3d(0, ${((1 - l2In) * 24).toFixed(1)}px, 0)`;

            const metalSweep = bandProgress(p, [0.0, 0.21]);
            if (softboxRef.current) {
              softboxRef.current.setAttribute('x', String((-52 + metalSweep * 182).toFixed(1)));
            }
            if (steelGradRef.current) {
              const shift = (metalSweep - 0.5) * 42;
              steelGradRef.current.setAttribute('x1', `${shift.toFixed(1)}%`);
              steelGradRef.current.setAttribute('x2', `${(100 + shift).toFixed(1)}%`);
            }
          }
        }

        // ── SCENE 02: "But it goes / much further." (18% enter / 64% rest / 18% exit)
        const s2 = s2Ref.current;
        const s2H = s2HeadingRef.current;
        const s2L1 = s2L1Ref.current;
        const s2L2 = s2L2Ref.current;
        if (s2 && s2H && s2L1 && s2L2) {
          const visible = p >= 0.165 && p <= 0.375;
          s2.style.display = visible ? 'flex' : 'none';
          if (visible) {
            const t = bandProgress(p, [0.175, 0.365]);
            const inE = easeOutCubic(clamp01(t / 0.18));
            const outE = t > 0.82 ? easeInOutCubic(clamp01((t - 0.82) / 0.18)) : 0;
            const inkT = smoothstep(bandProgress(p, [0.19, 0.245]));

            s2H.style.color = lerpRgb(NAVY_RGB, WHITE_RGB, inkT);
            s2.style.opacity = String(inE * (1 - outE));
            s2.style.transform = `translate3d(0, ${((1 - inE) * 32 - outE * 26).toFixed(
              1
            )}px, 0) scale(${(0.985 + 0.015 * inE + 0.01 * outE).toFixed(4)})`;

            const l2In = easeOutCubic(clamp01((t - 0.04) / 0.18));
            s2L1.style.transform = `translate3d(0, ${((1 - inE) * 16).toFixed(1)}px, 0)`;
            s2L2.style.transform = `translate3d(0, ${((1 - l2In) * 22).toFixed(1)}px, 0)`;
          }
        }

        // Prewarm Medicine MP4 quietly during Scene 02
        if (p >= 0.18 && p < 0.345) {
          syncVideoPool(0, true);
        }

        // ── SCENE 03: "Behind every" × 6 live MP4 words (20% enter / 60% rest / 20% exit)
        const s3 = s3Ref.current;
        if (s3) {
          const visible = p >= 0.345 && p <= 0.805;
          s3.style.display = visible ? 'flex' : 'none';

          if (!visible) {
            if (videoStateRef.current.s3Visible) pauseAllVideos();
            for (let idx = 0; idx < s3SlotRefs.current.length; idx++) {
              const slot = s3SlotRefs.current[idx];
              if (slot) slot.style.display = 'none';
            }
          } else {
            const enterS3 = easeOutCubic(bandProgress(p, [0.345, 0.385]));
            const exitS3 = easeInOutCubic(bandProgress(p, [0.77, 0.805]));
            s3.style.opacity = String(enterS3 * (1 - exitS3));

            if (s3PrefixRef.current) {
              s3PrefixRef.current.style.transform = `translate3d(0, ${(
                (1 - enterS3) * 18 -
                exitS3 * 16
              ).toFixed(1)}px, 0)`;
            }

            const local = bandProgress(p, bands.s3BehindEvery);
            const count = INDUSTRIES_DATA.length;
            const scaled = local * count;
            const activeIdx = Math.min(count - 1, Math.max(0, Math.floor(scaled)));
            const slotLocal = clamp01(scaled - activeIdx);

            const prevIdx = videoStateRef.current.activeIdx;
            videoStateRef.current.s3Visible = true;
            videoStateRef.current.activeIdx = activeIdx;

            if (prevIdx !== activeIdx) {
              syncVideoPool(activeIdx, false);
              startVideoPump();
            } else if (!videoStateRef.current.pumpRafId && !videoStateRef.current.rvfcId) {
              startVideoPump();
            }

            if (s3MetaRef.current) s3MetaRef.current.style.opacity = String(enterS3 * (1 - exitS3));
            if (s3IdxTextRef.current) {
              s3IdxTextRef.current.textContent = INDUSTRIES_DATA[activeIdx].number;
            }
            if (s3NameTextRef.current) {
              s3NameTextRef.current.textContent = INDUSTRIES_DATA[activeIdx].shortName;
            }
            if (s3ProgFillRef.current) {
              s3ProgFillRef.current.style.transform = `scaleX(${local.toFixed(4)})`;
            }

            for (let idx = 0; idx < count; idx++) {
              const slot = s3SlotRefs.current[idx];
              if (!slot) continue;
              if (idx !== activeIdx) {
                slot.style.display = 'none';
                continue;
              }
              slot.style.display = 'flex';
              const isFirst = idx === 0;
              const isLast = idx === count - 1;
              let ty = 0;
              let sc = 1;
              let op = 1;

              if (!isFirst && slotLocal < 0.2) {
                const e = easeOutCubic(slotLocal / 0.2);
                ty = (1 - e) * 34;
                sc = 0.985 + 0.015 * e;
                op = e;
              } else if (!isLast && slotLocal > 0.8) {
                const e = easeInOutCubic((slotLocal - 0.8) / 0.2);
                ty = -e * 28;
                sc = 1 + 0.01 * e;
                op = 1 - e;
              }

              slot.style.opacity = String(op);
              slot.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;

              if (prevIdx !== activeIdx) drawActiveVideoWord(idx, true);
            }
          }
        }

        if (p >= 0.84 && videoPoolRef.current.size > 0) {
          stopVideoPump();
          const stale = Array.from(videoPoolRef.current.values());
          videoPoolRef.current.clear();
          lastDrawnTimeRef.current.clear();
          stale.forEach((vid) => vid.pause());
          globalThis.setTimeout(() => {
            stale.forEach((vid) => {
              vid.removeAttribute('src');
              vid.load();
            });
          }, 100);
        }

        // ── SCENE 04 & 05: Statement (prompt 18% enter) -> Letter O Zoom
        const s4 = s4Ref.current;
        const s4Rig = s4RigRef.current;
        const s4L1 = s4L1Ref.current;
        const s4RestL2 = s4RestL2Ref.current;
        const s4O = s4OGlyphRef.current;

        let zoomState: OZoomState = {
          active: false,
          zoomProgress: 0,
          backdropClipPath: 'inset(50% 50% 50% 50%)',
          backdropOpacity: 0,
          backdropScale: 1.07,
        };

        if (s4 && s4Rig && s4L1 && s4RestL2 && s4O) {
          const visible = p >= 0.775 && p < 0.999;
          s4.style.display = visible ? 'flex' : 'none';

          if (visible) {
            const enterT = bandProgress(p, [0.775, 0.835]);
            const l1In = easeOutCubic(clamp01(enterT / 0.78));
            const l2In = easeOutCubic(clamp01((enterT - 0.12) / 0.82));
            const zoomT = bandProgress(p, bands.s5ZoomO);
            const surroundFade = 1 - smoothstep(zoomT / 0.3);

            s4.style.opacity = String(Math.min(1, l1In * 1.4));
            if (!oMetricsRef.current) remeasureO();

            if (zoomT <= 0.0005) {
              s4Rig.style.transform = 'none';
              s4L1.style.opacity = String(l1In);
              s4L1.style.transform = `translate3d(0, ${((1 - l1In) * 30).toFixed(1)}px, 0)`;
              s4RestL2.style.opacity = String(l2In);
              s4RestL2.style.transform = `translate3d(0, ${((1 - l2In) * 30).toFixed(1)}px, 0)`;
              s4O.style.opacity = String(l2In);
              s4O.style.transform = `translate3d(0, ${((1 - l2In) * 30).toFixed(1)}px, 0)`;
            } else {
              s4L1.style.opacity = String(surroundFade);
              s4L1.style.transform = 'translate3d(0, 0, 0)';
              s4RestL2.style.opacity = String(surroundFade);
              s4RestL2.style.transform = 'translate3d(0, 0, 0)';
              s4O.style.transform = 'translate3d(0, 0, 0)';
              s4O.style.opacity = String(1 - smoothstep((zoomT - 0.86) / 0.14));

              const m = oMetricsRef.current ?? {
                centerX: viewportW * 0.25,
                centerY: viewportH * 0.54,
                halfW: Math.max(12, viewportW * 0.015),
                halfH: Math.max(24, viewportW * 0.032),
                radius: Math.max(10, viewportW * 0.014),
              };

              const maxScaleNeeded =
                Math.max(viewportW / (m.halfW * 2), viewportH / (m.halfH * 2)) * 2.15;
              const zoomScale = Math.pow(maxScaleNeeded, Math.pow(zoomT, 1.32));

              const alignT = easeInOutCubic(clamp01(zoomT / 0.42));
              const curCx = lerp(m.centerX, viewportW * 0.5, alignT);
              const curCy = lerp(m.centerY, viewportH * 0.5, alignT);

              s4Rig.style.transformOrigin = `${m.centerX.toFixed(1)}px ${m.centerY.toFixed(1)}px`;
              s4Rig.style.transform = `translate3d(${(curCx - m.centerX).toFixed(2)}px, ${(
                curCy - m.centerY
              ).toFixed(2)}px, 0) scale(${zoomScale.toFixed(4)})`;

              const curHalfW = m.halfW * zoomScale;
              const curHalfH = m.halfH * zoomScale;
              const curRadius = m.radius * zoomScale;

              const top = Math.max(0, curCy - curHalfH);
              const right = Math.max(0, viewportW - (curCx + curHalfW));
              const bottom = Math.max(0, viewportH - (curCy + curHalfH));
              const left = Math.max(0, curCx - curHalfW);
              const cleared = top <= 0 && right <= 0 && bottom <= 0 && left <= 0;

              zoomState = {
                active: true,
                zoomProgress: zoomT,
                backdropClipPath: cleared
                  ? 'none'
                  : `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(
                      1
                    )}px ${left.toFixed(1)}px round ${curRadius.toFixed(1)}px)`,
                backdropOpacity: smoothstep(clamp01(zoomT / 0.2)),
                backdropScale: 1.07 - 0.07 * smoothstep(zoomT),
              };
            }
          }
        }

        return zoomState;
      },
    }));

    return (
      <div ref={introLayerRef} className="ind-intro-layer" aria-hidden="true">
        <div ref={bgRef} className="ind-intro-bg" />
        <div ref={sheenRef} className="ind-intro-sheen" />

        <div ref={s1Ref} className="ind-s1">
          <h2 className="ind-intro-display ind-s1-heading">
            <span className="ind-line-mask">
              <span ref={s1L1Ref} className="ind-line-inner">
                It begins
              </span>
            </span>
            <span className="ind-line-mask">
              <span ref={s1L2Ref} className="ind-line-inner ind-s1-steel-wrap">
                <span>with</span>
                <svg
                  className="ind-s1-steel-svg"
                  viewBox="0 0 248 104"
                  aria-label="steel."
                  preserveAspectRatio="xMidYMid meet"
                >
                  <defs>
                    <linearGradient
                      ref={steelGradRef}
                      id="ind-brushed-steel-grad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="14%"
                    >
                      <stop offset="0%" stopColor="#142030" />
                      <stop offset="18%" stopColor="#5C6B7C" />
                      <stop offset="36%" stopColor="#CCD6E0" />
                      <stop offset="48%" stopColor="#7C8B9C" />
                      <stop offset="68%" stopColor="#243448" />
                      <stop offset="86%" stopColor="#B8C4D2" />
                      <stop offset="100%" stopColor="#152030" />
                    </linearGradient>

                    <linearGradient id="ind-softbox-strip" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                      <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.86" />
                      <stop offset="50%" stopColor="#EEF5FD" stopOpacity="0.94" />
                      <stop offset="70%" stopColor="#B4CCE6" stopOpacity="0.26" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </linearGradient>

                    <pattern id="ind-steel-grain" width="120" height="5" patternUnits="userSpaceOnUse">
                      <rect width="120" height="5" fill="transparent" />
                      <line x1="0" y1="1" x2="120" y2="1" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
                      <line x1="0" y1="3.1" x2="120" y2="3.1" stroke="rgba(8,16,28,0.22)" strokeWidth="0.6" />
                    </pattern>

                    <clipPath id="ind-steel-text-clip">
                      <text
                        x="124"
                        y="94"
                        textAnchor="middle"
                        fontFamily="LotusBebas, Barlow Condensed, sans-serif"
                        fontSize="126"
                        fontWeight="400"
                        letterSpacing="-1.2"
                      >
                        STEEL.
                      </text>
                    </clipPath>
                  </defs>

                  <g clipPath="url(#ind-steel-text-clip)">
                    <rect x="0" y="0" width="248" height="104" fill="url(#ind-brushed-steel-grad)" />
                    <rect
                      ref={softboxRef}
                      x="20"
                      y="-10"
                      width="110"
                      height="130"
                      fill="url(#ind-softbox-strip)"
                      transform="skewX(-18)"
                    />
                    <rect x="0" y="0" width="248" height="104" fill="url(#ind-steel-grain)" />
                  </g>
                  <text
                    x="124"
                    y="94"
                    textAnchor="middle"
                    fill="none"
                    stroke="rgba(16, 17, 20, 0.28)"
                    strokeWidth="0.9"
                    fontFamily="LotusBebas, Barlow Condensed, sans-serif"
                    fontSize="126"
                    fontWeight="400"
                    letterSpacing="-1.2"
                  >
                    STEEL.
                  </text>
                </svg>
              </span>
            </span>
          </h2>
        </div>

        <div ref={s2Ref} className="ind-s2" style={{ display: 'none' }}>
          <h2 ref={s2HeadingRef} className="ind-intro-display ind-s2-heading">
            <span className="ind-line-mask">
              <span ref={s2L1Ref} className="ind-line-inner">
                But it goes
              </span>
            </span>
            <span className="ind-line-mask">
              <span ref={s2L2Ref} className="ind-line-inner">
                much further.
              </span>
            </span>
          </h2>
        </div>

        <div ref={s3Ref} className="ind-s3" style={{ display: 'none' }}>
          <div className="ind-s3-inner">
            <p ref={s3PrefixRef} className="ind-s3-prefix">
              Behind every
            </p>
            <div className="ind-s3-roller">
              {INDUSTRIES_DATA.map((ind, idx) => (
                <div
                  key={ind.id}
                  ref={(el) => {
                    s3SlotRefs.current[idx] = el;
                  }}
                  className="ind-s3-slot"
                  style={{ display: 'none' }}
                >
                  <canvas
                    ref={(el) => {
                      s3CanvasRefs.current[idx] = el;
                    }}
                    className="ind-s3-word-canvas"
                  />
                </div>
              ))}
            </div>
          </div>

          <div ref={s3MetaRef} className="ind-s3-meta">
            <div className="ind-s3-meta-row">
              <span ref={s3IdxTextRef}>01 / 06</span>
              <span ref={s3NameTextRef}>Pharmaceuticals</span>
            </div>
            <div className="ind-s3-progress-track">
              <div ref={s3ProgFillRef} className="ind-s3-progress-fill" />
            </div>
          </div>
        </div>

        <div ref={s4Ref} className="ind-s4" style={{ display: 'none' }}>
          <div ref={s4RigRef} className="ind-s4-rig">
            <h2 className="ind-intro-display ind-s4-heading">
              <span className="ind-line-mask">
                <span ref={s4L1Ref} className="ind-line-inner">
                  Six industries.
                </span>
              </span>
              <span className="ind-line-mask" style={{ overflow: 'visible' }}>
                <span className="ind-line-inner">
                  <span ref={s4OGlyphRef} className="ind-s4-o-glyph">
                    O
                  </span>
                  <span ref={s4RestL2Ref}>
                    ne standard of precision
                    <span className="ind-s4-pink-dot">.</span>
                  </span>
                </span>
              </span>
            </h2>
          </div>
        </div>
      </div>
    );
  }
);
