'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { IconMessages } from '@tabler/icons-react';
import { Toaster } from 'sonner';
import { EmptyState } from '@/components/common/empty-state';
import { EventChatDialog } from '@/components/events/event-chat-dialog';
import { ReadEventChatResponseDto } from '@/infrastructure/clients/dtos/event-chat/read-event-chat.response.dto';
import { formatLocalDate } from '@/lib/date';

interface IEventChatList {
  eventId: string;
  chats: ReadEventChatResponseDto[];
}

function participantName(chat: ReadEventChatResponseDto): string {
  const name = [chat.participant.firstName, chat.participant.lastName].filter(Boolean).join(' ').trim();
  return name || chat.participant.username;
}

/** Chats of an event for host and maintainers, latest activity first. A click opens the thread. */
export const EventChatList = ({ eventId, chats }: IEventChatList) => {
  const t = useTranslations('/events/eventid/chats');
  const router = useRouter();

  const [selected, setSelected] = useState<ReadEventChatResponseDto>();

  if (chats.length === 0) {
    return <EmptyState icon={<IconMessages stroke={1.75} aria-hidden />} title={t('textNoChats')} />;
  }

  return (
    <>
      <Toaster richColors />

      {selected && (
        <EventChatDialog
          open
          eventId={eventId}
          participantUsername={selected.participant.username}
          participantName={participantName(selected)}
          onOpenChange={open => {
            if (!open) {
              setSelected(undefined);
              router.refresh(); // update the last message previews
            }
          }}
        />
      )}

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {chats.map(chat => (
          <li key={chat.id}>
            <button
              type="button"
              className="flex w-full min-w-0 flex-col gap-0.5 rounded-2xl border border-border bg-background p-3 text-left shadow-xs transition-colors hover:border-brand/50 hover:bg-brand-soft/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => {
                setSelected(chat);
              }}
            >
              <span className="flex min-w-0 items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-semibold text-foreground">{participantName(chat)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{formatLocalDate(chat.lastMessageAt, 'yyyy-MM-dd HH:mm')}</span>
              </span>
              <span className="truncate text-xs text-muted-foreground">@{chat.participant.username}</span>
              <span className="line-clamp-2 break-words text-sm text-foreground/80">{chat.lastMessagePreview || t('textNoMessagesYet')}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
};
