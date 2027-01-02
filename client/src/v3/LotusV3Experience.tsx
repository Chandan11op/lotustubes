import { useEffect, useRef, useState } from 'react';
import './v3.css';

interface ChapterEntry {
  name: string;
  title: string;
  desc: string;
}

const V3_CHAPTERS: readonly ChapterEntry[] = [
  { name: 'Sanitary valves', title: 'Control', desc: 'Precision in every turn.' },
  { name: 'Sanitary fittings', title: 'Connect', desc: 'A clean fit at every joint.' },
  { name: 'Sanitary hose fittings', title: 'Flex', desc: 'Where rigid lines meet flexible hose.' },
  { name: 'Sanitary tank accessories', title: 'Equip', desc: 'From tank access to cleaning.' },
  { name: 'Sanitary tubes', title: 'Flow', desc: 'Follow the finish from end to end.' },
  { name: 'Sanitary pumps', title: 'Move', desc: 'At the heart of the process.' },
  { name: 'Sanitary gaskets', title: 'Seal', desc: 'A closer look at the seal.' },
  { name: 'Customised products', title: 'Observe', desc: 'Sight glasses sized for the job.' },
  { name: 'Data centre cooling', title: 'Cool', desc: 'Inside the cooling circuit.' },
  { name: 'Semiconductor', title: 'Refine', desc: 'Precision for process lines.' },
  { name: 'BA / EP tubes & fittings', title: 'Finish', desc: 'Bright annealed and electropolished.' },
];

interface PoolSlot {
  v: HTMLVideoElement;
  a: HTMLImageElement;
  b: HTMLImageElement;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

function loadImg(src: string): HTMLImageElement {
  const im = new Image();
  im.src = `/assets/v3/${src}`;
  return im;
}

function drawCoverInRect(
  ctx: CanvasRenderingContext2D,
  media: HTMLVideoElement | HTMLImageElement,
  rx: number,
  ry: number,
  rw: number,
  rh: number
) {
  const aw =
    media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
  const ah =
    media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
  if (!aw || !ah || rw <= 0 || rh <= 0) return;
  const z = Math.max(rw / aw, rh / ah);
  const dw = aw * z;
  const dh = ah * z;
  ctx.drawImage(media, rx + (rw - dw) * 0.5, ry + (rh - dh) * 0.5, dw, dh);
}

/**
 * Port of Lotus-V3/Lotus/index.html into ?lotus=v3:
 * - Single sticky canvas stage across 920vh native scroll
 * - Top-left navbar logo hidden on initial load (opacity: 0; pointer-events: none)
 *   until the full brand lockup forms in Step 3
 * - Dual-slot preloaded video pool + feathered foreground product shots (1end..11end)
 * - Unbroken pullback starting in Chapter 5 into full transparent brand.webp mask + live video
 */
export function LotusV3Experience() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const brandBadgeRef = useRef<HTMLSpanElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const skipRef = useRef<HTMLButtonElement | null>(null);
  const railRef = useRef<HTMLElement | null>(null);
  const playBtnRef = useRef<HTMLButtonElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const stateRef = useRef({
    p: 0,
    last: -1,
    paused:
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false,
    dirty: true,
    offscreenPaused: false,
    w: 0,
    h: 0,
    t0: 0,
  });

  const poolRef = useRef<Map<number, PoolSlot>>(new Map());

  const getHeroMaxY = () => {
    const main = mainRef.current;
    const h = main ? main.offsetHeight : document.documentElement.scrollHeight;
    return Math.max(1, h - window.innerHeight);
  };

  const jumpTo = (n: number) => {
    const maxY = getHeroMaxY();
    if (n >= 13) {
      // Smoothly advance right to the start of the Industries section below v3-main
      const h = mainRef.current?.offsetHeight ?? maxY;
      window.scrollTo({ top: h, behavior: 'instant' as ScrollBehavior });
      return;
    }
    window.scrollTo({
      top: (maxY * n) / 13,
      behavior: 'instant' as ScrollBehavior,
    });
  };

  const togglePlay = () => {
    const st = stateRef.current;
    st.paused = !st.paused;
    st.dirty = true;
    setIsPaused(st.paused);
    poolRef.current.forEach(({ v }, idx) => {
      if (idx === st.last && !st.paused) v.play().catch(() => {});
      else v.pause();
    });
  };

