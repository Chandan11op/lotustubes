import { forwardRef, useEffect, useState } from 'react';
import { MEDIA_ASSETS } from '../../config/media';

const NAV_LINKS = [
  { label: 'Products', href: '#sanitary-valves' },
  { label: 'Industries', href: '#milestone-end' },
  { label: 'Quality', href: '#sanitary-fittings' },
  { label: 'About', href: '#milestone-end' },
] as const;

export interface SiteHeaderProps {
  /** Adapts contrast between dark fullscreen footage and the white architectural canvas. */
  surfaceMode: 'dark' | 'light';
}

export const SiteHeader = forwardRef<HTMLElement, SiteHeaderProps>(function SiteHeader(
  { surfaceMode },
  ref
) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const isLight = surfaceMode === 'light';

  return (
    <header
      ref={ref}
      data-testid="site-header"
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-200 ${
        isLight
          ? 'border-[#C5CDD4]/70 bg-white/95 text-[#101C2C] backdrop-blur-md'
          : 'border-white/15 bg-[#101C2C]/70 text-white backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-5 sm:h-[76px] sm:px-8">
        <a
          href="#top"
          onClick={() => setMenuOpen(false)}
          className="flex shrink-0 items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1246A0]"
        >
          <img
            src={MEDIA_ASSETS.lotusEmblem}
            alt="Lotus Tubes"
            className="h-7 w-auto shrink-0 object-contain sm:h-8"
          />
          <span
            className={`whitespace-nowrap font-['Manrope'] text-sm font-semibold tracking-[0.14em] uppercase transition-colors duration-500 sm:text-base ${
              isLight ? 'text-[#101C2C]' : 'text-white'
            }`}
          >
            Lotus Tubes
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 md:flex lg:gap-9"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className={`whitespace-nowrap text-sm font-medium tracking-[0.01em] transition-colors duration-300 ${
                isLight
                  ? 'text-[#171C22]/75 hover:text-[#1246A0]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <a
            href="#milestone-end"
            className={`hidden h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-4 text-xs font-medium tracking-[0.04em] uppercase transition-colors duration-300 md:inline-flex lg:px-5 lg:text-[13px] ${
              isLight
                ? 'border-[#101C2C]/20 bg-[#101C2C] text-white hover:border-[#1246A0] hover:bg-[#1246A0]'
                : 'border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/20'
            }`}
          >
            <span>Request a Quote</span>
            <span aria-hidden="true">↗</span>
          </a>

          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-md border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1246A0] md:hidden ${
              isLight
                ? 'border-[#C5CDD4] bg-white text-[#101C2C] hover:bg-[#F5F6F7]'
                : 'border-white/20 bg-white/5 text-white hover:bg-white/15'
            }`}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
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
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className={`border-t px-5 py-5 backdrop-blur-md md:hidden ${
            isLight
              ? 'border-[#C5CDD4]/60 bg-white/95 text-[#101C2C]'
              : 'border-white/15 bg-[#101C2C]/95 text-white'
          }`}
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex h-11 items-center rounded-md px-2 text-base font-medium transition-colors ${
                    isLight
                      ? 'text-[#171C22]/85 hover:bg-[#F5F6F7] hover:text-[#1246A0]'
                      : 'text-white/85 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div
            className={`mt-4 border-t pt-4 ${
              isLight ? 'border-[#C5CDD4]/60' : 'border-white/15'
            }`}
          >
            <a
              href="#milestone-end"
              onClick={() => setMenuOpen(false)}
              className={`inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-md border px-5 text-[13px] font-medium tracking-[0.04em] uppercase transition-colors ${
                isLight
                  ? 'border-[#101C2C] bg-[#101C2C] text-white hover:bg-[#1246A0]'
                  : 'border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/20'
              }`}
            >
              <span>Request a Quote</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </nav>
      )}
    </header>
  );
});
