import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MEDIA_ASSETS } from '../config/media';
import { SECTION01_CHAPTERS } from '../config/section01Chapters';
import {
  LOTUS_VIEWBOX_WIDTH,
  LOTUS_VISUAL_CENTER_X,
  getPetalsInPaintOrder,
} from '../lib/lotusLogoGeometry';
import { LotusV2Header } from './LotusV2Header';

gsap.registerPlugin(ScrollTrigger);

const MASK_ORIGIN_X = LOTUS_VISUAL_CENTER_X;
const MASK_ORIGIN_Y = 278;

function getSmallEntranceWidth(vw: number, vh: number) {
  const byW = vw < 768 ? vw * 0.48 : vw * 0.24;
  const byH = vh * 0.24 * (LOTUS_VIEWBOX_WIDTH / 478);
  return Math.min(340, Math.max(170, Math.min(byW, byH)));
}

function getCoverZoom(vw: number, vh: number, baseScale: number) {
  const halfW = 62 * baseScale;
  const halfH = 54 * baseScale;
  return Math.ceil(Math.max(vw / 2 / halfW, vh / 2 / halfH) * 1.18);
}

/**
 * Section 01:
 * 1. Small centered original pink Lotus on white.
 * 2. Scroll enlarges Lotus silhouette to reveal fullscreen manufacturing footage.
 * 3. Smoothly transitions across all 11 categories via a dual-decoder A/B video pool.
 * 4. Starting around Category 05-06, gradually fades in a translucent white veil +
 *    the complete transparent-background original Lotus Tubes logo above moving footage.
 * 5. By Category 11, logo sits prominently centered with introductory copy below it.
 */
