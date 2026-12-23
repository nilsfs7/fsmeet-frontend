'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { getChatUnreadCount, getEventChats } from '@/infrastructure/clients/event-chat.client';
import { ReadEventChatResponseDto } from '@/infrastructure/clients/dtos/event-chat/read-event-chat.response.dto';
import { ReadEventChatUnreadCountResponseDto } from '@/infrastructure/clients/dtos/event-chat/read-event-chat-unread-count.response.dto';

/** Same interval as the message polling in the open chat dialog. */
const POLL_INTERVAL_MS = 10_000;

function isHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState !== 'visible';
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Keeps the chats of an event (loaded on the server) up to date without reloading the expensive list on every tick.
 * Every {@link POLL_INTERVAL_MS} the cheap unread count of the current user is fetched; only when it differs from the
 * previous poll, the event chat list is reloaded. Polling pauses while the tab is hidden and runs once immediately
 * when the tab becomes visible again. Errors are logged and never surface in the UI.
 *
 * The unread count is global (all chats of the user), so a change in another event's chat also reloads this list.
 * After a server refresh (new `initialChats`), the fresh server data replaces the polled state.
 */
export function useEventChatsPolling(eventId: string, initialChats: ReadEventChatResponseDto[]): ReadEventChatResponseDto[] {
  const { data: session } = useSession();
  const accessToken = session?.user?.accessToken;

  const sessionRef = useRef(session);

  const [chats, setChats] = useState(initialChats);
  const [previousInitialChats, setPreviousInitialChats] = useState(initialChats);

  // adopt fresh server data (e.g. after router.refresh())
  if (initialChats !== previousInitialChats) {
    setPreviousInitialChats(initialChats);
    setChats(initialChats);
  }

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    let cancelled = false;
    let polling = false;
    let lastCount: ReadEventChatUnreadCountResponseDto | undefined;

    const poll = async () => {
      if (isHidden() || polling) {
        return;
      }
      polling = true;

      try {
        const count = await getChatUnreadCount(sessionRef.current);
        if (cancelled) return;

        const changed = lastCount !== undefined && (count.unreadConversations !== lastCount.unreadConversations || count.unreadMessages !== lastCount.unreadMessages);

        if (!changed) {
          lastCount = count;
          return;
        }

        try {
          const next = await getEventChats(eventId, sessionRef.current);
          if (cancelled) return;
          setChats(next);
          // only remember the count once the list reflects it, so a failed reload is retried on the next poll
          lastCount = count;
        } catch (error: unknown) {
          console.error(errorMessage(error));
        }
      } catch (error: unknown) {
        console.error(errorMessage(error));
      } finally {
        polling = false;
      }
    };

    // establish the baseline right away, so the first interval tick can already detect changes
    void poll();

    const interval = setInterval(() => {
      void poll();
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (isHidden()) {
        return;
      }
      void poll();
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [eventId, accessToken]);

  return chats;
}
