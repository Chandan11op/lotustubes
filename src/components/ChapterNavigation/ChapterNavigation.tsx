import { TOTAL_CATEGORIES, type ChapterConfig } from '../../config/chapters';

export interface ChapterNavigationProps {
  chapters: readonly ChapterConfig[];
  activeChapterIndex: number;
  visible: boolean;
  onSelectChapter: (index: number) => void;
}

/**
 * Restrained editorial chapter index for desktop & compact bottom indicator for mobile.
 * Supports direct jumping between implemented categories and a quiet bypass action.
 */
export function ChapterNavigation({
  chapters,
  activeChapterIndex,
  visible,
  onSelectChapter,
}: ChapterNavigationProps) {
  const activeChapter = chapters[activeChapterIndex] ?? chapters[0];

  return (
    <aside
      aria-label="Category chapters"
      data-testid="chapter-navigation"
      className={`pointer-events-none fixed inset-x-0 bottom-4 z-30 transition-opacity duration-300 md:inset-x-auto md:top-[60%] md:right-5 md:bottom-auto md:-translate-y-1/2 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Desktop vertical editorial index */}
      <div className="pointer-events-auto hidden flex-col items-end gap-2.5 rounded-sm border border-[#C5CDD4]/70 bg-white/92 px-3 py-3 backdrop-blur-sm md:flex">
        <div className="font-['Inter'] text-[11px] font-semibold tracking-[0.2em] text-[#101C2C]/70 tabular-nums">
          {String(activeChapterIndex + 1).padStart(2, '0')} /{' '}
          {String(TOTAL_CATEGORIES).padStart(2, '0')}
        </div>

        <nav aria-label="Jump to product chapter" className="flex flex-col items-end gap-1.5">
          {chapters.map((ch, idx) => {
            const isActive = idx === activeChapterIndex;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChapter(idx)}
                aria-current={isActive ? 'step' : undefined}
                className={`group flex cursor-pointer items-center gap-2.5 rounded px-1.5 py-1 text-right transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1246A0] ${
                  isActive
                    ? 'text-[#1246A0]'
                    : 'text-[#171C22]/55 hover:text-[#101C2C]'
                }`}
              >
                <span className="font-['Inter'] text-[11px] font-medium tracking-[0.04em]">
                  {ch.shortTitle}
                </span>
                <span
                  className={`h-[2px] transition-all duration-300 ${
                    isActive ? 'w-6 bg-[#1246A0]' : 'w-2.5 bg-[#C5CDD4] group-hover:w-4 group-hover:bg-[#101C2C]'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <a
          href="#milestone-end"
          className="mt-2 font-['Inter'] text-[11px] font-medium tracking-[0.06em] uppercase text-[#171C22]/65 underline decoration-[#C5CDD4] underline-offset-4 transition-colors hover:text-[#1246A0] hover:decoration-[#1246A0]"
        >
          View All Products ↗
        </a>
      </div>

      {/* Mobile compact pill bar */}
      <div className="pointer-events-auto mx-auto flex w-fit items-center gap-2 rounded-full border border-[#C5CDD4]/80 bg-white/95 px-3 py-1.5 shadow-sm backdrop-blur-sm md:hidden">
        {chapters.map((ch, idx) => {
          const isActive = idx === activeChapterIndex;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelectChapter(idx)}
              aria-current={isActive ? 'step' : undefined}
              className={`rounded-full px-2.5 py-1 font-['Inter'] text-[11px] font-medium transition-colors ${
                isActive
                  ? 'bg-[#101C2C] text-white'
                  : 'text-[#171C22]/70 hover:text-[#101C2C]'
              }`}
            >
              {String(idx + 1).padStart(2, '0')} · {ch.shortTitle.replace('Sanitary ', '')}
            </button>
          );
        })}
        <span className="h-3.5 w-px bg-[#C5CDD4]" aria-hidden="true" />
        <span className="pr-1 font-['Inter'] text-[10px] font-semibold tracking-[0.12em] text-[#1246A0] tabular-nums">
          {activeChapter.indexLabel}
        </span>
      </div>
    </aside>
  );
}
