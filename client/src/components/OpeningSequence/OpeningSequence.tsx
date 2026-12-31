import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  LOTUS_PETALS,
  LOTUS_VIEWBOX_WIDTH,
  LOTUS_VISUAL_CENTER_X,
  LOTUS_VISUAL_CENTER_Y,
  getPetalsInPaintOrder,
} from '../../lib/lotusLogoGeometry';
import { LotusGradientDefs } from './LotusGradientDefs';

let hasOpeningPlayed = false;

export interface OpeningSequenceProps {
  /** Fired as the expanding 5-petal silhouette approaches full-viewport reveal. */
  onRevealStart?: () => void;
  /** Fired once the overlay completes and unmounts. */
  onComplete?: () => void;
  /** Allow forcing replay in isolated previews or tests. */
  ignoreNavigationGuard?: boolean;
}

function getTargetWidth(vw: number) {
  return Math.min(250, Math.max(156, vw * 0.22));
}

function computeTargetScale(vw: number, vh: number, baseScale: number) {
  // Inscribed solid center-petal region around (528.5, 245.5) in 1057x478 SVG space:
  // ~65 units half-width, ~52 units half-height stays 100% inside petal-3 across 16:9 & 9:16.
  const scaleX = vw / 2 / (65 * baseScale);
  const scaleY = vh / 2 / (52 * baseScale);
  return Math.ceil(Math.max(scaleX, scaleY) * 1.15);
}

/**
 * Experience 01: Original 5-petal Lotus entrance on pure white.
 * 1. Petals wipe in sequentially left-to-right from slightly separated offsets.
 * 2. Petals glide inward into the exact resting Lotus emblem and settle briefly.
 * 3. Unified 5-petal SVG silhouette expands symmetrically from visual centre to reveal Stage 02.
 */
