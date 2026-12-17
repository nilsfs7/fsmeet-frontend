export class CreateEventChatBodyDto {
  participantUsername: string;
  message: string;

  constructor(participantUsername: string, message: string) {
    this.participantUsername = participantUsername;
    this.message = message;
  }
}
