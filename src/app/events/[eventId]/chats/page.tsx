import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Action } from '@/domain/enums/action';
import ActionButton from '@/components/common/action-button';
import { routeEvents } from '@/domain/constants/routes';
import Navigation from '@/components/navigation';
import PageTitle from '@/components/page-title';
import { getTranslations } from 'next-intl/server';
import { cn } from '@/lib/utils';
import { getEvent } from '@/infrastructure/clients/event.client';
import { getEventChats } from '@/infrastructure/clients/event-chat.client';
import { ReadEventChatResponseDto } from '@/infrastructure/clients/dtos/event-chat/read-event-chat.response.dto';
import { auth } from '@/auth';
import { isEventAdminOrMaintainer } from '@/functions/is-event-admin-or-maintrainer';
import { EventChatList } from './components/event-chat-list';

import { isEventChatEnabled } from '@/functions/is-event-chat-enabled';
import { EmptyState } from '@/components/common/empty-state';
import { IconMessagesOff } from '@tabler/icons-react';

const constrainedContentClass = 'mx-auto w-full max-w-3xl min-w-0 px-3 sm:px-4';

export default async function EventChatsPage(props: { params: Promise<{ eventId: string }> }) {
  const params = await props.params;
  const [t, session] = await Promise.all([getTranslations('/events/eventid/chats'), auth()]);

  const event = await getEvent(params.eventId, session);

  // Only the event host and its maintainers may read the event chats (the backend enforces this as well).
  if (!isEventAdminOrMaintainer(event, session)) {
    redirect(`${routeEvents}/${params.eventId}`);
  }

  const eventChatEnabled = isEventChatEnabled();

  let chats: ReadEventChatResponseDto[] = [];
  let loadError: string | undefined;
  if (eventChatEnabled) {
    try {
      chats = await getEventChats(params.eventId, session);
    } catch (error: unknown) {
      loadError = error instanceof Error ? error.message : String(error);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className={constrainedContentClass}>
        <PageTitle title={t('pageTitle')} description={event.name} />
      </div>

      <div className={cn('mt-2 min-h-0 flex-1 overflow-y-auto pb-6 scrollbar-none', constrainedContentClass)}>
        {!eventChatEnabled ? (
          // direct navigation while the event chat is disabled: no chats are loaded and none can be opened
          <EmptyState icon={<IconMessagesOff stroke={1.75} aria-hidden />} title={t('textDisabledTitle')} description={t('textDisabled')} />
        ) : (
          <div className="flex flex-col gap-3 text-sm">
            <p className="m-0 text-muted-foreground">
              {t('textHowToStart')}{' '}
              <Link href={`${routeEvents}/${params.eventId}/attendees`} className="font-medium text-foreground underline underline-offset-2 hover:text-brand-strong">
                {t('linkAttendees')}
              </Link>
            </p>

            {loadError && (
              <p className="m-0 text-destructive" role="alert">
                {t('errLoad')} ({loadError})
              </p>
            )}

            {!loadError && <EventChatList eventId={params.eventId} chats={chats} />}
          </div>
        )}
      </div>

      <Navigation>
        <ActionButton href={`${routeEvents}/${params.eventId}`} action={Action.BACK} />
      </Navigation>
    </div>
  );
}
