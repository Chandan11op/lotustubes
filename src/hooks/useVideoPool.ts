import { useCallback, useRef } from 'react';

export interface VideoPoolControls {
  registerVideo: (chapterIndex: number, el: HTMLVideoElement | null) => void;
  syncActiveChapter: (activeIndex: number) => void;
}

/**
 * Keeps only the current and immediately adjacent chapter videos playing,
 * pausing all inactive slots to minimize decoder & GPU overhead.
 */
export function useVideoPool(): VideoPoolControls {
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());
  const lastActiveRef = useRef<number>(-1);

  const registerVideo = useCallback((chapterIndex: number, el: HTMLVideoElement | null) => {
    if (el) {
      videoRefs.current.set(chapterIndex, el);
    } else {
      videoRefs.current.delete(chapterIndex);
    }
  }, []);

  const syncActiveChapter = useCallback((activeIndex: number) => {
    if (lastActiveRef.current === activeIndex) return;
    lastActiveRef.current = activeIndex;

    videoRefs.current.forEach((video, idx) => {
      const shouldPlay = idx === activeIndex || idx === activeIndex + 1;
      if (shouldPlay) {
        if (video.paused) {
          video.play().catch(() => {
            // Browser autoplay policy fallback handled by poster image
          });
        }
      } else if (!video.paused) {
        video.pause();
      }
    });
  }, []);

  return { registerVideo, syncActiveChapter };
}
