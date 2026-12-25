'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { IconMessages } from '@tabler/icons-react';
import { Toaster } from 'sonner';
import { EmptyState } from '@/components/common/empty-state';
import { EventChatDialog } from '@/components/events/event-chat-dialog';
import { useEventChatsPolling } from '@/components/events/use-event-chats-polling';
import { ReadEventChatResponseDto } from '@/infrastructure/clients/dtos/event-chat/read-event-chat.response.dto';
import { formatLocalDate } from '@/lib/date';
import { cn } from '@/lib/utils';

interface IEventChatList {
  eventId: string;
  chats: ReadEventChatResponseDto[];
}

function participantName(chat: ReadEventChatResponseDto): string {
  const name = [chat.participant.firstName, chat.participant.lastName].filter(Boolean).join(' ').trim();
  return name || chat.participant.username;
}

function formatBadgeCount(count: number): string {
  return count > 99 ? '99+' : String(count);
}

/** Chats of an event for host and maintainers, latest activity first. A click opens the thread. */
export const EventChatList = ({ eventId, chats: initialChats }: IEventChatList) => {
  const t = useTranslations('/events/eventid/chats');
  const router = useRouter();

  const [selected, setSelected] = useState<ReadEventChatResponseDto>();
  const [openedIds, setOpenedIds] = useState<Map<string, string>>(() => new Map());

  // chats loaded by the server, refreshed by polling the unread count while the page is open
  const chats = useEventChatsPolling(eventId, initialChats);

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
              router.refresh(); // update the last message previews and unread counts
            }
          }}
        />
      )}

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {chats.map(chat => {
          // a chat that was opened is shown as read until a newer message arrives
          const openedAt = openedIds.get(chat.id);
          const unreadCount = openedAt !== undefined && openedAt === chat.lastMessageAt ? 0 : (chat.unreadCount ?? 0);
          return (
            <li key={chat.id}>
              <button
                type="button"
                className="flex w-full min-w-0 flex-col gap-0.5 rounded-2xl border border-border bg-background p-3 text-left shadow-xs transition-colors hover:border-brand/50 hover:bg-brand-soft/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  setOpenedIds(prev => {
                    const next = new Map(prev);
                    next.set(chat.id, chat.lastMessageAt);
                    return next;
                  });
                  setSelected(chat);
                }}
              >
                <span className="flex min-w-0 items-center justify-between gap-3">
                  <span className="min-w-0 truncate font-semibold text-foreground">{participantName(chat)}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {unreadCount > 0 && (
                      <span
                        className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold leading-none text-white tabular-nums"
                        aria-label={t('unreadCountAria', { count: unreadCount })}
                      >
                        {formatBadgeCount(unreadCount)}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">{formatLocalDate(chat.lastMessageAt, 'yyyy-MM-dd HH:mm')}</span>
                  </span>
                </span>
                <span className="truncate text-xs text-muted-foreground">@{chat.participant.username}</span>
                <span className={cn('line-clamp-2 break-words text-sm', unreadCount > 0 ? 'font-medium text-foreground' : 'text-foreground/80')}>
                  {chat.lastMessagePreview || t('textNoMessagesYet')}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
};
