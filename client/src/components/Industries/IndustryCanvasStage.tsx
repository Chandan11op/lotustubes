import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  INDUSTRIES_CONFIG,
  INDUSTRIES_DATA,
  type EvaluatedTimeline,
} from './industries.data';
import { FrameSequenceLoader, type DecodedFrame } from './frameLoader';

export interface CanvasStageHandle {
  prepareEntry: () => void;
  render: (state: EvaluatedTimeline, reducedMotion: boolean, direction?: 1 | -1) => void;
  getLoadedCount: () => number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (v: number) => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};

function getFrameDimensions(frame: DecodedFrame): [number, number] {
  if (frame instanceof HTMLImageElement) {
    return [frame.naturalWidth, frame.naturalHeight];
  }
  return [frame.width, frame.height];
}

function drawCoverFocal(
  ctx: CanvasRenderingContext2D,
  frame: DecodedFrame,
  canvasW: number,
  canvasH: number,
  scale: number,
  focalX: number,
  focalY: number
) {
  const [sw, sh] = getFrameDimensions(frame);
  if (!sw || !sh) return;

  const baseCover = Math.max(canvasW / sw, canvasH / sh);
  const drawW = sw * baseCover * scale;
  const drawH = sh * baseCover * scale;

  // Position image preserving focal point across aspect ratios, scaled around screen centre
  const baseDx = (canvasW - sw * baseCover) * focalX;
  const baseDy = (canvasH - sh * baseCover) * focalY;
  const cx = canvasW * 0.5;
  const cy = canvasH * 0.5;
  const dx = cx + (baseDx - cx) * scale;
  const dy = cy + (baseDy - cy) * scale;

  ctx.drawImage(frame, dx, dy, drawW, drawH);
}

