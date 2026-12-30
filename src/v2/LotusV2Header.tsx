import { useState } from 'react';
import { MEDIA_ASSETS } from '../config/media';

export interface LotusV2HeaderProps {
  surfaceMode: 'light' | 'dark';
  videosPaused: boolean;
  onToggleVideos: () => void;
  onJumpToTarget: (target: 'entrance' | 'valves' | 'fittings' | 'industries') => void;
}

/**
 * Minimal corporate header matching the Lotus-V2 visual references.
 */
export function LotusV2Header({
  surfaceMode,
  videosPaused,
  onToggleVideos,
  onJumpToTarget,
}: LotusV2HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isDark = surfaceMode === 'dark';

  const handleNav = (target: 'entrance' | 'valves' | 'fittings' | 'industries') => {
    setMenuOpen(false);
    onJumpToTarget(target);
  };

  return (
    <header
      data-testid="v2-header"
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        isDark ? 'bg-gradient-to-b from-[#101C2C]/70 to-transparent text-white' : 'bg-white/90 text-[#101C2C] backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:h-[76px] sm:px-10">
        <button
          type="button"
          onClick={() => handleNav('entrance')}
          className="flex cursor-pointer items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11F72]"
        >
          <img
            src={MEDIA_ASSETS.v2Emblem}
            alt="Lotus Tubes"
            className="h-6 w-auto object-contain sm:h-7"
          />
          <span className="font-['Manrope'] text-sm font-extrabold tracking-[0.04em] uppercase sm:text-base">
            <span className={isDark ? 'text-white' : 'text-[#101C2C]'}>LOTUS</span>{' '}
            <span className="italic text-[#E11F72]">TUBES</span>
          </span>
        </button>

        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          <button
            type="button"
            onClick={() => handleNav('valves')}
            className={`cursor-pointer text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11F72] ${
              isDark ? 'text-white/90 hover:text-white' : 'text-[#101C2C]/85 hover:text-[#101C2C]'
            }`}
          >
            Products
          </button>
          <button
            type="button"
            onClick={() => handleNav('industries')}
            className={`cursor-pointer text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11F72] ${
              isDark ? 'text-white/90 hover:text-white' : 'text-[#101C2C]/85 hover:text-[#101C2C]'
            }`}
          >
            Industries
          </button>
          <a
            href="mailto:sales@lotustubes.com?subject=Product%20Enquiry%20-%20Lotus%20Tubes"
            className={`inline-flex items-center gap-1 border-b-2 border-[#E11F72] pb-0.5 text-sm font-semibold transition-opacity hover:opacity-80 ${
              isDark ? 'text-white' : 'text-[#101C2C]'
            }`}
          >
            <span>Enquire</span>
            <span aria-hidden="true">↗</span>
          </a>

          <button
            type="button"
            onClick={onToggleVideos}
            aria-pressed={videosPaused}
            aria-label={videosPaused ? 'Play background video' : 'Pause background video'}
            className={`cursor-pointer rounded border px-2.5 py-1 text-[11px] font-medium tracking-[0.06em] uppercase transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11F72] ${
              isDark
                ? 'border-white/25 text-white/80 hover:border-white/60 hover:text-white'
                : 'border-[#C5CDD4] text-[#101C2C]/75 hover:border-[#101C2C] hover:text-[#101C2C]'
            }`}
          >
            {videosPaused ? 'Play' : 'Pause'}
          </button>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={onToggleVideos}
            aria-pressed={videosPaused}
            aria-label={videosPaused ? 'Play background video' : 'Pause background video'}
            className={`rounded border px-2.5 py-1.5 text-[11px] font-medium uppercase ${
              isDark ? 'border-white/30 text-white' : 'border-[#C5CDD4] text-[#101C2C]'
            }`}
          >
            {videosPaused ? 'Play' : 'Pause'}
          </button>
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded border ${
              isDark ? 'border-white/25 text-white' : 'border-[#C5CDD4] text-[#101C2C]'
            }`}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
              {menuOpen ? (
                <>
                  <path d="M6 6L18 18" />
                  <path d="M18 6L6 18" />
                </>
              ) : (
                <>
                  <path d="M4 7H20" />
                  <path d="M4 12H20" />
                  <path d="M4 17H20" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          className={`border-t px-5 py-4 md:hidden ${
            isDark ? 'border-white/15 bg-[#101C2C]/95 text-white' : 'border-[#C5CDD4]/70 bg-white/95 text-[#101C2C]'
          }`}
        >
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleNav('valves')}
              className="flex h-10 items-center text-left text-sm font-medium"
            >
              01 · Sanitary Valves
            </button>
            <button
              type="button"
              onClick={() => handleNav('fittings')}
              className="flex h-10 items-center text-left text-sm font-medium"
            >
              02 · Sanitary Fittings
            </button>
            <button
              type="button"
              onClick={() => handleNav('industries')}
              className="flex h-10 items-center text-left text-sm font-medium"
            >
              Industries
            </button>
            <a
              href="mailto:sales@lotustubes.com?subject=Product%20Enquiry%20-%20Lotus%20Tubes"
              className="mt-1 inline-flex h-10 w-fit items-center gap-1 border-b-2 border-[#E11F72] text-sm font-semibold"
            >
              <span>Enquire</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
