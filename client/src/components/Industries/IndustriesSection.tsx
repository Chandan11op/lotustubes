import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  INDUSTRIES_CONFIG,
  INDUSTRIES_DATA,
  TOTAL_SCROLL_VH_MULTIPLIER,
  evaluateTimeline,
  getIndustryProgressForFrame,
} from './industries.data';
import { IndustryCanvasStage, type CanvasStageHandle } from './IndustryCanvasStage';
import { LightSpeedTransition, type LightSpeedHandle } from './LightSpeedTransition';
import { IndustryTypography, type TypographyHandle } from './IndustryTypography';
import { IndustryNavigation } from './IndustryNavigation';
import './industries.css';

gsap.registerPlugin(ScrollTrigger);

export function IndustriesSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasStageRef = useRef<CanvasStageHandle | null>(null);
  const lightSpeedRef = useRef<LightSpeedHandle | null>(null);
  const typographyRef = useRef<TypographyHandle | null>(null);
  const pinTriggerRef = useRef<ScrollTrigger | null>(null);

  const [displayIndex, setDisplayIndex] = useState(0);
  const [navIndex, setNavIndex] = useState(0);

  const animRef = useRef({
    targetProgress: 0,
    currentProgress: 0,
    entryReveal: 0,
    displayIndex: 0,
    navIndex: 0,
    lastGlobalFrame: 0,
    direction: 1 as 1 | -1,
    rafId: 0,
    reducedMotion: false,
  });

  const applyVisualsFnRef = useRef<((progress: number, entryReveal: number) => void) | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const anim = animRef.current;
    anim.reducedMotion = reducedMotion;

    const applyVisuals = (progress: number, entryReveal: number) => {
      const state = evaluateTimeline(progress);

      if (state.globalFrameIndex !== anim.lastGlobalFrame) {
        anim.direction = state.globalFrameIndex >= anim.lastGlobalFrame ? 1 : -1;
        anim.lastGlobalFrame = state.globalFrameIndex;
      }

      if (state.currentIndex !== anim.displayIndex) {
        anim.displayIndex = state.currentIndex;
        setDisplayIndex(state.currentIndex);
      }

      const desiredNavIdx =
        state.inTransition && state.conceptualFrame >= 132
          ? state.nextIndex
          : state.currentIndex;
      if (desiredNavIdx !== anim.navIndex) {
        anim.navIndex = desiredNavIdx;
        setNavIndex(desiredNavIdx);
      }

      // Sync lightweight debug-free data attributes for frame traceability
      section.dataset.industryIndex = String(state.currentIndex);
      section.dataset.conceptualFrame = String(Math.round(state.conceptualFrame));

      canvasStageRef.current?.render(state, reducedMotion, anim.direction);
      lightSpeedRef.current?.render(
        state.conceptualFrame,
        state.inTransition,
        reducedMotion
      );
      typographyRef.current?.updateMotion(
        state.currentIndex,
        state.conceptualFrame,
        entryReveal,
        reducedMotion
      );
    };

    applyVisualsFnRef.current = applyVisuals;

    const scheduleRaf = () => {
      if (anim.rafId) return;
      const step = () => {
        const diff = anim.targetProgress - anim.currentProgress;
        if (reducedMotion || Math.abs(diff) < 0.00025 || Math.abs(diff) > 0.14) {
          anim.currentProgress = anim.targetProgress;
          applyVisuals(anim.currentProgress, anim.entryReveal);
          anim.rafId = 0;
          return;
        }
        anim.currentProgress += diff * 0.36;
        applyVisuals(anim.currentProgress, anim.entryReveal);
        anim.rafId = requestAnimationFrame(step);
      };
      anim.rafId = requestAnimationFrame(step);
    };

    const ctx = gsap.context(() => {
      // Begin buffering Industry 01 initial frames as visitor approaches Section 02
      const preloadObserver = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            canvasStageRef.current?.prepareEntry();
            preloadObserver.disconnect();
          }
        },
        { rootMargin: '120% 0px' }
      );
      preloadObserver.observe(section);

      // Entry reveal from Hero into Industry 01
      ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        end: 'top top',
        onEnter: () => {
          canvasStageRef.current?.prepareEntry();
        },
        onUpdate: (self) => {
          const reveal = Math.min(1, Math.max(0, (self.progress - 0.45) / 0.52));
          anim.entryReveal = reveal;
          if (anim.currentProgress === 0) {
            applyVisuals(0, reveal);
          }
        },
      });

      // Main pinned 6-industry scroll-driven sequence
      const pinSt = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => `+=${Math.round(window.innerHeight * TOTAL_SCROLL_VH_MULTIPLIER)}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        scrub: true,
        onEnter: () => {
          anim.entryReveal = 1;
        },
        onEnterBack: () => {
          anim.entryReveal = 1;
        },
        onUpdate: (self) => {
          anim.entryReveal = 1;
          anim.targetProgress = self.progress;
          scheduleRaf();
        },
      });

      pinTriggerRef.current = pinSt;

      if (pinSt.isActive || pinSt.progress > 0) {
        anim.entryReveal = 1;
        anim.targetProgress = pinSt.progress;
        anim.currentProgress = pinSt.progress;
        applyVisuals(pinSt.progress, 1);
      } else {
        applyVisuals(0, 0);
      }

      return () => {
        preloadObserver.disconnect();
        cancelAnimationFrame(anim.rafId);
        pinTriggerRef.current = null;
      };
    }, section);

    return () => {
      ctx.revert();
    };
  }, []);

  // Re-apply typography transform when React updates rendered industry copy
  useEffect(() => {
    const state = evaluateTimeline(animRef.current.currentProgress);
    typographyRef.current?.updateMotion(
      state.currentIndex,
      state.conceptualFrame,
      animRef.current.entryReveal,
      animRef.current.reducedMotion
    );
  }, [displayIndex]);

  const jumpToIndustry = (idx: number) => {
    const st = pinTriggerRef.current;
    if (!st) return;

    const anim = animRef.current;
    const progress = getIndustryProgressForFrame(
      idx,
      INDUSTRIES_CONFIG.navJumpConceptualFrame
    );
    const targetY = st.start + (st.end - st.start) * progress;

    anim.entryReveal = 1;
    anim.targetProgress = progress;
    anim.currentProgress = progress;
    applyVisualsFnRef.current?.(progress, 1);

    window.scrollTo({
      top: targetY,
      behavior: 'instant' as ScrollBehavior,
    });
  };

  const scrollToHeroTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      id="industries-we-serve"
      className="ind-section"
      aria-label="Industries We Serve"
      data-testid="industries-section"
    >
      {/* Layer 01, 02, 03: Scroll-Driven Canvas Sequence Stage & Contrast Scrim */}
      <IndustryCanvasStage ref={canvasStageRef} />

      {/* Layer 04: Lotus Brand Light-Speed Perspective Tunnel Canvas (Frames 101..145) */}
      <LightSpeedTransition ref={lightSpeedRef} />

      {/* Layer 05: Masked Editorial Industry Typography */}
      <IndustryTypography
        ref={typographyRef}
        industry={INDUSTRIES_DATA[displayIndex] ?? INDUSTRIES_DATA[0]}
      />

      {/* Layer 06: Minimal Chapter Progress Navigation */}
      <IndustryNavigation
        activeIndex={navIndex}
        onSelectIndustry={jumpToIndustry}
      />

      {/* Layer 07: Global Website Navigation Mirror (unobstructed by light-speed canvas) */}
      <header className="ind-global-header">
        <button
          type="button"
          className="ind-global-brand"
          onClick={scrollToHeroTop}
          aria-label="Lotus Tubes — Return to top"
        >
          <img src="/assets/v3/flower.webp" alt="" />
          LOTUS TUBES
        </button>

        <button type="button" className="ind-global-top" onClick={scrollToHeroTop}>
          Back to top ↑
        </button>
      </header>
    </section>
  );
}
