'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { IconAdjustmentsHorizontal, IconArrowsSort, IconSearch } from '@tabler/icons-react';
import { useLocale, useTranslations } from 'next-intl';
import { TRICK_CATEGORY_LABEL_KEY } from '@/components/trickpedia/trick-labels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TRICK_DIFFICULTIES, TRICK_OPEN_CATEGORIES, TRICK_REVOLUTIONS, TRICK_SEARCH_MAX_LENGTH } from '@/domain/constants/trickpedia';
import { Order } from '@/domain/enums/order';
import { TrickCategory } from '@/domain/enums/trickpedia/trick-category';
import { TrickOrderBy } from '@/domain/enums/trickpedia/trick-order-by';
import type { TrickFilter } from '@/domain/types/trick-filter';
import { formatDecimal } from '@/functions/format-decimal';
import { cn } from '@/lib/utils';
import { buildTricksUrl } from '../trick-search-params';

const ALL = 'all';
const SEARCH_DELAY_MS = 300;

const SORT_OPTIONS = [
  { orderBy: TrickOrderBy.NAME, order: Order.ASCENDING, labelKey: 'sortNameAsc' },
  { orderBy: TrickOrderBy.NAME, order: Order.DESCENDING, labelKey: 'sortNameDesc' },
  { orderBy: TrickOrderBy.SHORT_NAME, order: Order.ASCENDING, labelKey: 'sortShortNameAsc' },
  { orderBy: TrickOrderBy.SHORT_NAME, order: Order.DESCENDING, labelKey: 'sortShortNameDesc' },
  { orderBy: TrickOrderBy.DIFFICULTY, order: Order.ASCENDING, labelKey: 'sortDifficultyAsc' },
  { orderBy: TrickOrderBy.DIFFICULTY, order: Order.DESCENDING, labelKey: 'sortDifficultyDesc' },
  { orderBy: TrickOrderBy.REVOLUTIONS, order: Order.ASCENDING, labelKey: 'sortRevolutionsAsc' },
  { orderBy: TrickOrderBy.REVOLUTIONS, order: Order.DESCENDING, labelKey: 'sortRevolutionsDesc' },
];

/** Search, sorting and filters. The state lives in the url, so that a list can be shared and is rendered on the server. */
export function TrickFilterBar({ filter }: { filter: TrickFilter }) {
  const t = useTranslations('/tricks');
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(filter.search ?? '');
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(searchTimeout.current), []);

  const activeFilterCount = [filter.category, filter.revolutions?.length, filter.difficultyMin, filter.difficultyMax].filter(Boolean).length;
  const [filterOpen, setFilterOpen] = useState(activeFilterCount > 0);

  const apply = (changes: Partial<TrickFilter>) => {
    clearTimeout(searchTimeout.current);
    startTransition(() => router.replace(buildTricksUrl({ ...filter, search: search.trim() || undefined, ...changes }), { scroll: false }));
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => apply({ search: value.trim() || undefined }), SEARCH_DELAY_MS);
  };

  const toggleRevolutions = (value: number) => {
    const selected = filter.revolutions ?? [];
    apply({ revolutions: TRICK_REVOLUTIONS.filter(r => (r === value ? !selected.includes(r) : selected.includes(r))) });
  };

  const difficultySelect = (key: 'difficultyMin' | 'difficultyMax', label: string) => (
    <Select value={filter[key] ? String(filter[key]) : ALL} onValueChange={value => apply({ [key]: value === ALL ? undefined : Number(value) })}>
      <SelectTrigger className="h-10 w-full rounded-xl" aria-label={`${t('filterDifficulty')}: ${label}`}>
        <span className="flex min-w-0 gap-1.5">
          <span className="text-muted-foreground">{label}</span>
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>–</SelectItem>
        {TRICK_DIFFICULTIES.map(difficulty => (
          <SelectItem key={difficulty} value={String(difficulty)}>
            {difficulty}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="rounded-2xl border border-border bg-background p-2 shadow-xs" aria-busy={isPending}>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <IconSearch className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" stroke={1.75} aria-hidden />
          <Input
            id="tricks-search"
            type="search"
            aria-label={t('searchPlaceholder')}
            placeholder={t('searchPlaceholder')}
            value={search}
            maxLength={TRICK_SEARCH_MAX_LENGTH}
            onChange={e => handleSearchChange(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="h-10 w-full rounded-xl ps-9"
          />
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <Select
            value={`${filter.orderBy}-${filter.order}`}
            onValueChange={value => {
              const [orderBy, order] = value.split('-') as [TrickOrderBy, Order];
              apply({ orderBy, order });
            }}
          >
            <SelectTrigger className="h-10 min-w-0 flex-1 justify-start gap-2 rounded-xl sm:w-56 sm:flex-none" aria-label={t('sortLabel')}>
              <IconArrowsSort className="h-4 w-4 shrink-0 text-muted-foreground" stroke={1.75} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-start">
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map(option => (
                <SelectItem key={option.labelKey} value={`${option.orderBy}-${option.order}`}>
                  {t(option.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <button
            type="button"
            onClick={() => setFilterOpen(open => !open)}
            aria-expanded={filterOpen}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-colors',
              filterOpen || activeFilterCount > 0 ? 'border-brand/40 bg-brand-soft text-brand-strong' : 'border-border bg-background text-foreground hover:bg-muted',
            )}
          >
            <IconAdjustmentsHorizontal className="h-4 w-4" stroke={1.75} aria-hidden />
            <span>{t('filterLabel')}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-2xs font-semibold text-brand-foreground">{activeFilterCount}</span>
            )}
          </button>
        </div>
      </div>

      {filterOpen && (
        <div className="mt-2 space-y-3 border-t border-border/70 px-1 pb-1 pt-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <div className="mb-1 text-xs font-medium text-muted-foreground">{t('filterCategory')}</div>
              <Select value={filter.category ?? ALL} onValueChange={value => apply({ category: value === ALL ? undefined : (value as TrickCategory) })}>
                <SelectTrigger className="h-10 w-full rounded-xl" aria-label={t('filterCategory')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t('filterAll')}</SelectItem>
                  {Object.values(TrickCategory).map(category => {
                    const open = TRICK_OPEN_CATEGORIES.includes(category);
                    return (
                      <SelectItem key={category} value={category} disabled={!open}>
                        {t(TRICK_CATEGORY_LABEL_KEY[category])}
                        {!open && ` (${t('comingSoon')})`}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="mb-1 text-xs font-medium text-muted-foreground">{t('filterDifficulty')}</div>
              <div className="grid grid-cols-2 gap-2">
                {difficultySelect('difficultyMin', t('filterDifficultyFrom'))}
                {difficultySelect('difficultyMax', t('filterDifficultyTo'))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-xs font-medium text-muted-foreground">{t('filterRevolutions')}</div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('filterRevolutions')}>
                {TRICK_REVOLUTIONS.map(value => {
                  const selected = filter.revolutions?.includes(value) ?? false;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleRevolutions(value)}
                      className={cn(
                        'h-10 min-w-11 rounded-xl border px-2.5 text-sm font-medium transition-colors',
                        selected ? 'border-brand/40 bg-brand-soft text-brand-strong' : 'border-border bg-background text-foreground hover:bg-muted',
                      )}
                    >
                      {formatDecimal(value, locale)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {activeFilterCount > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={() => apply({ category: undefined, revolutions: undefined, difficultyMin: undefined, difficultyMax: undefined })}>
              {t('filterReset')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
