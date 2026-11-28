'use client';

import { IconMessageCircle } from '@tabler/icons-react';
import { useLocale, useTranslations } from 'next-intl';
import { EmptyState } from '@/components/common/empty-state';
import { StarRating } from '@/components/common/star-rating';
import { ReadEventFeedbackOverviewResponseDto, ReadEventFeedbackResponseDto } from '@/infrastructure/clients/dtos/event/read-event-feedback.response.dto';
import { isValidDate, toDate } from '@/lib/date';
import { toIntlLocale } from '@/lib/format-date';
import { routeUsers } from '@/domain/constants/routes';
import Link from 'next/link';
import { EventFeedbackMessage } from './event-feedback-message';
import EventFeedbackSummary from './event-feedback-summary';

interface EventFeedbackListProps {
  overview: ReadEventFeedbackOverviewResponseDto;
}

/** Newest first; entries without a valid date go last. */
function sortNewestFirst(feedbacks: ReadEventFeedbackResponseDto[]) {
  const time = (feedback: ReadEventFeedbackResponseDto) => {
    const date = toDate(feedback.createdAt);
    return isValidDate(date) ? date.getTime() : Number.NEGATIVE_INFINITY;
  };

  return [...feedbacks].sort((a, b) => time(b) - time(a));
}

const EventFeedbackList = ({ overview }: EventFeedbackListProps) => {
  const t = useTranslations('/events/eventid/feedback/list');
  const locale = useLocale();

  const items = sortNewestFirst(overview.items);

  const formatCreatedAt = (value: string) => {
    const date = toDate(value);
    return isValidDate(date) ? new Intl.DateTimeFormat(toIntlLocale(locale), { dateStyle: 'medium', timeStyle: 'short' }).format(date) : '';
  };

  if (items.length === 0) {
    return <EmptyState icon={<IconMessageCircle stroke={1.75} aria-hidden />} title={t('textNoFeedback')} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <EventFeedbackSummary summary={overview.summary} feedbacks={items} />

      <ul className="flex flex-col gap-3">
        {items.map(feedback => (
          <li key={feedback.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-background p-4 shadow-xs dark:border-border/50 dark:bg-background/60">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <div className="flex min-w-0 items-center gap-2">
                <StarRating value={feedback.rating} starClassName="h-4 w-4" label={t('ratingStarLabel', { count: feedback.rating })} />
                {feedback.user?.username && (
                  <Link href={`${routeUsers}/${encodeURIComponent(feedback.user.username)}`} className="min-w-0 truncate text-sm font-medium text-brand-strong underline-offset-2 hover:underline">
                    {feedback.user.username}
                  </Link>
                )}
              </div>
              <span className="text-xs text-muted-foreground">{formatCreatedAt(feedback.createdAt)}</span>
            </div>
            {feedback.message && <EventFeedbackMessage message={feedback.message} />}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default EventFeedbackList;
