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
  baselineX: number;
  baselineY: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: string;
  fontStyle: string;
  halfW: number;
  halfH: number;
  cap: number;
  endScale: number;
}

export interface OZoomState {
  active: boolean;
  zoomProgress: number;
  backdropOpacity: number;
  backdropScale: number;
}

export interface IntroLayerHandle {
  update: (
    approachProgress: number,
    inIntro: boolean,
    introProgress: number,
    inOZoom: boolean,
    oZoomProgress: number,
    viewportW: number,
    viewportH: number
  ) => OZoomState;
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

const GRAPHITE_RGB: [number, number, number] = [16, 17, 20];
const NAVY_RGB: [number, number, number] = [7, 19, 33];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function lerpRgb(from: [number, number, number], to: [number, number, number], t: number): string {
  return `rgb(${Math.round(lerp(from[0], to[0], t))}, ${Math.round(
    lerp(from[1], to[1], t)
  )}, ${Math.round(lerp(from[2], to[2], t))})`;
}

/**
 * Smooth C1 Hermite curve mapping oZoomProgress [0..1] to log-scale power [0..1]
 * matching the exact Requirement 02C milestones without a late-stage velocity spike.
 */
function evalOZoomPower(z: number): number {
  const knots: readonly [number, number, number][] = [
    // [progress, pow, tangentSlope]
    [0.0, 0.0, 0.0],
    [0.15, 0.0, 0.25],
    [0.3, 0.07, 0.95],
    [0.45, 0.28, 1.35],
    [0.6, 0.46, 1.48],
    [0.85, 0.9, 1.6],
    [0.94, 1.0, 0.0],
    [1.0, 1.0, 0.0],
  ];
  if (z <= 0.15) return 0;
  if (z >= 0.94) return 1;
  for (let k = 1; k < knots.length; k++) {
    const [x0, y0, m0] = knots[k - 1];
    const [x1, y1, m1] = knots[k];
    if (z <= x1) {
      const h = x1 - x0;
      const t = (z - x0) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;
      return clamp01(h00 * y0 + h10 * h * m0 + h01 * y1 + h11 * h * m1);
    }
  }
  return 1;
}

/** Measures the live rendered "O" glyph counter & baseline inside stage coordinates at 2x scale. */
function measureOGlyphCounter(
  el: HTMLElement | null,
  stageEl: HTMLElement | null,
  vw: number,
  vh: number
): OCounterMetrics | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return null;
  const stageRect = stageEl?.getBoundingClientRect() ?? { left: 0, top: 0 };

  const cs = window.getComputedStyle(el);
  const fontSize = parseFloat(cs.fontSize) || rect.height;
  const scale = 2;
  const scaledFontPx = fontSize * scale;
  const fontStr = `${cs.fontStyle} ${cs.fontWeight} ${scaledFontPx}px ${cs.fontFamily}`;

  const cw = Math.ceil(rect.width * scale) + 40;
  const ch = Math.ceil(rect.height * scale) + 64;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.font = fontStr;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const baseCanvasX = cw * 0.5;
  const baseCanvasY = Math.round(ch * 0.78);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('O', baseCanvasX, baseCanvasY);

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
  const metrics = ctx.measureText('O');
  const fontAscent = (metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent ?? fontSize * 0.74 * scale) * pxFactor;
  const fontDescent = (metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent ?? fontSize * 0.2 * scale) * pxFactor;

  const baselineX = rect.left - stageRect.left + rect.width * 0.5;
  const baselineY =
    rect.top - stageRect.top + (rect.height - (fontAscent + fontDescent)) * 0.5 + fontAscent;

  const relInnerCx = ((inL + inR) * 0.5 - baseCanvasX) * pxFactor;
  const relInnerCy = ((inT + inB) * 0.5 - baseCanvasY) * pxFactor;

  const halfW = Math.max(4, (inR - inL) * pxFactor * 0.5) + 1.2;
  const halfH = Math.max(4, (inB - inT) * pxFactor * 0.5) + 1.2;
  const cap = Math.min(halfH, halfW * 1.05);

