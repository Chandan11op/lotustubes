import { INDUSTRY_FRAMES_MANIFEST } from 'virtual:industry-frames';

export type ViewportTier = 'desktop' | 'tablet' | 'mobile';

export function getViewportTier(width: number, height: number): ViewportTier {
  if (width < 768) return 'mobile';
  if (width < 1024 || width / Math.max(1, height) < 0.85) return 'tablet';
  return 'desktop';
}

export interface IndustryItem {
  id: string;
  folderKey: string;
  number: string;
  shortName: string;
  phrase: string;
  videoUrl: string;
  videoFocal: [number, number];
  /** Per-industry GPU 'screen' luminance lift (0..0.6) so dark scenes stay vivid in letters. */
  videoBoost: number;
  lines: [string, string];
  description: string;
  products: string;
  accentColor: string;
  desktopPosition: [number, number];
  mobilePosition: [number, number];
  titleSizeClass: 'xl' | 'lg' | 'md';
  maskFilter: string;
  frames: readonly string[];
  frameCount: number;
}

export type WipeProfileId =
  | 'door-frame'
  | 'curved-tank'
  | 'support-column'
  | 'equipment-casing'
  | 'partition';

export interface ForegroundWipeVariant {
  id: string;
  profile: WipeProfileId;
  /** Numeric shader profile index (0..4). */
  profileIndex: 0 | 1 | 2 | 3 | 4;
  /** +1 = right-to-left across viewport, -1 = left-to-right. */
  direction: 1 | -1;
  /** Foreground occluder width as fraction of viewport width (0.18..0.35). */
  widthFrac: number;
  /** Subtle architectural perspective slant across viewport height. */
  tilt: number;
  /** Subtle tint nudges on leading (outgoing) and trailing (incoming) sides. */
  leadTintHex: string;
  trailTintHex: string;
  /** Controls how strongly live industry edges reflect off the steel bevels. */
  sceneReflectMix: number;
}

export const BRAND_PALETTE = {
  white: '#FFFFFF',
  softWhite: '#F5F6F8',
  navy: '#071321',
  graphite: '#101114',
  silver: '#C5CDD4',
  royalBlue: '#123E82',
  lotusPink: '#D60061',
} as const;

export const INDUSTRIES_CONFIG = {
  frameCountPerIndustry: 144,

  /** Configurable scroll distances (intro, dedicated O zoom, industry reading, wipe transition). */
  scrollVh: {
    desktop: {
      intro: 215,
      oZoom: 200,
      reading: 112,
      transition: 50,
    },
    tablet: {
      intro: 185,
      oZoom: 170,
      reading: 88,
      transition: 45,
    },
    mobile: {
      intro: 165,
      oZoom: 140,
      reading: 84,
      transition: 42,
    },
  },

  /** Scene progress bands [0..1] inside Scenes 01..03 intro segment (cleanly exits before S4/oZoom). */
  introBands: {
    s1Steel: [0.0, 0.25] as const,
    s2Further: [0.19, 0.41] as const,
    s3BehindEvery: [0.39, 0.955] as const,
  },

  /** Exact 144-frame choreography for industries 01..05 (06 exits cleanly without wipe). */
  frames: {
    entryEnd: 15,
    exitStart: 86,
    exitEnd: 100,
    wipeStart: 101,
    wipeMidStart: 119,
    wipeMidEnd: 130,
    wipeEnd: 139,
    arrivalEnd: 144,
    /** Next chapter resumes from frame 4 so arrival frames 139–144 never replay. */
    arrivalCarryFrames: 4,
  },

  navJumpFrame: 28,
  introWordSampleCount: 8,

  canvas: {
    maxDprDesktop: 1.75,
    maxDprMobile: 1.25,
    maxWidthDesktop: 2560,
    maxWidthMobile: 1280,
  },

  cache: {
    desktop: {
      aheadBuffer: 14,
      behindBuffer: 5,
      maxCachedFrames: 32,
      lowMemMaxCached: 24,
      concurrency: 4,
    },
    mobile: {
      aheadBuffer: 7,
      behindBuffer: 3,
      maxCachedFrames: 14,
      lowMemMaxCached: 10,
      concurrency: 2,
    },
  },
} as const;

