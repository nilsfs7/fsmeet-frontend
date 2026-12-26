import type { TrickDetails } from '@/domain/types/trick';

export type CreateTrickProposalBodyDto = TrickDetails & { difficulty: number };
