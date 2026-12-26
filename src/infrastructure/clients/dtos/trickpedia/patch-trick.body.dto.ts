import type { TrickDetails } from '@/domain/types/trick';

export type PatchTrickBodyDto = Partial<TrickDetails>;

/** The difficulty of a proposal is the proposer's rating. */
export type PatchTrickProposalBodyDto = PatchTrickBodyDto & { difficulty?: number };