/** Five bespoke environment-specific stainless steel foreground occluders. */
export const WIPE_VARIANTS: readonly ForegroundWipeVariant[] = [
  {
    id: 'pharma-to-biotech',
    profile: 'door-frame',
    profileIndex: 0,
    direction: 1, // Right to left
    widthFrac: 0.25,
    tilt: 0.018,
    leadTintHex: '#D0D6DC',
    trailTintHex: '#C6D6DC',
    sceneReflectMix: 0.42,
  },
  {
    id: 'biotech-to-dairy',
    profile: 'curved-tank',
    profileIndex: 1,
    direction: -1, // Left to right
    widthFrac: 0.3,
    tilt: -0.015,
    leadTintHex: '#C8D8DE',
    trailTintHex: '#DFE4E8',
    sceneReflectMix: 0.46,
  },
  {
    id: 'dairy-to-food',
    profile: 'support-column',
    profileIndex: 2,
    direction: 1, // Right to left
    widthFrac: 0.22,
    tilt: 0.016,
    leadTintHex: '#D6DCE2',
    trailTintHex: '#DFCFBB',
    sceneReflectMix: 0.5,
  },
  {
    id: 'food-to-breweries',
    profile: 'equipment-casing',
    profileIndex: 3,
    direction: 1, // Right to left
    widthFrac: 0.28,
    tilt: 0.02,
    leadTintHex: '#D4CFC8',
    trailTintHex: '#C9956A', // Warm copper reflection from incoming brewery
    sceneReflectMix: 0.58,
  },
  {
    id: 'breweries-to-water',
    profile: 'partition',
    profileIndex: 4,
    direction: -1, // Left to right
    widthFrac: 0.24,
    tilt: -0.016,
    leadTintHex: '#C8A586',
    trailTintHex: '#C8DCE4',
    sceneReflectMix: 0.52,
  },
];

