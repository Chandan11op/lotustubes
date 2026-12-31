import { forwardRef } from 'react';

export interface ForegroundProductProps {
  src: string;
  alt: string;
  className?: string;
  ambientShadowRef?: React.Ref<HTMLDivElement>;
  contactShadowRef?: React.Ref<HTMLDivElement>;
  imageWrapperRef?: React.Ref<HTMLDivElement>;
  /** Controls alignment of the contact shadow under the product base. */
  shadowAlign?: 'right' | 'left';
  /** Optional explicit transform origin for geometry match-cut scaling. */
  transformOrigin?: string;
}

/**
 * Photorealistic foreground stainless-steel product layer.
 * Separates ambient depth shadow, tight contact shadow, and clipped image wrapper
 * so GSAP timelines can drive physical emergence, occlusion, and match-cut scaling.
 */
export const ForegroundProduct = forwardRef<HTMLDivElement, ForegroundProductProps>(
  function ForegroundProduct(
    {
      src,
      alt,
      className = '',
      ambientShadowRef,
      contactShadowRef,
      imageWrapperRef,
      shadowAlign = 'right',
      transformOrigin,
    },
    ref
  ) {
    return (
      <div
        ref={ref}
        style={transformOrigin ? { transformOrigin } : undefined}
        className={`pointer-events-none relative select-none ${className}`}
      >
        {/* Layered environmental ambient shadow */}
        <div
          ref={ambientShadowRef}
          aria-hidden="true"
          className={`absolute -bottom-[5%] h-[18%] w-[82%] rounded-full bg-[#101C2C]/28 blur-2xl ${
            shadowAlign === 'right' ? 'right-[5%]' : 'left-[5%]'
          }`}
        />

        {/* Tight contact shadow anchoring the steel base across the frame edge */}
        <div
          ref={contactShadowRef}
          aria-hidden="true"
          className={`absolute bottom-[1%] h-[7%] w-[52%] rounded-full bg-[#09121D]/48 blur-md ${
            shadowAlign === 'right' ? 'right-[15%]' : 'left-[15%]'
          }`}
        />

        {/* Clipped reveal container for the transparent product cutout */}
        <div ref={imageWrapperRef} className="relative w-full">
          <img
            src={src}
            alt={alt}
            loading="eager"
            decoding="sync"
            className="block h-auto w-full object-contain"
          />
        </div>
      </div>
    );
  }
);
