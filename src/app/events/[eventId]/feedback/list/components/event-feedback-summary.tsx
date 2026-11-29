'use client';

import { useLocale, useTranslations } from 'next-intl';
import { StarRating, STAR_COUNT } from '@/components/common/star-rating';
import { IconStarFilled } from '@tabler/icons-react';
import { ReadEventFeedbackResponseDto, ReadEventFeedbackSummaryResponseDto } from '@/infrastructure/clients/dtos/event/read-event-feedback.response.dto';
import { toIntlLocale } from '@/lib/format-date';

interface EventFeedbackSummaryProps {
  summary: ReadEventFeedbackSummaryResponseDto;
  /** Used to show how many users gave each star level next to the percentage. */
  feedbacks: ReadEventFeedbackResponseDto[];
}

const EventFeedbackSummary = ({ summary, feedbacks }: EventFeedbackSummaryProps) => {
  const t = useTranslations('/events/eventid/feedback/list');
  const locale = useLocale();
  const intlLocale = toIntlLocale(locale);

  const average = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(summary.average);
  const integer = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 0 });

  const rows = Array.from({ length: STAR_COUNT }, (_, index) => {
    const stars = STAR_COUNT - index; // 5 down to 1
    const percent = summary.distribution[`star${stars}` as keyof typeof summary.distribution] ?? 0;
    const count = feedbacks.filter(feedback => feedback.rating === stars).length;
    return { stars, percent, count };
  });

  return (
    <section className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-background p-4 shadow-xs sm:p-6 dark:border-border/50 dark:bg-background/60">
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">{t('averageOutOf', { average })}</p>
        <StarRating value={summary.average} starClassName="h-7 w-7 sm:h-8 sm:w-8" label={t('averageOutOf', { average })} />
        <p className="text-sm text-muted-foreground">{t('ratingCount', { count: summary.count })}</p>
      </div>

      <ul className="flex w-full max-w-md flex-col gap-1.5" aria-label={t('distributionLabel')}>
        {rows.map(({ stars, percent, count }) => (
          <li key={stars} className="flex items-center gap-2 text-xs sm:text-sm" aria-label={`${t('ratingStarLabel', { count: stars })}: ${count} (${integer.format(percent)}%)`}>
            <span className="flex w-8 shrink-0 items-center justify-end gap-0.5 font-medium text-foreground" aria-hidden>
              {stars}
              <IconStarFilled className="h-3.5 w-3.5 text-amber-400" />
            </span>
            <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
            </div>
            <span className="w-20 shrink-0 text-right tabular-nums text-muted-foreground" aria-hidden>
              {count} · {integer.format(percent)}%
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default EventFeedbackSummary;
