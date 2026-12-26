import type { Order } from '@/domain/enums/order';
import type { TrickCategory } from '@/domain/enums/trickpedia/trick-category';
import type { TrickOrderBy } from '@/domain/enums/trickpedia/trick-order-by';

export type TrickFilter = {
  category?: TrickCategory;
  revolutions?: number[];
  difficultyMin?: number;
  difficultyMax?: number;
  search?: string;
  orderBy: TrickOrderBy;
  order: Order;
};
