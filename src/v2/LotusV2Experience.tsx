import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MEDIA_ASSETS } from '../config/media';
import {
  LOTUS_PETALS,
  LOTUS_VIEWBOX_WIDTH,
  LOTUS_VISUAL_CENTER_X,
  getPetalsInPaintOrder,
} from '../lib/lotusLogoGeometry';
import { LotusV2Header } from './LotusV2Header';

gsap.registerPlugin(ScrollTrigger);

const TOTAL_PROGRESS_BARS = 11;
// Safe center inside petal-3 so full-viewport zoom leaves zero white gaps at corners
const MASK_ORIGIN_X = LOTUS_VISUAL_CENTER_X;
const MASK_ORIGIN_Y = 278;

function getFlowerWidth(vw: number, vh: number) {
  const byWidth = vw < 768 ? vw * 0.9 : vw * 0.7;
  const byHeight = vh * 0.58 * (LOTUS_VIEWBOX_WIDTH / 478);
  return Math.min(1040, byWidth, byHeight);
}

function getCoverZoom(vw: number, vh: number, baseScale: number) {
  const halfW = 62 * baseScale;
  const halfH = 54 * baseScale;
  return Math.ceil(Math.max(vw / 2 / halfW, vh / 2 / halfH) * 1.18);
}

/**
 * Lotus Tubes V2 Motion Test:
 * Single 320vh pinned ScrollTrigger sequence:
 * 0-18% Entrance -> 18-40% CONTROL -> 40-49% Diagonal Swipe ->
 * 49-69% CONNECT -> 69-87% Convergence -> 87-100% Industries release.
 */
