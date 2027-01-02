import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  INDUSTRIES_CONFIG,
  INDUSTRIES_DATA,
  type ViewportTier,
  clamp01,
  computeCoverFocalRect,
  easeInCubic,
  easeOutCubic,
  evaluateIndustriesTimeline,
  getMasterProgressForIndustryFrame,
  getScrollLayout,
  getViewportTier,
  smoothstep,
} from './industries.data';
import {
  AdaptiveIndustryFrameCache,
  getDecodedSize,
  type DecodedFrame,
} from './frameCache';
import {
  IndustrialStoryIntro,
  type IntroLayerHandle,
} from './IndustrialStoryIntro';
import {
  ForegroundWipeEngine,
  renderForegroundWipeFallback2D,
} from './ForegroundWipeEngine';
import { IndustryNavigation } from './IndustryNavigation';
import './industries.css';

gsap.registerPlugin(ScrollTrigger);

function getCurrentViewportTier(): ViewportTier {
  return getViewportTier(window.innerWidth, window.innerHeight);
}

function drawCoverFrame(
  ctx: CanvasRenderingContext2D,
  frame: DecodedFrame,
  w: number,
  h: number,
  scale: number,
  focal: [number, number]
) {
  const [sw, sh] = getDecodedSize(frame);
  if (!sw || !sh) return;
  const { dx, dy, dw, dh } = computeCoverFocalRect(sw, sh, w, h, scale, focal[0], focal[1]);
  ctx.drawImage(frame, dx, dy, dw, dh);
}

/**
 * Production homepage Industries experience:
 * - Seamless kinetic typography intro (Scenes 01..04) + measured letter "O" zoom-through (Scene 05)
 * - All 6 scroll-controlled 144-frame industry JPG sequences
 * - All 5 Cinematic Foreground Wipe / Hidden Cut transitions (pure WebGL shader + Canvas2D fallback)
 */
