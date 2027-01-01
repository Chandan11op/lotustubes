import { INDUSTRIES_CONFIG, INDUSTRIES_DATA } from './industries.data';

export type DecodedFrame = ImageBitmap | HTMLImageElement;

interface CacheEntry {
  frame: DecodedFrame;
  lastUsed: number;
}

const makeKey = (industryIdx: number, frameIdx: number) => `${industryIdx}:${frameIdx}`;

function releaseDecoded(frame: DecodedFrame) {
  if (typeof ImageBitmap !== 'undefined' && frame instanceof ImageBitmap) {
    frame.close();
  }
}

export function getDecodedSize(frame: DecodedFrame): [number, number] {
  if (frame instanceof HTMLImageElement) {
    return [frame.naturalWidth, frame.naturalHeight];
  }
  return [frame.width, frame.height];
}

function getAdaptiveCacheLimit(isMobile: boolean): { maxCached: number; concurrency: number } {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : null;
  const mem = nav?.deviceMemory;
  const cfg = isMobile ? INDUSTRIES_CONFIG.cache.mobile : INDUSTRIES_CONFIG.cache.desktop;
  const lowMem = typeof mem === 'number' && mem <= (isMobile ? 2 : 4);
  return {
    maxCached: lowMem ? cfg.lowMemMaxCached : cfg.maxCachedFrames,
    concurrency: cfg.concurrency,
  };
}

