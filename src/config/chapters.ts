import { MEDIA_ASSETS } from './media';

export type ChapterTransitionKind = 'circular-bore' | 'occlusion-sweep' | 'sheen-wipe';

export type ChapterLayoutVariant = 'left-copy-right-product' | 'right-copy-left-product';

export interface ChapterConfig {
  id: string;
  indexLabel: string;
  shortTitle: string;
  headingLines: [string, string];
  supportingCopy: string;
  ctaLabel: string;
  ctaHref: string;
  videoSrc: string;
  posterSrc: string;
  productImageSrc: string;
  productAlt: string;
  productAspectHint: string;
  layoutVariant: ChapterLayoutVariant;
  transitionFromPrev?: ChapterTransitionKind;
  isActiveInMilestone: boolean;
}

export const TOTAL_CATEGORIES = 11;

/**
 * Modular chapter registry.
 * Milestone 01 activates Chapters 01 and 02; Categories 03-11 can be appended
 * here without rewriting Stage choreography or ChapterNavigation.
 */
export const CHAPTERS: readonly ChapterConfig[] = [
  {
    id: 'sanitary-valves',
    indexLabel: '01 / 11',
    shortTitle: 'Sanitary Valves',
    headingLines: ['SANITARY', 'VALVES'],
    supportingCopy: 'Control every flow.',
    ctaLabel: 'Explore Sanitary Valves',
    ctaHref: '#sanitary-valves',
    videoSrc: MEDIA_ASSETS.category01Video,
    posterSrc: MEDIA_ASSETS.category01Poster,
    productImageSrc: MEDIA_ASSETS.product01Valve,
    productAlt:
      'Polished SS 316L sanitary butterfly valve with royal-blue pull handle and Tri-Clamp ends',
    productAspectHint: '1:1 transparent PNG/WebP studio cutout',
    layoutVariant: 'left-copy-right-product',
    isActiveInMilestone: true,
  },
  {
    id: 'sanitary-fittings',
    indexLabel: '02 / 11',
    shortTitle: 'Sanitary Fittings',
    headingLines: ['SANITARY', 'FITTINGS'],
    supportingCopy: 'Every connection counts.',
    ctaLabel: 'Explore Sanitary Fittings',
    ctaHref: '#sanitary-fittings',
    videoSrc: MEDIA_ASSETS.category02Video,
    posterSrc: MEDIA_ASSETS.category02Poster,
    productImageSrc: MEDIA_ASSETS.product02Elbow,
    productAlt:
      'Polished SS 316L sanitary 90-degree elbow with Tri-Clamp ferrule connections',
    productAspectHint: '1:1 transparent PNG/WebP studio cutout',
    layoutVariant: 'right-copy-left-product',
    transitionFromPrev: 'circular-bore',
    isActiveInMilestone: true,
  },
];
