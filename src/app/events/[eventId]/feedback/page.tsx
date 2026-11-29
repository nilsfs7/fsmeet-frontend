import { getTranslations } from 'next-intl/server';
import { auth } from '@/auth';
import { routeEvents } from '@/domain/constants/routes';
import { Action } from '@/domain/enums/action';
import ActionButton from '@/components/common/action-button';
import { EmptyState } from '@/components/common/empty-state';
import Navigation from '@/components/navigation';
import PageTitle from '@/components/page-title';
import { getEvent, getEventRegistrations } from '@/infrastructure/clients/event.client';
import { isInEventRegistrations } from '@/functions/is-in-event-registrations';
import { toDate } from '@/lib/date';
import { IconClockHour4, IconLock } from '@tabler/icons-react';
import EventFeedbackForm from './components/event-feedback-form';

export default async function EventFeedback(props: { params: Promise<{ eventId: string }> }) {
  const params = await props.params;
  const [t, session] = await Promise.all([getTranslations('/events/eventid/feedback'), auth()]);

  const event = await getEvent(params.eventId, session);

  // Same "event finished" rule as the rest of the app (see EventFeedbackButton / event details page).
  const eventOver = toDate(event.dateTo) <= new Date();

  // Only registered users may rate. If the registrations can't be loaded, don't block: the backend decides on submit.
  const registrations = await getEventRegistrations(params.eventId, null, session).catch(() => null);
  const isRegistered = registrations === null ? true : isInEventRegistrations(registrations, session);

  if (!eventOver || !isRegistered) {
    return (
      <div className="min-h-0 flex-1 flex flex-col">
        <PageTitle title={t('pageTitle')} description={event.name} />

        <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 py-4 sm:px-6 md:px-8">
          <EmptyState
            className="w-full max-w-2xl"
            icon={eventOver ? <IconLock stroke={1.75} aria-hidden /> : <IconClockHour4 stroke={1.75} aria-hidden />}
            title={eventOver ? t('textNotParticipant') : t('textNotFinished')}
          />
        </div>

        <Navigation>
          <ActionButton href={`${routeEvents}/${params.eventId}`} action={Action.BACK} />
        </Navigation>
      </div>
    );
  }

  return <EventFeedbackForm eventId={params.eventId} />;
}
