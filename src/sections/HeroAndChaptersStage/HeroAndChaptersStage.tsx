import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CHAPTERS, TOTAL_CATEGORIES } from '../../config/chapters';
import { ChapterNavigation } from '../../components/ChapterNavigation/ChapterNavigation';
import { ChapterTypography } from '../../components/ChapterTypography/ChapterTypography';
import { ForegroundProduct } from '../../components/ForegroundProduct/ForegroundProduct';
import { ManufacturingVideo } from '../../components/ManufacturingVideo/ManufacturingVideo';
import { useVideoPool } from '../../hooks/useVideoPool';

gsap.registerPlugin(ScrollTrigger);

export interface HeroAndChaptersStageProps {
  /** Fired as soon as the Stage 01 Lotus entrance reveals the hero. */
  revealReady: boolean;
  /** Notifies parent header when the canvas transitions between dark video and white gallery. */
  onSurfaceModeChange: (mode: 'dark' | 'light') => void;
}

export function HeroAndChaptersStage({
  revealReady,
  onSurfaceModeChange,
}: HeroAndChaptersStageProps) {
  const chapter01 = CHAPTERS[0];
  const chapter02 = CHAPTERS[1];

  const { registerVideo, syncActiveChapter } = useVideoPool();

  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [navVisible, setNavVisible] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const stageOuterRef = useRef<HTMLDivElement | null>(null);
  const pinnedViewportRef = useRef<HTMLDivElement | null>(null);
  const videoFrameRef = useRef<HTMLDivElement | null>(null);
  const heroScrimRef = useRef<HTMLDivElement | null>(null);
  const heroOverlayRef = useRef<HTMLDivElement | null>(null);
  const cat02VideoLayerRef = useRef<HTMLDivElement | null>(null);

  const cat01TypoRef = useRef<HTMLDivElement | null>(null);
  const cat02TypoRef = useRef<HTMLDivElement | null>(null);

  const cat01ProductRef = useRef<HTMLDivElement | null>(null);
  const cat01ProductMaskRef = useRef<HTMLDivElement | null>(null);
  const cat01AmbientRef = useRef<HTMLDivElement | null>(null);
  const cat01ContactRef = useRef<HTMLDivElement | null>(null);

  const cat02ProductRef = useRef<HTMLDivElement | null>(null);
  const cat02ProductMaskRef = useRef<HTMLDivElement | null>(null);
  const cat02AmbientRef = useRef<HTMLDivElement | null>(null);
  const cat02ContactRef = useRef<HTMLDivElement | null>(null);

  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const surfaceModeRef = useRef<'dark' | 'light'>('dark');
  const heroHasEnteredRef = useRef(false);

  // Sync reduced motion changes if user toggles OS setting mid-session
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Ensure initial Category 01 video plays immediately
  useEffect(() => {
    syncActiveChapter(0);
  }, [syncActiveChapter]);

  // In reduced-motion mode, keep header dark over fullscreen hero and switch to light below it
  useEffect(() => {
    if (!prefersReducedMotion) return;
    const onScroll = () => {
      const next: 'dark' | 'light' =
        window.scrollY > window.innerHeight * 0.72 ? 'light' : 'dark';
      if (surfaceModeRef.current !== next) {
        surfaceModeRef.current = next;
        onSurfaceModeChange(next);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [prefersReducedMotion, onSurfaceModeChange]);

  // Hero initial masked-line entrance after Stage 01 Lotus opening
  useLayoutEffect(() => {
    if (prefersReducedMotion) return;
    const heroEl = heroOverlayRef.current;
    if (!heroEl) return;

    const lines = heroEl.querySelectorAll('[data-hero-line]');
    if (!revealReady) {
      gsap.set(heroEl, { opacity: 0 });
      gsap.set(lines, { yPercent: 110, opacity: 0 });
      return;
    }

    if (heroHasEnteredRef.current) return;
    heroHasEnteredRef.current = true;

    const ctx = gsap.context(() => {
      gsap.set(heroEl, { opacity: 1 });
      gsap.to(lines, {
        yPercent: 0,
        opacity: 1,
        duration: 0.62,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, heroEl);

    return () => ctx.revert();
  }, [revealReady, prefersReducedMotion]);

  // Main pinned scroll choreography across Hero -> Contraction -> Cat 01 -> Match-Cut -> Cat 02
  useLayoutEffect(() => {
    if (prefersReducedMotion) return;

    const outer = stageOuterRef.current;
    const pinned = pinnedViewportRef.current;
    const videoFrame = videoFrameRef.current;
    const heroScrim = heroScrimRef.current;
    const heroOverlay = heroOverlayRef.current;
    const cat02Layer = cat02VideoLayerRef.current;
    const cat01Typo = cat01TypoRef.current;
    const cat02Typo = cat02TypoRef.current;
    const cat01Prod = cat01ProductRef.current;
    const cat01Mask = cat01ProductMaskRef.current;
    const cat01Amb = cat01AmbientRef.current;
    const cat01Con = cat01ContactRef.current;
    const cat02Prod = cat02ProductRef.current;
    const cat02Mask = cat02ProductMaskRef.current;
    const cat02Amb = cat02AmbientRef.current;
    const cat02Con = cat02ContactRef.current;

    if (
      !outer ||
      !pinned ||
      !videoFrame ||
      !heroScrim ||
      !heroOverlay ||
      !cat02Layer ||
      !cat01Typo ||
      !cat02Typo ||
      !cat01Prod ||
      !cat01Mask ||
      !cat01Amb ||
      !cat01Con ||
      !cat02Prod ||
      !cat02Mask ||
      !cat02Amb ||
      !cat02Con
    ) {
      return;
    }

    const cat01Lines = cat01Typo.querySelectorAll('[data-typo-line]');
    const cat02Lines = cat02Typo.querySelectorAll('[data-typo-line]');

    const mm = gsap.matchMedia();

    const buildTimeline = (isMobile: boolean) => {
      // Desktop/Tablet inset: 86vw x 70vh below clean white upper typography band
      // Mobile inset: 90vw x 37vh landscape panel in upper-middle, leaving white gallery below
      const insetCat01 = isMobile
        ? 'inset(12vh 5vw 51vh 5vw round 2px)'
        : 'inset(27vh 6vw 3vh 8vw round 2px)';
      const insetCat02 = isMobile
        ? 'inset(12vh 5vw 51vh 5vw round 2px)'
        : 'inset(27vh 8vw 3vh 6vw round 2px)';

      const boreTargetX = isMobile ? '50%' : '51%';
      const boreTargetY = isMobile ? '30%' : '62%';

      // Baseline resting transforms
      gsap.set(videoFrame, { clipPath: 'inset(0vh 0vw 0vh 0vw round 0px)' });
      gsap.set(heroScrim, { opacity: 1 });
      gsap.set(heroOverlay, { y: 0 });
      gsap.set(cat02Layer, {
        clipPath: `circle(0% at ${boreTargetX} ${boreTargetY})`,
      });

      gsap.set(cat01Lines, { yPercent: 115, opacity: 0 });
      gsap.set(cat02Lines, { yPercent: 115, opacity: 0 });
      gsap.set(cat01Typo, { pointerEvents: 'none' });
      gsap.set(cat02Typo, { pointerEvents: 'none' });

      // Foreground Product 01: emerges from within right/lower inset video border
      gsap.set(cat01Prod, {
        x: isMobile ? 16 : -48,
        y: isMobile ? 32 : 68,
        scale: 0.84,
        opacity: 0,
      });
      gsap.set(cat01Mask, { clipPath: 'inset(100% 0% 0% 0%)' });
      gsap.set([cat01Amb, cat01Con], { opacity: 0, scale: 0.72 });

      // Foreground Product 02: emerges out of the circular Tri-Clamp bore alignment
      gsap.set(cat02Prod, {
        x: isMobile ? 0 : 170,
        y: isMobile ? -24 : -32,
        scale: 0.56,
        opacity: 0,
      });
      gsap.set(cat02Mask, { clipPath: 'circle(22% at 28% 72%)' });
      gsap.set([cat02Amb, cat02Con], { opacity: 0, scale: 0.65 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: outer,
          start: 'top top',
          end: isMobile ? '+=3400' : '+=4200',
          pin: pinned,
          scrub: 0.65,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress;
            // Switch header to light immediately once video top edge pulls away from y = 0
            const nextSurface: 'dark' | 'light' = p >= 0.015 ? 'light' : 'dark';
            if (surfaceModeRef.current !== nextSurface) {
              surfaceModeRef.current = nextSurface;
              onSurfaceModeChange(nextSurface);
            }

            setNavVisible(p >= 0.14 && p <= 0.98);

            const nextChapter = p >= 0.56 ? 1 : 0;
            setActiveChapterIndex((prev) => (prev === nextChapter ? prev : nextChapter));
            syncActiveChapter(nextChapter);
          },
        },
      });

      scrollTriggerRef.current = tl.scrollTrigger ?? null;

      // ================================================================
      // 0.00 -> 0.22: First Scroll Transformation (Fullscreen -> Inset)
      // ================================================================
      tl.to(
        heroOverlay,
        {
          y: -64,
          opacity: 0,
          duration: 0.11,
          ease: 'power2.in',
        },
        0.0
      )
        .to(
          heroScrim,
          {
            opacity: 0.14,
            duration: 0.18,
            ease: 'power2.out',
          },
          0.02
        )
        .to(
          videoFrame,
          {
            clipPath: insetCat01,
            duration: 0.22,
            ease: 'power2.inOut',
          },
          0.0
        )

        // ================================================================
        // 0.12 -> 0.34: Category 01 Typography & Physical Valve Emergence
        // ================================================================
        .set(cat01Typo, { pointerEvents: 'auto' }, 0.13)
        .to(
          cat01Lines,
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.12,
            stagger: 0.016,
            ease: 'power3.out',
          },
          0.13
        )
        .to(
          cat01Prod,
          {
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.18,
            ease: 'power2.out',
          },
          0.14
        )
        .to(
          cat01Mask,
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.16,
            ease: 'power2.out',
          },
          0.14
        )
        .to(
          [cat01Amb, cat01Con],
          {
            opacity: 1,
            scale: 1,
            duration: 0.14,
            ease: 'power2.out',
          },
          0.19
        )

        // Subtle resting parallax on Category 01
        .to(
          cat01Prod,
          {
            y: isMobile ? -8 : -16,
            duration: 0.12,
            ease: 'none',
          },
          0.32
        )

        // ================================================================
        // 0.44 -> 0.72: Signature Circular Bore Match-Cut (Valves -> Fittings)
        // ================================================================
        .to(
          cat01Lines,
          {
            yPercent: -105,
            opacity: 0,
            duration: 0.1,
            stagger: 0.012,
            ease: 'power2.in',
          },
          0.44
        )
        .set(cat01Typo, { pointerEvents: 'none' }, 0.52)
        // Move Butterfly Valve's circular Tri-Clamp bore (31%, 71.5%) onto center focal point & enlarge
        .to(
          cat01Prod,
          {
            x: isMobile ? '-14vw' : '-28vw',
            y: isMobile ? '-15vh' : '-8vh',
            scale: isMobile ? 2.6 : 3.2,
            duration: 0.18,
            ease: 'power2.inOut',
          },
          0.44
        )
        .to(
          [cat01Amb, cat01Con],
          {
            opacity: 0,
            duration: 0.07,
            ease: 'power1.in',
          },
          0.44
        )
        // Animated circular engineering mask opens straight out of the aligned valve bore
        .to(
          cat02Layer,
          {
            clipPath: `circle(115% at ${boreTargetX} ${boreTargetY})`,
            duration: 0.18,
            ease: 'power2.inOut',
          },
          0.49
        )
        // Shift architectural inset frame asymmetrically for Category 02
        .to(
          videoFrame,
          {
            clipPath: insetCat02,
            duration: 0.18,
            ease: 'power2.inOut',
          },
          0.51
        )
        // Outgoing valve fades out strictly after circular aperture exceeds its bore
        .to(
          cat01Prod,
          {
            opacity: 0,
            duration: 0.07,
            ease: 'power1.in',
          },
          0.57
        )

        // ================================================================
        // 0.58 -> 0.82: Category 02 Elbow Emergence & Typography
        // ================================================================
        .to(
          cat02Prod,
          {
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.18,
            ease: 'power2.out',
          },
          0.58
        )
        .to(
          cat02Mask,
          {
            clipPath: 'circle(100% at 50% 50%)',
            duration: 0.15,
            ease: 'power2.out',
          },
          0.58
        )
        .to(
          [cat02Amb, cat02Con],
          {
            opacity: 1,
            scale: 1,
            duration: 0.14,
            ease: 'power2.out',
          },
          0.64
        )
        .set(cat02Typo, { pointerEvents: 'auto' }, 0.62)
        .to(
          cat02Lines,
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.12,
            stagger: 0.016,
            ease: 'power3.out',
          },
          0.62
        )

        // Category 02 resting subtle parallax & release
        .to(
          cat02Prod,
          {
            y: isMobile ? -8 : -16,
            duration: 0.16,
            ease: 'none',
          },
          0.78
        );

      return tl;
    };

    mm.add('(min-width: 768px)', () => {
      const tl = buildTimeline(false);
      return () => tl.kill();
    });

    mm.add('(max-width: 767px)', () => {
      const tl = buildTimeline(true);
      return () => tl.kill();
    });

    return () => {
      scrollTriggerRef.current = null;
      mm.revert();
    };
  }, [prefersReducedMotion, onSurfaceModeChange, syncActiveChapter]);

  const handleSelectChapter = (chapterIndex: number) => {
    const st = scrollTriggerRef.current;
    if (!st) {
      const targetId = CHAPTERS[chapterIndex]?.id;
      if (targetId) {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    const targetProgress = chapterIndex === 0 ? 0.34 : 0.84;
    const targetScrollY = st.start + (st.end - st.start) * targetProgress;
    window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
  };

  // Reduced-motion accessible static vertical layout
  if (prefersReducedMotion) {
    return (
      <div>
        <section
          id="top"
          className="relative flex min-h-[100svh] w-full items-end overflow-hidden bg-[#101C2C] text-white"
        >
          <div className="absolute inset-0">
            <ManufacturingVideo
              ref={(el) => registerVideo(0, el)}
              src={chapter01.videoSrc}
              posterSrc={chapter01.posterSrc}
              isPrimary
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101C2C]/85 via-[#101C2C]/40 to-[#101C2C]/45" />
          </div>
          <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 pt-28 pb-16 sm:px-8">
            <p className="mb-4 text-xs font-semibold tracking-[0.22em] uppercase text-[#C5CDD4]">
              LOTUS TUBES
            </p>
            <h1 className="font-['Manrope'] text-4xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-6xl lg:text-[74px]">
              Precision.
              <br />
              In every connection.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#E2E7EC] sm:text-lg">
              Stainless steel engineering for industries where quality is critical.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <a
                href="#sanitary-valves"
                className="inline-flex h-12 items-center gap-2 rounded-md bg-white px-6 text-sm font-medium text-[#101C2C]"
              >
                <span>Explore Products</span>
                <span aria-hidden="true">↗</span>
              </a>
              <a
                href="#milestone-end"
                className="inline-flex h-12 items-center gap-2 rounded-md border border-white/35 px-6 text-sm font-medium text-white"
              >
                <span>Make an Enquiry</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </section>

        {CHAPTERS.map((chapter) => (
          <section
            key={chapter.id}
            id={chapter.id}
            className="border-t border-[#C5CDD4]/50 bg-white py-20 text-[#101C2C]"
          >
            <div className="mx-auto grid max-w-[1360px] items-center gap-12 px-5 sm:px-8 md:grid-cols-12">
              <div className="md:col-span-5">
                <ChapterTypography chapter={chapter} />
              </div>
              <div className="relative md:col-span-7">
                <div className="aspect-video w-full overflow-hidden rounded-sm bg-[#101C2C]">
                  <img
                    src={chapter.posterSrc}
                    alt={chapter.shortTitle}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="mt-6 w-56 sm:w-72">
                  <img
                    src={chapter.productImageSrc}
                    alt={chapter.productAlt}
                    className="h-auto w-full object-contain"
                  />
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <>
      <div ref={stageOuterRef} className="relative w-full bg-white">
        <div
          ref={pinnedViewportRef}
          data-testid="pinned-stage"
          className="relative h-[100svh] w-full overflow-hidden bg-white"
        >
          {/* Animated Video Frame (starts fullscreen 100vw x 100svh, contracts to inset architectural frame) */}
          <div
            ref={videoFrameRef}
            data-testid="video-frame"
            className="absolute inset-0 z-0 overflow-hidden bg-[#101C2C] will-change-[clip-path]"
          >
            {/* Chapter 01 Video */}
            <div className="absolute inset-0">
              <ManufacturingVideo
                ref={(el) => registerVideo(0, el)}
                src={chapter01.videoSrc}
                posterSrc={chapter01.posterSrc}
                isPrimary
              />
            </div>

            {/* Chapter 02 Video revealed via circular bore match-cut */}
            <div
              ref={cat02VideoLayerRef}
              data-testid="cat02-video-layer"
              className="absolute inset-0 z-10 overflow-hidden will-change-[clip-path]"
            >
              <ManufacturingVideo
                ref={(el) => registerVideo(1, el)}
                src={chapter02.videoSrc}
                posterSrc={chapter02.posterSrc}
              />
            </div>

            {/* Controlled dark gradient scrim (dialed back once inset on white) */}
            <div
              ref={heroScrimRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#101C2C]/85 via-[#101C2C]/38 to-[#101C2C]/45" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#101C2C]/78 via-[#101C2C]/28 to-transparent" />
            </div>
          </div>

          {/* ============================================================== */}
          {/* EXPERIENCE 02: Fullscreen Cinematic Hero Typography            */}
          {/* ============================================================== */}
          <div
            ref={heroOverlayRef}
            data-testid="hero-overlay"
            className="pointer-events-none absolute inset-0 z-20 mx-auto flex w-full max-w-[1360px] flex-col justify-between px-5 pt-24 pb-8 sm:px-8 sm:pt-28 sm:pb-12"
          >
            <div />

            <div className="pointer-events-auto max-w-2xl">
              <div className="overflow-hidden">
                <p
                  data-hero-line
                  className="mb-4 font-['Inter'] text-xs font-semibold tracking-[0.24em] uppercase text-[#C5CDD4]"
                >
                  LOTUS TUBES
                </p>
              </div>

              <h1 className="font-['Manrope'] text-[38px] font-semibold leading-[1.1] tracking-[-0.03em] text-white sm:text-6xl lg:text-[74px]">
                <span className="block overflow-hidden pb-[0.06em]">
                  <span data-hero-line className="block">
                    Precision.
                  </span>
                </span>
                <span className="block overflow-hidden pb-[0.08em]">
                  <span data-hero-line className="block">
                    In every connection.
                  </span>
                </span>
              </h1>

              <div className="mt-4 overflow-hidden pb-1">
                <p
                  data-hero-line
                  className="max-w-lg font-['Inter'] text-base leading-relaxed text-[#E2E7EC] sm:text-lg"
                >
                  Stainless steel engineering for industries where quality is critical.
                </p>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3.5 overflow-hidden py-1 sm:mt-9">
                <a
                  data-hero-line
                  href="#sanitary-valves"
                  onClick={(e) => {
                    e.preventDefault();
                    handleSelectChapter(0);
                  }}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-white px-6 font-['Inter'] text-sm font-medium text-[#101C2C] transition-colors hover:bg-[#F5F6F7]"
                >
                  <span>Explore Products</span>
                  <span aria-hidden="true">↗</span>
                </a>
                <a
                  data-hero-line
                  href="#milestone-end"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-white/35 bg-[#101C2C]/35 px-6 font-['Inter'] text-sm font-medium text-white backdrop-blur-sm transition-colors hover:border-white/65 hover:bg-white/10"
                >
                  <span>Make an Enquiry</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/15 pt-5">
              <div className="flex items-center gap-3 overflow-hidden">
                <span data-hero-line className="h-px w-8 bg-white/50" />
                <span
                  data-hero-line
                  className="font-['Inter'] text-[11px] font-medium tracking-[0.22em] uppercase text-white/75"
                >
                  Scroll to explore
                </span>
              </div>
              <div className="overflow-hidden">
                <span
                  data-hero-line
                  className="font-['Inter'] text-xs font-semibold tracking-[0.2em] text-white/85 tabular-nums"
                >
                  01 / {String(TOTAL_CATEGORIES).padStart(2, '0')}
                </span>
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* EXPERIENCE 04: Category 01 — SANITARY VALVES                   */}
          {/* ============================================================== */}
          <div
            id={chapter01.id}
            className="pointer-events-none absolute inset-x-0 bottom-[10vh] left-[5vw] z-10 max-w-[90vw] md:top-[10.5vh] md:right-auto md:bottom-auto md:left-[6vw] md:max-w-[66vw]"
          >
            <ChapterTypography ref={cat01TypoRef} chapter={chapter01} align="left" />
          </div>

          <div className="pointer-events-none absolute top-[28vh] right-[2vw] z-20 w-[54vw] max-w-[245px] md:top-auto md:right-[2.5vw] md:bottom-[2vh] md:w-[34vw] md:max-w-[490px]">
            <ForegroundProduct
              ref={cat01ProductRef}
              imageWrapperRef={cat01ProductMaskRef}
              ambientShadowRef={cat01AmbientRef}
              contactShadowRef={cat01ContactRef}
              src={chapter01.productImageSrc}
              alt={chapter01.productAlt}
              shadowAlign="right"
              transformOrigin="31% 71.5%"
              className="w-full"
            />
          </div>

          {/* ============================================================== */}
          {/* EXPERIENCE 06: Category 02 — SANITARY FITTINGS                 */}
          {/* ============================================================== */}
          <div
            id={chapter02.id}
            className="pointer-events-none absolute inset-x-0 bottom-[10vh] left-[5vw] z-10 max-w-[90vw] md:top-[10.5vh] md:right-[6vw] md:bottom-auto md:left-auto md:max-w-[66vw]"
          >
            <ChapterTypography ref={cat02TypoRef} chapter={chapter02} align="right" />
          </div>

          <div className="pointer-events-none absolute top-[27vh] right-[3vw] z-20 w-[50vw] max-w-[230px] md:top-auto md:right-auto md:bottom-[2vh] md:left-[2.5vw] md:w-[33vw] md:max-w-[470px]">
            <ForegroundProduct
              ref={cat02ProductRef}
              imageWrapperRef={cat02ProductMaskRef}
              ambientShadowRef={cat02AmbientRef}
              contactShadowRef={cat02ContactRef}
              src={chapter02.productImageSrc}
              alt={chapter02.productAlt}
              shadowAlign="left"
              transformOrigin="28% 72%"
              className="w-full"
            />
          </div>
        </div>
      </div>

      <ChapterNavigation
        chapters={CHAPTERS}
        activeChapterIndex={activeChapterIndex}
        visible={navVisible}
        onSelectChapter={handleSelectChapter}
      />
    </>
  );
}