  const safeW = vw > 0 ? vw : window.innerWidth;
  const safeH = vh > 0 ? vh : window.innerHeight;
  const minScaleW = (safeW * 0.72) / halfW;
  const minScaleH = (safeH * 0.56) / Math.max(4, halfH - 0.26 * cap);
  const endScale = Math.max(minScaleW, minScaleH) * 1.15;

  return {
    centerX: baselineX + relInnerCx,
    centerY: baselineY + relInnerCy,
    baselineX,
    baselineY,
    fontSize,
    fontFamily: cs.fontFamily,
    fontWeight: cs.fontWeight,
    fontStyle: cs.fontStyle,
    halfW,
    halfH,
    cap,
    endScale,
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
  sctx.strokeStyle = 'rgba(235, 242, 250, 0.42)';
  sctx.lineWidth = Math.max(0.95, finalFontPx * 0.009);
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

    const oSvgRef = useRef<SVGSVGElement | null>(null);
    const oSvgCoverRef = useRef<SVGRectElement | null>(null);
    const oSvgCutoutRef = useRef<SVGPathElement | null>(null);
    const oSvgGroupRef = useRef<SVGGElement | null>(null);
    const oSvgTextRef = useRef<SVGTextElement | null>(null);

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

      if (hasVideo) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const sw = video.videoWidth;
        const sh = video.videoHeight;
        const scale = Math.max(boxW / sw, boxH / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        const dx = boxX + (boxW - dw) * spec.videoFocal[0];
        const dy = boxY + (boxH - dh) * spec.videoFocal[1];

        // Composite video + exposure lift first, then clip strictly inside letterforms via destination-in
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(video, dx, dy, dw, dh);
        if (spec.videoBoost > 0) {
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = spec.videoBoost;
          ctx.drawImage(video, dx, dy, dw, dh);
          ctx.globalAlpha = 1;
        }
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(216, 228, 242, 0.16)';
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();
        lastDrawnTimeRef.current.set(idx, curTime);
      } else {
        const grad = ctx.createLinearGradient(0, 0, pw, ph);
        grad.addColorStop(0, '#495B72');
        grad.addColorStop(0.5, '#8FA3B8');
        grad.addColorStop(1, '#344457');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, pw, ph);
      }

