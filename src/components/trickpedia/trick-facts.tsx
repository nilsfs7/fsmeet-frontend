import { useLocale, useTranslations } from 'next-intl';
import { TrickCategory } from '@/domain/enums/trickpedia/trick-category';
import type { Trick } from '@/domain/types/trick';
import { formatDecimal } from '@/functions/format-decimal';
import { cn } from '@/lib/utils';
import { TRICK_CATEGORY_LABEL_KEY, TRICK_IN_OUT_LABEL_KEY } from './trick-labels';

/** Attributes of a trick as a definition list. */
export function TrickFacts({ trick, className }: { trick: Trick; className?: string }) {
  const t = useTranslations('/tricks');
  const locale = useLocale();

  const yesNo = (value: boolean) => (value ? t('yes') : t('no'));

  const facts = [
    ...(trick.shortName ? [{ label: t('inputShortName'), value: trick.shortName }] : []),
    { label: t('filterCategory'), value: t(TRICK_CATEGORY_LABEL_KEY[trick.category]) },
    ...(trick.revolutions !== null ? [{ label: t('filterRevolutions'), value: formatDecimal(trick.revolutions, locale) }] : []),
    ...(trick.inOut ? [{ label: t('factInOut'), value: t(TRICK_IN_OUT_LABEL_KEY[trick.inOut]) }] : []),
    ...(trick.lastInOut ? [{ label: t('factLastInOut'), value: t(TRICK_IN_OUT_LABEL_KEY[trick.lastInOut]) }] : []),
    ...(trick.category === TrickCategory.LOWERS
      ? [
          { label: t('factAlternative'), value: yesNo(trick.alternative) },
          { label: t('factCrossover'), value: yesNo(trick.includesCrossover) },
        ]
      : []),
  ];

  return (
    <dl className={cn('grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3', className)}>
      {facts.map(fact => (
        <div key={fact.label} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{fact.label}</dt>
          <dd className="font-medium wrap-break-word">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
