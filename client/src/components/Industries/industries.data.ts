import { INDUSTRY_FRAMES_MANIFEST } from 'virtual:industry-frames';

export interface IndustryItem {
  id: string;
  folderKey: string;
  number: string;
  shortName: string;
  lines: [string, string];
  description: string;
  products: string;
  accentColor: string;
  desktopPosition: [number, number];
  mobilePosition: [number, number];
  titleSizeClass: 'xl' | 'lg' | 'md';
  frames: readonly string[];
  frameCount: number;
  globalFrameOffset: number;
}

export const INDUSTRIES_CONFIG = {
  /** Conceptual frame timeline per industry (mapped onto actual manifest frame count). */
  conceptualFrameCount: 145,
  typographyEntryFrames: [1, 15] as const,
  typographyExitFrames: [86, 100] as const,
  transitionStartFrame: 101,
  transitionEndFrame: 145,

  /** Scroll budget per industry in viewport height multiples (1.15 = 115vh/industry -> 690vh total). */
  scrollVhPerIndustry: 115,
  /** Immersive resting jump target frame when clicking a chapter nav item. */
  navJumpConceptualFrame: 28,

  /** Canvas rendering caps & background transition scale. */
  canvas: {
    maxDprDesktop: 1.75,
    maxDprMobile: 1.25,
    maxResolutionWidth: 2560,
    maxBackgroundZoom: 1.08,
  },

  /** Bounded direction-aware frame loading & cache limits. */
  frameLoading: {
    desktop: {
      aheadBuffer: 26,
      behindBuffer: 10,
      maxCachedFrames: 52,
      concurrency: 4,
    },
    mobile: {
      aheadBuffer: 13,
      behindBuffer: 5,
      maxCachedFrames: 26,
      concurrency: 2,
    },
  },

  /** Lotus Tubes signature light-speed renderer parameters. */
  lightSpeed: {
    desktopStreakCount: 280,
    mobileStreakCount: 115,
    streakLengthMultiplier: 1.0,
    streakThicknessMultiplier: 1.0,
    streakBrightness: 1.0,
    centralBloomIntensity: 0.48,
    tunnelVeilAlpha: 0.28,
    maxDprDesktop: 1.75,
    maxDprMobile: 1.25,
    /** Brand palette weights: ~40% Platinum White, ~25% Silver, ~20% Royal Blue, ~10% Lotus Pink, ~5% Ice Blue. */
    palette: [
      { color: '#F5F7FA', tailColor: '#B8C5D6', weight: 0.4 },
      { color: '#B8C5D6', tailColor: '#6D83A3', weight: 0.25 },
      { color: '#16469B', tailColor: '#0E2E6B', weight: 0.2 },
      { color: '#E50063', tailColor: '#7C083D', weight: 0.1 },
      { color: '#A9D8FF', tailColor: '#16469B', weight: 0.05 },
    ] as const,
  },
} as const;

interface RawIndustrySeed {
  id: string;
  folderKey: string;
  number: string;
  shortName: string;
  lines: [string, string];
  description: string;
  products: string;
  accentColor: string;
  desktopPosition: [number, number];
  mobilePosition: [number, number];
  titleSizeClass: 'xl' | 'lg' | 'md';
}

const RAW_INDUSTRIES: readonly RawIndustrySeed[] = [
  {
    id: 'pharmaceutical-processing',
    folderKey: 'industry1',
    number: '01 / 06',
    shortName: 'Pharmaceuticals',
    lines: ['PHARMACEUTICAL', 'PROCESSING'],
    description:
      'From formulation to filling, precision-engineered stainless steel components support hygienic pharmaceutical processing.',
    products: 'Sanitary Valves · Tubes · Precision Fittings',
    accentColor: '#BFDFFF',
    desktopPosition: [0.62, 0.5],
    mobilePosition: [0.68, 0.42],
    titleSizeClass: 'lg',
  },
  {
    id: 'biotechnology-sterile-process',
    folderKey: 'industry2',
    number: '02 / 06',
    shortName: 'Biotechnology',
    lines: ['BIOTECHNOLOGY', '& STERILE PROCESS'],
    description:
      'Supporting controlled processing environments with hygienic connections, precision tubing and stainless steel components.',
    products: 'High-Purity Tubes · Fittings · Valves',
    accentColor: '#73D8D0',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.66, 0.42],
    titleSizeClass: 'md',
  },
  {
    id: 'dairy-processing',
    folderKey: 'industry3',
    number: '03 / 06',
    shortName: 'Dairy',
    lines: ['DAIRY', 'PROCESSING'],
    description:
      'From milk transfer to packaging, hygienic stainless steel components help maintain product integrity throughout production.',
    products: 'Sanitary Pumps · Valves · Tank Accessories',
    accentColor: '#D9EDFF',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.64, 0.44],
    titleSizeClass: 'xl',
  },
  {
    id: 'food-and-beverages',
    folderKey: 'industry4',
    number: '04 / 06',
    shortName: 'Food & Beverages',
    lines: ['FOOD &', 'BEVERAGES'],
    description:
      'From blending to bottling, our stainless steel components connect the stages of modern food and beverage production.',
    products: 'Sanitary Fittings · Pumps · Sight Glasses',
    accentColor: '#FFAD52',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.65, 0.44],
    titleSizeClass: 'xl',
  },
  {
    id: 'breweries-and-distilleries',
    folderKey: 'industry5',
    number: '05 / 06',
    shortName: 'Breweries',
    lines: ['BREWERIES &', 'DISTILLERIES'],
    description:
      'Connecting brewing, fermentation and transfer systems through precision-engineered stainless steel components.',
    products: 'Sanitary Tubes · Valves · Tank Accessories',
    accentColor: '#E5AC70',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.66, 0.42],
    titleSizeClass: 'lg',
  },
  {
    id: 'water-purification',
    folderKey: 'industry6',
    number: '06 / 06',
    shortName: 'Water Purification',
    lines: ['WATER', 'PURIFICATION'],
    description:
      'From filtration to distribution, stainless steel components support the infrastructure behind clean water processing.',
    products: 'Precision Tubes · Check Valves · Pumps',
    accentColor: '#75D9F3',
    desktopPosition: [0.6, 0.5],
    mobilePosition: [0.66, 0.44],
    titleSizeClass: 'lg',
  },
];

