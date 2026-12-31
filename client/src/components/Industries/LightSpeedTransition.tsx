import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { INDUSTRIES_CONFIG } from './industries.data';

export interface LightSpeedHandle {
  render: (
    conceptualFrame: number,
    inTransition: boolean,
    reducedMotion: boolean
  ) => void;
}

interface Streak {
  cos: number;
  sin: number;
  zOffset: number;
  speed: number;
  thickness: number;
  lenMul: number;
  alpha: number;
  layer: 0 | 1 | 2;
  paletteIndex: number;
  revealThreshold: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickPaletteIndex(roll: number): number {
  const palette = INDUSTRIES_CONFIG.lightSpeed.palette;
  let acc = 0;
  for (let i = 0; i < palette.length; i++) {
    acc += palette[i].weight;
    if (roll <= acc) return i;
  }
  return 0;
}

function createSeededStreaks(count: number): Streak[] {
  const rand = mulberry32(0x4c543230);
  const streaks: Streak[] = [];

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const layerRoll = rand();
    const layer: 0 | 1 | 2 = layerRoll < 0.46 ? 0 : layerRoll < 0.85 ? 1 : 2;
    const paletteIndex = pickPaletteIndex(rand());

    const thickness =
      layer === 0
        ? 0.65 + rand() * 0.55
        : layer === 1
          ? 1.15 + rand() * 1.15
          : 2.0 + rand() * 1.75;

    const alpha =
      layer === 0
        ? 0.16 + rand() * 0.2
        : layer === 1
          ? 0.38 + rand() * 0.34
          : 0.66 + rand() * 0.32;

    // Early silver/platinum streaks appear in Frames 101-110; full tunnel builds across 111-125
    const revealThreshold =
      layer === 0 && paletteIndex <= 1
        ? rand() * 0.28
        : 0.1 + rand() * 0.36;

    streaks.push({
      cos: Math.cos(angle),
      sin: Math.sin(angle),
      zOffset: rand(),
      speed:
        layer === 0
          ? 0.68 + rand() * 0.48
          : layer === 1
            ? 1.05 + rand() * 0.68
            : 1.55 + rand() * 0.85,
      thickness,
      lenMul:
        layer === 0
          ? 0.68 + rand() * 0.35
          : layer === 1
            ? 0.92 + rand() * 0.48
            : 1.24 + rand() * 0.55,
      alpha,
      layer,
      paletteIndex,
      revealThreshold,
    });
  }

  return streaks;
}

function buildLotusBloomTexture(): HTMLCanvasElement {
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return off;

  const half = size * 0.5;
  const g = octx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, 'rgba(245, 247, 250, 0.95)');
  g.addColorStop(0.16, 'rgba(184, 197, 214, 0.72)');
  g.addColorStop(0.38, 'rgba(169, 216, 255, 0.34)');
  g.addColorStop(0.66, 'rgba(22, 70, 155, 0.16)');
  g.addColorStop(1, 'rgba(22, 70, 155, 0)');
  octx.fillStyle = g;
  octx.fillRect(0, 0, size, size);
  return off;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (v: number) => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};

