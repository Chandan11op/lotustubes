import { ALL_FRAME_URLS, INDUSTRIES_CONFIG, TOTAL_GLOBAL_FRAMES } from './industries.data';

export type DecodedFrame = ImageBitmap | HTMLImageElement;

interface CacheEntry {
  frame: DecodedFrame;
  lastUsed: number;
}

function releaseFrame(frame: DecodedFrame) {
  if (typeof ImageBitmap !== 'undefined' && frame instanceof ImageBitmap) {
    frame.close();
  }
}

async function decodeFrame(url: string, signal: AbortSignal): Promise<DecodedFrame> {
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
      reject(new Error(`Failed to load ${url}`));
    };
    img.src = url;
  });
}

export class FrameSequenceLoader {
  private cache = new Map<number, CacheEntry>();
  private inflight = new Map<number, AbortController>();
  private queue: number[] = [];
  private useClock = 0;
  private currentTarget = 0;
  private direction: 1 | -1 = 1;
  private urgentSet = new Set<number>();
  private minWindow = 0;
  private maxWindow = 0;
  private maxCached: number = INDUSTRIES_CONFIG.frameLoading.desktop.maxCachedFrames;
  private concurrency: number = INDUSTRIES_CONFIG.frameLoading.desktop.concurrency;
  private disposed = false;
  private onFrameReady: (globalIndex: number) => void;

  constructor(onFrameReady: (globalIndex: number) => void) {
    this.onFrameReady = onFrameReady;
  }

  preloadPoster(globalIndex: number) {
    if (this.disposed) return;
    if (globalIndex < 0 || globalIndex >= TOTAL_GLOBAL_FRAMES) return;
    if (this.cache.has(globalIndex) || this.inflight.has(globalIndex)) return;
    this.urgentSet.add(globalIndex);
    this.queue = [globalIndex];
    this.pump();
  }

  updateWindow(
    targetGlobalIndex: number,
    direction: 1 | -1,
    urgentGlobalIndices: number[],
    isMobile: boolean
  ) {
    if (this.disposed || TOTAL_GLOBAL_FRAMES === 0) return;

    const cfg = isMobile
      ? INDUSTRIES_CONFIG.frameLoading.mobile
      : INDUSTRIES_CONFIG.frameLoading.desktop;

    this.currentTarget = Math.min(TOTAL_GLOBAL_FRAMES - 1, Math.max(0, targetGlobalIndex));
    this.direction = direction;
    this.maxCached = cfg.maxCachedFrames;
    this.concurrency = cfg.concurrency;

    const ahead = cfg.aheadBuffer;
    const behind = cfg.behindBuffer;
    this.minWindow = Math.max(0, this.currentTarget - (direction >= 0 ? behind : ahead));
    this.maxWindow = Math.min(
      TOTAL_GLOBAL_FRAMES - 1,
      this.currentTarget + (direction >= 0 ? ahead : behind)
    );

    this.urgentSet = new Set(
      urgentGlobalIndices.filter((idx) => idx >= 0 && idx < TOTAL_GLOBAL_FRAMES)
    );

    // Abort obsolete pending requests outside active buffer & urgent targets
    for (const [idx, ctrl] of this.inflight.entries()) {
      const inRange = idx >= this.minWindow && idx <= this.maxWindow;
      if (!inRange && !this.urgentSet.has(idx)) {
        ctrl.abort();
        this.inflight.delete(idx);
      }
    }

    // Build prioritized load list: target -> urgent -> directional ahead -> behind
    const candidates = new Set<number>();
    candidates.add(this.currentTarget);
    this.urgentSet.forEach((u) => candidates.add(u));

    for (let step = 1; step <= ahead; step++) {
      const idx = this.currentTarget + this.direction * step;
      if (idx >= 0 && idx < TOTAL_GLOBAL_FRAMES) candidates.add(idx);
    }
    for (let step = 1; step <= behind; step++) {
      const idx = this.currentTarget - this.direction * step;
      if (idx >= 0 && idx < TOTAL_GLOBAL_FRAMES) candidates.add(idx);
    }

    const nextQueue: number[] = [];
    candidates.forEach((idx) => {
      if (!this.cache.has(idx) && !this.inflight.has(idx)) {
        nextQueue.push(idx);
      }
    });

    nextQueue.sort((a, b) => this.scorePriority(a) - this.scorePriority(b));
    this.queue = nextQueue;
    this.evictIfNeeded();
    this.pump();
  }