const RAW_INDUSTRIES: readonly Omit<IndustryItem, 'frames' | 'frameCount'>[] = [
  {
    id: 'pharmaceutical-processing',
    folderKey: 'industry1',
    number: '01 / 06',
    shortName: 'Pharmaceuticals',
    phrase: 'Medicine.',
    videoUrl: encodeURI('/industrial videos/industry1.mp4'),
    videoFocal: [0.64, 0.5],
    videoBoost: 0.44,
    lines: ['PHARMACEUTICAL', 'PROCESSING'],
    description:
      'From formulation to filling, precision-engineered stainless steel components support hygienic pharmaceutical processing.',
    products: 'Sanitary Valves · Tubes · Precision Fittings',
    accentColor: '#C5DDF5',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.68, 0.44],
    titleSizeClass: 'lg',
    maskFilter: 'brightness(1.30) contrast(1.18) saturate(1.06)',
  },
  {
    id: 'biotechnology-sterile-processing',
    folderKey: 'industry2',
    number: '02 / 06',
    shortName: 'Biotechnology',
    phrase: 'Breakthrough.',
    videoUrl: encodeURI('/industrial videos/industry2.mp4'),
    videoFocal: [0.62, 0.48],
    videoBoost: 0.36,
    lines: ['BIOTECHNOLOGY', '& STERILE PROCESSING'],
    description:
      'Supporting controlled processing environments with hygienic connections, precision tubing and stainless steel components.',
    products: 'High-Purity Tubes · Fittings · Valves',
    accentColor: '#8EDCD6',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.66, 0.44],
    titleSizeClass: 'md',
    maskFilter: 'brightness(1.24) contrast(1.16) saturate(1.06)',
  },
  {
    id: 'dairy-processing',
    folderKey: 'industry3',
    number: '03 / 06',
    shortName: 'Dairy',
    phrase: 'Glass of milk.',
    videoUrl: encodeURI('/industrial videos/industry3.mp4'),
    videoFocal: [0.6, 0.5],
    videoBoost: 0.22,
    lines: ['DAIRY', 'PROCESSING'],
    description:
      'From milk transfer to packaging, hygienic stainless steel components help maintain product integrity throughout production.',
    products: 'Sanitary Pumps · Valves · Tank Accessories',
    accentColor: '#D6EAFF',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.64, 0.44],
    titleSizeClass: 'xl',
    maskFilter: 'brightness(1.16) contrast(1.14) saturate(1.02)',
  },
  {
    id: 'food-and-beverage-processing',
    folderKey: 'industry4',
    number: '04 / 06',
    shortName: 'Food & Beverages',
    phrase: 'Meal.',
    videoUrl: encodeURI('/industrial videos/industry4.mp4'),
    videoFocal: [0.68, 0.52],
    videoBoost: 0.24,
    lines: ['FOOD &', 'BEVERAGE PROCESSING'],
    description:
      'From blending to bottling, our stainless steel components connect the stages of modern food and beverage production.',
    products: 'Sanitary Fittings · Pumps · Sight Glasses',
    accentColor: '#FFD29E',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.65, 0.44],
    titleSizeClass: 'md',
    maskFilter: 'brightness(1.16) contrast(1.16) saturate(1.06)',
  },
  {
    id: 'breweries-and-distilleries',
    folderKey: 'industry5',
    number: '05 / 06',
    shortName: 'Breweries',
    phrase: 'Celebration.',
    videoUrl: encodeURI('/industrial videos/industry5.mp4'),
    videoFocal: [0.65, 0.5],
    videoBoost: 0.4,
    lines: ['BREWERIES &', 'DISTILLERIES'],
    description:
      'Connecting brewing, fermentation and transfer systems through precision-engineered stainless steel components.',
    products: 'Sanitary Tubes · Valves · Tank Accessories',
    accentColor: '#E5B582',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.66, 0.44],
    titleSizeClass: 'lg',
    maskFilter: 'brightness(1.28) contrast(1.18) saturate(1.10)',
  },
  {
    id: 'water-purification',
    folderKey: 'industry6',
    number: '06 / 06',
    shortName: 'Water Purification',
    phrase: 'Drop of water.',
    videoUrl: encodeURI('/industrial videos/industry6.mp4'),
    videoFocal: [0.64, 0.5],
    videoBoost: 0.36,
    lines: ['WATER', 'PURIFICATION'],
    description:
      'From filtration to distribution, stainless steel components support the infrastructure behind clean water processing.',
    products: 'Precision Tubes · Check Valves · Pumps',
    accentColor: '#8EDDF5',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.66, 0.44],
    titleSizeClass: 'lg',
    maskFilter: 'brightness(1.24) contrast(1.16) saturate(1.08)',
  },
];

export const INDUSTRIES_DATA: readonly IndustryItem[] = RAW_INDUSTRIES.map((seed) => {
  const frames = INDUSTRY_FRAMES_MANIFEST[seed.folderKey] ?? [];
  return {
    ...seed,
    frames,
    frameCount: frames.length,
  };
});

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export const smoothstep = (v: number): number => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};

export const easeOutCubic = (v: number): number => {
  const c = clamp01(v);
  return 1 - Math.pow(1 - c, 3);
};

export const easeInCubic = (v: number): number => {
  const c = clamp01(v);
  return c * c * c;
};