export function LotusV2Experience() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const paintOrderPetals = useMemo(() => getPetalsInPaintOrder(), []);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [surfaceMode, setSurfaceMode] = useState<'light' | 'dark'>('light');
  const [videosPaused, setVideosPaused] = useState(false);
  const [activeBar, setActiveBar] = useState<0 | 1 | null>(null);
  const [viewport, setViewport] = useState(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 1440,
    vh: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const outerRef = useRef<HTMLDivElement | null>(null);
  const pinnedRef = useRef<HTMLDivElement | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const cat01VideoRef = useRef<HTMLVideoElement | null>(null);
  const cat02VideoRef = useRef<HTMLVideoElement | null>(null);
  const cat02LayerRef = useRef<HTMLDivElement | null>(null);

  const whiteCanvasRef = useRef<HTMLDivElement | null>(null);
  const cat01MaskZoomRef = useRef<SVGGElement | null>(null);
  const cat02MaskZoomRef = useRef<SVGGElement | null>(null);
  const pinkRimGroupRef = useRef<SVGGElement | null>(null);
  const brandPetalOverlayRef = useRef<SVGGElement | null>(null);

  const scrollCueRef = useRef<HTMLDivElement | null>(null);
  const chapter1CopyRef = useRef<HTMLDivElement | null>(null);
  const chapter2CopyRef = useRef<HTMLDivElement | null>(null);
  const progressBarsRef = useRef<HTMLDivElement | null>(null);
  const convergenceLabelRef = useRef<HTMLDivElement | null>(null);
  const industriesLeftRef = useRef<HTMLDivElement | null>(null);
  const finalLockupWrapRef = useRef<HTMLDivElement | null>(null);
  const finalLockupAnchorRef = useRef<HTMLDivElement | null>(null);

  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const surfaceRef = useRef<'light' | 'dark'>('light');
  const videosPausedRef = useRef(false);
  const stageInViewRef = useRef(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const el = pinnedRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setViewport({ vw: r.width, vh: r.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pause offscreen videos when scrolled past pinned stage or toggled manually
  const syncVideoPlayback = (forcePause?: boolean) => {
    const paused = forcePause ?? (videosPausedRef.current || !stageInViewRef.current);
    [cat01VideoRef.current, cat02VideoRef.current].forEach((v) => {
      if (!v) return;
      if (paused) {
        if (!v.paused) v.pause();
      } else if (v.paused) {
        v.play().catch(() => {});
      }
    });
  };

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        stageInViewRef.current = entry.isIntersecting;
        syncVideoPlayback();
      },
      { threshold: 0.02 }
    );
    io.observe(outer);
    return () => io.disconnect();
  }, []);

  const handleToggleVideos = () => {
    const next = !videosPausedRef.current;
    videosPausedRef.current = next;
    setVideosPaused(next);
    syncVideoPlayback(next);
  };

  const handleJumpToTarget = (target: 'entrance' | 'valves' | 'fittings' | 'industries') => {
    const st = scrollTriggerRef.current;
    if (!st) {
      if (target === 'industries') {
        document.getElementById('v2-industries')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    const pctMap = {
      entrance: 0,
      valves: 0.29,
      fittings: 0.59,
      industries: 0.99,
    } as const;
    const top = st.start + (st.end - st.start) * pctMap[target];
    window.scrollTo({ top, behavior: 'smooth' });
  };

  useLayoutEffect(() => {
    if (prefersReducedMotion) {
      setSurfaceMode('light');
      return;
    }

    const outer = outerRef.current;
    const pinned = pinnedRef.current;
    const cat02Layer = cat02LayerRef.current;
    const cat01MaskZoom = cat01MaskZoomRef.current;
    const cat02MaskZoom = cat02MaskZoomRef.current;
    const pinkRim = pinkRimGroupRef.current;
    const brandOverlay = brandPetalOverlayRef.current;
    const scrollCue = scrollCueRef.current;
    const ch1 = chapter1CopyRef.current;
    const ch2 = chapter2CopyRef.current;
    const bars = progressBarsRef.current;
    const convLabel = convergenceLabelRef.current;
    const indLeft = industriesLeftRef.current;
    const lockupWrap = finalLockupWrapRef.current;
    const lockupAnchor = finalLockupAnchorRef.current;

    if (
      !outer ||
      !pinned ||
      !cat02Layer ||
      !cat01MaskZoom ||
      !cat02MaskZoom ||
      !pinkRim ||
      !brandOverlay ||
      !scrollCue ||
      !ch1 ||
      !ch2 ||
      !bars ||
      !convLabel ||
      !indLeft ||
      !lockupWrap ||
      !lockupAnchor
    ) {
      return;
    }

    const ch1Lines = ch1.querySelectorAll('[data-v2-line]');
    const ch2Lines = ch2.querySelectorAll('[data-v2-line]');

    const applyMaskTransforms = (
      zoom: number,
      shiftX = 0,
      shiftY = 0,
      scaleFactor = 1
    ) => {
      const { vw, vh } = viewportRef.current;
      const baseScale = (getFlowerWidth(vw, vh) / LOTUS_VIEWBOX_WIDTH) * scaleFactor;
      const totalScale = baseScale * zoom;
      const cx = vw / 2 + shiftX;
      const cy = vh * 0.49 + shiftY;
      const t = `translate(${cx}, ${cy}) scale(${totalScale}) translate(${-MASK_ORIGIN_X}, ${-MASK_ORIGIN_Y})`;
      cat01MaskZoom.setAttribute('transform', t);
      cat02MaskZoom.setAttribute('transform', t);
      pinkRim.setAttribute('transform', t);
      brandOverlay.setAttribute('transform', t);
    };

    const getIndustriesDelta = () => {
      const { vw, vh } = viewportRef.current;
      const currentFlowerW = getFlowerWidth(vw, vh);
      const lockRect = lockupAnchor.getBoundingClientRect();
      // Align living flower (1057x478 with origin at y=278) precisely onto final-logo.webp's top flower
      const targetFlowerW = Math.max(115, lockRect.width * 0.49);
      const targetCenterX = lockRect.left + lockRect.width * 0.5;
      const targetCenterY = lockRect.top + lockRect.height * 0.245;
      return {
        shiftX: targetCenterX - vw / 2,
        shiftY: targetCenterY - vh * 0.49,
        scaleFactor: targetFlowerW / currentFlowerW,
      };
    };

    const ctx = gsap.context(() => {
      const { vw, vh } = viewportRef.current;
      const baseScale = getFlowerWidth(vw, vh) / LOTUS_VIEWBOX_WIDTH;
      const coverZoom = getCoverZoom(vw, vh, baseScale);

      const flowerProxy = { zoom: 1, shiftX: 0, shiftY: 0, scaleFactor: 1 };
      const wipeProxy = { p: 0 };

      const updateWipe = (progress: number) => {
        // Diagonal edge sweeps smoothly right-to-left (or left-to-right) uncovering Category 2
        // At 0: offscreen right; at 1: full viewport covered cleanly
        const leftEdge = 112 - progress * 112;
        const slant = 12;
        const poly =
          progress <= 0.001
            ? 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)'
            : progress >= 0.999
              ? 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'
              : `polygon(${Math.max(0, leftEdge)}% 0%, 100% 0%, 100% 100%, ${Math.max(0, leftEdge - slant)}% 100%)`;
        cat02Layer.style.clipPath = poly;
      };

      // Initial resting state at 0%
      applyMaskTransforms(1, 0, 0, 1);
      updateWipe(0);
      gsap.set(cat02Layer, { opacity: 0 });
      gsap.set(pinkRim, { opacity: 1 });
      gsap.set(brandOverlay, { opacity: 0 });
      gsap.set(scrollCue, { opacity: 1, y: 0 });
      gsap.set(ch1Lines, { yPercent: 108, opacity: 0 });
      gsap.set(ch2Lines, { yPercent: 108, opacity: 0 });
      gsap.set(bars, { opacity: 0 });
      gsap.set(convLabel, { opacity: 0, y: 12 });
      gsap.set(indLeft, { opacity: 0, y: 28 });
      gsap.set(lockupWrap, { opacity: 0 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: outer,
          start: 'top top',
          end: () => `+=${Math.round(viewportRef.current.vh * 2.2)}`,
          pin: pinned,
          scrub: 0.55,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            const nextSurface: 'light' | 'dark' = p >= 0.14 && p <= 0.74 ? 'dark' : 'light';
            if (surfaceRef.current !== nextSurface) {
              surfaceRef.current = nextSurface;
              setSurfaceMode(nextSurface);
            }
            if (p >= 0.18 && p < 0.45) {
              setActiveBar((prev) => (prev === 0 ? prev : 0));
            } else if (p >= 0.45 && p <= 0.69) {
              setActiveBar((prev) => (prev === 1 ? prev : 1));
            } else {
              setActiveBar((prev) => (prev === null ? prev : null));
            }
          },
        },
      });

      scrollTriggerRef.current = tl.scrollTrigger ?? null;

      // 0% -> 18%: Entrance Lotus Mask opens around center petal to full-bleed Cat 01
      tl.to(scrollCue, { opacity: 0, y: 12, duration: 0.06, ease: 'power1.in' }, 0.0)
        .to(pinkRim, { opacity: 0, duration: 0.05, ease: 'power1.in' }, 0.02)
        .to(
          flowerProxy,
          {
            zoom: coverZoom,
            duration: 0.18,
            ease: 'power3.in',
            onUpdate: () => applyMaskTransforms(flowerProxy.zoom, 0, 0, 1),
          },
          0.0
        )

        // 18% -> 40%: CONTROL (01 / 11 SANITARY VALVES)
        .to(bars, { opacity: 1, duration: 0.05, ease: 'power1.out' }, 0.18)
        .to(
          ch1Lines,
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.08,
            stagger: 0.012,
            ease: 'power3.out',
          },
          0.18
        )

        // 40% -> 49%: Retract CONTROL + Diagonal sweep uncovering Category 2 + CONNECT
        .to(
          ch1Lines,
          {
            yPercent: -108,
            opacity: 0,
            duration: 0.04,
            stagger: 0.006,
            ease: 'power2.in',
          },
          0.38
        )
        .set(cat02Layer, { opacity: 1 }, 0.40)
        .to(
          wipeProxy,
          {
            p: 1,
            duration: 0.08,
            ease: 'power2.inOut',
            onUpdate: () => updateWipe(wipeProxy.p),
          },
          0.41
        )
        .to(
          ch2Lines,
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.07,
            stagger: 0.012,
            ease: 'power3.out',
          },
          0.45
        )

        // 69% -> 87%: Reverse mask into white with Cat 1 outer/inner petals + Cat 2 center petal
        .to(
          ch2Lines,
          {
            yPercent: -108,
            opacity: 0,
            duration: 0.05,
            stagger: 0.008,
            ease: 'power2.in',
          },
          0.66
        )
        .to(bars, { opacity: 0, duration: 0.04, ease: 'power1.in' }, 0.67)
        .to(
          flowerProxy,
          {
            zoom: 1,
            duration: 0.18,
            ease: 'power3.out',
            onUpdate: () => applyMaskTransforms(flowerProxy.zoom, 0, 0, 1),
          },
          0.69
        )
        .to(pinkRim, { opacity: 1, duration: 0.05, ease: 'power2.out' }, 0.83)
        .to(convLabel, { opacity: 1, y: 0, duration: 0.05, ease: 'power2.out' }, 0.82)

        // 87% -> 100%: Living flower glides right to align with final lockup & crossfades cleanly
        .to(convLabel, { opacity: 0, y: -10, duration: 0.04, ease: 'power1.in' }, 0.87)
        .to(pinkRim, { opacity: 0, duration: 0.03, ease: 'power1.in' }, 0.87)
        .to(
          flowerProxy,
          {
            shiftX: () => getIndustriesDelta().shiftX,
            shiftY: () => getIndustriesDelta().shiftY,
            scaleFactor: () => getIndustriesDelta().scaleFactor,
            duration: 0.08,
            ease: 'power2.inOut',
            onUpdate: () =>
              applyMaskTransforms(
                1,
                flowerProxy.shiftX,
                flowerProxy.shiftY,
                flowerProxy.scaleFactor
              ),
          },
          0.87
        )
        .to(
          indLeft,
          {
            opacity: 1,
            y: 0,
            duration: 0.08,
            ease: 'power3.out',
          },
          0.89
        )
        // Crossfade living video petals into supplied full lockup without ever showing double flowers
        .to(brandOverlay, { opacity: 1, duration: 0.03, ease: 'power1.inOut' }, 0.93)
        .to(lockupWrap, { opacity: 1, duration: 0.03, ease: 'power1.inOut' }, 0.955)
        .to([brandOverlay, whiteCanvasRef.current], { opacity: 0, duration: 0.025, ease: 'none' }, 0.96);
    }, outer);

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) {
    return (
      <div className="min-h-screen bg-white text-[#101C2C]">
        <LotusV2Header
          surfaceMode="light"
          videosPaused
          onToggleVideos={() => {}}
          onJumpToTarget={handleJumpToTarget}
        />

        <main className="mx-auto max-w-[1360px] px-5 pt-28 pb-20 sm:px-10">
          <section className="grid gap-10 border-b border-[#C5CDD4]/60 pb-16 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#E11F72]">
                01 / 11 · SANITARY VALVES
              </p>
              <h1 className="mt-3 font-['Barlow_Condensed'] text-6xl font-extrabold tracking-tight uppercase sm:text-8xl">
                CONTROL
              </h1>
              <p className="mt-3 text-lg text-[#101C2C]/80">Precision in every turn.</p>
            </div>
            <img
              src={MEDIA_ASSETS.category01Poster}
              alt="Sanitary valves precision machining"
              className="aspect-video w-full rounded-sm object-cover"
            />
          </section>

          <section className="grid gap-10 border-b border-[#C5CDD4]/60 py-16 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#E11F72]">
                02 / 11 · SANITARY FITTINGS
              </p>
              <h2 className="mt-3 font-['Barlow_Condensed'] text-6xl font-extrabold tracking-tight uppercase sm:text-8xl">
                CONNECT
              </h2>
              <p className="mt-3 text-lg text-[#101C2C]/80">Every connection counts.</p>
            </div>
            <img
              src={MEDIA_ASSETS.category02Poster}
              alt="Sanitary fittings stainless steel finish"
              className="aspect-video w-full rounded-sm object-cover"
            />
          </section>

          <section id="v2-industries" className="grid gap-10 pt-16 md:grid-cols-12 md:items-center">
            <div className="md:col-span-5">
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#E11F72]">
                INDUSTRIES
              </p>
              <h2 className="mt-3 font-['Manrope'] text-5xl font-extrabold leading-[0.98] tracking-[-0.03em] text-[#101C2C]">
                Beyond
                <br />
                sanitary<span className="text-[#E11F72]">.</span>
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#465C70]">
                From dairy and pharmaceuticals to data centres and semiconductor facilities.
              </p>
              <a
                href="mailto:sales@lotustubes.com?subject=Industries%20Enquiry%20-%20Lotus%20Tubes"
                className="mt-6 inline-flex items-center gap-2 border-b border-[#101C2C] pb-1 text-sm font-semibold text-[#101C2C]"
              >
                <span>Explore industries</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
            <div className="md:col-span-7">
              <img
                src={MEDIA_ASSETS.v2FinalLogo}
                alt="Lotus Tubes — Stainless Steel Sanitary Tubes & Fittings"
                className="h-auto w-full max-w-[620px]"
              />
            </div>
          </section>
        </main>
      </div>
    );
  }

  const { vw, vh } = viewport;
  const baseScale = getFlowerWidth(vw, vh) / LOTUS_VIEWBOX_WIDTH;
  const initialTransform = `translate(${vw / 2}, ${vh * 0.49}) scale(${baseScale}) translate(${-MASK_ORIGIN_X}, ${-MASK_ORIGIN_Y})`;

  return (
    <div className="relative min-h-screen w-full bg-white text-[#101C2C]">
      <LotusV2Header
        surfaceMode={surfaceMode}
        videosPaused={videosPaused}
        onToggleVideos={handleToggleVideos}
        onJumpToTarget={handleJumpToTarget}
      />

      <div ref={outerRef} className="relative w-full bg-white">
        <div
          ref={pinnedRef}
          data-testid="v2-pinned-stage"
          className="relative h-[100svh] w-full overflow-hidden bg-white"
        >
          {/* SVG Mask Definitions (exact 5-petal geometry) */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute h-0 w-0"
            viewBox={`0 0 ${vw} ${vh}`}
          >
            <defs>
              {/* Mask 1: Outer + inner petals (and all 5 petals when Cat 02 is clipped out) */}
              <mask id={`${uid}-mask-cat01`} maskUnits="userSpaceOnUse" x="0" y="0" width={vw} height={vh}>
                <rect x="0" y="0" width={vw} height={vh} fill="#000000" />
                <g ref={cat01MaskZoomRef} transform={initialTransform}>
                  {paintOrderPetals.map((petal) => (
                    <path key={`m1-${petal.id}`} d={petal.path} fill="#ffffff" />
                  ))}
                </g>
              </mask>

              {/* Mask 2: Center anchor petal (petal-3) for Category 2 convergence */}
              <mask id={`${uid}-mask-cat02`} maskUnits="userSpaceOnUse" x="0" y="0" width={vw} height={vh}>
                <rect x="0" y="0" width={vw} height={vh} fill="#000000" />
                <g ref={cat02MaskZoomRef} transform={initialTransform}>
                  <path d={LOTUS_PETALS[2].path} fill="#ffffff" />
                </g>
              </mask>
            </defs>
          </svg>

          {/* Masked Video Canvas */}
          <div ref={whiteCanvasRef} className="absolute inset-0 bg-white">
            {/* Layer 1: Category 01 Video (spans all 5 petals at entrance & flanks at convergence) */}
            <div
              className="absolute inset-0 z-0"
              style={{ mask: `url(#${uid}-mask-cat01)`, WebkitMask: `url(#${uid}-mask-cat01)` }}
            >
              <img
                src={MEDIA_ASSETS.category01Poster}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <video
                ref={cat01VideoRef}
                src={MEDIA_ASSETS.category01Video}
                poster={MEDIA_ASSETS.category01Poster}
                preload="auto"
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
              {/* Left-side subtle navy contrast scrim for CONTROL copy */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#101C2C]/82 via-[#101C2C]/38 to-transparent"
              />
            </div>

            {/* Layer 2: Category 02 Video (diagonal sweep during 40-49%, center petal during 69-87%) */}
            <div
              ref={cat02LayerRef}
              className="absolute inset-0 z-10"
              style={{ mask: `url(#${uid}-mask-cat02)`, WebkitMask: `url(#${uid}-mask-cat02)` }}
            >
              <img
                src={MEDIA_ASSETS.category02Poster}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <video
                ref={cat02VideoRef}
                src={MEDIA_ASSETS.category02Video}
                poster={MEDIA_ASSETS.category02Poster}
                preload="auto"
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#101C2C]/82 via-[#101C2C]/38 to-transparent"
              />
            </div>

            {/* Crisp pink outer rim & brand transition overlay */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full"
              viewBox={`0 0 ${vw} ${vh}`}
              preserveAspectRatio="none"
            >
              <g ref={pinkRimGroupRef} transform={initialTransform}>
                {paintOrderPetals.map((petal) => (
                  <path
                    key={`rim-${petal.id}`}
                    d={petal.path}
                    fill="none"
                    stroke="#E11F72"
                    strokeWidth="3.5"
                  />
                ))}
              </g>
              <g ref={brandPetalOverlayRef} transform={initialTransform}>
                {paintOrderPetals.map((petal) => (
                  <path key={`brand-${petal.id}`} d={petal.path} fill="#E11F72" />
                ))}
              </g>
            </svg>
          </div>

          {/* 0-18% Bottom Scroll Cue */}
          <div
            ref={scrollCueRef}
            className="pointer-events-none absolute inset-x-0 bottom-7 z-30 flex justify-center"
          >
            <button
              type="button"
              onClick={() => handleJumpToTarget('valves')}
              className="pointer-events-auto cursor-pointer font-['Inter'] text-xs font-medium tracking-[0.32em] uppercase text-[#101C2C]/85 transition-colors hover:text-[#E11F72]"
            >
              SCROLL TO ENTER ↓
            </button>
          </div>

          {/* 18-40% Chapter 01: CONTROL */}
          <div
            ref={chapter1CopyRef}
            className="pointer-events-none absolute inset-0 z-30 mx-auto flex max-w-[1440px] flex-col justify-between px-5 pt-24 pb-8 sm:px-10 sm:pt-28 sm:pb-10"
          >
            <div />
            <div className="pointer-events-auto max-w-[680px]">
              <div className="flex items-center gap-3 overflow-hidden">
                <span data-v2-line className="h-[2px] w-10 bg-[#E11F72]" />
                <span
                  data-v2-line
                  className="font-['Inter'] text-xs font-semibold tracking-[0.22em] uppercase text-white/90 tabular-nums"
                >
                  01 / 11 &nbsp;&nbsp; SANITARY VALVES
                </span>
              </div>

              <h1 className="mt-4 overflow-hidden pb-1">
                <span
                  data-v2-line
                  className="block font-['Barlow_Condensed'] text-[82px] font-extrabold leading-[0.86] tracking-[-0.015em] uppercase text-white sm:text-[148px] lg:text-[190px]"
                >
                  CONTROL
                </span>
              </h1>

              <div className="mt-4 overflow-hidden">
                <p data-v2-line className="font-['Manrope'] text-lg font-medium text-white/90 sm:text-2xl">
                  Precision in every turn.
                </p>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center justify-between">
              <div className="overflow-hidden">
                <button
                  type="button"
                  data-v2-line
                  onClick={() => handleJumpToTarget('fittings')}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-['Inter'] text-sm font-medium text-white/90 transition-colors hover:text-white"
                >
                  <span>Explore valves</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </div>
            </div>
          </div>

          {/* 49-69% Chapter 02: CONNECT */}
          <div
            ref={chapter2CopyRef}
            className="pointer-events-none absolute inset-0 z-30 mx-auto flex max-w-[1440px] flex-col justify-between px-5 pt-24 pb-8 sm:px-10 sm:pt-28 sm:pb-10"
          >
            <div />
            <div className="pointer-events-auto max-w-[680px]">
              <div className="flex items-center gap-3 overflow-hidden">
                <span data-v2-line className="h-[2px] w-10 bg-[#E11F72]" />
                <span
                  data-v2-line
                  className="font-['Inter'] text-xs font-semibold tracking-[0.22em] uppercase text-white/90 tabular-nums"
                >
                  02 / 11 &nbsp;&nbsp; SANITARY FITTINGS
                </span>
              </div>

              <h2 className="mt-4 overflow-hidden pb-1">
                <span
                  data-v2-line
                  className="block font-['Barlow_Condensed'] text-[82px] font-extrabold leading-[0.86] tracking-[-0.015em] uppercase text-white sm:text-[148px] lg:text-[190px]"
                >
                  CONNECT
                </span>
              </h2>

              <div className="mt-4 overflow-hidden">
                <p data-v2-line className="font-['Manrope'] text-lg font-medium text-white/90 sm:text-2xl">
                  Every connection counts.
                </p>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center justify-between">
              <div className="overflow-hidden">
                <button
                  type="button"
                  data-v2-line
                  onClick={() => handleJumpToTarget('industries')}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-['Inter'] text-sm font-medium text-white/90 transition-colors hover:text-white"
                >
                  <span>Explore fittings</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom-right non-interactive 11-segment visual chapter progress */}
          <div
            ref={progressBarsRef}
            aria-hidden="true"
            className="pointer-events-none absolute right-5 bottom-9 z-30 flex items-center gap-1.5 sm:right-10 sm:bottom-11"
          >
            {Array.from({ length: TOTAL_PROGRESS_BARS }).map((_, idx) => {
              const isActive = activeBar === idx;
              const isAvailable = idx < 2;
              return (
                <span
                  key={idx}
                  className={`h-[2px] w-3.5 transition-colors duration-300 sm:w-5 ${
                    isActive
                      ? 'bg-[#E11F72]'
                      : isAvailable
                        ? 'bg-white/60'
                        : 'bg-white/25'
                  }`}
                />
              );
            })}
          </div>

          {/* 69-87% Convergence Label */}
          <div
            ref={convergenceLabelRef}
            className="pointer-events-none absolute inset-x-0 bottom-[11vh] z-30 flex justify-center"
          >
            <p className="font-['Inter'] text-xs font-semibold tracking-[0.34em] uppercase text-[#101C2C] sm:text-sm">
              TWO CHAPTERS <span className="mx-3 text-[#E11F72]">/</span> ONE LOTUS
            </p>
          </div>

          {/* 87-100% Industries Lockup & Transition */}
          <div
            id="v2-industries"
            className="pointer-events-none absolute inset-0 z-30 mx-auto grid max-w-[1440px] items-center gap-8 px-5 pt-20 pb-10 sm:px-10 md:grid-cols-12"
          >
            <div ref={industriesLeftRef} className="pointer-events-auto md:col-span-5">
              <p className="font-['Inter'] text-xs font-bold tracking-[0.2em] uppercase text-[#E11F72]">
                INDUSTRIES
              </p>
              <h2 className="mt-3 font-['Manrope'] text-5xl font-extrabold leading-[0.96] tracking-[-0.03em] text-[#101C2C] sm:text-6xl lg:text-[74px]">
                Beyond
                <br />
                sanitary<span className="text-[#E11F72]">.</span>
              </h2>
              <p className="mt-5 max-w-md font-['Inter'] text-base leading-relaxed text-[#465C70] sm:text-lg">
                From dairy and pharmaceuticals to data centres and semiconductor facilities.
              </p>
              <a
                href="mailto:sales@lotustubes.com?subject=Industries%20Enquiry%20-%20Lotus%20Tubes"
                className="mt-7 inline-flex items-center gap-2 border-b border-[#101C2C] pb-1 font-['Inter'] text-sm font-semibold text-[#101C2C] transition-colors hover:border-[#E11F72] hover:text-[#E11F72]"
              >
                <span>Explore industries</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>

            <div className="pointer-events-auto flex justify-center md:col-span-7 md:justify-end">
              <div ref={finalLockupAnchorRef} className="relative w-full max-w-[660px]">
                <div ref={finalLockupWrapRef}>
                  <img
                    src={MEDIA_ASSETS.v2FinalLogo}
                    alt="Lotus Tubes — Stainless Steel Sanitary Tubes & Fittings"
                    className="block h-auto w-full object-contain"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Normal document flow continuation released at 100% */}
      <section className="border-t border-[#C5CDD4]/50 bg-[#F8FAFC] px-5 py-16 sm:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-['Inter'] text-xs font-semibold tracking-[0.18em] uppercase text-[#E11F72]">
              Section 01 Motion Proof · Two Chapters
            </p>
            <p className="mt-1 font-['Inter'] text-sm text-[#465C70]">
              Direct jump to chapters or contact sales for SS 304 &amp; SS 316L specifications.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleJumpToTarget('valves')}
              className="inline-flex h-10 cursor-pointer items-center rounded border border-[#C5CDD4] bg-white px-4 text-xs font-semibold text-[#101C2C] hover:border-[#101C2C]"
            >
              01 · Sanitary Valves
            </button>
            <button
              type="button"
              onClick={() => handleJumpToTarget('fittings')}
              className="inline-flex h-10 cursor-pointer items-center rounded border border-[#C5CDD4] bg-white px-4 text-xs font-semibold text-[#101C2C] hover:border-[#101C2C]"
            >
              02 · Sanitary Fittings
            </button>
            <a
              href="mailto:sales@lotustubes.com?subject=Product%20Enquiry%20-%20Lotus%20Tubes"
              className="inline-flex h-10 items-center gap-1.5 rounded bg-[#101C2C] px-4 text-xs font-semibold text-white hover:bg-[#E11F72]"
            >
              <span>Enquire</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
