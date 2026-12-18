import { ReadPartialUser1ResponseDto } from '../user/read-partial-user-1.response.dto';

export class ReadEventChatMessageResponseDto {
  id: string;
  chatId: string;
  sender: ReadPartialUser1ResponseDto;
  body: string;
  createdAt: string;

  constructor(id: string, chatId: string, sender: ReadPartialUser1ResponseDto, body: string, createdAt: string) {
    this.id = id;
    this.chatId = chatId;
    this.sender = sender;
    this.body = body;
    this.createdAt = createdAt;
  }
}
