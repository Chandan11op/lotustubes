import { forwardRef, useImperativeHandle, useRef } from 'react';
import { INDUSTRIES_CONFIG, type IndustryItem } from './industries.data';

export interface TypographyHandle {
  updateMotion: (
    industryIndex: number,
    conceptualFrame: number,
    entryReveal: number,
    reducedMotion: boolean
  ) => void;
}

interface IndustryTypographyProps {
  industry: IndustryItem;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutCubic = (v: number) => {
  const c = clamp01(v);
  return 1 - Math.pow(1 - c, 3);
};
const easeInCubic = (v: number) => {
  const c = clamp01(v);
  return c * c * c;
};

export const IndustryTypography = forwardRef<TypographyHandle, IndustryTypographyProps>(
  function IndustryTypography({ industry }, ref) {
    const metaRef = useRef<HTMLDivElement | null>(null);
    const line1Ref = useRef<HTMLSpanElement | null>(null);
    const line2Ref = useRef<HTMLSpanElement | null>(null);
    const descRef = useRef<HTMLParagraphElement | null>(null);
    const productsRef = useRef<HTMLParagraphElement | null>(null);

    useImperativeHandle(
      ref,
      () => ({
        updateMotion(industryIndex, conceptualFrame, entryReveal, reducedMotion) {
          const meta = metaRef.current;
          const l1 = line1Ref.current;
          const l2 = line2Ref.current;
          const desc = descRef.current;
          const prod = productsRef.current;
          if (!meta || !l1 || !l2 || !desc || !prod) return;

          const [entryStart, entryEnd] = INDUSTRIES_CONFIG.typographyEntryFrames;
          const [exitStart, exitEnd] = INDUSTRIES_CONFIG.typographyExitFrames;
          const hasExit = industryIndex < 5;

          if (reducedMotion) {
            let opacity = industryIndex === 0 ? entryReveal : 1;
            if (industryIndex > 0 && conceptualFrame < entryEnd) {
              opacity = clamp01((conceptualFrame - entryStart) / (entryEnd - entryStart));
            }
            if (hasExit && conceptualFrame >= exitStart) {
              opacity = 1 - clamp01((conceptualFrame - exitStart) / (exitEnd - exitStart));
            }

            [meta, l1, l2, desc, prod].forEach((el) => {
              el.style.opacity = String(opacity);
              el.style.transform = 'none';
            });
            return;
          }

          // Hidden completely during Frames 101..145 light-speed transition (Industries 01..05)
          if (hasExit && conceptualFrame > exitEnd) {
            meta.style.opacity = '0';
            l1.style.opacity = '0';
            l2.style.opacity = '0';
            desc.style.opacity = '0';
            prod.style.opacity = '0';
            return;
          }

          // Frames 86..100: Outgoing typography retraction
          if (hasExit && conceptualFrame >= exitStart) {
            const outP = clamp01((conceptualFrame - exitStart) / (exitEnd - exitStart));
            const outProd = 1 - easeInCubic(outP / 0.55);
            const outDesc = 1 - easeInCubic((outP - 0.08) / 0.58);
            const outL2 = 1 - easeInCubic((outP - 0.16) / 0.68);
            const outL1 = 1 - easeInCubic((outP - 0.24) / 0.68);
            const outMeta = 1 - easeInCubic((outP - 0.34) / 0.64);

            prod.style.opacity = String(outProd);
            prod.style.transform = `translate3d(0, ${(-(1 - outProd) * 12).toFixed(2)}px, 0)`;

            desc.style.opacity = String(outDesc);
            desc.style.transform = `translate3d(0, ${(-(1 - outDesc) * 14).toFixed(2)}px, 0)`;

            l2.style.opacity = String(outL2 > 0.02 ? 1 : 0);
            l2.style.transform = `translate3d(0, ${(-(1 - outL2) * 108).toFixed(2)}%, 0)`;

            l1.style.opacity = String(outL1 > 0.02 ? 1 : 0);
            l1.style.transform = `translate3d(0, ${(-(1 - outL1) * 108).toFixed(2)}%, 0)`;

            meta.style.opacity = String(outMeta);
            meta.style.transform = `translate3d(0, ${(-(1 - outMeta) * 10).toFixed(2)}px, 0)`;
            return;
          }

          // Frames 001..015: Incoming typography vertical mask reveal
          const inP =
            industryIndex === 0
              ? entryReveal
              : clamp01((conceptualFrame - entryStart) / Math.max(1, entryEnd - entryStart));

          if (inP < 1) {
            const eMeta = easeOutCubic(inP / 0.55);
            const eL1 = easeOutCubic((inP - 0.08) / 0.62);
            const eL2 = easeOutCubic((inP - 0.16) / 0.62);
            const eDesc = easeOutCubic((inP - 0.28) / 0.62);
            const eProd = easeOutCubic((inP - 0.38) / 0.62);

            meta.style.opacity = String(eMeta);
            meta.style.transform = `translate3d(0, ${((1 - eMeta) * 14).toFixed(2)}px, 0)`;

            l1.style.opacity = String(eL1 > 0.01 ? 1 : 0);
            l1.style.transform = `translate3d(0, ${((1 - eL1) * 108).toFixed(2)}%, 0)`;

            l2.style.opacity = String(eL2 > 0.01 ? 1 : 0);
            l2.style.transform = `translate3d(0, ${((1 - eL2) * 108).toFixed(2)}%, 0)`;

            desc.style.opacity = String(eDesc);
            desc.style.transform = `translate3d(0, ${((1 - eDesc) * 16).toFixed(2)}px, 0)`;

            prod.style.opacity = String(eProd);
            prod.style.transform = `translate3d(0, ${((1 - eProd) * 12).toFixed(2)}px, 0)`;
            return;
          }

          // Frames 016..085 (and 016..145 on Industry 06): Stable & crisp resting typography
          meta.style.opacity = '1';
          meta.style.transform = 'translate3d(0, 0, 0)';
          l1.style.opacity = '1';
          l1.style.transform = 'translate3d(0, 0%, 0)';
          l2.style.opacity = '1';
          l2.style.transform = 'translate3d(0, 0%, 0)';
          desc.style.opacity = '1';
          desc.style.transform = 'translate3d(0, 0, 0)';
          prod.style.opacity = '1';
          prod.style.transform = 'translate3d(0, 0, 0)';
        },
      }),
      []
    );

    const headingClass = `ind-heading ind-heading--${industry.titleSizeClass}`;

    return (
      <div
        className="ind-typography"
        style={{ '--ind-accent': industry.accentColor } as React.CSSProperties}
      >
        <div ref={metaRef} className="ind-meta-row">
          <span className="ind-eyebrow">
            <span className="ind-eyebrow-line" aria-hidden="true" />
            INDUSTRIES WE SERVE
          </span>
          <span className="ind-chapter-num" aria-label={`Chapter ${industry.number}`}>
            {industry.number}
          </span>
        </div>

        <h2 className={headingClass}>
          <span className="ind-line-mask">
            <span ref={line1Ref} className="ind-line-inner">
              {industry.lines[0]}
            </span>
          </span>
          <span className="ind-line-mask">
            <span ref={line2Ref} className="ind-line-inner">
              {industry.lines[1]}
            </span>
          </span>
        </h2>

        <p ref={descRef} className="ind-description">
          {industry.description}
        </p>

        <p ref={productsRef} className="ind-products">
          {industry.products}
        </p>
      </div>
    );
  }
);