export const IndustryCanvasStage = forwardRef<CanvasStageHandle>(
  function IndustryCanvasStage(_, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const washRef = useRef<HTMLDivElement | null>(null);
    const loaderRef = useRef<FrameSequenceLoader | null>(null);

    const lastRenderRef = useRef<{
      state: EvaluatedTimeline | null;
      reducedMotion: boolean;
      prepared: boolean;
      size: { w: number; h: number; dpr: number; isMobile: boolean };
    }>({
      state: null,
      reducedMotion: false,
      prepared: false,
      size: { w: 0, h: 0, dpr: 1, isMobile: false },
    });

    const paintCanvas = (state: EvaluatedTimeline, reducedMotion: boolean) => {
      const canvas = canvasRef.current;
      const loader = loaderRef.current;
      if (!canvas || !loader) return;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const { w, h, dpr, isMobile } = lastRenderRef.current.size;
      if (!w || !h) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const outInd = INDUSTRIES_DATA[state.currentIndex];
      const outStart = outInd.globalFrameOffset;
      const outEnd = outStart + outInd.frameCount - 1;
      const outBest = loader.getBestFrame(state.globalFrameIndex, outStart, outEnd);

      const inInd = INDUSTRIES_DATA[state.nextIndex];
      const inStart = inInd.globalFrameOffset;
      const inEnd = inStart + inInd.frameCount - 1;

      const f = state.conceptualFrame;
      const inTransition = state.inTransition && state.nextIndex !== state.currentIndex;

      // Subtle background zoom: 1.00 -> 1.08 during Frames 111..125 (and held across 126..135)
      let outScale = 1;
      if (!reducedMotion && inTransition && f > 110) {
        const zoomProgress = smoothstep((f - 110) / 16);
        outScale = 1 + (INDUSTRIES_CONFIG.canvas.maxBackgroundZoom - 1) * zoomProgress;
      }

      const outFocal = isMobile ? outInd.mobilePosition : outInd.desktopPosition;
      if (outBest) {
        drawCoverFocal(ctx, outBest.frame, w, h, outScale, outFocal[0], outFocal[1]);
      }

      // Frames 126..145: reveal incoming industry's Frame 1 from exact centre vanishing point
      if (inTransition && f >= 126) {
        const inFirst = loader.getBestFrame(state.nextIndustryFirstGlobalIndex, inStart, inEnd);
        if (inFirst) {
          const inFocal = isMobile ? inInd.mobilePosition : inInd.desktopPosition;
          if (reducedMotion) {
            ctx.save();
            ctx.globalAlpha = smoothstep((f - 126) / 19);
            drawCoverFocal(ctx, inFirst.frame, w, h, 1, inFocal[0], inFocal[1]);
            ctx.restore();
          } else {
            const cx = w * 0.5;
            const cy = h * 0.5;
            const maxRadius = Math.hypot(cx, cy) * 1.06;

            // 126..135 opens aperture to ~58% radius; 136..145 expands to 100%+ & settles scale
            let radiusNorm = 0;
            if (f <= 135) {
              radiusNorm = smoothstep((f - 126) / 9) * 0.58;
            } else {
              radiusNorm = 0.58 + smoothstep((f - 135) / 10) * 0.42;
            }

            const inScale = 1.08 - 0.08 * smoothstep((f - 126) / 19);

            ctx.save();
            if (radiusNorm < 0.995) {
              ctx.beginPath();
              ctx.arc(cx, cy, Math.max(1, radiusNorm * maxRadius), 0, Math.PI * 2);
              ctx.clip();
            }
            drawCoverFocal(ctx, inFirst.frame, w, h, inScale, inFocal[0], inFocal[1]);
            ctx.restore();
          }
        }
      }

      if (washRef.current) {
        const activeIdx = inTransition && f >= 132 ? state.nextIndex : state.currentIndex;
        const accent = INDUSTRIES_DATA[activeIdx]?.accentColor ?? '#BFDFFF';
        washRef.current.style.background = `radial-gradient(circle at 74% 48%, ${accent}38 0%, transparent 62%)`;
      }
    };

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const loader = new FrameSequenceLoader((decodedGlobalIndex) => {
        const st = lastRenderRef.current.state;
        if (!st) return;
        const isCurrent = decodedGlobalIndex === st.globalFrameIndex;
        const isIncomingFirst =
          st.inTransition && decodedGlobalIndex === st.nextIndustryFirstGlobalIndex;
        const outInd = INDUSTRIES_DATA[st.currentIndex];
        const inSameIndustry =
          decodedGlobalIndex >= outInd.globalFrameOffset &&
          decodedGlobalIndex < outInd.globalFrameOffset + outInd.frameCount;

        if (isCurrent || isIncomingFirst || inSameIndustry) {
          paintCanvas(st, lastRenderRef.current.reducedMotion);
        }
      });

      loaderRef.current = loader;
      // Only load Frame 1 poster initially (no bulk 870-frame preloading on hero load)
      loader.preloadPoster(0);

      const resize = () => {
        const isMobile =
          window.innerWidth < 768 || window.innerWidth / Math.max(1, window.innerHeight) < 0.8;
        const cssW = canvas.clientWidth || window.innerWidth;
        const cssH = canvas.clientHeight || window.innerHeight;
        const maxDpr = isMobile
          ? INDUSTRIES_CONFIG.canvas.maxDprMobile
          : INDUSTRIES_CONFIG.canvas.maxDprDesktop;
        const maxResScale = INDUSTRIES_CONFIG.canvas.maxResolutionWidth / Math.max(1, cssW);
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr, maxResScale);

        canvas.width = Math.max(1, Math.round(cssW * dpr));
        canvas.height = Math.max(1, Math.round(cssH * dpr));
        lastRenderRef.current.size = { w: cssW, h: cssH, dpr, isMobile };

        if (lastRenderRef.current.state) {
          paintCanvas(lastRenderRef.current.state, lastRenderRef.current.reducedMotion);
        }
      };

      resize();
      window.addEventListener('resize', resize);
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
      ro?.observe(canvas);

      return () => {
        ro?.disconnect();
        window.removeEventListener('resize', resize);
        loader.dispose();
        loaderRef.current = null;
      };
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        prepareEntry() {
          if (lastRenderRef.current.prepared) return;
          lastRenderRef.current.prepared = true;
          const loader = loaderRef.current;
          if (!loader) return;
          const isMobile = lastRenderRef.current.size.isMobile;
          loader.updateWindow(0, 1, [0, 1, 2, 3, 4], isMobile);
        },
        render(state, reducedMotion, direction = 1) {
          lastRenderRef.current.state = state;
          lastRenderRef.current.reducedMotion = reducedMotion;

          if (state.globalFrameIndex > 0) {
            lastRenderRef.current.prepared = true;
          }

          const loader = loaderRef.current;
          if (loader && lastRenderRef.current.prepared) {
            const urgent: number[] = [];
            if (state.nextIndex !== state.currentIndex && state.conceptualFrame >= 75) {
              const nextStart = state.nextIndustryFirstGlobalIndex;
              for (let k = 0; k < 5; k++) urgent.push(nextStart + k);
            }
            loader.updateWindow(
              state.globalFrameIndex,
              direction,
              urgent,
              lastRenderRef.current.size.isMobile
            );
          }

          paintCanvas(state, reducedMotion);
        },
        getLoadedCount() {
          return loaderRef.current?.getCachedCount() ?? 0;
        },
      }),
      []
    );

    return (
      <div className="ind-video-stage">
        <canvas ref={canvasRef} className="ind-bg-canvas" aria-hidden="true" />
        <div className="ind-scrim" aria-hidden="true" />
        <div ref={washRef} className="ind-accent-wash" aria-hidden="true" />
      </div>
    );
  }
);
