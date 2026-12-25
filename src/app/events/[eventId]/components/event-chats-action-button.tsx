'use client';

import ActionButton from '@/components/common/action-button';
import { Action } from '@/domain/enums/action';
import { useEventChatsPolling } from '@/components/events/use-event-chats-polling';
import { ReadEventChatResponseDto } from '@/infrastructure/clients/dtos/event-chat/read-event-chat.response.dto';

interface IEventChatsActionButton {
  eventId: string;
  href?: string;
  tooltip: string;
  /** Chats of the event as loaded by the server; kept up to date by polling. */
  initialChats: ReadEventChatResponseDto[];
}

/** Admin panel button to the event chats. Its unread badge follows the polled chat list. */
export const EventChatsActionButton = ({ eventId, href, tooltip, initialChats }: IEventChatsActionButton) => {
  const chats = useEventChatsPolling(eventId, initialChats);
  const unreadChatsCount = chats.reduce((sum, chat) => sum + (chat.unreadCount ?? 0), 0);

  return <ActionButton href={href} action={Action.CHAT} tooltip={tooltip} badgeCount={unreadChatsCount} />;
};
