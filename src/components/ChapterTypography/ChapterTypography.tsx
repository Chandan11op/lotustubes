import { forwardRef } from 'react';
import type { ChapterConfig } from '../../config/chapters';

export interface ChapterTypographyProps {
  chapter: ChapterConfig;
  align?: 'left' | 'right';
  className?: string;
}

/**
 * Oversized architectural typography for a product chapter.
 * Positioned in clean white space with controlled edge interaction behind foreground products.
 */
export const ChapterTypography = forwardRef<HTMLDivElement, ChapterTypographyProps>(
  function ChapterTypography({ chapter, align = 'left', className = '' }, ref) {
    const isRight = align === 'right';

    return (
      <div
        ref={ref}
        data-chapter-typo={chapter.id}
        className={`pointer-events-auto flex flex-col ${
          isRight ? 'items-start md:items-end md:text-right' : 'items-start text-left'
        } ${className}`}
      >
        <div className="overflow-hidden">
          <p
            data-typo-line
            className="font-['Inter'] text-xs font-semibold tracking-[0.22em] uppercase text-[#1246A0]"
          >
            {chapter.indexLabel}
          </p>
        </div>

        <h2 className="mt-2 font-['Manrope'] text-[38px] font-semibold leading-[1.02] tracking-[-0.03em] text-[#101C2C] sm:text-5xl lg:text-[58px] xl:text-[68px]">
          {chapter.headingLines.map((line) => (
            <span key={line} className="inline-block overflow-hidden pr-[0.22em] pb-[0.04em]">
              <span data-typo-line className="inline-block">
                {line}
              </span>
            </span>
          ))}
        </h2>

        <div
          className={`mt-2.5 flex flex-wrap items-center gap-x-6 gap-y-2 ${
            isRight ? 'md:justify-end' : 'justify-start'
          }`}
        >
          <div className="overflow-hidden">
            <p
              data-typo-line
              className="font-['Inter'] text-sm font-medium text-[#171C22]/80 sm:text-base"
            >
              {chapter.supportingCopy}
            </p>
          </div>

          <div className="overflow-hidden">
            <a
              data-typo-line
              href={chapter.ctaHref}
              className="inline-flex h-10 items-center gap-2 border-b border-[#101C2C]/35 pb-0.5 font-['Inter'] text-sm font-medium tracking-[0.02em] text-[#101C2C] transition-colors hover:border-[#1246A0] hover:text-[#1246A0]"
            >
              <span>{chapter.ctaLabel}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>
    );
  }
);