async function decodeImageUrl(url: string, signal: AbortSignal): Promise<DecodedFrame> {
  if (typeof createImageBitmap === 'function') {
    const res = await fetch(url, { signal, cache: 'force-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status} loading ${url}`);
    const blob = await res.blob();
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    return await createImageBitmap(blob);
  }

  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    const onAbort = () => {
      img.src = '';
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    img.onload = () => {
      signal.removeEventListener('abort', onAbort);
      resolve(img);
    };
    img.onerror = () => {
      signal.removeEventListener('abort', onAbort);
      reject(new Error(`Failed to decode ${url}`));
    };
    img.src = url;
  });
}

/**
 * Bounded adaptive LRU frame cache (~24–32 frames desktop, ~10–14 mobile).
 * Only pins the currently relevant transition boundary frame(s), properly closes
 * evicted ImageBitmaps, and aborts obsolete requests on rapid scroll changes.
 */
export class AdaptiveIndustryFrameCache {
  private cache = new Map<string, CacheEntry>();
  private inflight = new Map<string, AbortController>();
  private pinnedKeys = new Set<string>();
  private queue: Array<{ industryIdx: number; frameIdx: number; priority: number }> = [];
  private useClock = 0;
  private maxCached: number = INDUSTRIES_CONFIG.cache.desktop.maxCachedFrames;
  private concurrency: number = INDUSTRIES_CONFIG.cache.desktop.concurrency;
  private disposed = false;
  private onFrameReady: (industryIdx: number, frameIdx: number) => void;

  constructor(onFrameReady: (industryIdx: number, frameIdx: number) => void) {
    this.onFrameReady = onFrameReady;
  }

  private setLimits(isMobile: boolean) {
    const { maxCached, concurrency } = getAdaptiveCacheLimit(isMobile);
    this.maxCached = maxCached;
    this.concurrency = concurrency;
  }

  /** Preload first frames of Pharma shortly before Scene 05 letter-O zoom-through. */
  scheduleZoomPreload(isMobile: boolean) {
    if (this.disposed) return;
    this.setLimits(isMobile);
    this.pinnedKeys.clear();
    this.pinnedKeys.add(makeKey(0, 0));

    const targets: Array<{ industryIdx: number; frameIdx: number; priority: number }> = [];
    for (let i = 0; i < 6; i++) {
      targets.push({ industryIdx: 0, frameIdx: i, priority: -1000 + i });
    }
    this.applyQueue(targets, false);
  }

  /** Direction-aware sliding window for sequential industry playback + portal preload. */
  scheduleSequenceWindow(
    industryIdx: number,
    targetFrame: number,
    direction: 1 | -1,
    preloadNextIndustry: boolean,
    isMobile: boolean
  ) {
    if (this.disposed) return;
    this.setLimits(isMobile);

    const cfg = isMobile ? INDUSTRIES_CONFIG.cache.mobile : INDUSTRIES_CONFIG.cache.desktop;
    const spec = INDUSTRIES_DATA[industryIdx];
    if (!spec || spec.frameCount === 0) return;

    const clamped = Math.min(spec.frameCount - 1, Math.max(0, targetFrame));
    const hasNext = industryIdx < INDUSTRIES_DATA.length - 1;

    // Pin strictly current frame and active incoming boundary frame 0 (never accumulate all 6)
    this.pinnedKeys.clear();
    this.pinnedKeys.add(makeKey(industryIdx, clamped));
    if (preloadNextIndustry && hasNext) {
      this.pinnedKeys.add(makeKey(industryIdx + 1, 0));
    }

    const targets: Array<{ industryIdx: number; frameIdx: number; priority: number }> = [
      { industryIdx, frameIdx: clamped, priority: -1000 },
    ];
    const keepKeys = new Set<string>(this.pinnedKeys);

    if (preloadNextIndustry && hasNext) {
      const nextSpec = INDUSTRIES_DATA[industryIdx + 1];
      const preloadCount = Math.min(nextSpec.frameCount, isMobile ? 4 : 8);
      for (let i = 0; i < preloadCount; i++) {
        targets.push({ industryIdx: industryIdx + 1, frameIdx: i, priority: -700 + i });
        keepKeys.add(makeKey(industryIdx + 1, i));
      }
    }

    for (let step = 1; step <= cfg.aheadBuffer; step++) {
      const f = clamped + direction * step;
      if (f >= 0 && f < spec.frameCount) {
        targets.push({ industryIdx, frameIdx: f, priority: step });
        keepKeys.add(makeKey(industryIdx, f));
      }
    }
    for (let step = 1; step <= cfg.behindBuffer; step++) {
      const f = clamped - direction * step;
      if (f >= 0 && f < spec.frameCount) {
        targets.push({ industryIdx, frameIdx: f, priority: step * 2.4 });
        keepKeys.add(makeKey(industryIdx, f));
      }
    }

    // Abort obsolete pending fetches outside current buffer
    for (const [key, ctrl] of this.inflight.entries()) {
      if (!keepKeys.has(key)) {
        ctrl.abort();
        this.inflight.delete(key);
      }
    }

    this.applyQueue(targets, true);
  }

  getExactFrame(industryIdx: number, frameIdx: number): DecodedFrame | null {
    const entry = this.cache.get(makeKey(industryIdx, frameIdx));
    if (!entry) return null;
    entry.lastUsed = ++this.useClock;
    return entry.frame;
  }

  getBestFrame(industryIdx: number, frameIdx: number): DecodedFrame | null {
    const spec = INDUSTRIES_DATA[industryIdx];
    if (!spec || spec.frameCount === 0) return null;
    const clamped = Math.min(spec.frameCount - 1, Math.max(0, frameIdx));
    const exact = this.cache.get(makeKey(industryIdx, clamped));
    if (exact) {
      exact.lastUsed = ++this.useClock;
      return exact.frame;
    }

    const maxDist = Math.max(clamped, spec.frameCount - 1 - clamped);
    for (let d = 1; d <= maxDist; d++) {
      if (clamped - d >= 0) {
        const back = this.cache.get(makeKey(industryIdx, clamped - d));
        if (back) {
          back.lastUsed = ++this.useClock;
          return back.frame;
        }
      }
      if (clamped + d < spec.frameCount) {
        const fwd = this.cache.get(makeKey(industryIdx, clamped + d));
        if (fwd) {
          fwd.lastUsed = ++this.useClock;
          return fwd.frame;
        }
      }
    }
    return null;
  }

  dispose() {
    this.disposed = true;
    this.queue = [];
    this.inflight.forEach((ctrl) => ctrl.abort());
    this.inflight.clear();
    this.cache.forEach((entry) => releaseDecoded(entry.frame));
    this.cache.clear();
  }

  private applyQueue(
    rawTargets: Array<{ industryIdx: number; frameIdx: number; priority: number }>,
    replace: boolean
  ) {
    const dedup = new Map<string, { industryIdx: number; frameIdx: number; priority: number }>();

    if (!replace) {
      for (const item of this.queue) {
        dedup.set(makeKey(item.industryIdx, item.frameIdx), item);
      }
    }

    for (const item of rawTargets) {
      const k = makeKey(item.industryIdx, item.frameIdx);
      if (this.cache.has(k) || this.inflight.has(k)) continue;
      const existing = dedup.get(k);
      if (!existing || item.priority < existing.priority) {
        dedup.set(k, item);
      }
    }

    this.queue = Array.from(dedup.values()).sort((a, b) => a.priority - b.priority);
    this.evictIfNeeded();
    this.pump();
  }

  private pump() {
    while (!this.disposed && this.inflight.size < this.concurrency && this.queue.length > 0) {
      const next = this.queue.shift()!;
      const key = makeKey(next.industryIdx, next.frameIdx);
      if (this.cache.has(key) || this.inflight.has(key)) continue;

      const url = INDUSTRIES_DATA[next.industryIdx]?.frames[next.frameIdx];
      if (!url) continue;

      const ctrl = new AbortController();
      this.inflight.set(key, ctrl);

      decodeImageUrl(url, ctrl.signal)
        .then((decoded) => {
          this.inflight.delete(key);
          if (this.disposed || ctrl.signal.aborted) {
            releaseDecoded(decoded);
            return;
          }
          const prev = this.cache.get(key);
          if (prev) releaseDecoded(prev.frame);
          this.cache.set(key, { frame: decoded, lastUsed: ++this.useClock });
          this.evictIfNeeded();
          this.onFrameReady(next.industryIdx, next.frameIdx);
          this.pump();
        })
        .catch(() => {
          this.inflight.delete(key);
          if (!this.disposed) this.pump();
        });
    }
  }

  private evictIfNeeded() {
    if (this.cache.size <= this.maxCached) return;
    const entries = Array.from(this.cache.entries()).filter(([k]) => !this.pinnedKeys.has(k));
    entries.sort((a, b) => a[1].lastUsed - b[1].lastUsed);

    while (this.cache.size > this.maxCached && entries.length > 0) {
      const [key, entry] = entries.shift()!;
      releaseDecoded(entry.frame);
      this.cache.delete(key);
    }
  }
}
