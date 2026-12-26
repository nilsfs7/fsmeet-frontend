import type { TrickCategory } from '@/domain/enums/trickpedia/trick-category';
import type { TrickInOut } from '@/domain/enums/trickpedia/trick-in-out';
import type { TrickState } from '@/domain/enums/trickpedia/trick-state';

export type TrickDetails = {
  /** Required for lowers, null if not set for another category. */
  shortName: string | null;
  name: string;
  category: TrickCategory;
  revolutions: number | null;
  alternative: boolean;
  inOut: TrickInOut | null;
  /** Side of the last revolution. Only for lowers with at least 1.5 revolutions. */
  lastInOut: TrickInOut | null;
  includesCrossover: boolean;
  videoUrlYouTube: string | null;
};

export type Trick = TrickDetails & {
  id: string;
  /** Average of all ratings, null if not rated yet. */
  difficulty: number | null;
  ratingCount: number;
  videoUrl: string | null;
  proposer: string;
  state: TrickState;
  createdAt: string;
  updatedAt: string;
};