  getBestFrame(
    globalIndex: number,
    industryStart: number,
    industryEnd: number
  ): { frame: DecodedFrame; exact: boolean } | null {
    const exact = this.cache.get(globalIndex);
    if (exact) {
      exact.lastUsed = ++this.useClock;
      return { frame: exact.frame, exact: true };
    }

    // Fallback to nearest already-decoded frame within the same industry
    const maxDist = Math.max(globalIndex - industryStart, industryEnd - globalIndex);
    for (let d = 1; d <= maxDist; d++) {
      const back = globalIndex - d;
      if (back >= industryStart) {
        const entry = this.cache.get(back);
        if (entry) {
          entry.lastUsed = ++this.useClock;
          return { frame: entry.frame, exact: false };
        }
      }
      const fwd = globalIndex + d;
      if (fwd <= industryEnd) {
        const entry = this.cache.get(fwd);
        if (entry) {
          entry.lastUsed = ++this.useClock;
          return { frame: entry.frame, exact: false };
        }
      }
    }

    return null;
  }

  getCachedCount(): number {
    return this.cache.size;
  }

  dispose() {
    this.disposed = true;
    this.queue = [];
    this.inflight.forEach((ctrl) => ctrl.abort());
    this.inflight.clear();
    this.cache.forEach((entry) => releaseFrame(entry.frame));
    this.cache.clear();
  }

  private scorePriority(idx: number): number {
    if (idx === this.currentTarget) return -1000;
    if (this.urgentSet.has(idx)) return -500 + Math.abs(idx - this.currentTarget);
    const delta = idx - this.currentTarget;
    const aligned = (delta >= 0 && this.direction >= 0) || (delta <= 0 && this.direction < 0);
    return Math.abs(delta) * (aligned ? 1 : 2.5);
  }

  private pump() {
    while (!this.disposed && this.inflight.size < this.concurrency && this.queue.length > 0) {
      const idx = this.queue.shift()!;
      if (this.cache.has(idx) || this.inflight.has(idx)) continue;
      const url = ALL_FRAME_URLS[idx];
      if (!url) continue;

      const ctrl = new AbortController();
      this.inflight.set(idx, ctrl);

      decodeFrame(url, ctrl.signal)
        .then((decoded) => {
          this.inflight.delete(idx);
          if (this.disposed || ctrl.signal.aborted) {
            releaseFrame(decoded);
            return;
          }

          const withinSlack = idx >= this.minWindow - 6 && idx <= this.maxWindow + 6;
          if (!withinSlack && !this.urgentSet.has(idx)) {
            releaseFrame(decoded);
            return;
          }

          const existing = this.cache.get(idx);
          if (existing) releaseFrame(existing.frame);
          this.cache.set(idx, { frame: decoded, lastUsed: ++this.useClock });
          this.evictIfNeeded();
          this.onFrameReady(idx);
          this.pump();
        })
        .catch(() => {
          this.inflight.delete(idx);
          if (!this.disposed) this.pump();
        });
    }
  }

  private evictIfNeeded() {
    if (this.cache.size <= this.maxCached) return;

    const entries = Array.from(this.cache.entries());
    entries.sort(([idxA, a], [idxB, b]) => {
      const protA = idxA === this.currentTarget || this.urgentSet.has(idxA) ? 1 : 0;
      const protB = idxB === this.currentTarget || this.urgentSet.has(idxB) ? 1 : 0;
      if (protA !== protB) return protA - protB;

      const distA = Math.abs(idxA - this.currentTarget);
      const distB = Math.abs(idxB - this.currentTarget);
      if (distA !== distB) return distB - distA;

      return a.lastUsed - b.lastUsed;
    });

    while (this.cache.size > this.maxCached && entries.length > 0) {
      const [evictIdx, entry] = entries.shift()!;
      if (evictIdx === this.currentTarget) continue;
      releaseFrame(entry.frame);
      this.cache.delete(evictIdx);
    }
  }
}
