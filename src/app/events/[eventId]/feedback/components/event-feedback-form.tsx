'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useSession } from 'next-auth/react';
import { Toaster, toast } from 'sonner';
import { Button, ctaActionButtonClassName } from '@/components/ui/button';
import TextInputLarge from '@/components/common/text-input-large';
import ActionButton from '@/components/common/action-button';
import { StarRatingInput } from '@/components/common/star-rating-input';
import Navigation from '@/components/navigation';
import PageTitle from '@/components/page-title';
import { Action } from '@/domain/enums/action';
import { routeEvents } from '@/domain/constants/routes';
import { EVENT_FEEDBACK_MESSAGE_MAX_LENGTH } from '@/infrastructure/clients/dtos/event/create-event-feedback.body.dto';
import { createEventFeedback, EventFeedbackError } from '@/infrastructure/clients/event.client';
import { cn } from '@/lib/utils';

const EDITOR_CARD_CLASS = cn(
  'flex w-full max-w-2xl min-w-0 flex-col overflow-y-auto scrollbar-none',
  'gap-4 rounded-2xl border border-border bg-background p-4 shadow-xs sm:gap-5 sm:p-6',
  'dark:border-border/50 dark:bg-background/60 dark:supports-backdrop-filter:bg-background/50',
);

export default function EventFeedbackForm({ eventId }: { eventId: string }) {
  const t = useTranslations('/events/eventid/feedback');
  const { data: session } = useSession();
  const router = useRouter();

  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitClicked = async () => {
    if (rating < 1) {
      toast.error(t('toastRatingRequired'));
      return;
    }

    setIsSubmitting(true);
    try {
      await createEventFeedback(eventId, rating, message.trim() === '' ? null : message.trim(), session);
      router.replace(`${routeEvents}/${eventId}/feedback/thankyou`);
    } catch (error: unknown) {
      // the backend is the source of truth for eligibility: 409 = this user already rated the event
      const msg = error instanceof EventFeedbackError && error.status === 409 ? t('toastAlreadyRated') : error instanceof Error && error.message ? error.message : String(error);
      toast.error(msg);
      console.error(msg);
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Toaster richColors />

      <div className="min-h-0 flex-1 flex flex-col">
        <PageTitle title={t('pageTitle')} />

        <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 py-4 sm:px-6 md:px-8">
          <div className={EDITOR_CARD_CLASS}>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium leading-none">
                {t('inputRating')}
              </span>
              <StarRatingInput value={rating} onChange={setRating} label={t('inputRating')} starLabel={stars => t('ratingStarLabel', { count: stars })} />
            </div>

            <TextInputLarge
              id="message"
              label={t('inputMessage')}
              placeholder={t('inputMessagePlaceholder')}
              value={message}
              maxInputLength={EVENT_FEEDBACK_MESSAGE_MAX_LENGTH}
              resizable
              onChange={e => setMessage(e.target.value)}
            />
          </div>
        </div>

        <Navigation>
          <ActionButton href={`${routeEvents}/${eventId}`} action={Action.BACK} />

          <Button type="button" variant="action" className={ctaActionButtonClassName} disabled={isSubmitting || rating < 1} onClick={handleSubmitClicked}>
            {t('btnSubmit')}
          </Button>
        </Navigation>
      </div>
    </>
  );
}