export function LotusSection01() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const paintOrderPetals = useMemo(() => getPetalsInPaintOrder(), []);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [surfaceMode, setSurfaceMode] = useState<'light' | 'dark'>('light');
  const [videosPaused, setVideosPaused] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [evenChapterIdx, setEvenChapterIdx] = useState(0);
  const [oddChapterIdx, setOddChapterIdx] = useState(1);
  const [isDarkCopy, setIsDarkCopy] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 1440,
    vh: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const outerRef = useRef<HTMLDivElement | null>(null);
  const pinnedRef = useRef<HTMLDivElement | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const evenVideoRef = useRef<HTMLVideoElement | null>(null);
  const oddVideoRef = useRef<HTMLVideoElement | null>(null);
  const evenLayerRef = useRef<HTMLDivElement | null>(null);
  const oddLayerRef = useRef<HTMLDivElement | null>(null);

  const maskZoomRef = useRef<SVGGElement | null>(null);
  const maskedStageRef = useRef<HTMLDivElement | null>(null);
  const pinkEntranceGroupRef = useRef<SVGGElement | null>(null);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);
  const barsRef = useRef<HTMLDivElement | null>(null);

  const whiteVeilRef = useRef<HTMLDivElement | null>(null);
  const completeLogoWrapRef = useRef<HTMLDivElement | null>(null);
  const finaleCopyRef = useRef<HTMLDivElement | null>(null);
  const chapterCopyRef = useRef<HTMLDivElement | null>(null);

  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const surfaceRef = useRef<'light' | 'dark'>('light');
  const videosPausedRef = useRef(false);
  const activeIdxRef = useRef(0);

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

  // Keep A/B video slots cleanly loaded for active +/- 1 chapters
  useEffect(() => {
    const isEven = activeChapterIdx % 2 === 0;
    if (isEven) {
      setEvenChapterIdx(activeChapterIdx);
      const nextOdd = Math.min(SECTION01_CHAPTERS.length - 1, activeChapterIdx + 1);
      if (nextOdd % 2 === 1) setOddChapterIdx(nextOdd);
      else if (activeChapterIdx > 0) setOddChapterIdx(activeChapterIdx - 1);
    } else {
      setOddChapterIdx(activeChapterIdx);
      const nextEven = Math.min(SECTION01_CHAPTERS.length - 1, activeChapterIdx + 1);
      if (nextEven % 2 === 0) setEvenChapterIdx(nextEven);
      else setEvenChapterIdx(activeChapterIdx - 1);
    }
  }, [activeChapterIdx]);

  // Play both active A/B slots smoothly unless paused
  useEffect(() => {
    if (videosPausedRef.current) return;
    [evenVideoRef.current, oddVideoRef.current].forEach((v) => {
      if (v && v.paused) {
        v.play().catch(() => {});
      }
    });
  }, [evenChapterIdx, oddChapterIdx]);

  const handleToggleVideos = () => {
    const next = !videosPausedRef.current;
    videosPausedRef.current = next;
    setVideosPaused(next);
    [evenVideoRef.current, oddVideoRef.current].forEach((v) => {
      if (!v) return;
      if (next) v.pause();
      else v.play().catch(() => {});
    });
  };

  const handleJumpToTarget = (target: 'entrance' | 'valves' | 'fittings' | 'industries') => {
    const st = scrollTriggerRef.current;
    if (!st) {
      window.scrollTo({ top: target === 'industries' ? document.body.scrollHeight : 0, behavior: 'smooth' });
      return;
    }
    const pctMap = {
      entrance: 0,
      valves: 0.11,
      fittings: 0.18,
      industries: 1.0,
    } as const;
    window.scrollTo({
      top: st.start + (st.end - st.start) * pctMap[target],
      behavior: 'smooth',
    });
  };

  useLayoutEffect(() => {
    if (prefersReducedMotion) {
      setSurfaceMode('light');
      return;
    }

    const outer = outerRef.current;
    const pinned = pinnedRef.current;
    const evenLayer = evenLayerRef.current;
    const oddLayer = oddLayerRef.current;
    const maskZoom = maskZoomRef.current;
    const maskedStage = maskedStageRef.current;
    const pinkEntrance = pinkEntranceGroupRef.current;
    const scrollCue = scrollCueRef.current;
    const bars = barsRef.current;
    const whiteVeil = whiteVeilRef.current;
    const logoWrap = completeLogoWrapRef.current;
    const finaleCopy = finaleCopyRef.current;
    const chapterCopy = chapterCopyRef.current;

    if (
      !outer ||
      !pinned ||
      !evenLayer ||
      !oddLayer ||
      !maskZoom ||
      !maskedStage ||
      !pinkEntrance ||
      !scrollCue ||
      !bars ||
      !whiteVeil ||
      !logoWrap ||
      !finaleCopy ||
      !chapterCopy
    ) {
      return;
    }

    const applyMaskZoom = (zoom: number) => {
      const { vw, vh } = viewportRef.current;
      const baseScale = getSmallEntranceWidth(vw, vh) / LOTUS_VIEWBOX_WIDTH;
      const totalScale = baseScale * zoom;
      const t = `translate(${vw / 2}, ${vh * 0.48}) scale(${totalScale}) translate(${-MASK_ORIGIN_X}, ${-MASK_ORIGIN_Y})`;
      maskZoom.setAttribute('transform', t);
      pinkEntrance.setAttribute('transform', t);
    };

    const ctx = gsap.context(() => {
      const { vw, vh } = viewportRef.current;
      const baseScale = getSmallEntranceWidth(vw, vh) / LOTUS_VIEWBOX_WIDTH;
      const coverZoom = getCoverZoom(vw, vh, baseScale);

      const updateStateAtProgress = (p: number) => {
        // 1. 0.00 -> 0.08: Small pink lotus expands to reveal fullscreen footage
        if (p <= 0.08) {
          const t = p / 0.08;
          const eased = t * t * t; // power3.in feel
          applyMaskZoom(1 + (coverZoom - 1) * eased);
          maskedStage.style.opacity = p <= 0.002 ? '0' : String(Math.min(1, p / 0.012));
          pinkEntrance.style.opacity = String(Math.max(0, 1 - t * 2.2));
          scrollCue.style.opacity = String(Math.max(0, 1 - t * 3.0));
        } else {
          applyMaskZoom(coverZoom);
          maskedStage.style.opacity = '1';
          pinkEntrance.style.opacity = '0';
          scrollCue.style.opacity = '0';
        }

        // 2. 0.08 -> 0.88: 11 manufacturing categories (0.0727 per category)
        const catStart = 0.08;
        const catEnd = 0.88;
        const totalCats = SECTION01_CHAPTERS.length;
        const catNorm = Math.min(0.9999, Math.max(0, (p - catStart) / (catEnd - catStart)));
        const exactCat = catNorm * totalCats;
        const idx = p < catStart ? 0 : Math.min(totalCats - 1, Math.floor(exactCat));
        const localT = exactCat - Math.floor(exactCat);

        if (activeIdxRef.current !== idx) {
          activeIdxRef.current = idx;
          setActiveChapterIdx(idx);
        }

        // Diagonal wipe between even & odd video layers in last 24% of each category window
        const isEvenActive = idx % 2 === 0;
        const wipeT = p < catStart || idx >= totalCats - 1 ? 0 : Math.max(0, Math.min(1, (localT - 0.76) / 0.24));

        if (isEvenActive) {
          evenLayer.style.zIndex = '1';
          oddLayer.style.zIndex = '2';
          evenLayer.style.clipPath = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';
          const edge = 112 - wipeT * 112;
          oddLayer.style.clipPath =
            wipeT <= 0.001
              ? 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)'
              : wipeT >= 0.999
                ? 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'
                : `polygon(${Math.max(0, edge)}% 0%, 100% 0%, 100% 100%, ${Math.max(0, edge - 12)}% 100%)`;
        } else {
          oddLayer.style.zIndex = '1';
          evenLayer.style.zIndex = '2';
          oddLayer.style.clipPath = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';
          const edge = 112 - wipeT * 112;
          evenLayer.style.clipPath =
            wipeT <= 0.001
              ? 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)'
              : wipeT >= 0.999
                ? 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'
                : `polygon(${Math.max(0, edge)}% 0%, 100% 0%, 100% 100%, ${Math.max(0, edge - 12)}% 100%)`;
        }

        // Chapter copy visibility (fade out cleanly as Category 11 settles into centered logo finale)
        if (p < 0.065) {
          chapterCopy.style.opacity = '0';
          chapterCopy.style.transform = 'translateY(18px)';
          bars.style.opacity = '0';
        } else if (p > 0.87) {
          const fadeOut = Math.max(0, 1 - (p - 0.87) / 0.05);
          chapterCopy.style.opacity = String(fadeOut);
          chapterCopy.style.transform = `translateY(${(1 - fadeOut) * -14}px)`;
          bars.style.opacity = String(fadeOut);
        } else {
          const enterFade = p < 0.09 ? (p - 0.065) / 0.025 : 1;
          chapterCopy.style.opacity = String(enterFade);
          chapterCopy.style.transform = `translateY(${(1 - enterFade) * 18}px)`;
          bars.style.opacity = String(enterFade);
        }

        // 3. Starting around Category 05 (p ~ 0.37) -> Category 11 (p ~ 0.88):
        // Gradually introduce translucent white veil + complete original transparent logo over moving footage
        if (p <= 0.37) {
          whiteVeil.style.opacity = '0';
          logoWrap.style.opacity = '0';
          logoWrap.style.transform = 'scale(0.94)';
        } else {
          const logoT = Math.min(1, (p - 0.37) / (0.86 - 0.37));
          const smoothT = logoT * logoT * (3 - 2 * logoT);
          whiteVeil.style.opacity = String((smoothT * 0.80).toFixed(3));
          logoWrap.style.opacity = String(Math.min(1, smoothT * 1.15).toFixed(3));
          const sc = 0.94 + smoothT * 0.06;
          logoWrap.style.transform = `scale(${sc.toFixed(4)})`;
        }

        // 4. 0.88 -> 1.00: Reveal introductory typography BELOW the centered complete logo
        if (p <= 0.88) {
          finaleCopy.style.opacity = '0';
          finaleCopy.style.transform = 'translateY(20px)';
        } else {
          const fT = Math.min(1, (p - 0.88) / 0.08);
          const smoothF = 1 - Math.pow(1 - fT, 3);
          finaleCopy.style.opacity = String(smoothF.toFixed(3));
          finaleCopy.style.transform = `translateY(${((1 - smoothF) * 20).toFixed(2)}px)`;
        }

        // Header surface & copy polarity switch when white veil crosses threshold
        const nextSurface: 'light' | 'dark' = p < 0.055 || p >= 0.62 ? 'light' : 'dark';
        if (surfaceRef.current !== nextSurface) {
          surfaceRef.current = nextSurface;
          setSurfaceMode(nextSurface);
        }
        setIsDarkCopy(p >= 0.62);
      };

      updateStateAtProgress(0);

      const st = ScrollTrigger.create({
        trigger: outer,
        start: 'top top',
        end: () => `+=${Math.round(viewportRef.current.vh * 7.8)}`,
        pin: pinned,
        scrub: 0.5,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => updateStateAtProgress(self.progress),
      });

      scrollTriggerRef.current = st;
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
        <main className="mx-auto max-w-[1200px] px-5 pt-28 pb-24 sm:px-10">
          <div className="flex flex-col items-center text-center">
            <img
              src={MEDIA_ASSETS.v2FinalLogo}
              alt="Lotus Tubes — Stainless Steel Sanitary Tubes & Fittings"
              className="w-full max-w-[680px] object-contain"
            />
            <h1 className="mt-10 font-['Manrope'] text-3xl font-bold tracking-[-0.02em] text-[#101C2C] sm:text-5xl">
              ENGINEERED FOR EVERY INDUSTRY.
            </h1>
            <p className="mt-4 max-w-2xl font-['Inter'] text-base text-[#465C70] sm:text-lg">
              Discover our flagship products across the industries we serve.
            </p>
          </div>
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SECTION01_CHAPTERS.map((ch) => (
              <div key={ch.index} className="border-t border-[#C5CDD4] pt-4">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#E11F72]">
                  {ch.indexLabel} · {ch.categoryName}
                </p>
                <p className="mt-1 font-['Barlow_Condensed'] text-3xl font-bold">{ch.keyword}</p>
                <p className="mt-1 text-sm text-[#465C70]">{ch.supportingCopy}</p>
              </div>
            ))}
          </div>
        </main>
      </div>
    );
  }

  const { vw, vh } = viewport;
  const baseScale = getSmallEntranceWidth(vw, vh) / LOTUS_VIEWBOX_WIDTH;
  const initialTransform = `translate(${vw / 2}, ${vh * 0.48}) scale(${baseScale}) translate(${-MASK_ORIGIN_X}, ${-MASK_ORIGIN_Y})`;

  const currentChapter = SECTION01_CHAPTERS[activeChapterIdx] ?? SECTION01_CHAPTERS[0];
  const evenChapter = SECTION01_CHAPTERS[evenChapterIdx] ?? SECTION01_CHAPTERS[0];
  const oddChapter = SECTION01_CHAPTERS[oddChapterIdx] ?? SECTION01_CHAPTERS[1];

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
          data-testid="section01-pinned"
          className="relative h-[100svh] w-full overflow-hidden bg-white"
        >
          {/* SVG 5-petal Lotus silhouette mask */}
          <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0" viewBox={`0 0 ${vw} ${vh}`}>
            <defs>
              <mask id={`${uid}-lotus-reveal`} maskUnits="userSpaceOnUse" x="0" y="0" width={vw} height={vh}>
                <rect x="0" y="0" width={vw} height={vh} fill="#000000" />
                <g ref={maskZoomRef} transform={initialTransform}>
                  {paintOrderPetals.map((petal) => (
                    <path key={`mask-${petal.id}`} d={petal.path} fill="#ffffff" />
                  ))}
                </g>
              </mask>
            </defs>
          </svg>

          {/* Masked Fullscreen Dual-Video Stage (continues moving behind logo) */}
          <div
            ref={maskedStageRef}
            className="absolute inset-0 bg-white"
            style={{ mask: `url(#${uid}-lotus-reveal)`, WebkitMask: `url(#${uid}-lotus-reveal)`, opacity: 0 }}
          >
            {/* Even-chapter video slot */}
            <div ref={evenLayerRef} className="absolute inset-0">
              <img
                src={evenChapter.posterSrc}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <video
                ref={evenVideoRef}
                src={evenChapter.videoSrc}
                poster={evenChapter.posterSrc}
                preload="auto"
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>

            {/* Odd-chapter video slot */}
            <div ref={oddLayerRef} className="absolute inset-0">
              <img
                src={oddChapter.posterSrc}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <video
                ref={oddVideoRef}
                src={oddChapter.videoSrc}
                poster={oddChapter.posterSrc}
                preload="auto"
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>

            {/* Subtle left contrast gradient during early dark categories */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#101C2C]/78 via-[#101C2C]/34 to-transparent"
            />
          </div>

          {/* Translucent white overlay between moving footage and complete logo (Categories 05 -> 11) */}
          <div
            ref={whiteVeilRef}
            data-testid="white-veil"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-white"
            style={{ opacity: 0 }}
          />

          {/* Initial small pink original Lotus emblem centered on white */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 h-full w-full"
            viewBox={`0 0 ${vw} ${vh}`}
            preserveAspectRatio="none"
          >
            <g ref={pinkEntranceGroupRef} transform={initialTransform}>
              <image
                href={MEDIA_ASSETS.v2Emblem}
                x={0}
                y={0}
                width={LOTUS_VIEWBOX_WIDTH}
                height={478}
                preserveAspectRatio="xMidYMid meet"
              />
            </g>
          </svg>

          {/* Opening scroll cue */}
          <div
            ref={scrollCueRef}
            className="pointer-events-none absolute inset-x-0 bottom-8 z-30 flex justify-center"
          >
            <span className="font-['Inter'] text-xs font-medium tracking-[0.32em] uppercase text-[#101C2C]/80">
              SCROLL TO ENTER ↓
            </span>
          </div>

          {/* Active Category Editorial Typography (Categories 01 -> 10, shifts cleanly as logo emerges) */}
          <div
            ref={chapterCopyRef}
            className={`pointer-events-none absolute inset-x-0 z-30 mx-auto max-w-[1440px] px-5 sm:px-10 ${
              activeChapterIdx >= 4
                ? 'bottom-12 left-0 sm:bottom-12'
                : 'top-1/2 -translate-y-1/2'
            }`}
          >
            <div className={activeChapterIdx >= 4 ? 'max-w-md' : 'max-w-[680px]'}>
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-8 bg-[#E11F72]" />
                <span
                  className={`font-['Inter'] text-xs font-semibold tracking-[0.22em] uppercase tabular-nums transition-colors duration-300 ${
                    isDarkCopy ? 'text-[#101C2C]' : 'text-white/90'
                  }`}
                >
                  {currentChapter.indexLabel} &nbsp;&nbsp; {currentChapter.categoryName}
                </span>
              </div>

              {activeChapterIdx < 4 ? (
                <>
                  <h2 className="mt-3 font-['Barlow_Condensed'] text-[76px] font-extrabold leading-[0.86] tracking-[-0.015em] uppercase text-white sm:text-[140px] lg:text-[176px]">
                    {currentChapter.keyword}
                  </h2>
                  <p className="mt-3 font-['Manrope'] text-lg font-medium text-white/90 sm:text-2xl">
                    {currentChapter.supportingCopy}
                  </p>
                </>
              ) : (
                <>
                  <h2
                    className={`mt-2 font-['Barlow_Condensed'] text-[46px] font-extrabold leading-[0.88] tracking-[-0.015em] uppercase transition-colors duration-300 sm:text-[72px] ${
                      isDarkCopy ? 'text-[#101C2C]' : 'text-white'
                    }`}
                  >
                    {currentChapter.keyword}
                  </h2>
                  <p
                    className={`mt-2 font-['Manrope'] text-base font-medium transition-colors duration-300 sm:text-lg ${
                      isDarkCopy ? 'text-[#101C2C]/85' : 'text-white/90'
                    }`}
                  >
                    {currentChapter.supportingCopy}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* 11-segment visual chapter progress indicator */}
          <div
            ref={barsRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 left-5 z-30 flex items-center gap-1.5 sm:right-10 sm:bottom-11 sm:left-auto"
          >
            {SECTION01_CHAPTERS.map((ch) => {
              const isActive = ch.index === activeChapterIdx;
              const passed = ch.index < activeChapterIdx;
              return (
                <span
                  key={ch.index}
                  className={`h-[2px] w-3 transition-colors duration-300 sm:w-5 ${
                    isActive
                      ? 'bg-[#E11F72]'
                      : isDarkCopy
                        ? passed
                          ? 'bg-[#101C2C]/65'
                          : 'bg-[#101C2C]/25'
                        : passed
                          ? 'bg-white/70'
                          : 'bg-white/25'
                  }`}
                />
              );
            })}
          </div>

          {/* Complete Original Transparent Lotus Tubes Logo + Introductory Typography BELOW Logo */}
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-5 pt-14 sm:px-10">
            <div
              ref={completeLogoWrapRef}
              data-testid="complete-logo"
              className="w-full max-w-[330px] sm:max-w-[540px] lg:max-w-[680px]"
              style={{ opacity: 0 }}
            >
              <img
                src={MEDIA_ASSETS.v2FinalLogo}
                alt="Lotus Tubes — Stainless Steel Sanitary Tubes & Fittings"
                className="block h-auto w-full object-contain"
              />
            </div>

            <div
              ref={finaleCopyRef}
              data-testid="finale-copy"
              className="mt-7 flex max-w-2xl flex-col items-center text-center sm:mt-10"
              style={{ opacity: 0 }}
            >
              <h1 className="font-['Manrope'] text-2xl font-bold tracking-[-0.015em] uppercase text-[#101C2C] sm:text-4xl lg:text-[42px]">
                ENGINEERED FOR EVERY INDUSTRY.
              </h1>
              <p className="mt-3 font-['Inter'] text-sm leading-relaxed text-[#465C70] sm:text-lg">
                Discover our flagship products across the industries we serve.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
