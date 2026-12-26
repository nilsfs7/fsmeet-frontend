import Link from 'next/link';
import { IconRotateClockwise2, IconVideo } from '@tabler/icons-react';
import { useLocale, useTranslations } from 'next-intl';
import { TRICK_CATEGORY_LABEL_KEY } from '@/components/trickpedia/trick-labels';
import { routeTricks } from '@/domain/constants/routes';
import type { Trick } from '@/domain/types/trick';
import { formatDecimal } from '@/functions/format-decimal';

/** Entry of the trick list, links to the detail page. */
export function TrickCard({ trick }: { trick: Trick }) {
  const t = useTranslations('/tricks');
  const locale = useLocale();

  return (
    <Link
      href={`${routeTricks}/${trick.id}`}
      className="flex h-full items-center gap-4 rounded-2xl border border-border bg-background p-4 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {trick.shortName && <span className="text-xs font-semibold uppercase tracking-wider text-brand-strong wrap-break-word">{trick.shortName}</span>}
        <h2 className="text-base font-semibold leading-snug wrap-break-word">{trick.name}</h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{t(TRICK_CATEGORY_LABEL_KEY[trick.category])}</span>
          {trick.revolutions !== null && (
            <span className="inline-flex items-center gap-1">
              <IconRotateClockwise2 className="h-3.5 w-3.5" stroke={1.75} aria-hidden />
              <span className="sr-only">{t('filterRevolutions')}</span>
              {formatDecimal(trick.revolutions, locale)}
            </span>
          )}
          {(trick.videoUrl || trick.videoUrlYouTube) && <IconVideo className="h-4 w-4" stroke={1.75} role="img" aria-label={t('hasVideo')} />}
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-center rounded-xl bg-muted px-3 py-2">
        <span className="text-lg font-bold leading-none">{trick.difficulty !== null ? formatDecimal(trick.difficulty, locale) : '–'}</span>
        <span className="mt-1 text-2xs text-muted-foreground">{t('filterDifficulty')}</span>
      </div>
    </Link>
  );
}