export const easeInOutCubic = (v: number): number => {
  const c = clamp01(v);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

export const bandProgress = (value: number, band: readonly [number, number]): number =>
  clamp01((value - band[0]) / Math.max(1e-6, band[1] - band[0]));

export interface CoverRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export function computeCoverFocalRect(
  sw: number,
  sh: number,
  cw: number,
  ch: number,
  scale: number,
  focalX: number,
  focalY: number
): CoverRect {
  if (!sw || !sh || !cw || !ch) {
    return { dx: 0, dy: 0, dw: cw, dh: ch };
  }
  const baseCover = Math.max(cw / sw, ch / sh);
  const dw = sw * baseCover * scale;
  const dh = sh * baseCover * scale;
  const baseDx = (cw - sw * baseCover) * focalX;
  const baseDy = (ch - sh * baseCover) * focalY;
  const cx = cw * 0.5;
  const cy = ch * 0.5;
  return {
    dx: cx + (baseDx - cx) * scale,
    dy: cy + (baseDy - cy) * scale,
    dw,
    dh,
  };
}

/**
 * Computes exact vh scroll layout with explicit separate reading & transition budgets
 * for industries 01..05 and reading budget for final Water Purification (no exit wipe).
 */
export function getScrollLayout(tier: ViewportTier) {
  const cfg = INDUSTRIES_CONFIG.scrollVh[tier];
  const introVh = cfg.intro;
  const oZoomVh = cfg.oZoom;
  const count = INDUSTRIES_DATA.length;
  const chapterOffsetsVh: number[] = [];
  const chapterLengthsVh: number[] = [];
  let cursor = introVh + oZoomVh;

  for (let i = 0; i < count; i++) {
    chapterOffsetsVh.push(cursor);
    const hasWipe = i < count - 1;
    const len = hasWipe ? cfg.reading + cfg.transition : cfg.reading + 18;
    chapterLengthsVh.push(len);
    cursor += len;
  }

  return {
    introVh,
    oZoomVh,
    readingVh: cfg.reading,
    transitionVh: cfg.transition,
    totalVh: cursor,
    introFraction: introVh / cursor,
    oZoomEndFraction: (introVh + oZoomVh) / cursor,
    chapterOffsetsVh,
    chapterLengthsVh,
  };
}

export interface EvaluatedIndustriesTimeline {
  masterProgress: number;
  inIntro: boolean;
  introProgress: number;
  inOZoom: boolean;
  oZoomProgress: number;
  currentIndex: number;
  nextIndex: number;
  /** Authoritative continuous frame number 1..144. */
  frameNumber: number;
  /** Zero-based frame index inside current industry manifest [0..143]. */
  actualFrameIndex: number;
  /** Normalized 0..1 wipe progress across frames 101..139. */
  wipeProgress: number;
  /** True while rendering the cinematic foreground wipe layer (frames 100.2..139.8). */
  showWipe: boolean;
  /** Active wipe variant index [0..4]. */
  wipeIndex: number;
  /** Explicit single owner for chapter heading, description, and XX / 06 counter. */
  displayIndex: number;
}

export function evaluateIndustriesTimeline(
  masterProgress: number,
  tier: ViewportTier
): EvaluatedIndustriesTimeline {
  const p = clamp01(masterProgress);
  const layout = getScrollLayout(tier);

  if (p < layout.introFraction) {
    return {
      masterProgress: p,
      inIntro: true,
      introProgress: clamp01(p / Math.max(1e-6, layout.introFraction)),
      inOZoom: false,
      oZoomProgress: 0,
      currentIndex: 0,
      nextIndex: 1,
      frameNumber: 1,
      actualFrameIndex: 0,
      wipeProgress: 0,
      showWipe: false,
      wipeIndex: 0,
      displayIndex: 0,
    };
  }

  if (p < layout.oZoomEndFraction) {
    const oZoomProgress = clamp01(
      (p - layout.introFraction) / Math.max(1e-6, layout.oZoomEndFraction - layout.introFraction)
    );
    return {
      masterProgress: p,
      inIntro: true,
      introProgress: 1,
      inOZoom: true,
      oZoomProgress,
      currentIndex: 0,
      nextIndex: 1,
      frameNumber: 1,
      actualFrameIndex: 0,
      wipeProgress: 0,
      showWipe: false,
      wipeIndex: 0,
      displayIndex: 0,
    };
  }

  const vhPos = p * layout.totalVh;
  const count = INDUSTRIES_DATA.length;
  let currentIndex = count - 1;
  for (let i = 0; i < count; i++) {
    const start = layout.chapterOffsetsVh[i];
    const end = start + layout.chapterLengthsVh[i];
    if (vhPos < end || i === count - 1) {
      currentIndex = i;
      break;
    }
  }

  const chStart = layout.chapterOffsetsVh[currentIndex];
  const chLen = layout.chapterLengthsVh[currentIndex];
  const localVh = clamp01((vhPos - chStart) / Math.max(1e-6, chLen)) * chLen;
  const hasWipe = currentIndex < count - 1;
  const nextIndex = hasWipe ? currentIndex + 1 : currentIndex;

  // Map 0..readingVh -> frames 1..100; readingVh..readingVh+transitionVh -> frames 100..144
  let frameNumber: number;
  if (hasWipe) {
    if (localVh <= layout.readingVh) {
      frameNumber = 1 + (localVh / Math.max(1e-6, layout.readingVh)) * 99;
    } else {
      const wt = clamp01((localVh - layout.readingVh) / Math.max(1e-6, layout.transitionVh));
      frameNumber = 100 + wt * 44;
    }
  } else {
    frameNumber =
      1 + (localVh / Math.max(1e-6, chLen)) * (INDUSTRIES_CONFIG.frameCountPerIndustry - 1);
  }

  const spec = INDUSTRIES_DATA[currentIndex];
  const frameMax = Math.max(0, spec.frameCount - 1);
  const norm = clamp01(
    (frameNumber - 1) / Math.max(1, INDUSTRIES_CONFIG.frameCountPerIndustry - 1)
  );
  let actualFrameIndex: number;
  if (currentIndex === 0) {
    actualFrameIndex = Math.min(frameMax, Math.max(0, Math.round(norm * frameMax)));
  } else {
    const startOffset = Math.min(frameMax, INDUSTRIES_CONFIG.frames.arrivalCarryFrames);
    actualFrameIndex = Math.min(
      frameMax,
      Math.max(startOffset, startOffset + Math.round(norm * (frameMax - startOffset)))
    );
  }

  const { wipeStart, wipeEnd } = INDUSTRIES_CONFIG.frames;
  const wipeProgress = hasWipe ? clamp01((frameNumber - wipeStart) / (wipeEnd - wipeStart)) : 0;
  const showWipe = hasWipe && frameNumber >= wipeStart - 0.8 && frameNumber <= wipeEnd + 0.8;

  // Switch displayed chapter copy strictly once the foreground occluder has cleared
  const displayIndex = hasWipe && frameNumber >= wipeEnd + 0.1 ? nextIndex : currentIndex;

  return {
    masterProgress: p,
    inIntro: false,
    introProgress: 1,
    inOZoom: false,
    oZoomProgress: 1,
    currentIndex,
    nextIndex,
    frameNumber,
    actualFrameIndex,
    wipeProgress,
    showWipe,
    wipeIndex: Math.min(WIPE_VARIANTS.length - 1, currentIndex),
    displayIndex,
  };
}

export function getMasterProgressForIndustryFrame(
  industryIndex: number,
  frameNumber: number,
  tier: ViewportTier
): number {
  const layout = getScrollLayout(tier);
  const count = INDUSTRIES_DATA.length;
  const idx = Math.min(count - 1, Math.max(0, industryIndex));
  const chStart = layout.chapterOffsetsVh[idx];
  const chLen = layout.chapterLengthsVh[idx];
  const hasWipe = idx < count - 1;

  let localVh = 0;
  if (hasWipe) {
    if (frameNumber <= 100) {
      localVh = clamp01((frameNumber - 1) / 99) * layout.readingVh;
    } else {
      localVh = layout.readingVh + clamp01((frameNumber - 100) / 44) * layout.transitionVh;
    }
  } else {
    localVh = clamp01((frameNumber - 1) / (INDUSTRIES_CONFIG.frameCountPerIndustry - 1)) * chLen;
  }

  return clamp01((chStart + localVh) / Math.max(1e-6, layout.totalVh));
}
