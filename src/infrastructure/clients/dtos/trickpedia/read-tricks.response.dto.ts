import type { Trick } from '@/domain/types/trick';

export class ReadTricksResponseDto {
  total: number;
  tricks: Trick[];

  constructor(total: number, tricks: Trick[]) {
    this.total = total;
    this.tricks = tricks;
  }
}
