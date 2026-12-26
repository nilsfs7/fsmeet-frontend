import { TrickCategory } from '@/domain/enums/trickpedia/trick-category';

/** Categories tricks can be added to for now. The others are announced as "coming soon". */
export const TRICK_OPEN_CATEGORIES: TrickCategory[] = [TrickCategory.LOWERS];

export const TRICK_REVOLUTIONS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];

export const TRICK_DIFFICULTIES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const TRICK_SHORT_NAME_MAX_LENGTH = 50;
export const TRICK_NAME_MAX_LENGTH = 100;
export const TRICK_SEARCH_MAX_LENGTH = 100;

export const TRICKS_PER_PAGE = 24;

/** Limits checked before the upload; the backend enforces its own MEDIA_TRICK_VIDEO_* limits. */
export const TRICK_VIDEO_MAX_BYTES = Number(process.env.NEXT_PUBLIC_MEDIA_TRICK_VIDEO_MAX_BYTES) || 52428800;
export const TRICK_VIDEO_MAX_DURATION_SEC = Number(process.env.NEXT_PUBLIC_MEDIA_TRICK_VIDEO_MAX_DURATION_SEC) || 8;
