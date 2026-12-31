import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { OpeningSequence } from './components/OpeningSequence/OpeningSequence';
import { SiteHeader } from './components/SiteHeader/SiteHeader';
import { HeroAndChaptersStage } from './sections/HeroAndChaptersStage/HeroAndChaptersStage';
import { LotusSection01 } from './v2/LotusSection01';
import { LotusV3Experience } from './v3/LotusV3Experience';

gsap.registerPlugin(ScrollTrigger);

function getLotusRoute() {
  if (typeof window === 'undefined') return 'default';
  return new URLSearchParams(window.location.search).get('lotus') ?? 'default';
}

export default function App() {
  const lotusRoute = getLotusRoute();
  const isV1 = lotusRoute === 'v1';
  const isV3 = lotusRoute === 'v3';
  const [heroRevealReady, setHeroRevealReady] = useState(false);
  const [headerSurface, setHeaderSurface] = useState<'dark' | 'light'>('dark');
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isV3) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [isV3]);

  useLayoutEffect(() => {
    if (!isV1) return;
    const header = headerRef.current;
    if (!header) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || heroRevealReady) {
      gsap.to(header, {
        opacity: 1,
        y: 0,
        duration: prefersReducedMotion ? 0 : 0.65,
        ease: 'power3.out',
      });
    } else {
      gsap.set(header, { opacity: 0, y: -12 });
    }
  }, [heroRevealReady, isV1]);

  if (isV3) {
    return <LotusV3Experience />;
  }

  if (!isV1) {
    return <LotusSection01 />;
  }

  return (
    <div className="relative min-h-screen w-full bg-white text-[#101C2C]">
      <a
        href="#sanitary-valves"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-[#101C2C] focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to product chapters
      </a>

      <SiteHeader ref={headerRef} surfaceMode={headerSurface} />

      <main>
        <HeroAndChaptersStage
          revealReady={heroRevealReady}
          onSurfaceModeChange={setHeaderSurface}
        />

        {/* Graceful temporary release band after Category 02 */}
        <section
          id="milestone-end"
          className="border-t border-[#C5CDD4]/60 bg-white px-5 py-20 sm:px-8 sm:py-28"
        >
          <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-8 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="font-['Inter'] text-xs font-semibold tracking-[0.22em] uppercase text-[#1246A0]">
                Milestone 01 Complete · Chapters 03–11 Next
              </p>
              <h2 className="mt-3 font-['Manrope'] text-3xl font-semibold tracking-[-0.02em] text-[#101C2C] sm:text-4xl">
                Quality engineered across every sanitary connection.
              </h2>
              <p className="mt-4 font-['Inter'] text-base leading-relaxed text-[#171C22]/75">
                Chapters 03 through 11 and the final Lotus convergence sequence will continue
                from this architectural frame upon visual review.
              </p>
            </div>
            <div className="flex flex-wrap gap-3.5">
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex h-12 items-center justify-center rounded-md border border-[#C5CDD4] px-6 font-['Inter'] text-sm font-medium text-[#101C2C] transition-colors hover:border-[#101C2C]"
              >
                Return to Top ↑
              </a>
              <a
                href="mailto:sales@lotustubes.com"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#1246A0] px-6 font-['Inter'] text-sm font-medium text-white transition-colors hover:bg-[#101C2C]"
              >
                <span>Make an Enquiry</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <OpeningSequence onRevealStart={() => setHeroRevealReady(true)} />
    </div>
  );
}
