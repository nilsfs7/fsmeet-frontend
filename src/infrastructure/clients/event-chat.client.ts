import { Session } from 'next-auth';
import { defaultHeaders } from './default-headers';
import { CreateEventChatBodyDto } from './dtos/event-chat/create-event-chat.body.dto';
import { CreateEventChatMessageBodyDto } from './dtos/event-chat/create-event-chat-message.body.dto';
import { ReadEventChatResponseDto } from './dtos/event-chat/read-event-chat.response.dto';
import { ReadEventChatMessageResponseDto } from './dtos/event-chat/read-event-chat-message.response.dto';

/** Max length of a chat message (backend limit). */
export const EVENT_CHAT_MESSAGE_MAX_LENGTH = 4000;

/** Page size when loading messages (backend default is 50, maximum 100). */
export const EVENT_CHAT_PAGE_SIZE = 50;

/** Carries the HTTP status so callers can react to 403 (no permission) or 409 (chat already exists). */
export class EventChatError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'EventChatError';
    this.status = status;
  }
}

async function toError(response: Response): Promise<EventChatError> {
  let message = `Request failed (${response.status})`;
  try {
    const body = await response.json();
    if (typeof body?.message === 'string') {
      message = body.message;
    } else if (Array.isArray(body?.message)) {
      message = body.message.join(', ');
    }
  } catch {
    // keep default message
  }

  return new EventChatError(response.status, message);
}

function authHeaders(session: Session | null) {
  return {
    ...defaultHeaders,
    Authorization: `Bearer ${session?.user?.accessToken}`,
  };
}

/** Chats of an event, newest activity first. Event host and maintainers only. */
export async function getEventChats(eventId: string, session: Session | null): Promise<ReadEventChatResponseDto[]> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/events/${eventId}/chats`;

  const response = await fetch(url, {
    method: 'GET',
    headers: authHeaders(session),
    cache: 'no-store',
  });

  if (response.ok) {
    return await response.json();
  }

  throw await toError(response);
}

/** Starts a chat with a registered participant and sends the first message. Event host only (409 = chat already exists). */
export async function createEventChat(eventId: string, participantUsername: string, message: string, session: Session | null): Promise<ReadEventChatResponseDto> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/events/${eventId}/chats`;

  const body = new CreateEventChatBodyDto(participantUsername, message);

  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: authHeaders(session),
  });

  if (response.ok) {
    console.info('Creating event chat successful');
    return await response.json();
  }

  throw await toError(response);
}

/** Messages of a chat, newest first. Pass the id of the oldest known message as `before` to load older ones. */
export async function getEventChatMessages(
  eventId: string,
  chatId: string,
  session: Session | null,
  before?: string,
): Promise<ReadEventChatMessageResponseDto[]> {
  // Do not send `limit`: the backend reads query params as strings and rejects `limit` with
  // 400 "limit must be a positive number." (Number.isFinite on a string; ValidationPipe without transform).
  // Without `limit` the backend uses its default page size of 50.
  const query = new URLSearchParams();
  if (before) {
    query.set('before', before);
  }
  const queryString = query.toString();

  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/events/${eventId}/chats/${chatId}/messages${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: authHeaders(session),
    cache: 'no-store',
  });

  if (response.ok) {
    return await response.json();
  }

  throw await toError(response);
}

export async function createEventChatMessage(eventId: string, chatId: string, message: string, session: Session | null): Promise<ReadEventChatMessageResponseDto> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/events/${eventId}/chats/${chatId}/messages`;

  const body = new CreateEventChatMessageBodyDto(message);

  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: authHeaders(session),
  });

  if (response.ok) {
    console.info('Sending event chat message successful');
    return await response.json();
  }

  throw await toError(response);
}
