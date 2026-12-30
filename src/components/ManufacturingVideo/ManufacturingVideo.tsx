import { forwardRef, useState } from 'react';

export interface ManufacturingVideoProps {
  src: string;
  posterSrc: string;
  isPrimary?: boolean;
  className?: string;
}

/**
 * Muted inline looping manufacturing footage with poster and clean industrial fallback.
 */
export const ManufacturingVideo = forwardRef<HTMLVideoElement, ManufacturingVideoProps>(
  function ManufacturingVideo({ src, posterSrc, isPrimary = false, className = '' }, ref) {
    const [ready, setReady] = useState(false);
    const [hasError, setHasError] = useState(false);

    return (
      <div className={`relative h-full w-full overflow-hidden bg-[#101C2C] ${className}`}>
        {/* Fallback tonal steel backdrop if neither poster nor video loads */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#171C22] via-[#101C2C] to-[#0A131E]"
        />

        {!hasError && (
          <img
            src={posterSrc}
            alt=""
            aria-hidden="true"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        <video
          ref={ref}
          src={src}
          poster={posterSrc}
          preload={isPrimary ? 'auto' : 'metadata'}
          autoPlay={isPrimary}
          muted
          loop
          playsInline
          onLoadedData={() => setReady(true)}
          onCanPlay={() => setReady(true)}
          onError={() => setHasError(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            ready && !hasError ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }
);
