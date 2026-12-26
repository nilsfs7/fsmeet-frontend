import { TrickCategory } from '@/domain/enums/trickpedia/trick-category';
import { TrickInOut } from '@/domain/enums/trickpedia/trick-in-out';

/** Message keys in the namespace "/tricks". */
export const TRICK_CATEGORY_LABEL_KEY: Record<TrickCategory, string> = {
  [TrickCategory.LOWERS]: 'categoryLowers',
  [TrickCategory.UPPERS]: 'categoryUppers',
  [TrickCategory.SITS]: 'categorySits',
  [TrickCategory.ACROBATICS]: 'categoryAcrobatics',
};

export const TRICK_IN_OUT_LABEL_KEY: Record<TrickInOut, string> = {
  [TrickInOut.INSIDE]: 'inside',
  [TrickInOut.OUTSIDE]: 'outside',
};