export const LightSpeedTransition = forwardRef<LightSpeedHandle>(function LightSpeedTransition(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streaksRef = useRef<Streak[]>([]);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1, isMobile: false });
  const isCleanRef = useRef(true);
  const bloomRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const mobile =
        window.innerWidth < 768 || window.innerWidth / Math.max(1, window.innerHeight) < 0.8;
      const maxDpr = mobile
        ? INDUSTRIES_CONFIG.lightSpeed.maxDprMobile
        : INDUSTRIES_CONFIG.lightSpeed.maxDprDesktop;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      const targetCount = mobile
        ? INDUSTRIES_CONFIG.lightSpeed.mobileStreakCount
        : INDUSTRIES_CONFIG.lightSpeed.desktopStreakCount;

      if (streaksRef.current.length !== targetCount) {
        streaksRef.current = createSeededStreaks(targetCount);
      }

      sizeRef.current = { w, h, dpr, isMobile: mobile };
      isCleanRef.current = false;
    };

    resize();
    window.addEventListener('resize', resize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      render(conceptualFrame, inTransition, reducedMotion) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const { w, h, dpr } = sizeRef.current;
        if (!w || !h) return;

        const { transitionStartFrame, transitionEndFrame, lightSpeed } = INDUSTRIES_CONFIG;

        // Zero light streaks before Frame 101, on Industry 06, or at/after Frame 145
        if (
          reducedMotion ||
          !inTransition ||
          conceptualFrame <= transitionStartFrame ||
          conceptualFrame >= transitionEndFrame
        ) {
          if (!isCleanRef.current) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            isCleanRef.current = true;
          }
          return;
        }

        isCleanRef.current = false;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // Normalized progress across Frames 101..145
        const t = clamp01(
          (conceptualFrame - transitionStartFrame) / (transitionEndFrame - transitionStartFrame)
        );
        const f = conceptualFrame;

        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxRadius = Math.hypot(cx, cy);

        // Four-phase intensity envelope:
        // 101..110 Light Origin (0 -> 0.28)
        // 111..125 Acceleration (0.28 -> 0.90)
        // 126..135 Peak Transition (0.90 -> 1.00 -> 0.86)
        // 136..145 Arrival & Deceleration (0.86 -> 0.00)
        let env = 0;
        if (f <= 110) {
          env = smoothstep((f - 101) / 9) * 0.28;
        } else if (f <= 125) {
          env = 0.28 + smoothstep((f - 110) / 15) * 0.62;
        } else if (f <= 135) {
          const peakPhase = (f - 125) / 10;
          env = 0.9 + Math.sin(peakPhase * Math.PI) * 0.1;
        } else {
          env = 0.9 * (1 - smoothstep((f - 135) / 10));
        }

        // Deterministic radial travel (freezes when scroll stops; reverses when scrolling up)
        const travel = t * 1.65 + Math.pow(t, 1.85) * 1.45;

        // Frames 136..145: push inner origin smoothly beyond viewport edges
        const exitClearRadius =
          f > 135 ? smoothstep((f - 135) / 10) * maxRadius * 1.16 : 0;

        // Subtle deep navy tunnel contrast veil (never blacking out or whiting out)
        const veilAlpha = env * lightSpeed.tunnelVeilAlpha;
        if (veilAlpha > 0.005) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = `rgba(4, 12, 28, ${veilAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }

        // Central Platinum / Soft Ice Blue radial bloom
        let bloomEnv = 0;
        if (f <= 110) {
          bloomEnv = smoothstep((f - 101) / 9) * 0.35;
        } else if (f <= 132) {
          bloomEnv = 0.35 + smoothstep((f - 110) / 22) * 0.65;
        } else {
          bloomEnv = 1 - smoothstep((f - 132) / 13);
        }

        const bloomAlpha = bloomEnv * lightSpeed.centralBloomIntensity;
        if (bloomAlpha > 0.01) {
          if (!bloomRef.current) bloomRef.current = buildLotusBloomTexture();
          const bloomR = maxRadius * (0.14 + env * 0.34);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = bloomAlpha;
          ctx.drawImage(bloomRef.current, cx - bloomR, cy - bloomR, bloomR * 2, bloomR * 2);
        }

        // Render perspective light streaks across Background, Midground, and Foreground
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';

        const streaks = streaksRef.current;
        const palette = lightSpeed.palette;
        const innerOrigin = 8 + exitClearRadius;

        for (let i = 0; i < streaks.length; i++) {
          const s = streaks[i];
          if (t < s.revealThreshold) continue;

          const localPresence = clamp01((t - s.revealThreshold) / 0.14);
          const z = (s.zOffset + travel * s.speed) % 1;
          const perspective = Math.pow(z, 1.92);

          const rHead = innerOrigin + perspective * (maxRadius * 1.32);
          const baseLen =
            (18 + perspective * maxRadius * 0.46) *
            (0.3 + env * 0.92) *
            s.lenMul *
            lightSpeed.streakLengthMultiplier;
          const rTail = Math.max(innerOrigin * 0.72, rHead - baseLen);
          if (rHead <= rTail + 1 || rTail > maxRadius * 1.35) continue;

          const radialFade = clamp01(z * 4.5) * (1 - clamp01((z - 0.88) / 0.12));
          const alpha =
            s.alpha * env * localPresence * radialFade * lightSpeed.streakBrightness;
          if (alpha < 0.012) continue;

          const entry = palette[s.paletteIndex] ?? palette[0];
          const widthScale = 0.52 + perspective * 1.38;
          const coreWidth = s.thickness * widthScale * lightSpeed.streakThicknessMultiplier;

          const rMid = rTail + (rHead - rTail) * 0.58;
          const xTail = cx + s.cos * rTail;
          const yTail = cy + s.sin * rTail;
          const xMid = cx + s.cos * rMid;
          const yMid = cy + s.sin * rMid;
          const xHead = cx + s.cos * rHead;
          const yHead = cy + s.sin * rHead;

          // Soft trailing gradient segment (depth tail)
          ctx.strokeStyle = entry.tailColor;
          ctx.lineWidth = coreWidth * (s.layer >= 1 ? 1.85 : 1.0);
          ctx.globalAlpha = alpha * 0.34;
          ctx.beginPath();
          ctx.moveTo(xTail, yTail);
          ctx.lineTo(xMid, yMid);
          ctx.stroke();

          // Luminous directional leading body
          ctx.strokeStyle = entry.color;
          ctx.lineWidth = coreWidth;
          ctx.globalAlpha = Math.min(1, alpha);
          ctx.beginPath();
          ctx.moveTo(xMid, yMid);
          ctx.lineTo(xHead, yHead);
          ctx.stroke();

          // Bright Platinum White tip on midground & foreground streaks
          if (s.layer >= 1) {
            const rTip = rTail + (rHead - rTail) * 0.82;
            ctx.strokeStyle = '#F5F7FA';
            ctx.lineWidth = coreWidth * 0.85;
            ctx.globalAlpha = Math.min(1, alpha * 1.2);
            ctx.beginPath();
            ctx.moveTo(cx + s.cos * rTip, cy + s.sin * rTip);
            ctx.lineTo(xHead, yHead);
            ctx.stroke();
          }
        }

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      },
    }),
    []
  );

  return <canvas ref={canvasRef} className="ind-lightspeed-canvas" aria-hidden="true" />;
});