export function IndustriesSection() {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [displayIndex, setDisplayIndex] = useState(0);
  const [navVisible, setNavVisible] = useState(false);
  const [headerLight, setHeaderLight] = useState(true);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const seqCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const seqScrimRef = useRef<HTMLDivElement | null>(null);
  const wipeLayerRef = useRef<HTMLDivElement | null>(null);
  const wipeWebglRef = useRef<HTMLCanvasElement | null>(null);
  const wipeFallbackRef = useRef<HTMLCanvasElement | null>(null);
  const introRef = useRef<IntroLayerHandle | null>(null);

  const indTypoWrapRef = useRef<HTMLDivElement | null>(null);
  const indMetaRef = useRef<HTMLDivElement | null>(null);
  const indLine1Ref = useRef<HTMLSpanElement | null>(null);
  const indLine2Ref = useRef<HTMLSpanElement | null>(null);
  const indDescRef = useRef<HTMLParagraphElement | null>(null);
  const indProdRef = useRef<HTMLParagraphElement | null>(null);

  const cacheRef = useRef<AdaptiveIndustryFrameCache | null>(null);
  const wipeEngineRef = useRef<ForegroundWipeEngine | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  const runtimeRef = useRef({
    approachProgress: 0,
    targetProgress: 0,
    currentProgress: 0,
    lastKey: -1,
    direction: 1 as 1 | -1,
    displayIdx: 0,
    navVisible: false,
    headerLight: true,
    headerVisible: false,
    tier: 'desktop' as ViewportTier,
    isMobile: false,
    width: 0,
    height: 0,
    dpr: 1,
    rafId: 0,
    prepared: false,
    zoomPreloaded: false,
    lastWipeKey: '',
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const ensureWipeEngine = useCallback(() => {
    if (wipeEngineRef.current || webglFailed) return;
    const canvas = wipeWebglRef.current;
    if (!canvas) return;
    try {
      wipeEngineRef.current = new ForegroundWipeEngine(canvas);
    } catch {
      setWebglFailed(true);
    }
  }, [webglFailed]);

  const applyState = useCallback(
    (progress: number) => {
      const rt = runtimeRef.current;
      // Zero forced layout reads (clientWidth/clientHeight cached in ResizeObserver)
      const state = evaluateIndustriesTimeline(progress, rt.tier);
      const cache = cacheRef.current;
      const section = sectionRef.current;

      if (section) {
        section.dataset.inIntro = state.inIntro ? 'true' : 'false';
        section.dataset.introProgress = state.introProgress.toFixed(4);
        section.dataset.inOZoom = state.inOZoom ? 'true' : 'false';
        section.dataset.oZoomProgress = state.oZoomProgress.toFixed(4);
        section.dataset.oZoomVh = String(getScrollLayout(rt.tier).oZoomVh);
        section.dataset.industryIndex = String(state.displayIndex);
        section.dataset.frameNumber = state.frameNumber.toFixed(1);
        section.dataset.showWipe = state.showWipe ? 'true' : 'false';
        section.dataset.wipeProgress = state.wipeProgress.toFixed(3);
      }

      const key = state.currentIndex * 1000 + state.actualFrameIndex;
      if (key !== rt.lastKey) {
        rt.direction = key >= rt.lastKey ? 1 : -1;
        rt.lastKey = key;
      }

      if (state.displayIndex !== rt.displayIdx) {
        rt.displayIdx = state.displayIndex;
        setDisplayIndex(state.displayIndex);
      }

      const wantNav = !state.inIntro && !state.showWipe;
      if (wantNav !== rt.navVisible) {
        rt.navVisible = wantNav;
        setNavVisible(wantNav);
      }

      if (!rt.headerLight) {
        rt.headerLight = true;
        setHeaderLight(true);
      }

      const wantHeaderVisible = progress > 0.0005 || (triggerRef.current?.isActive ?? false);
      if (wantHeaderVisible !== rt.headerVisible) {
        rt.headerVisible = wantHeaderVisible;
        setHeaderVisible(wantHeaderVisible);
      }

      // Bounded frame loading for JPG sequences (Scene 03 manages its own live MP4 pool)
      if (cache && rt.prepared) {
        if (state.inIntro) {
          if (state.inOZoom || state.introProgress >= 0.72) {
            if (!rt.zoomPreloaded) {
              rt.zoomPreloaded = true;
              cache.scheduleZoomPreload(rt.isMobile);
            }
            if (state.inOZoom && state.oZoomProgress >= 0.5) {
              ensureWipeEngine();
            }
          }
        } else {
          const hasWipe = state.currentIndex < INDUSTRIES_DATA.length - 1;
          const preloadNext = hasWipe && state.frameNumber >= 68;
          const isArrival = hasWipe && state.frameNumber >= INDUSTRIES_CONFIG.frames.wipeEnd + 0.1;

          if (isArrival) {
            const nextSpec = INDUSTRIES_DATA[state.nextIndex];
            const offset = Math.min(
              nextSpec.frameCount - 1,
              Math.max(0, Math.round(state.frameNumber - INDUSTRIES_CONFIG.frames.wipeEnd))
            );
            cache.scheduleSequenceWindow(state.nextIndex, offset, rt.direction, false, rt.isMobile);
          } else {
            cache.scheduleSequenceWindow(
              state.currentIndex,
              state.actualFrameIndex,
              rt.direction,
              preloadNext,
              rt.isMobile
            );
          }

          if (hasWipe && state.frameNumber >= 30) {
            ensureWipeEngine();
          }
        }
      }

      // ── Kinetic Typography Intro (Scenes 01..03) + Dedicated Vector O Zoom (Scenes 04..05)
      const zoomState = introRef.current?.update(
        rt.approachProgress,
        state.inIntro,
        state.introProgress,
        state.inOZoom,
        state.oZoomProgress,
        rt.width,
        rt.height
      ) ?? {
        active: false,
        zoomProgress: 0,
        backdropOpacity: 0,
        backdropScale: 1,
      };

      // ── Shared Background Sequence Canvas (SVG O cutout masks outside the O cleanly!)
      const seqCanvas = seqCanvasRef.current;
      const seqCtx = seqCanvas?.getContext('2d', { alpha: false });
      if (seqCanvas && seqCtx && rt.width > 0 && rt.height > 0) {
        seqCtx.setTransform(rt.dpr, 0, 0, rt.dpr, 0, 0);
        seqCtx.imageSmoothingEnabled = true;
        seqCtx.imageSmoothingQuality = 'high';

        if (state.inIntro) {
          if (zoomState.active && cache) {
            seqCanvas.style.visibility = 'visible';
            seqCanvas.style.opacity = '1';
            seqCanvas.style.clipPath = 'none';
            const pharma0 = cache.getBestFrame(0, 0);
            if (pharma0) {
              const focal = rt.isMobile
                ? INDUSTRIES_DATA[0].mobilePosition
                : INDUSTRIES_DATA[0].desktopPosition;
              drawCoverFrame(seqCtx, pharma0, rt.width, rt.height, zoomState.backdropScale, focal);
            } else {
              seqCtx.fillStyle = '#071321';
              seqCtx.fillRect(0, 0, rt.width, rt.height);
            }
          } else {
            seqCanvas.style.visibility = 'hidden';
            seqCanvas.style.opacity = '0';
          }
        } else {
          seqCanvas.style.visibility = 'visible';
          seqCanvas.style.opacity = '1';
          seqCanvas.style.clipPath = 'none';

          const hasWipe = state.currentIndex < INDUSTRIES_DATA.length - 1;
          const isArrival = hasWipe && state.frameNumber >= INDUSTRIES_CONFIG.frames.wipeEnd + 0.1;
          const drawIdx = isArrival ? state.nextIndex : state.currentIndex;
          const spec = INDUSTRIES_DATA[drawIdx];
          const focal = rt.isMobile ? spec.mobilePosition : spec.desktopPosition;

          let drawFrameIdx = state.actualFrameIndex;
          if (isArrival) {
            drawFrameIdx = Math.min(
              spec.frameCount - 1,
              Math.max(0, Math.round(state.frameNumber - INDUSTRIES_CONFIG.frames.wipeEnd))
            );
          }

          const frame = cache?.getBestFrame(drawIdx, drawFrameIdx) ?? null;
          if (frame) {
            drawCoverFrame(seqCtx, frame, rt.width, rt.height, 1.0, focal);
          } else {
            seqCtx.fillStyle = '#071321';
            seqCtx.fillRect(0, 0, rt.width, rt.height);
          }
        }
      }

      // ── Directional Contrast Scrim (ramps in right as O clears corners, retracts during wipes)
      if (seqScrimRef.current) {
        let scrimOp = 0;
        if (state.inIntro) {
          if (state.inOZoom && state.oZoomProgress >= 0.9) {
            scrimOp = smoothstep((state.oZoomProgress - 0.9) / 0.1) * 0.65;
          }
        } else {
          const hasWipe = state.currentIndex < INDUSTRIES_DATA.length - 1;
          if (hasWipe) {
            const fadeOut =
              state.frameNumber >= 88 ? 1 - smoothstep((state.frameNumber - 88) / 12) : 1;
            const arriveIn =
              state.frameNumber >= INDUSTRIES_CONFIG.frames.wipeEnd + 0.1
                ? smoothstep((state.frameNumber - INDUSTRIES_CONFIG.frames.wipeEnd) / 5.5)
                : 0;
            scrimOp = state.currentIndex === 0 && state.frameNumber <= 4
              ? 0.65 + 0.35 * smoothstep((state.frameNumber - 1) / 3)
              : Math.max(fadeOut, arriveIn);
          } else {
            scrimOp = 1;
          }
        }
        seqScrimRef.current.style.opacity = String(scrimOp);
      }

      // ── Cinematic Foreground Wipe / Hidden Cut (pure WebGL shader + Canvas2D fallback)
      if (wipeLayerRef.current) {
        if (state.showWipe) {
          wipeLayerRef.current.style.display = 'block';
          const outSpec = INDUSTRIES_DATA[state.currentIndex];
          const inSpec = INDUSTRIES_DATA[state.nextIndex];
          const outFrame = cache?.getBestFrame(state.currentIndex, state.actualFrameIndex) ?? null;
          const inFrame = cache?.getBestFrame(state.nextIndex, 0) ?? null;

          const wipeParams = {
            wipeProgress: state.wipeProgress,
            wipeIndex: state.wipeIndex,
            width: rt.width,
            height: rt.height,
            isMobile: rt.isMobile,
            outgoingFrame: outFrame,
            outgoingFocal: rt.isMobile ? outSpec.mobilePosition : outSpec.desktopPosition,
            incomingFrame: inFrame,
            incomingFocal: rt.isMobile ? inSpec.mobilePosition : inSpec.desktopPosition,
          };

          const wipeKey = `${state.wipeIndex}:${state.wipeProgress.toFixed(4)}:${state.actualFrameIndex}:${rt.width}x${rt.height}:${outFrame ? 1 : 0}${inFrame ? 1 : 0}`;
          if (wipeKey !== rt.lastWipeKey) {
            rt.lastWipeKey = wipeKey;
            if (wipeEngineRef.current && !webglFailed) {
              wipeEngineRef.current.render(wipeParams);
            } else if (wipeFallbackRef.current) {
              const fctx = wipeFallbackRef.current.getContext('2d');
              if (fctx) {
                fctx.setTransform(rt.dpr, 0, 0, rt.dpr, 0, 0);
                fctx.clearRect(0, 0, rt.width, rt.height);
                renderForegroundWipeFallback2D(fctx, wipeParams);
              }
            }
          }
        } else {
          wipeLayerRef.current.style.display = 'none';
          rt.lastWipeKey = '';
        }
      }

      // ── Synchronized Left Editorial Typography
      const typoWrap = indTypoWrapRef.current;
      const meta = indMetaRef.current;
      const l1 = indLine1Ref.current;
      const l2 = indLine2Ref.current;
      const desc = indDescRef.current;
      const prod = indProdRef.current;

      if (typoWrap && meta && l1 && l2 && desc && prod) {
        const promptPharmaInO = state.inIntro && state.inOZoom && state.oZoomProgress >= 0.9;
        if (state.inIntro && !promptPharmaInO) {
          typoWrap.style.display = 'none';
        } else {
          const f = state.frameNumber;
          const idx = state.inIntro ? 0 : state.currentIndex;
          const hasWipe = idx < INDUSTRIES_DATA.length - 1;

          if (!state.inIntro && hasWipe && f > 100.4 && f < INDUSTRIES_CONFIG.frames.wipeEnd + 0.1) {
            typoWrap.style.display = 'none';
          } else {
            typoWrap.style.display = 'block';

            if (!state.inIntro && hasWipe && f >= 86 && f <= 100.4) {
              const outP = clamp01((f - 86) / 14);
              const outProd = 1 - easeInCubic(outP / 0.5);
              const outDesc = 1 - easeInCubic((outP - 0.08) / 0.52);
              const outL2 = 1 - easeInCubic((outP - 0.2) / 0.62);
              const outL1 = 1 - easeInCubic((outP - 0.28) / 0.62);
              const outMeta = 1 - easeInCubic((outP - 0.42) / 0.58);

              prod.style.opacity = String(outProd);
              prod.style.transform = `translate3d(0, ${(-(1 - outProd) * 14).toFixed(2)}px, 0)`;
              desc.style.opacity = String(outDesc);
              desc.style.transform = `translate3d(0, ${(-(1 - outDesc) * 16).toFixed(2)}px, 0)`;
              l2.style.opacity = String(outL2 > 0.02 ? 1 : 0);
              l2.style.transform = `translate3d(0, ${(-(1 - outL2) * 108).toFixed(2)}%, 0)`;
              l1.style.opacity = String(outL1 > 0.02 ? 1 : 0);
              l1.style.transform = `translate3d(0, ${(-(1 - outL1) * 108).toFixed(2)}%, 0)`;
              meta.style.opacity = String(outMeta);
              meta.style.transform = `translate3d(0, ${(-(1 - outMeta) * 10).toFixed(2)}px, 0)`;
            } else {
              let inP = 1;
              if (promptPharmaInO) {
                inP = clamp01((state.oZoomProgress - 0.9) / 0.1) * 0.52;
              } else if (idx === 0 && f <= 9) {
                inP = 0.52 + clamp01((f - 1) / 7) * 0.48;
              } else if (hasWipe && f >= INDUSTRIES_CONFIG.frames.wipeEnd + 0.1) {
                inP = clamp01((f - INDUSTRIES_CONFIG.frames.wipeEnd) / 6);
              } else if (idx > 0 && f <= 8) {
                inP = 0.65 + clamp01((f - 1) / 7) * 0.35;
              }

              const eMeta = easeOutCubic(clamp01(inP / 0.55));
              const eL1 = easeOutCubic(clamp01((inP - 0.04) / 0.58));
              const eL2 = easeOutCubic(clamp01((inP - 0.1) / 0.6));
              const eDesc = easeOutCubic(clamp01((inP - 0.18) / 0.62));
              const eProd = easeOutCubic(clamp01((inP - 0.25) / 0.62));

              meta.style.opacity = String(eMeta);
              meta.style.transform = `translate3d(0, ${((1 - eMeta) * 14).toFixed(1)}px, 0)`;
              l1.style.opacity = String(eL1);
              l1.style.transform = `translate3d(0, ${((1 - eL1) * 28).toFixed(1)}px, 0)`;
              l2.style.opacity = String(eL2);
              l2.style.transform = `translate3d(0, ${((1 - eL2) * 32).toFixed(1)}px, 0)`;
              desc.style.opacity = String(eDesc);
              desc.style.transform = `translate3d(0, ${((1 - eDesc) * 18).toFixed(1)}px, 0)`;
              prod.style.opacity = String(eProd);
              prod.style.transform = `translate3d(0, ${((1 - eProd) * 14).toFixed(1)}px, 0)`;
            }
          }
        }
      }
    },
    [ensureWipeEngine, webglFailed]
  );

  useEffect(() => {
    if (reducedMotion) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const seqCanvas = seqCanvasRef.current;
    if (!section || !stage || !seqCanvas) return;

    const rt = runtimeRef.current;

    const cache = new AdaptiveIndustryFrameCache(() => {
      applyState(rt.currentProgress);
    });
    cacheRef.current = cache;

    const prepare = () => {
      if (rt.prepared) return;
      rt.prepared = true;
      cache.scheduleZoomPreload(rt.isMobile);
    };

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          prepare();
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '120% 0px' }
    );
    preloadObserver.observe(section);

    let lastResizeW = 0;
    let lastResizeH = 0;
    const resize = (forceRefresh = true) => {
      const tier = getCurrentViewportTier();
      const mobile = tier === 'mobile';
      const w = stage.clientWidth || window.innerWidth;
      const h = stage.clientHeight || window.innerHeight;
      // Ignore tiny mobile browser address-bar height-only jitter to avoid ScrollTrigger thrash
      if (!forceRefresh && w === lastResizeW && Math.abs(h - lastResizeH) < 120) {
        return;
      }
      lastResizeW = w;
      lastResizeH = h;
      const maxDpr = mobile
        ? INDUSTRIES_CONFIG.canvas.maxDprMobile
        : INDUSTRIES_CONFIG.canvas.maxDprDesktop;
      const maxW = mobile
        ? INDUSTRIES_CONFIG.canvas.maxWidthMobile
        : INDUSTRIES_CONFIG.canvas.maxWidthDesktop;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr, maxW / Math.max(1, w));

      rt.tier = tier;
      rt.isMobile = mobile;
      rt.width = w;
      rt.height = h;
      rt.dpr = dpr;
      seqCanvas.width = Math.max(1, Math.round(w * dpr));
      seqCanvas.height = Math.max(1, Math.round(h * dpr));
      if (wipeFallbackRef.current) {
        wipeFallbackRef.current.width = Math.max(1, Math.round(w * dpr));
        wipeFallbackRef.current.height = Math.max(1, Math.round(h * dpr));
      }
      wipeEngineRef.current?.resize(w, h, mobile);
      introRef.current?.remeasureO();
      ScrollTrigger.refresh();
      rt.lastWipeKey = '';
      applyState(rt.currentProgress);
    };

    // Single coalesced rAF per display frame — no stacked second lerp behind Lenis
    const scheduleRender = () => {
      if (rt.rafId) return;
      rt.rafId = requestAnimationFrame(() => {
        rt.rafId = 0;
        rt.currentProgress = rt.targetProgress;
        applyState(rt.currentProgress);
      });
    };

    resize(true);

    const ctx = gsap.context(() => {
      // Pre-pin approach progress (top bottom -> top top) so "It begins / with steel." rises immediately under departing logo
      ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        end: 'top top',
        scrub: true,
        onUpdate: (self) => {
          rt.approachProgress = self.progress;
          if (self.progress > 0.1) prepare();
          scheduleRender();
        },
        onLeave: () => {
          rt.approachProgress = 1;
          scheduleRender();
        },
        onLeaveBack: () => {
          rt.approachProgress = 0;
          scheduleRender();
        },
      });

      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => {
          const layout = getScrollLayout(getCurrentViewportTier());
          return `+=${Math.round(window.innerHeight * (layout.totalVh / 100))}`;
        },
        pin: stage,
        pinSpacing: true,
        anticipatePin: 1,
        scrub: true,
        onEnter: () => {
          rt.approachProgress = 1;
          prepare();
        },
        onEnterBack: () => prepare(),
        onUpdate: (self) => {
          if (self.progress > 0) {
            rt.approachProgress = 1;
            prepare();
          }
          rt.targetProgress = self.progress;
          scheduleRender();
        },
        onLeave: () => {
          introRef.current?.pauseAllVideos();
          if (rt.headerVisible) {
            rt.headerVisible = false;
            setHeaderVisible(false);
          }
        },
        onLeaveBack: () => {
          introRef.current?.pauseAllVideos();
          if (rt.headerVisible) {
            rt.headerVisible = false;
            setHeaderVisible(false);
          }
        },
      });
      triggerRef.current = st;

      if (st.progress > 0) {
        prepare();
        rt.approachProgress = 1;
        rt.targetProgress = st.progress;
        rt.currentProgress = st.progress;
      }
      applyState(rt.currentProgress);
    }, section);

    const onWinResize = () => resize(false);
    window.addEventListener('resize', onWinResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize(false)) : null;
    ro?.observe(stage);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
        introRef.current?.remeasureO();
      });
    }

    return () => {
      preloadObserver.disconnect();
      ro?.disconnect();
      window.removeEventListener('resize', onWinResize);
      cancelAnimationFrame(rt.rafId);
      rt.rafId = 0;
      ctx.revert();
      triggerRef.current = null;
      wipeEngineRef.current?.dispose();
      wipeEngineRef.current = null;
      cache.dispose();
      cacheRef.current = null;
    };
  }, [reducedMotion, applyState]);

  useEffect(() => {
    if (!reducedMotion) {
      applyState(runtimeRef.current.currentProgress);
    }
  }, [displayIndex, reducedMotion, applyState]);

  const jumpToIndustry = (idx: number) => {
    const st = triggerRef.current;
    if (!st) return;
    const p = getMasterProgressForIndustryFrame(
      idx,
      INDUSTRIES_CONFIG.navJumpFrame,
      runtimeRef.current.tier
    );
    const y = st.start + (st.end - st.start) * p;
    runtimeRef.current.prepared = true;
    runtimeRef.current.approachProgress = 1;
    runtimeRef.current.targetProgress = p;
    runtimeRef.current.currentProgress = p;
    applyState(p);
    window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
  };

  if (reducedMotion) {
    return (
      <section
        id="industries-we-serve"
        className="ind-reduced"
        aria-label="Industries We Serve"
        data-testid="industries-section"
      >
        <div className="ind-reduced-intro">
          <h2>It begins with steel.</h2>
          <p>But it goes much further. Six industries. One standard of precision.</p>
        </div>

        <div className="ind-reduced-grid">
          {INDUSTRIES_DATA.map((ind) => (
            <article key={ind.id} className="ind-reduced-card">
              <img src={ind.frames[0]} alt={`${ind.lines[0]} ${ind.lines[1]}`} />
              <small>{ind.number}</small>
              <h3>
                {ind.lines[0]} {ind.lines[1]}
              </h3>
              <p>{ind.description}</p>
              <span className="ind-reduced-products">{ind.products}</span>
            </article>
          ))}
        </div>
      </section>
    );
  }

  const activeIndustry = INDUSTRIES_DATA[displayIndex] ?? INDUSTRIES_DATA[0];

  return (
    <section
      ref={sectionRef}
      id="industries-we-serve"
      className="ind-section"
      aria-label="Industries We Serve"
      data-testid="industries-section"
    >
      <div ref={stageRef} className="ind-stage">
        {/* Layer 1: Shared live full-viewport industry sequence canvas */}
        <canvas
          ref={seqCanvasRef}
          className="ind-bg-canvas"
          style={{ visibility: 'hidden', opacity: 0 }}
          aria-hidden="true"
        />

        {/* Layer 2: Directional editorial contrast scrim */}
        <div ref={seqScrimRef} className="ind-scrim" aria-hidden="true" />

        {/* Layer 3: Kinetic typography introduction (Scenes 01..05) */}
        <IndustrialStoryIntro ref={introRef} />

        {/* Layer 4: Cinematic Foreground Wipe / Hidden Cut */}
        <div
          ref={wipeLayerRef}
          className="ind-wipe-layer"
          style={{ display: 'none' }}
          aria-hidden="true"
        >
          {webglFailed ? (
            <canvas ref={wipeFallbackRef} className="ind-wipe-canvas" />
          ) : (
            <canvas ref={wipeWebglRef} className="ind-wipe-canvas" />
          )}
        </div>

        {/* Layer 5: Synchronized left editorial industry typography */}
        <div
          ref={indTypoWrapRef}
          className="ind-typography"
          style={{
            '--ind-accent': activeIndustry.accentColor,
            display: 'none',
          } as React.CSSProperties}
        >
          <div ref={indMetaRef} className="ind-meta-row">
            <span className="ind-eyebrow">
              <span className="ind-eyebrow-line" aria-hidden="true" />
              INDUSTRIES WE SERVE
            </span>
            <span className="ind-chapter-num" aria-label={`Chapter ${activeIndustry.number}`}>
              {activeIndustry.number}
            </span>
          </div>

          <h2 className={`ind-heading ind-heading--${activeIndustry.titleSizeClass}`}>
            <span className="ind-line-mask">
              <span ref={indLine1Ref} className="ind-line-inner">
                {activeIndustry.lines[0]}
              </span>
            </span>
            <span className="ind-line-mask">
              <span ref={indLine2Ref} className="ind-line-inner">
                {activeIndustry.lines[1]}
              </span>
            </span>
          </h2>

          <p ref={indDescRef} className="ind-description">
            {activeIndustry.description}
          </p>
          <p ref={indProdRef} className="ind-products">
            {activeIndustry.products}
          </p>
        </div>

        {/* Layer 6: Minimal chapter navigation rail */}
        <div className={`ind-nav-shell ${navVisible ? 'ind-nav-shell--visible' : ''}`}>
          <IndustryNavigation activeIndex={displayIndex} onSelectIndustry={jumpToIndustry} />
        </div>

        {/* Layer 7: Minimal global header matching Lotus identity */}
        <header
          className={`ind-global-header ${headerLight ? 'ind-global-header--light' : ''} ${
            headerVisible ? 'ind-global-header--visible' : ''
          }`}
        >
          <button
            type="button"
            className="ind-global-brand"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Lotus Tubes — Return to top"
          >
            <img src="/assets/v3/flower.webp" alt="" />
            LOTUS TUBES
          </button>

          <button
            type="button"
            className="ind-global-top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            Back to top ↑
          </button>
        </header>
      </div>
    </section>
  );
}
