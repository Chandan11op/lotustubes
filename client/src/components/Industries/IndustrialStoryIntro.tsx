import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  INDUSTRIES_CONFIG,
  INDUSTRIES_DATA,
  bandProgress,
  clamp01,
  easeInCubic,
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

const WHITE_RGB: [number, number, number] = [255, 255, 255];
const NAVY_RGB: [number, number, number] = [7, 19, 33];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function lerpRgb(
  from: [number, number, number],
  to: [number, number, number],
  t: number
): string {
  const r = Math.round(lerp(from[0], to[0], t));
  const g = Math.round(lerp(from[1], to[1], t));
  const b = Math.round(lerp(from[2], to[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Pixel-scans the live rendered "O" glyph at 2x font scale so the camera flies
 * straight through the exact hollow counter across fonts, DPIs, and resizes.
 */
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
  const alphaAt = (x: number, y: number) => {
    if (x < 0 || x >= cw || y < 0 || y >= ch) return 255;
    return img[(y * cw + x) * 4 + 3];
  };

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

/**
 * Draws a live continuously playing HTMLVideoElement strictly clipped inside the phrase
 * using Canvas2D `globalCompositeOperation = 'source-in'`. Independent of scroll position.
 */
function paintMaskedVideoWord(
  canvas: HTMLCanvasElement,
  text: string,
  video: HTMLVideoElement | null,
  filterCss: string,
  focal: [number, number],
  accentColor: string,
  dpr: number
) {
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (!cw || !ch) return;

  const pw = Math.max(1, Math.round(cw * dpr));
  const ph = Math.max(1, Math.round(ch * dpr));
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  const upper = text.toUpperCase();
  const baseFontPx = Math.min(ch * 0.9, cw * 0.25);
  ctx.font = `400 ${baseFontPx}px 'LotusBebas', 'Barlow Condensed', sans-serif`;
  const measured = ctx.measureText(upper);
  const maxWidth = cw * 0.95;
  const fitScale = measured.width > maxWidth ? maxWidth / measured.width : 1;
  const finalFontPx = Math.max(36, baseFontPx * fitScale);

  ctx.font = `400 ${finalFontPx}px 'LotusBebas', 'Barlow Condensed', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(upper, cw * 0.5, ch * 0.53);

  ctx.globalCompositeOperation = 'source-in';
  if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
    const sw = video.videoWidth;
    const sh = video.videoHeight;
    const m = ctx.measureText(upper);
    const boxW = Math.max(cw * 0.42, m.width * 1.06);
    const boxH = finalFontPx * 1.04;
    const scale = Math.max(boxW / sw, boxH / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    // Configurable focal point inside each word's letterform mask
    const dx = (cw - boxW) * 0.5 + (boxW - dw) * focal[0];
    const dy = (ch - boxH) * 0.52 + (boxH - dh) * focal[1];

    ctx.save();
    if ('filter' in ctx) ctx.filter = filterCss;
    ctx.drawImage(video, dx, dy, dw, dh);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, '#3C4D63');
    grad.addColorStop(0.5, accentColor);
    grad.addColorStop(1, '#1E2D40');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(232, 240, 248, 0.34)';
  ctx.lineWidth = Math.max(0.8, finalFontPx * 0.0085);
  ctx.strokeText(upper, cw * 0.5, ch * 0.53);
}

type VideoWithRVFC = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: () => void) => number;
  cancelVideoFrameCallback?: (id: number) => void;
};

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

    // Active HTML5 MP4 video pool (keeps strictly active ± 1 loaded; never plays all 6 at once)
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

    const drawActiveVideoWord = (idx: number) => {
      const canvas = s3CanvasRefs.current[idx];
      const spec = INDUSTRIES_DATA[idx];
      if (!canvas || !spec) return;
      const video = videoPoolRef.current.get(idx) ?? null;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      paintMaskedVideoWord(
        canvas,
        spec.phrase,
        video,
        spec.maskFilter,
        spec.videoFocal,
        spec.accentColor,
        dpr
      );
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

      // Prefer requestVideoFrameCallback for exact decoded frame pacing; fallback to rAF
      if (activeVid && typeof activeVid.requestVideoFrameCallback === 'function') {
        if (vs.rvfcVideo === activeVid && vs.rvfcId) return;
        stopVideoPump();
        vs.rvfcVideo = activeVid;
        const onFrame = () => {
          if (!vs.mounted || !vs.s3Visible || videoStateRef.current.rvfcVideo !== activeVid) {
            return;
          }
          drawActiveVideoWord(vs.activeIdx);
          vs.rvfcId = activeVid.requestVideoFrameCallback!(onFrame);
        };
        vs.rvfcId = activeVid.requestVideoFrameCallback(onFrame);
        // Paint immediately while waiting for next video frame
        drawActiveVideoWord(vs.activeIdx);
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

      // Only retain center ± 1 (max 2–3 videos; prewarm keeps only 0 & 1 ready)
      const keep = new Set<number>();
      if (prewarmOnly) {
        keep.add(0);
        keep.add(1);
      } else {
        for (let k = centerIdx - 1; k <= centerIdx + 1; k++) {
          if (k >= 0 && k < INDUSTRIES_DATA.length) keep.add(k);
        }
      }

      for (const [k, vid] of pool.entries()) {
        if (!keep.has(k)) {
          if (vs.rvfcVideo === vid && vs.rvfcId && vid.cancelVideoFrameCallback) {
            vid.cancelVideoFrameCallback(vs.rvfcId);
            vs.rvfcId = 0;
            vs.rvfcVideo = null;
          }
          vid.pause();
          vid.removeAttribute('src');
          vid.load();
          pool.delete(k);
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
              drawActiveVideoWord(k);
              startVideoPump();
            }
          });
          pool.set(k, v);
        }
      });

      // Play ONLY the active word video (adjacent ±1 stay buffered & paused for instant entry)
      pool.forEach((vid, k) => {
        if (!prewarmOnly && k === centerIdx) {
          vid.play().catch(() => {
            // Autoplay rejected gracefully; first decoded frame still renders
          });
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

      const onResize = () => {
        oMetricsRef.current = null;
        remeasureO();
        if (videoStateRef.current.activeIdx >= 0) {
          drawActiveVideoWord(videoStateRef.current.activeIdx);
        }
      };
      window.addEventListener('resize', onResize);

      let cancelled = false;
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (cancelled) return;
          oMetricsRef.current = null;
          remeasureO();
          if (videoStateRef.current.activeIdx >= 0) {
            drawActiveVideoWord(videoStateRef.current.activeIdx);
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

        const navyT = easeInOutCubic(bandProgress(p, [0.19, 0.34]));
        if (bgRef.current) {
          bgRef.current.style.backgroundColor = lerpRgb(WHITE_RGB, NAVY_RGB, navyT);
          bgRef.current.style.opacity = '1';
        }

        if (sheenRef.current) {
          const sheenT = bandProgress(p, [0.17, 0.38]);
          const sheenOp = Math.sin(Math.PI * sheenT) * 0.85;
          sheenRef.current.style.opacity = String(p >= 0.17 && p <= 0.38 ? sheenOp : 0);
          sheenRef.current.style.transform = `translate3d(${((sheenT - 0.5) * 44).toFixed(2)}%, 0, 0)`;
        }

        // ── SCENE 01: "It begins / with steel." (0.00–0.20)
        const s1 = s1Ref.current;
        const s1L1 = s1L1Ref.current;
        const s1L2 = s1L2Ref.current;
        if (s1 && s1L1 && s1L2) {
          const visible = p <= 0.25;
          s1.style.display = visible ? 'flex' : 'none';
          if (visible) {
            const enterT = bandProgress(p, [0.0, 0.06]);
            const exitT = bandProgress(p, [0.16, 0.24]);
            const l1In = easeOutCubic(enterT / 0.72);
            const l2In = easeOutCubic((enterT - 0.12) / 0.78);
            const exitE = easeInCubic(exitT);

            s1.style.opacity = String(1 - exitE);
            s1.style.transform = `translate3d(0, ${(-exitE * 12).toFixed(2)}vh, 0)`;
            s1L1.style.transform = `translate3d(0, ${((1 - l1In) * 95).toFixed(
              2
            )}%, 0) rotateX(${((1 - l1In) * 12).toFixed(2)}deg)`;
            s1L2.style.transform = `translate3d(0, ${((1 - l2In) * 95).toFixed(
              2
            )}%, 0) rotateX(${((1 - l2In) * 12).toFixed(2)}deg)`;

            const metalSweep = bandProgress(p, [0.0, 0.22]);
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

        // ── SCENE 02: "But it goes / much further." (0.20–0.36)
        const s2 = s2Ref.current;
        const s2H = s2HeadingRef.current;
        const s2L1 = s2L1Ref.current;
        const s2L2 = s2L2Ref.current;
        if (s2 && s2H && s2L1 && s2L2) {
          const visible = p >= 0.18 && p <= 0.39;
          s2.style.display = visible ? 'flex' : 'none';
          if (visible) {
            const enterT = bandProgress(p, [0.19, 0.27]);
            const exitT = bandProgress(p, [0.33, 0.385]);
            const l1In = easeOutCubic(enterT / 0.72);
            const l2In = easeOutCubic((enterT - 0.16) / 0.8);
            const exitE = easeInCubic(exitT);

            const inkT = smoothstep(bandProgress(p, [0.215, 0.285]));
            s2H.style.color = lerpRgb(NAVY_RGB, WHITE_RGB, inkT);
            s2.style.opacity = String(1 - exitE);
            s2.style.transform = `translate3d(0, ${(-exitE * 9).toFixed(2)}vh, 0)`;

            s2L1.style.transform = `translate3d(0, ${((1 - l1In) * 105).toFixed(
              2
            )}%, 0) rotateX(${((1 - l1In) * 14).toFixed(2)}deg)`;
            s2L2.style.transform = `translate3d(0, ${((1 - l2In) * 105).toFixed(
              2
            )}%, 0) rotateX(${((1 - l2In) * 14).toFixed(2)}deg)`;
          }
        }

        // Prewarm industry1 & industry2 MP4s quietly during Scene 02
        if (p >= 0.2 && p < 0.355) {
          syncVideoPool(0, true);
        }

        // ── SCENE 03: "Behind every" × 6 continuously playing MP4 video-masked phrases
        const s3 = s3Ref.current;
        if (s3) {
          const visible = p >= 0.355 && p <= 0.815;
          s3.style.display = visible ? 'flex' : 'none';

          if (!visible) {
            if (videoStateRef.current.s3Visible) {
              pauseAllVideos();
            }
            for (let idx = 0; idx < s3SlotRefs.current.length; idx++) {
              const slot = s3SlotRefs.current[idx];
              if (slot) slot.style.display = 'none';
            }
          } else {
            const enterS3 = easeOutCubic(bandProgress(p, [0.36, 0.39]));
            const exitS3 = easeInCubic(bandProgress(p, [0.775, 0.81]));
            s3.style.opacity = String(enterS3 * (1 - exitS3));

            if (s3PrefixRef.current) {
              s3PrefixRef.current.style.transform = `translate3d(0, ${(
                (1 - enterS3) * 18 -
                exitS3 * 22
              ).toFixed(2)}px, 0)`;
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

            if (s3MetaRef.current) {
              s3MetaRef.current.style.opacity = String(enterS3 * (1 - exitS3));
            }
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
              let yPct = 0;
              let rotX = 0;
              let opacity = 1;
              let blurPx = 0;

              if (!isFirst && slotLocal < 0.16) {
                const t = clamp01(slotLocal / 0.16);
                const e = easeOutCubic(t);
                yPct = (1 - e) * 105;
                rotX = -(1 - e) * 18;
                opacity = e;
                blurPx = (1 - e) * 3.5;
              } else if (!isLast && slotLocal > 0.84) {
                const t = clamp01((slotLocal - 0.84) / 0.16);
                const e = easeInCubic(t);
                yPct = -e * 105;
                rotX = e * 18;
                opacity = 1 - e;
                blurPx = e * 3.5;
              }

              slot.style.opacity = String(opacity);
              slot.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0) rotateX(${rotX.toFixed(
                2
              )}deg)`;
              slot.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : 'none';

              // Ensure live canvas draws immediately on word transition
              if (prevIdx !== activeIdx) drawActiveVideoWord(idx);
            }
          }
        }

        // Release videos completely once user moves into Scene 04/05+
        if (p >= 0.84 && videoPoolRef.current.size > 0) {
          stopVideoPump();
          videoPoolRef.current.forEach((vid) => {
            vid.pause();
            vid.removeAttribute('src');
            vid.load();
          });
          videoPoolRef.current.clear();
        }

        // ── SCENE 04 & 05: "Six industries. / One standard of precision." -> Letter O Zoom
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
          const visible = p >= 0.785 && p < 0.999;
          s4.style.display = visible ? 'flex' : 'none';

          if (visible) {
            const enterT = bandProgress(p, [0.79, 0.855]);
            const l1In = easeOutCubic(enterT / 0.68);
            const l2In = easeOutCubic((enterT - 0.16) / 0.72);
            const zoomT = bandProgress(p, bands.s5ZoomO);
            const surroundFade = 1 - smoothstep(zoomT / 0.34);

            s4.style.opacity = String(Math.min(1, enterT * 3.5));

            if (!oMetricsRef.current) {
              remeasureO();
            }

            if (zoomT <= 0.0005) {
              s4Rig.style.transform = 'none';
              s4L1.style.opacity = String(l1In);
              s4L1.style.transform = `translate3d(0, ${((1 - l1In) * 105).toFixed(2)}%, 0)`;
              s4RestL2.style.opacity = String(l2In);
              s4RestL2.style.transform = `translate3d(0, ${((1 - l2In) * 105).toFixed(2)}%, 0)`;
              s4O.style.opacity = String(l2In);
              s4O.style.transform = `translate3d(0, ${((1 - l2In) * 105).toFixed(2)}%, 0)`;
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
                backdropOpacity: smoothstep(clamp01(zoomT / 0.22)),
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

        {/* Scene 01: "It begins / with steel." */}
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

                    <pattern
                      id="ind-steel-grain"
                      width="120"
                      height="5"
                      patternUnits="userSpaceOnUse"
                    >
                      <rect width="120" height="5" fill="transparent" />
                      <line
                        x1="0"
                        y1="1"
                        x2="120"
                        y2="1"
                        stroke="rgba(255,255,255,0.18)"
                        strokeWidth="0.7"
                      />
                      <line
                        x1="0"
                        y1="3.1"
                        x2="120"
                        y2="3.1"
                        stroke="rgba(8,16,28,0.22)"
                        strokeWidth="0.6"
                      />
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

        {/* Scene 02: "But it goes / much further." */}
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

        {/* Scene 03: "Behind every" × 6 live MP4 video-masked phrases */}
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

        {/* Scene 04 & 05: "Six industries. / One standard of precision." -> Letter O Zoom */}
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
