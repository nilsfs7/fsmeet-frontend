import { ReadPartialUser1ResponseDto } from '../user/read-partial-user-1.response.dto';

export class ReadEventChatResponseDto {
  id: string;
  eventId: string;
  eventName: string;
  participant: ReadPartialUser1ResponseDto;
  createdBy: ReadPartialUser1ResponseDto;
  lastMessagePreview: string | null;
  lastMessageAt: string;
  createdAt: string;

  constructor(
    id: string,
    eventId: string,
    eventName: string,
    participant: ReadPartialUser1ResponseDto,
    createdBy: ReadPartialUser1ResponseDto,
    lastMessagePreview: string | null,
    lastMessageAt: string,
    createdAt: string,
  ) {
    this.id = id;
    this.eventId = eventId;
    this.eventName = eventName;
    this.participant = participant;
    this.createdBy = createdBy;
    this.lastMessagePreview = lastMessagePreview;
    this.lastMessageAt = lastMessageAt;
    this.createdAt = createdAt;
  }
}