      // Clip cleanly inside cached letterforms (zero rectangular bleed outside letters)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(maskCanvas, 0, 0);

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
      const stageEl = introLayerRef.current?.parentElement ?? null;
      const vw = stageEl?.clientWidth || window.innerWidth;
      const vh = stageEl?.clientHeight || window.innerHeight;
      const s4 = s4Ref.current;
      const s4O = s4OGlyphRef.current;
      const s4L2 = s4RestL2Ref.current;
      const prevS4Display = s4?.style.display ?? '';
      const prevOTr = s4O?.style.transform ?? '';
      const prevL2Tr = s4L2?.style.transform ?? '';
      if (s4 && prevS4Display === 'none') s4.style.display = 'flex';
      if (s4O) s4O.style.transform = 'none';
      if (s4L2) s4L2.style.transform = 'none';
      const measured = measureOGlyphCounter(s4O, stageEl, vw, vh);
      if (s4O) s4O.style.transform = prevOTr;
      if (s4L2) s4L2.style.transform = prevL2Tr;
      if (s4 && prevS4Display === 'none') s4.style.display = 'none';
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
      update(
        approachProgress: number,
        inIntro: boolean,
        introProgress: number,
        inOZoom: boolean,
        oZoomProgress: number,
        viewportW: number,
        viewportH: number
      ): OZoomState {
        const app = clamp01(approachProgress);
        const p = clamp01(introProgress);
        const z = clamp01(oZoomProgress);
        const bands = INDUSTRIES_CONFIG.introBands;

        const introLayer = introLayerRef.current;
        if (introLayer) {
          introLayer.style.display = inIntro ? 'block' : 'none';
        }

        // Single clean dark color surface: Deep Graphite #101114 -> Midnight Navy #071321 (zero washed-out grey)
        const navyT = inOZoom ? 1 : easeInOutCubic(bandProgress(p, [0.18, 0.31]));
        if (bgRef.current) {
          bgRef.current.style.backgroundColor = lerpRgb(GRAPHITE_RGB, NAVY_RGB, navyT);
          // Hide flat backdrop once O interior opens (z >= 0.43) so SVG cutout lets seqCanvas show inside O
          bgRef.current.style.display = inOZoom && z >= 0.43 ? 'none' : 'block';
        }

        if (sheenRef.current) {
          const sheenT = inOZoom ? 0 : bandProgress(p, [0.17, 0.36]);
          sheenRef.current.style.opacity = String(
            !inOZoom && p >= 0.17 && p <= 0.36 ? Math.sin(Math.PI * sheenT) * 0.34 : 0
          );
          sheenRef.current.style.transform = `translate3d(${((sheenT - 0.5) * 34).toFixed(1)}%, 0, 0)`;
        }

        // ── SCENE 01: "It begins / with steel."
        // Enters cleanly as .ind-stage glides up under the departing white Lotus logo (approachProgress 0.12..0.88),
        // so it arrives centered at opacity 1 with zero empty dark screen. Metallic reflections run continuously.
        const s1 = s1Ref.current;
        const s1L1 = s1L1Ref.current;
        const s1L2 = s1L2Ref.current;
        if (s1 && s1L1 && s1L2) {
          const visible = inIntro && !inOZoom && p <= 0.255 && app > 0.02;
          s1.style.display = visible ? 'flex' : 'none';
          s1.classList.toggle('ind-s1--shining', visible && app > 0.12);
          if (visible) {
            const enterE = p > 0.002 ? 1 : easeOutCubic(clamp01((app - 0.12) / 0.68));
            const enterL2 = p > 0.002 ? 1 : easeOutCubic(clamp01((app - 0.2) / 0.68));
            const t = bandProgress(p, bands.s1Steel);
            const outE = t > 0.28 ? easeInOutCubic(clamp01((t - 0.28) / 0.72)) : 0;
            const op = enterE * (1 - outE);

            s1.style.opacity = String(op);
            s1.style.transform = `translate3d(0, ${((1 - enterE) * 30 - outE * 28).toFixed(
              1
            )}px, 0) scale(${(0.985 + 0.015 * enterE + 0.01 * outE).toFixed(4)})`;

            s1L1.style.transform = `translate3d(0, ${((1 - enterE) * 18).toFixed(1)}px, 0)`;
            s1L2.style.transform = `translate3d(0, ${((1 - enterL2) * 24).toFixed(1)}px, 0)`;
          }
        }

        // ── SCENE 02: "But it goes / much further." (18% enter / 64% rest / 18% exit on dark canvas)
        const s2 = s2Ref.current;
        const s2H = s2HeadingRef.current;
        const s2L1 = s2L1Ref.current;
        const s2L2 = s2L2Ref.current;
        if (s2 && s2H && s2L1 && s2L2) {
          const visible = inIntro && !inOZoom && p >= 0.18 && p <= 0.43;
          s2.style.display = visible ? 'flex' : 'none';
          if (visible) {
            const t = bandProgress(p, bands.s2Further);
            const inE = easeOutCubic(clamp01(t / 0.18));
            const outE = t > 0.82 ? easeInOutCubic(clamp01((t - 0.82) / 0.18)) : 0;

            s2H.style.color = '#FFFFFF';
            s2.style.opacity = String(inE * (1 - outE));
            s2.style.transform = `translate3d(0, ${((1 - inE) * 32 - outE * 26).toFixed(
              1
            )}px, 0) scale(${(0.985 + 0.015 * inE + 0.01 * outE).toFixed(4)})`;

            const l2In = easeOutCubic(clamp01((t - 0.04) / 0.18));
            s2L1.style.transform = `translate3d(0, ${((1 - inE) * 16).toFixed(1)}px, 0)`;
            s2L2.style.transform = `translate3d(0, ${((1 - l2In) * 22).toFixed(1)}px, 0)`;
          }
        }

        // Prewarm Medicine MP4 early during Scenes 01..02 so it is decoded before Scene 03 arrives
        if (!inOZoom && p >= 0.04 && p < 0.38) {
          syncVideoPool(0, true);
        }

        // ── SCENE 03: "Behind every" × 6 live MP4 words (clean exit by p = 0.955 before S4 enters)
        const s3 = s3Ref.current;
        if (s3) {
          const visible = inIntro && !inOZoom && p >= 0.38 && p <= 0.96;
          s3.style.display = visible ? 'flex' : 'none';

          if (!visible) {
            if (videoStateRef.current.s3Visible) pauseAllVideos();
            for (let idx = 0; idx < s3SlotRefs.current.length; idx++) {
              const slot = s3SlotRefs.current[idx];
              if (slot) slot.style.display = 'none';
            }
          } else {
            const enterS3 = easeOutCubic(bandProgress(p, [0.38, 0.43]));
            const exitS3 = easeInOutCubic(bandProgress(p, [0.915, 0.955]));
            s3.style.opacity = String(enterS3 * (1 - exitS3));

            if (s3PrefixRef.current) {
              s3PrefixRef.current.style.transform = `translate3d(0, ${(
                (1 - enterS3) * 18 -
                exitS3 * 18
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

        if (inOZoom && videoPoolRef.current.size > 0) {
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

        // ── DEDICATED LETTER O ZOOM SEGMENT (200vh desktop / 170vh tablet / 140vh mobile)
        // S4 statement glides in right after Drop of water exits (p 0.96..1.0) so at O=0% it is 100% readable!
        // 0–15%: Full statement | 15–30%: Surround fade | 30–45%: Center glide & grow
        // 45–60%: Reveal facility in hollow O | 60–85%: Smooth zoom through | 85–100%: Clear all 4 corners
        const s4 = s4Ref.current;
        const s4Rig = s4RigRef.current;
        const s4L1 = s4L1Ref.current;
        const s4RestL2 = s4RestL2Ref.current;
        const s4O = s4OGlyphRef.current;
        const oSvg = oSvgRef.current;
        const oSvgCover = oSvgCoverRef.current;
        const oSvgCutout = oSvgCutoutRef.current;
        const oSvgGroup = oSvgGroupRef.current;
        const oSvgText = oSvgTextRef.current;

        let zoomState: OZoomState = {
          active: false,
          zoomProgress: 0,
          backdropOpacity: 0,
          backdropScale: 1.1,
        };

        if (s4 && s4Rig && s4L1 && s4RestL2 && s4O && oSvg && oSvgCover && oSvgCutout && oSvgGroup && oSvgText) {
          const s4PreEnter = inIntro && !inOZoom && p >= 0.96;
          const showOStage = s4PreEnter || (inIntro && inOZoom && z < 1);
          if (!showOStage) {
            s4.style.display = 'none';
            oSvg.style.display = 'none';
          } else {
            const htmlVisible = s4PreEnter || z <= 0.31;
            s4.style.display = htmlVisible ? 'flex' : 'none';
            s4.style.opacity = '1';

            const preT = s4PreEnter ? clamp01((p - 0.96) / 0.036) : 1;
            const enterL1 = easeOutCubic(clamp01(preT / 0.85));
            const enterL2 = easeOutCubic(clamp01((preT - 0.14) / 0.86));
            const surroundFade = !inOZoom || z <= 0.15 ? 1 : 1 - easeInOutCubic(clamp01((z - 0.15) / 0.15));

            if (htmlVisible) {
              if (!inOZoom || z <= 0.15) {
                s4L1.style.opacity = String(enterL1);
                s4L1.style.transform = `translate3d(0, ${((1 - enterL1) * 26).toFixed(1)}px, 0)`;
                s4RestL2.style.opacity = String(enterL2);
                s4RestL2.style.transform = `translate3d(0, ${((1 - enterL2) * 28).toFixed(1)}px, 0)`;
                s4O.style.opacity = String(enterL2);
                s4O.style.transform = `translate3d(0, ${((1 - enterL2) * 28).toFixed(1)}px, 0)`;
              } else {
                s4L1.style.opacity = String(surroundFade);
                s4L1.style.transform = 'translate3d(0, 0, 0)';
                s4RestL2.style.opacity = String(surroundFade);
                s4RestL2.style.transform = 'translate3d(0, 0, 0)';
                // SVG vector O takes over seamlessly at z >= 0.145
                s4O.style.opacity = z >= 0.145 ? '0' : '1';
                s4O.style.transform = 'translate3d(0, 0, 0)';
              }
            }

            if (!oMetricsRef.current && inOZoom && htmlVisible) {
              remeasureO();
            }

            const svgActive = inOZoom && z >= 0.145;
            oSvg.style.display = svgActive ? 'block' : 'none';
            if (svgActive) {
              const m = oMetricsRef.current ?? {
                centerX: viewportW * 0.25,
                centerY: viewportH * 0.54,
                baselineX: viewportW * 0.25,
                baselineY: viewportH * 0.58,
                fontSize: Math.min(viewportW * 0.096, 152),
                fontFamily: "'LotusBebas', 'Barlow Condensed', sans-serif",
                fontWeight: '400',
                fontStyle: 'normal',
                halfW: Math.max(12, viewportW * 0.014),
                halfH: Math.max(24, viewportW * 0.032),
                cap: Math.max(12, viewportW * 0.014),
                endScale: Math.max(60, (viewportW * 0.9) / Math.max(12, viewportW * 0.014)),
              };

              const scalePow = evalOZoomPower(z);
              const zoomScale = Math.pow(m.endScale, scalePow);

              // Subtle forward drift in 15..30%, then smooth glide to exact viewport center in 30..45%
              const centerT = z <= 0.28 ? 0 : easeInOutCubic(clamp01((z - 0.28) / 0.17));
              const curCx = lerp(m.centerX, viewportW * 0.5, centerT);
              const curCy = lerp(m.centerY, viewportH * 0.5, centerT);

              // Deliberate facility reveal inside hollow O across 43%..57%
              const interiorReveal = z <= 0.43 ? 0 : smoothstep(clamp01((z - 0.43) / 0.14));

              // Exact capsule hole cutout inside Midnight Navy backdrop
              const hw = m.halfW * zoomScale;
              const hh = m.halfH * zoomScale;
              const cr = Math.min(hh, m.cap * zoomScale);
              const pad = 2000;
              const outerRect = `M ${-pad} ${-pad} H ${viewportW + pad} V ${viewportH + pad} H ${-pad} Z`;
              const holePath =
                `M ${(curCx - hw).toFixed(2)} ${(curCy - hh + cr).toFixed(2)} ` +
                `A ${hw.toFixed(2)} ${cr.toFixed(2)} 0 0 1 ${(curCx + hw).toFixed(2)} ${(curCy - hh + cr).toFixed(2)} ` +
                `V ${(curCy + hh - cr).toFixed(2)} ` +
                `A ${hw.toFixed(2)} ${cr.toFixed(2)} 0 0 1 ${(curCx - hw).toFixed(2)} ${(curCy + hh - cr).toFixed(2)} Z`;

              oSvg.setAttribute('viewBox', `0 0 ${viewportW} ${viewportH}`);
              if (interiorReveal > 0.001) {
                oSvgCover.setAttribute('width', String(viewportW));
                oSvgCover.setAttribute('height', String(viewportH));
                oSvgCover.setAttribute('opacity', (1 - interiorReveal).toFixed(4));
                oSvgCutout.setAttribute('opacity', '1');
                oSvgCutout.setAttribute('d', `${outerRect} ${holePath}`);
              } else {
                oSvgCover.setAttribute('opacity', '0');
                oSvgCutout.setAttribute('opacity', '0');
              }

              const dx = (m.baselineX - m.centerX).toFixed(2);
              const dy = (m.baselineY - m.centerY).toFixed(2);
              oSvgGroup.setAttribute(
                'transform',
                `translate(${curCx.toFixed(2)} ${curCy.toFixed(2)}) scale(${zoomScale.toFixed(4)})`
              );
              oSvgText.setAttribute('x', dx);
              oSvgText.setAttribute('y', dy);
              oSvgText.setAttribute('font-size', m.fontSize.toFixed(2));
              oSvgText.setAttribute('font-family', m.fontFamily);
              oSvgText.setAttribute('font-weight', m.fontWeight);
              oSvgText.setAttribute('font-style', m.fontStyle);
              const letterAlpha = z >= 0.91 ? 1 - smoothstep(clamp01((z - 0.91) / 0.06)) : 1;
              oSvgText.setAttribute('opacity', letterAlpha.toFixed(4));

              zoomState = {
                active: interiorReveal > 0.001,
                zoomProgress: z,
                backdropOpacity: interiorReveal,
                backdropScale: 1.1 - 0.1 * smoothstep(clamp01((z - 0.43) / 0.54)),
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
                      id="ind-brushed-steel-grad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="12%"
                    >
                      <stop offset="0%" stopColor="#6D7A88" />
                      <stop offset="22%" stopColor="#B4C0CC" />
                      <stop offset="44%" stopColor="#E1E8EF" />
                      <stop offset="66%" stopColor="#8593A2" />
                      <stop offset="86%" stopColor="#C8D3DE" />
                      <stop offset="100%" stopColor="#63707E" />
                    </linearGradient>

                    <linearGradient id="ind-softbox-primary" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                      <stop offset="32%" stopColor="#F5F8FC" stopOpacity="0.62" />
                      <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.92" />
                      <stop offset="72%" stopColor="#B9C9DA" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </linearGradient>

                    <linearGradient id="ind-softbox-secondary" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                      <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.46" />
                      <stop offset="55%" stopColor="#E4EEF8" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </linearGradient>

                    <linearGradient id="ind-env-dark" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#121A24" stopOpacity="0" />
                      <stop offset="45%" stopColor="#121A24" stopOpacity="0.28" />
                      <stop offset="55%" stopColor="#1A2432" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#121A24" stopOpacity="0" />
                    </linearGradient>

                    <pattern id="ind-steel-grain" width="120" height="5" patternUnits="userSpaceOnUse">
                      <rect width="120" height="5" fill="transparent" />
                      <line x1="0" y1="1" x2="120" y2="1" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" />
                      <line x1="0" y1="3.1" x2="120" y2="3.1" stroke="rgba(16,22,30,0.24)" strokeWidth="0.6" />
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
                    {/* Layer 1: Base brushed stainless steel surface */}
                    <rect x="0" y="0" width="248" height="104" fill="url(#ind-brushed-steel-grad)" />
                    {/* Layer 4: Slow environmental darker steel reflection (360px seamless tile) */}
                    <g className="ind-steel-reflect-env">
                      <rect x="-120" y="-12" width="120" height="134" fill="url(#ind-env-dark)" transform="skewX(-18)" />
                      <rect x="240" y="-12" width="120" height="134" fill="url(#ind-env-dark)" transform="skewX(-18)" />
                      <rect x="600" y="-12" width="120" height="134" fill="url(#ind-env-dark)" transform="skewX(-18)" />
                    </g>
                    {/* Layer 2 & 3: Continuous primary softbox + narrow secondary highlight (520px seamless tile, 4.5s) */}
                    <g className="ind-steel-reflect-primary">
                      <rect x="40" y="-14" width="150" height="136" fill="url(#ind-softbox-primary)" transform="skewX(-18)" />
                      <rect x="215" y="-14" width="44" height="136" fill="url(#ind-softbox-secondary)" transform="skewX(-18)" />
                      <rect x="560" y="-14" width="150" height="136" fill="url(#ind-softbox-primary)" transform="skewX(-18)" />
                      <rect x="735" y="-14" width="44" height="136" fill="url(#ind-softbox-secondary)" transform="skewX(-18)" />
                    </g>
                    <rect x="0" y="0" width="248" height="104" fill="url(#ind-steel-grain)" />
                  </g>
                  <text
                    x="124"
                    y="94"
                    textAnchor="middle"
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.28)"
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

        {/* Pure Vector SVG Letter O Zoom Overlay (resolution-independent edges + capsule counter hole) */}
        <svg ref={oSvgRef} className="ind-o-svg" aria-hidden="true">
          <rect ref={oSvgCoverRef} x="0" y="0" width="100%" height="100%" fill="#071321" />
          <path ref={oSvgCutoutRef} fill="#071321" fillRule="evenodd" d="" />
          <g ref={oSvgGroupRef}>
            <text
              ref={oSvgTextRef}
              fill="#FFFFFF"
              textAnchor="middle"
              dominantBaseline="alphabetic"
              textRendering="geometricPrecision"
            >
              O
            </text>
          </g>
        </svg>
      </div>
    );
  }
);