let runningOffset = 0;
export const INDUSTRIES_DATA: readonly IndustryItem[] = RAW_INDUSTRIES.map((seed) => {
  const frames = INDUSTRY_FRAMES_MANIFEST[seed.folderKey] ?? [];
  const item: IndustryItem = {
    ...seed,
    frames,
    frameCount: frames.length,
    globalFrameOffset: runningOffset,
  };
  runningOffset += frames.length;
  return item;
});

export const TOTAL_GLOBAL_FRAMES = runningOffset;

export const ALL_FRAME_URLS: readonly string[] = INDUSTRIES_DATA.flatMap((d) => d.frames);

export const TOTAL_SCROLL_VH_MULTIPLIER =
  (INDUSTRIES_CONFIG.scrollVhPerIndustry * INDUSTRIES_DATA.length) / 100;

export function getIndustryProgressForFrame(industryIndex: number, conceptualFrame: number): number {
  const count = INDUSTRIES_DATA.length;
  const clampedIdx = Math.min(count - 1, Math.max(0, industryIndex));
  const localU = Math.min(
    1,
    Math.max(0, (conceptualFrame - 1) / (INDUSTRIES_CONFIG.conceptualFrameCount - 1))
  );
  return (clampedIdx + localU) / count;
}

export interface EvaluatedTimeline {
  currentIndex: number;
  nextIndex: number;
  localProgress: number;
  /** Conceptual frame 1..145 (fractional for smooth interpolation). */
  conceptualFrame: number;
  /** Zero-based frame index within current industry's actual manifest. */
  actualFrameIndex: number;
  /** Global linear frame index across all 6 industry manifests. */
  globalFrameIndex: number;
  /** Global linear index of the incoming industry's Frame 1 (for transition preload & aperture). */
  nextIndustryFirstGlobalIndex: number;
  /** Normalized transition progress [0..1] across Frames 101..145; 0 before 101 or on Industry 06. */
  transitionProgress: number;
  inTransition: boolean;
}

export function evaluateTimeline(progress: number): EvaluatedTimeline {
  const p = Math.min(1, Math.max(0, progress));
  const count = INDUSTRIES_DATA.length;
  const scaled = p * count;
  const currentIndex = Math.min(count - 1, Math.max(0, Math.floor(scaled)));
  const localProgress = Math.min(1, Math.max(0, scaled - currentIndex));

  const industry = INDUSTRIES_DATA[currentIndex];
  const frameMax = Math.max(0, industry.frameCount - 1);
  const actualFrameIndex = Math.min(frameMax, Math.max(0, Math.round(localProgress * frameMax)));
  const globalFrameIndex = industry.globalFrameOffset + actualFrameIndex;

  const conceptualFrame = 1 + localProgress * (INDUSTRIES_CONFIG.conceptualFrameCount - 1);
  const hasNext = currentIndex < count - 1;
  const nextIndex = hasNext ? currentIndex + 1 : currentIndex;
  const nextIndustryFirstGlobalIndex = INDUSTRIES_DATA[nextIndex].globalFrameOffset;

  const { transitionStartFrame, transitionEndFrame } = INDUSTRIES_CONFIG;
  let transitionProgress = 0;
  let inTransition = false;

  if (hasNext && conceptualFrame >= transitionStartFrame) {
    const span = Math.max(1, transitionEndFrame - transitionStartFrame);
    transitionProgress = Math.min(1, Math.max(0, (conceptualFrame - transitionStartFrame) / span));
    inTransition = transitionProgress > 0;
  }

  return {
    currentIndex,
    nextIndex,
    localProgress,
    conceptualFrame,
    actualFrameIndex,
    globalFrameIndex,
    nextIndustryFirstGlobalIndex,
    transitionProgress,
    inTransition,
  };
}
