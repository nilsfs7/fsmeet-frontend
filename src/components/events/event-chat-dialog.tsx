'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { IconInfoCircle, IconSend } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog as DialogRoot, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { formatLocalDate } from '@/lib/date';
import {
  createEventChat,
  createEventChatMessage,
  EVENT_CHAT_MESSAGE_MAX_LENGTH,
  EVENT_CHAT_PAGE_SIZE,
  EventChatError,
  getEventChatMessages,
  getEventChats,
} from '@/infrastructure/clients/event-chat.client';
import { ReadEventChatMessageResponseDto } from '@/infrastructure/clients/dtos/event-chat/read-event-chat-message.response.dto';
import { ReadEventChatResponseDto } from '@/infrastructure/clients/dtos/event-chat/read-event-chat.response.dto';

const POLL_INTERVAL_MS = 10_000;

interface IEventChatDialog {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  participantUsername: string;
  /** Display name of the participant (falls back to the username). */
  participantName?: string;
}

/**
 * Merges polled messages into the loaded (oldest first) thread; known ids are kept as they are.
 * Locally shown messages (sent, but not yet confirmed by a history load) are replaced by the fetched page.
 */
function mergeNewMessages(current: ReadEventChatMessageResponseDto[], fetchedNewestFirst: ReadEventChatMessageResponseDto[]): ReadEventChatMessageResponseDto[] {
  const base = fetchedNewestFirst.length > 0 ? current.filter(message => !isLocalMessage(message)) : current;
  const known = new Set(base.map(message => message.id));
  const added = fetchedNewestFirst.filter(message => !known.has(message.id)).reverse();

  return added.length > 0 || base !== current ? [...base, ...added] : current;
}

/** Prefix of ids of messages that are shown locally because the history could not be (re)loaded after sending. */
const LOCAL_MESSAGE_ID_PREFIX = 'local:';

function isLocalMessage(message: ReadEventChatMessageResponseDto): boolean {
  return message.id.startsWith(LOCAL_MESSAGE_ID_PREFIX);
}

function senderLabel(message: ReadEventChatMessageResponseDto): string {
  const name = [message.sender.firstName, message.sender.lastName].filter(Boolean).join(' ').trim();
  return name || message.sender.username;
}

