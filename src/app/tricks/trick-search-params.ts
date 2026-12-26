import { TRICK_DIFFICULTIES, TRICK_OPEN_CATEGORIES, TRICK_REVOLUTIONS, TRICK_SEARCH_MAX_LENGTH } from '@/domain/constants/trickpedia';
import { routeTricks } from '@/domain/constants/routes';
import { Order } from '@/domain/enums/order';
import { TrickOrderBy } from '@/domain/enums/trickpedia/trick-order-by';
import type { TrickFilter } from '@/domain/types/trick-filter';

type SearchParams = Record<string, string | string[] | undefined>;

const DEFAULT_ORDER_BY = TrickOrderBy.NAME;
const DEFAULT_ORDER = Order.ASCENDING;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the filter from the url and ignores invalid values. */
export function parseTrickSearchParams(params: SearchParams): { filter: TrickFilter; page: number } {
  const [orderBy, order] = (first(params.sort) ?? '').split('-');
  const difficulty = (value: string | string[] | undefined) => TRICK_DIFFICULTIES.find(d => String(d) === first(value));
  const revolutions = (first(params.revolutions) ?? '').split(',').filter(Boolean).map(Number);

  let difficultyMin = difficulty(params.difficultyMin);
  let difficultyMax = difficulty(params.difficultyMax);
  if (difficultyMin && difficultyMax && difficultyMin > difficultyMax) [difficultyMin, difficultyMax] = [difficultyMax, difficultyMin];

  return {
    filter: {
      category: TRICK_OPEN_CATEGORIES.find(category => category === first(params.category)),
      revolutions: TRICK_REVOLUTIONS.filter(r => revolutions.includes(r)),
      difficultyMin,
      difficultyMax,
      search: first(params.search)?.trim().slice(0, TRICK_SEARCH_MAX_LENGTH) || undefined,
      orderBy: Object.values(TrickOrderBy).find(o => o === orderBy) ?? DEFAULT_ORDER_BY,
      order: Object.values(Order).find(o => o === order) ?? DEFAULT_ORDER,
    },
    page: Math.max(1, Math.floor(Number(first(params.page))) || 1),
  };
}

/** Url of the trick list for a filter; defaults are left out. */
export function buildTricksUrl(filter: TrickFilter, page = 1): string {
  const params = new URLSearchParams();
  if (filter.search) params.set('search', filter.search);
  if (filter.category) params.set('category', filter.category);
  if (filter.revolutions?.length) params.set('revolutions', filter.revolutions.join(','));
  if (filter.difficultyMin) params.set('difficultyMin', String(filter.difficultyMin));
  if (filter.difficultyMax) params.set('difficultyMax', String(filter.difficultyMax));
  if (filter.orderBy !== DEFAULT_ORDER_BY || filter.order !== DEFAULT_ORDER) params.set('sort', `${filter.orderBy}-${filter.order}`);
  if (page > 1) params.set('page', String(page));

  const query = params.toString();
  return query ? `${routeTricks}?${query}` : routeTricks;
}
