import { ReadPartialUser1ResponseDto } from '../user/read-partial-user-1.response.dto';

export class ReadEventChatResponseDto {
  id: string;
  eventId: string;
  eventName: string;
  eventPosterUrl: string | null;
  participant: ReadPartialUser1ResponseDto;
  createdBy: ReadPartialUser1ResponseDto;
  lastMessagePreview: string | null;
  lastMessageAt: string;
  createdAt: string;
  unreadCount: number;
  participantLastReadAt: string | null;

  constructor(
    id: string,
    eventId: string,
    eventName: string,
    eventPosterUrl: string | null,
    participant: ReadPartialUser1ResponseDto,
    createdBy: ReadPartialUser1ResponseDto,
    lastMessagePreview: string | null,
    lastMessageAt: string,
    createdAt: string,
    unreadCount: number,
    participantLastReadAt: string | null,
  ) {
    this.id = id;
    this.eventId = eventId;
    this.eventName = eventName;
    this.eventPosterUrl = eventPosterUrl;
    this.participant = participant;
    this.createdBy = createdBy;
    this.lastMessagePreview = lastMessagePreview;
    this.lastMessageAt = lastMessageAt;
    this.createdAt = createdAt;
    this.unreadCount = unreadCount;
    this.participantLastReadAt = participantLastReadAt;
  }
}