const EventChatThread = ({ eventId, participantUsername }: Pick<IEventChatDialog, 'eventId' | 'participantUsername'>) => {
  const t = useTranslations('global/components/event-chat');
  const { data: session } = useSession();
  const accessToken = session?.user?.accessToken;
  const ownUsername = session?.user?.username;

  const sessionRef = useRef(session);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const previousScrollHeightRef = useRef<number | null>(null);
  const sendingRef = useRef(false);

  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ReadEventChatMessageResponseDto[]>([]);
  const [hasOlder, setHasOlder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>();
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // initial load: find an existing chat with this participant and read its latest messages
  useEffect(() => {
    if (!accessToken) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const chats = await getEventChats(eventId, sessionRef.current);
        const chat = chats.find(c => c.participant.username === participantUsername);

        if (!chat) {
          if (!cancelled) setLoading(false);
          return;
        }

        // remember the chat before loading its history, so sending posts into it even if the history fails to load
        if (!cancelled) setChatId(chat.id);

        const latest = await getEventChatMessages(eventId, chat.id, sessionRef.current);
        if (cancelled) return;

        stickToBottomRef.current = true;
        setChatId(chat.id);
        setMessages([...latest].reverse());
        setHasOlder(latest.length >= EVENT_CHAT_PAGE_SIZE);
        setLoading(false);
      } catch (error: unknown) {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : String(error));
        setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [eventId, participantUsername, accessToken]);

  // poll for new messages while the dialog is open
  useEffect(() => {
    if (!chatId) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const latest = await getEventChatMessages(eventId, chatId, sessionRef.current);
        setMessages(current => mergeNewMessages(current, latest));
        if (latest.length > 0) {
          setLoadError(undefined);
        }
      } catch (error: unknown) {
        console.error(error instanceof Error ? error.message : String(error));
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [eventId, chatId]);

  // keep the newest message in view, or keep the reading position when older messages were prepended
  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }

    if (previousScrollHeightRef.current !== null) {
      list.scrollTop += list.scrollHeight - previousScrollHeightRef.current;
      previousScrollHeightRef.current = null;
    } else if (stickToBottomRef.current) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, loading]);

  const handleScroll = () => {
    const list = listRef.current;
    if (list) {
      stickToBottomRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < 48;
    }
  };

  const handleLoadOlderClicked = async () => {
    if (!chatId || messages.length === 0 || loadingOlder) {
      return;
    }

    setLoadingOlder(true);
    try {
      const older = await getEventChatMessages(eventId, chatId, sessionRef.current, messages[0].id);
      previousScrollHeightRef.current = listRef.current?.scrollHeight ?? null;
      stickToBottomRef.current = false;
      setMessages(current => {
        const known = new Set(current.map(message => message.id));
        return [...older.filter(message => !known.has(message.id)).reverse(), ...current];
      });
      setHasOlder(older.length >= EVENT_CHAT_PAGE_SIZE);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setLoadingOlder(false);
    }
  };

  /** Message shown locally after a successful send when the history cannot be loaded. Replaced by the next successful load / poll. */
  const showLocalMessage = (id: string, text: string) => {
    const user = sessionRef.current?.user;
    const local: ReadEventChatMessageResponseDto = {
      id: `${LOCAL_MESSAGE_ID_PREFIX}${Date.now()}`,
      chatId: id,
      sender: { username: user?.username ?? '', imageUrl: user?.imageUrl ?? '', firstName: '', lastName: '' },
      body: text,
      createdAt: new Date().toISOString(),
    };
    stickToBottomRef.current = true;
    setMessages(current => [...current, local]);
  };

  /** Reloads the latest page after sending. A failed reload must not look like a failed send: the sent text is shown locally instead. */
  const refreshAfterSend = async (id: string, text: string) => {
    try {
      const latest = await getEventChatMessages(eventId, id, sessionRef.current);
      stickToBottomRef.current = true;
      setMessages([...latest].reverse());
      setHasOlder(latest.length >= EVENT_CHAT_PAGE_SIZE);
      setLoadError(undefined);
    } catch (error: unknown) {
      console.error(error instanceof Error ? error.message : String(error));
      showLocalMessage(id, text);
    }
  };

  const postMessage = async (id: string, text: string) => {
    const created = await createEventChatMessage(eventId, id, text, sessionRef.current);
    stickToBottomRef.current = true;
    setMessages(current => mergeNewMessages(current, [created]));
    setLoadError(undefined);
  };

  const handleSendClicked = async () => {
    const text = draft.trim();
    if (!text || sendingRef.current) {
      return;
    }

    sendingRef.current = true;
    setSending(true);
    try {
      if (chatId) {
        await postMessage(chatId, text);
      } else {
        let created: ReadEventChatResponseDto;
        try {
          created = await createEventChat(eventId, participantUsername, text, sessionRef.current);
        } catch (error: unknown) {
          // 409: a chat with this participant exists already (e.g. started by another maintainer): post into it instead
          if (!(error instanceof EventChatError) || error.status !== 409) {
            throw error;
          }

          const chats = await getEventChats(eventId, sessionRef.current);
          const existing = chats.find(c => c.participant.username === participantUsername);
          if (!existing) {
            throw error;
          }

          // postMessage appends the created message to the thread itself
          setChatId(existing.id);
          await postMessage(existing.id, text);
          setDraft('');
          return;
        }

        // POST /chats already stored the first message: it counts as sent. Remember the chat and clear the composer
        // before (re)loading the history, so a failed history load neither shows a send error nor keeps the text.
        setChatId(created.id);
        setDraft('');
        await refreshAfterSend(created.id, text);
        return;
      }

      setDraft('');
    } catch (error: unknown) {
      if (error instanceof EventChatError && error.status === 403) {
        toast.error(t('errForbidden'));
      } else {
        toast.error(error instanceof Error ? error.message : String(error));
      }
      console.error(error instanceof Error ? error.message : String(error));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
      <p className="m-0 flex items-start gap-2 rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        <IconInfoCircle className="mt-0.5 h-4 w-4 shrink-0" stroke={1.75} aria-hidden />
        {t('infoNotification')}
      </p>

      <div
        ref={listRef}
        onScroll={handleScroll}
        className="flex h-72 min-h-0 flex-col gap-2 overflow-y-auto rounded-xl border border-border/70 bg-background p-3 sm:h-80"
        aria-live="polite"
      >
        {loading && <p className="m-auto text-sm text-muted-foreground">{t('textLoading')}</p>}
        {!loading && loadError && messages.length === 0 && (
          <p className="m-auto text-center text-sm text-destructive" role="alert">
            {t('errLoad')} ({loadError})
          </p>
        )}
        {!loading && !loadError && messages.length === 0 && <p className="m-auto text-center text-sm text-muted-foreground">{t('textNoMessages')}</p>}

        {hasOlder && (
          <Button type="button" variant="outline" size="sm" className="mx-auto shrink-0 rounded-xl" disabled={loadingOlder} onClick={handleLoadOlderClicked}>
            {t('btnLoadOlder')}
          </Button>
        )}

        {messages.map(message => {
          const own = message.sender.username === ownUsername;
          return (
            <div key={message.id} className={cn('flex min-w-0 max-w-[85%] flex-col gap-0.5', own ? 'items-end self-end' : 'items-start self-start')}>
              {!own && <span className="px-1 text-xs font-medium text-muted-foreground">{senderLabel(message)}</span>}
              <div className={cn('whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm', own ? 'bg-brand-soft text-brand-strong' : 'bg-muted text-foreground')}>{message.body}</div>
              <span className="px-1 text-[11px] text-muted-foreground">{formatLocalDate(message.createdAt, 'yyyy-MM-dd HH:mm')}</span>
            </div>
          );
        })}
      </div>

      <div className="flex shrink-0 flex-col gap-1.5">
        <Textarea
          value={draft}
          maxLength={EVENT_CHAT_MESSAGE_MAX_LENGTH}
          rows={3}
          disabled={sending || loading}
          placeholder={t('placeholderMessage')}
          aria-label={t('placeholderMessage')}
          className="min-h-[4.5rem] resize-none"
          onChange={e => {
            setDraft(e.currentTarget.value);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              handleSendClicked();
            }
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs tabular-nums text-muted-foreground">
            {draft.length} / {EVENT_CHAT_MESSAGE_MAX_LENGTH}
          </span>
          <Button type="button" variant="action" className="rounded-xl" disabled={sending || loading || draft.trim().length === 0} onClick={handleSendClicked}>
            <IconSend className="h-4 w-4" stroke={2} aria-hidden />
            {t('btnSend')}
          </Button>
        </div>
      </div>
    </div>
  );
};

/** Event host / maintainer chat with one participant. The thread state is reset every time the dialog opens. */
export const EventChatDialog = ({ open, onOpenChange, eventId, participantUsername, participantName }: IEventChatDialog) => {
  const t = useTranslations('global/components/event-chat');

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="flex max-h-[min(90dvh,calc(100dvh-2rem))] flex-col overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle className="pr-6">{t('dlgTitle', { name: participantName || participantUsername })}</DialogTitle>
        </DialogHeader>

        <EventChatThread eventId={eventId} participantUsername={participantUsername} />
      </DialogContent>
    </DialogRoot>
  );
};