export function OpeningSequence({
  onRevealStart,
  onComplete,
  ignoreNavigationGuard = false,
}: OpeningSequenceProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const maskId = `${uid}-lotus-mask`;

  const [shouldRender, setShouldRender] = useState(
    () => ignoreNavigationGuard || !hasOpeningPlayed
  );
  const [viewport, setViewport] = useState(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 1440,
    vh: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const emblemZoomRef = useRef<SVGGElement | null>(null);
  const maskZoomRef = useRef<SVGGElement | null>(null);
  const emblemFadeRef = useRef<SVGGElement | null>(null);
  const emblemPetalRefs = useRef<Array<SVGGElement | null>>([]);
  const maskPetalRefs = useRef<Array<SVGGElement | null>>([]);
  const clipRectRefs = useRef<Array<SVGRectElement | null>>([]);

  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;

  const paintOrderPetals = useMemo(() => getPetalsInPaintOrder(), []);

  useEffect(() => {
    if (!shouldRender) return;
    const el = overlayRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport({ vw: rect.width, vh: rect.height });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [shouldRender]);

  useLayoutEffect(() => {
    if (!shouldRender) {
      onRevealStartRef.current?.();
      onCompleteRef.current?.();
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      hasOpeningPlayed = true;
      setShouldRender(false);
      onRevealStartRef.current?.();
      onCompleteRef.current?.();
      return;
    }

    const emblemZoom = emblemZoomRef.current;
    const maskZoom = maskZoomRef.current;
    const emblemFade = emblemFadeRef.current;
    if (!emblemZoom || !maskZoom || !emblemFade) return;

    const applyZoom = (zoomMultiplier: number) => {
      const { vw, vh } = viewportRef.current;
      const baseScale = getTargetWidth(vw) / LOTUS_VIEWBOX_WIDTH;
      const totalScale = baseScale * zoomMultiplier;
      const transform = `translate(${vw / 2}, ${vh / 2}) scale(${totalScale}) translate(${-LOTUS_VISUAL_CENTER_X}, ${-LOTUS_VISUAL_CENTER_Y})`;
      emblemZoom.setAttribute('transform', transform);
      maskZoom.setAttribute('transform', transform);
    };

    const { vw, vh } = viewportRef.current;
    const baseScale = getTargetWidth(vw) / LOTUS_VIEWBOX_WIDTH;
    const targetZoom = computeTargetScale(vw, vh, baseScale);

    const zoomProxy = { scale: 1 };
    let revealTriggered = false;

    const ctx = gsap.context(() => {
      applyZoom(1);
      gsap.set(emblemFade, { opacity: 1 });

      LOTUS_PETALS.forEach((petal, idx) => {
        const clipRect = clipRectRefs.current[idx];
        const ePetal = emblemPetalRefs.current[idx];
        const mPetal = maskPetalRefs.current[idx];
        if (clipRect) {
          gsap.set(clipRect, { attr: { width: 0 } });
        }
        if (ePetal) {
          gsap.set(ePetal, { x: petal.initialOffsetX });
        }
        if (mPetal) {
          gsap.set(mPetal, { x: petal.initialOffsetX });
        }
      });

      const tl = gsap.timeline({
        onComplete: () => {
          hasOpeningPlayed = true;
          setShouldRender(false);
          onCompleteRef.current?.();
        },
      });

      // 0.00s - 0.56s: Sequential left-to-right petal reveal from separated offsets
      LOTUS_PETALS.forEach((petal, idx) => {
        const clipRect = clipRectRefs.current[idx];
        const ePetal = emblemPetalRefs.current[idx];
        const mPetal = maskPetalRefs.current[idx];
        const revealAt = idx * 0.07;

        if (clipRect) {
          tl.to(
            clipRect,
            {
              attr: { width: petal.clipBounds.width },
              duration: 0.28,
              ease: 'power2.out',
            },
            revealAt
          );
        }

        // 0.24s - 0.68s: Gently glide petals inward into the exact Lotus emblem
        const targets = [ePetal, mPetal].filter((el): el is SVGGElement => Boolean(el));
        if (targets.length > 0 && petal.initialOffsetX !== 0) {
          tl.to(
            targets,
            {
              x: 0,
              duration: 0.42,
              ease: 'power2.inOut',
            },
            0.26 + idx * 0.03
          );
        }
      });

      // 0.72s - 0.86s: Brief settle on completed emblem, then expand symmetrically (~1.92s total)
      tl.to(
        zoomProxy,
        {
          scale: targetZoom,
          duration: 1.06,
          ease: 'power3.in',
          onUpdate: function () {
            applyZoom(zoomProxy.scale);
            if (!revealTriggered && this.progress() >= 0.84) {
              revealTriggered = true;
              onRevealStartRef.current?.();
            }
          },
        },
        0.86
      ).to(
        emblemFade,
        {
          opacity: 0,
          duration: 0.46,
          ease: 'power2.inOut',
        },
        0.92
      );
    }, overlayRef);

    return () => ctx.revert();
  }, [shouldRender]);

  if (!shouldRender) return null;

  const { vw, vh } = viewport;
  const baseScale = getTargetWidth(vw) / LOTUS_VIEWBOX_WIDTH;
  const initialTransform = `translate(${vw / 2}, ${vh / 2}) scale(${baseScale}) translate(${-LOTUS_VISUAL_CENTER_X}, ${-LOTUS_VISUAL_CENTER_Y})`;

  return (
    <div
      ref={overlayRef}
      data-testid="opening-sequence"
      aria-hidden="true"
      className="fixed inset-0 z-50 overflow-hidden select-none"
    >
      <svg
        className="block h-full w-full"
        viewBox={`0 0 ${vw} ${vh}`}
        preserveAspectRatio="none"
      >
        <defs>
          <LotusGradientDefs idPrefix={`${uid}-emblem`} />
          {LOTUS_PETALS.map((petal, idx) => (
            <clipPath key={`clip-${petal.id}`} id={`${uid}-clip-${petal.id}`}>
              <rect
                ref={(el) => {
                  clipRectRefs.current[idx] = el;
                }}
                x={petal.clipBounds.x}
                y={petal.clipBounds.y}
                width={0}
                height={petal.clipBounds.height}
              />
            </clipPath>
          ))}

          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={vw} height={vh}>
            <rect x="0" y="0" width={vw} height={vh} fill="#ffffff" />
            <g ref={maskZoomRef} transform={initialTransform}>
              {paintOrderPetals.map((petal) => (
                <g
                  key={`mask-${petal.id}`}
                  ref={(el) => {
                    maskPetalRefs.current[petal.index] = el;
                  }}
                  clipPath={`url(#${uid}-clip-${petal.id})`}
                >
                  <path d={petal.path} fill="#000000" />
                </g>
              ))}
            </g>
          </mask>
        </defs>

        {/* Pure-white full-screen canvas with expanding 5-petal silhouette cutout */}
        <rect x="0" y="0" width={vw} height={vh} fill="#ffffff" mask={`url(#${maskId})`} />

        {/* Exact original 5-petal Lotus emblem */}
        <g ref={emblemZoomRef} transform={initialTransform}>
          <g ref={emblemFadeRef}>
            {paintOrderPetals.map((petal) => {
              const bodyFill = `url(#${uid}-emblem-${petal.bodyGradientId})`;
              const facetFill = petal.facetGradientId
                ? `url(#${uid}-emblem-${petal.facetGradientId})`
                : undefined;

              return (
                <g
                  key={`emblem-${petal.id}`}
                  ref={(el) => {
                    emblemPetalRefs.current[petal.index] = el;
                  }}
                  data-testid={`opening-${petal.id}`}
                  clipPath={`url(#${uid}-clip-${petal.id})`}
                >
                  {petal.leftFacetPath && petal.rightFacetPath ? (
                    <>
                      <path d={petal.path} fill={bodyFill} />
                      <path d={petal.leftFacetPath} fill={bodyFill} />
                      <path d={petal.rightFacetPath} fill={facetFill} />
                    </>
                  ) : (
                    <>
                      <path d={petal.path} fill={bodyFill} />
                      {petal.topFacetPath && facetFill && (
                        <path d={petal.topFacetPath} fill={facetFill} />
                      )}
                    </>
                  )}
                </g>
              );
            })}
          </g>
        </g>
      </svg>
    </div>
  );
}