  useEffect(() => {
    const cn = canvasRef.current;
    if (!cn) return;
    const c = cn.getContext('2d');
    if (!c) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const st = stateRef.current;
    const pool = poolRef.current;
    let rafId = 0;
    let logoCanvas: HTMLCanvasElement | null = null;
    let scratchLayer: HTMLCanvasElement | null = null;
    let cachedHeroHeight = mainRef.current?.offsetHeight || window.innerHeight * 9.6;
    let cachedMaxY = Math.max(1, cachedHeroHeight - window.innerHeight);
    let lastPaintedP = -1;
    let lastVideoTime = -1;
    let inView = true;

    const flower = loadImg('flower.webp');
    const brand = loadImg('brand.webp');
    flower.onload = () => {
      st.dirty = true;
    };
    brand.onload = () => {
      st.dirty = true;
    };

    // Stage 1: load opening poster stills immediately; defer chapters 2..11 until browser is idle
    const stills = new Map<number, { a: HTMLImageElement; b: HTMLImageElement }>();
    const loadStillPair = (idx: number) => {
      if (stills.has(idx)) return stills.get(idx)!;
      const a = loadImg(`${idx + 1}start.jpg`);
      const b = loadImg(`${idx + 1}end.jpg`);
      a.onload = () => { st.dirty = true; };
      b.onload = () => { st.dirty = true; };
      const pair = { a, b };
      stills.set(idx, pair);
      return pair;
    };
    loadStillPair(0);

    let idleHandle = 0;
    const scheduleIdleStills = () => {
      let nextIdx = 1;
      const loadNext = () => {
        if (nextIdx >= 11) return;
        loadStillPair(nextIdx++);
        if ('requestIdleCallback' in window) {
          idleHandle = (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(loadNext);
        } else {
          idleHandle = globalThis.setTimeout(loadNext, 90);
        }
      };
      if ('requestIdleCallback' in window) {
        idleHandle = (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(loadNext);
      } else {
        idleHandle = globalThis.setTimeout(loadNext, 250);
      }
    };
    scheduleIdleStills();

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        st.dirty = true;
      });
    }

    const syncVideos = () => {
      pool.forEach(({ v }, idx) => {
        if (idx === st.last && !st.paused) v.play().catch(() => {});
        else v.pause();
      });
    };

    const changeChapter = (i: number) => {
      st.last = i;
      setActiveIndex(i);

      pool.forEach(({ v }, k) => {
        if (Math.abs(k - i) > 1) {
          v.pause();
          pool.delete(k);
          // Defer hardware decoder teardown off the active scroll rAF frame
          globalThis.setTimeout(() => {
            v.removeAttribute('src');
            v.load();
          }, 80);
        }
      });

      [i - 1, i, i + 1].forEach((k) => {
        if (k >= 0 && k < 11 && !pool.has(k)) {
          const v = document.createElement('video');
          v.muted = true;
          v.loop = true;
          v.playsInline = true;
          v.preload = 'auto';
          v.src = `/assets/v3/${k + 1}.mp4`;
          v.onloadeddata = () => {
            st.dirty = true;
            scheduleRaf();
          };
          const pair = loadStillPair(k);
          pool.set(k, { v, a: pair.a, b: pair.b });
        }
      });

      syncVideos();
      const ch = V3_CHAPTERS[i];
      if (labelRef.current) {
        labelRef.current.textContent = `${String(i + 1).padStart(2, '0')} / 11\u3000 ${ch.name}`;
      }
      if (headingRef.current) {
        headingRef.current.textContent = ch.title;
      }
      if (captionRef.current) {
        captionRef.current.textContent = ch.desc;
      }
    };

    const resize = () => {
      const mobile = cn.clientWidth / Math.max(1, cn.clientHeight) < 0.8;
      const maxDpr = mobile ? 1.25 : 1.5;
      const r = Math.min(window.devicePixelRatio || 1, maxDpr, 1920 / Math.max(1, cn.clientWidth));
      cn.width = st.w = Math.round(cn.clientWidth * r);
      cn.height = st.h = Math.round(cn.clientHeight * r);
      cachedHeroHeight = mainRef.current?.offsetHeight || window.innerHeight * 9.6;
      cachedMaxY = Math.max(1, cachedHeroHeight - window.innerHeight);
      st.dirty = true;
    };

    const paint = () => {
      const { w, h, p } = st;
      if (!w || !h) return;

      const mobile = w / h < 0.8;
      const i = Math.min(10, Math.max(0, Math.floor(p - 1)));
      const u = clamp01(p - 1 - i);
      const q = clamp01((p - 5.08) / 6.92);
      const enter = ease(p);
      const closing = ease((p - 7) / 4);

      if (i !== st.last) changeChapter(i);
      const slot = pool.get(i);
      if (!slot) return;

      // Shared coordinate system: video scales smoothly from fullscreen into the logo bounding box
      const hasBrand = q > 0 && brand.naturalWidth > 0;
      const targetLogoW = Math.min(w * (mobile ? 0.92 : 0.7), h * 1.56);
      const logoW = hasBrand
        ? targetLogoW * Math.pow(Math.max(w * 5, h * 8) / targetLogoW, 1 - q)
        : w;
      const logoH = (logoW * 746) / 2048;
      const logoX = w * 0.5 - logoW * (0.506 - 0.006 * q);
      const logoY = h * 0.5 - logoH * (0.22 + 0.28 * Math.pow(q, 4));

      const fitScale = hasBrand ? Math.min(1, logoW / w) : 1;
      const vidW = w * fitScale;
      const vidH = h * fitScale;
      const vidCx = hasBrand ? logoX + logoW * 0.5 : w * 0.5;
      const vidCy = hasBrand ? logoY + logoH * 0.5 : h * 0.5;

      const frame = slot.v.readyState >= 2 ? slot.v : slot.a;
      c.clearRect(0, 0, w, h);
      drawCoverInRect(c, frame, vidCx - vidW * 0.5, vidCy - vidH * 0.5, vidW, vidH);

      // Feathered flagship product shot overlay (prompt reveal, crisp exit, zero overlap)
      const product = ease((u - 0.08) / 0.22) * (1 - ease((u - 0.8) / 0.14));
      if (product && slot.b.naturalWidth) {
        c.save();
        c.globalAlpha = product;
        const W = mobile ? w * 1.37 : w * 0.83;
        const H = (W * slot.b.naturalHeight) / slot.b.naturalWidth;
        const X = w - W + W * 0.07 * (1 - product);
        const Y = mobile ? h * 0.68 - H / 2 : (h - H) / 2;

        const grad = mobile
          ? c.createLinearGradient(0, Y, 0, Y + H)
          : c.createLinearGradient(X, 0, X + W, 0);
        grad.addColorStop(0, '#fff0');
        grad.addColorStop(0.42, '#fff');
        grad.addColorStop(1, '#fff');

        if (!scratchLayer) scratchLayer = document.createElement('canvas');
        if (scratchLayer.width !== w || scratchLayer.height !== h) {
          scratchLayer.width = w;
          scratchLayer.height = h;
        }
        const d = scratchLayer.getContext('2d');
        if (d) {
          d.globalCompositeOperation = 'source-over';
          d.clearRect(0, 0, w, h);
          d.drawImage(slot.b, X, Y, W, H);
          d.globalCompositeOperation = 'destination-in';
          d.fillStyle = grad;
          d.fillRect(0, 0, w, h);
          const g = d.createLinearGradient(0, Y, 0, Y + H);
          g.addColorStop(0, '#fff0');
          g.addColorStop(0.2, '#fff');
          g.addColorStop(0.82, '#fff');
          g.addColorStop(1, '#fff0');
          d.fillStyle = g;
          d.fillRect(0, 0, w, h);
          c.drawImage(scratchLayer, 0, 0);
        }
        c.restore();
      }

      // Navy left/bottom contrast scrim
      const tone = c.createLinearGradient(0, 0, mobile ? 0 : w, mobile ? h : 0);
      tone.addColorStop(0, '#031123ea');
      tone.addColorStop(0.38, '#03112396');
      tone.addColorStop(0.78, '#03112311');
      tone.addColorStop(1, '#03112324');
      c.globalAlpha = (1 - closing) * ease(p * 2);
      c.fillStyle = tone;
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;

      const dark = p > 0.76 && p < 10.65;

      // Opening small pink flower enlarging into fullscreen footage (0 <= p < 1)
      if (p < 1 && flower.naturalWidth) {
        const start = Math.min(w * (mobile ? 0.34 : 0.16), h * 0.23);
        const W = start * Math.pow(Math.max(w * 5, h * 4) / start, enter);
        const H = (W * 478) / 1055;
        c.globalCompositeOperation = 'destination-in';
        c.drawImage(flower, (w - W) / 2, (h - H) / 2, W, H);
        c.globalCompositeOperation = 'source-atop';
        c.globalAlpha = 1 - ease(p * 2.6);
        c.drawImage(flower, (w - W) / 2, (h - H) / 2, W, H);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
      }

      // Clear outer veil sooner during final logo formation onto clean industrial white (#FFFFFF/#F7F8FA)
      // while keeping continuous live manufacturing video inside the complete logo silhouette.
      if (hasBrand) {
        if (!logoCanvas) logoCanvas = document.createElement('canvas');
        if (logoCanvas.width !== w || logoCanvas.height !== h) {
          logoCanvas.width = w;
          logoCanvas.height = h;
        }
        const m = logoCanvas.getContext('2d');
        if (m) {
          m.clearRect(0, 0, w, h);
          const clearT = ease(clamp01((q - 0.44) / 0.38));
          const veil = 1 - clearT;
          m.fillStyle = `rgba(0,0,0,${veil})`;
          m.fillRect(0, 0, w, h);
          m.drawImage(brand, logoX, logoY, logoW, logoH);
          c.globalCompositeOperation = 'destination-in';
          c.drawImage(logoCanvas, 0, 0);
          // Controlled translucent brand overlay preserves live video inside petals/wordmark
          // plus crisp contrast across navy lettering, tagline & industry symbols on white
          c.globalCompositeOperation = 'source-atop';
          c.globalAlpha = ease(q) * 0.48;
          c.drawImage(brand, logoX, logoY, logoW, logoH);
          if (q > 0.6) {
            const subY = logoY + logoH * 0.63;
            const subH = logoH * 0.37;
            c.save();
            c.beginPath();
            c.rect(logoX, subY, logoW, subH);
            c.clip();
            c.globalAlpha = ease((q - 0.6) / 0.25) * 0.44;
            c.drawImage(brand, logoX, logoY, logoW, logoH);
            c.restore();
          }
          c.globalAlpha = 1;
          c.globalCompositeOperation = 'source-over';
        }
      }

      if (p > 0.76 && p < 10.65) {
        c.save();
        c.globalCompositeOperation = 'source-over';
        const head = c.createLinearGradient(0, 0, 0, h * 0.19);
        head.addColorStop(0, '#02132cac');
        head.addColorStop(1, '#02132c00');
        c.fillStyle = head;
        c.fillRect(0, 0, w, h * 0.19);
        c.restore();
      }

      // Keep white bottom backing aligned strictly with departing category text
      if (p >= 7 && p < 11.4) {
        const base = c.createLinearGradient(0, h * 0.66, 0, h);
        base.addColorStop(0, '#ffffff00');
        base.addColorStop(0.45, '#fffffff4');
        base.addColorStop(1, '#ffffff');
        c.globalAlpha = ease((p - 7) * 6) * (1 - ease((p - 10.7) / 0.65));
        c.fillStyle = base;
        c.fillRect(0, h * 0.66, w, h * 0.34);
        c.globalAlpha = 1;
      }

      // DOM text & navbar visibility sync
      const white = dark ? 'white' : '#081d42';
      if (stageRef.current) stageRef.current.style.color = white;

      // Top-left Navbar logo stays hidden until brand lockup forms (~p >= 10.2), then fades cleanly out for pure logo handoff
      if (brandBadgeRef.current) {
        const navAlpha = ease((p - 10.2) / 0.6) * (1 - ease((p - 11.75) / 0.55));
        brandBadgeRef.current.style.opacity = String(navAlpha);
        brandBadgeRef.current.style.pointerEvents = navAlpha > 0.5 ? 'auto' : 'none';
      }

      const small = p >= 7;
      if (footerRef.current) {
        footerRef.current.style.color = small ? '#081d42' : white;
        footerRef.current.style.opacity = String(1 - ease((p - 11.2) / 0.6));
      }
      if (copyRef.current) {
        const tailOut = 1 - ease((p - 10.7) / 0.55);
        copyRef.current.style.color = small ? '#081d42' : 'white';
        copyRef.current.style.opacity = String(
          ease((p - 0.93) / 0.2) * (1 - ease((u - 0.84) / 0.16)) * ease(u / 0.1) * tailOut
        );
        copyRef.current.style.transform = `translate3d(0, ${(
          (1 - ease(u / 0.16)) * 22 - ease((u - 0.82) / 0.18) * 20
        ).toFixed(1)}px, 0)`;
        copyRef.current.style.top = small ? '81%' : mobile ? '24%' : '50%';
      }
      if (headingRef.current) {
        headingRef.current.style.fontSize = small
          ? 'min(9.2vw,9.2vh)'
          : mobile
            ? '25vw'
            : 'min(17vw,32vh)';
      }
      if (captionRef.current) {
        captionRef.current.style.display = small ? 'none' : 'block';
      }
      if (introRef.current) {
        introRef.current.style.opacity = String(1 - ease(p * 3));
      }
      if (skipRef.current) {
        skipRef.current.textContent = 'Industries ↓';
        skipRef.current.style.opacity = String(1 - ease((p - 11.75) / 0.55));
        skipRef.current.style.pointerEvents = p > 12.1 ? 'none' : 'auto';
      }
      if (playBtnRef.current) {
        playBtnRef.current.style.visibility = p > 0.96 && p < 11.6 ? 'visible' : 'hidden';
      }
      if (railRef.current) {
        railRef.current.style.visibility = p > 0.94 && p < 11.6 ? 'visible' : 'hidden';
      }
    };

    const scheduleRaf = () => {
      if (!rafId && inView) rafId = requestAnimationFrame(tick);
    };

    const tick = (t: number) => {
      rafId = 0;
      if (!inView || window.scrollY > cachedHeroHeight + 60) {
        if (!st.offscreenPaused) {
          st.offscreenPaused = true;
          pool.forEach(({ v }) => v.pause());
        }
        return;
      }
      if (st.offscreenPaused) {
        st.offscreenPaused = false;
        syncVideos();
        st.dirty = true;
      }

      // Track Lenis scroll directly (no stacked second lerp lag)
      let target = Math.min(12.75, Math.max(0, (12.75 * window.scrollY) / cachedMaxY));
      if (reduced) {
        target =
          target < 0.55
            ? 0
            : target >= 12
              ? 12.75
              : Math.min(11.6, Math.floor(Math.max(1, target)) + 0.6);
      }

      const activeSlot = pool.get(st.last);
      const vidTime = activeSlot && activeSlot.v.readyState >= 2 ? activeSlot.v.currentTime : -1;
      const vidAdvanced = !st.paused && vidTime >= 0 && Math.abs(vidTime - lastVideoTime) > 0.015;
      const pChanged = Math.abs(target - lastPaintedP) > 0.00015;

      if (pChanged || st.dirty || (vidAdvanced && t - st.t0 > 24)) {
        st.p = target;
        paint();
        lastPaintedP = target;
        lastVideoTime = vidTime;
        st.dirty = false;
        st.t0 = t;
      }

      // Keep ticking while video plays or scroll is actively inside hero
      if (!st.paused || st.dirty) {
        scheduleRaf();
      }
    };

    const onScroll = () => scheduleRaf();

    // Completely halt rAF & video decoding when scrolled past the hero section
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) {
          if (st.offscreenPaused) {
            st.offscreenPaused = false;
            syncVideos();
          }
          st.dirty = true;
          scheduleRaf();
        } else {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          st.offscreenPaused = true;
          pool.forEach(({ v }) => v.pause());
        }
      },
      { rootMargin: '120px 0px' }
    );
    if (mainRef.current) io.observe(mainRef.current);

    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    resize();
    scheduleRaf();

    return () => {
      io.disconnect();
      if ('cancelIdleCallback' in window && idleHandle) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleHandle);
      } else {
        window.clearTimeout(idleHandle);
      }
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      pool.forEach(({ v }) => {
        v.pause();
        v.removeAttribute('src');
        v.load();
      });
      pool.clear();
      st.last = -1;
    };
  }, []);

  return (
    <div className="v3-root">
      <main ref={mainRef} className="v3-main">
        <section ref={stageRef} className="v3-stage" data-testid="v3-stage">
          <canvas ref={canvasRef} className="v3-canvas" />

          <header ref={headerRef} className="v3-header">
            <span
              ref={brandBadgeRef}
              data-testid="v3-nav-brand"
              className="v3-brand-badge"
              style={{ opacity: 0, pointerEvents: 'none' }}
            >
              <img src="/assets/v3/flower.webp" alt="" />
              LOTUS TUBES
            </span>
            <button
              ref={skipRef}
              type="button"
              className="v3-btn v3-skip"
              onClick={() => jumpTo(stateRef.current.p > 12.45 ? 0 : 13)}
            >
              Industries ↓
            </button>
          </header>

          <div ref={copyRef} className="v3-copy">
            <small ref={labelRef} className="v3-label" />
            <h1 ref={headingRef} className="v3-copy-title" />
            <div ref={captionRef} className="v3-caption" />
          </div>

          <div ref={introRef} className="v3-intro">
            SCROLL TO ENTER　↓
          </div>

          <footer ref={footerRef} className="v3-footer">
            <button
              ref={playBtnRef}
              type="button"
              className="v3-btn v3-play"
              onClick={togglePlay}
            >
              {isPaused ? '▷ Play' : 'Ⅱ Pause'}
            </button>
            <nav ref={railRef} className="v3-rail" aria-label="Product chapters">
              {V3_CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.name}
                  type="button"
                  title={ch.name}
                  aria-label={ch.name}
                  aria-current={idx === activeIndex ? 'true' : undefined}
                  onClick={() => jumpTo(idx + 1.58)}
                />
              ))}
            </nav>
          </footer>
        </section>
      </main>
    </div>
  );
}
