import { NotificationAction } from '../../../../domain/enums/notification-action';

export class CreateUserNotificationBodyDto {
  username: string;
  title: string;
  message: string;
  action: NotificationAction;
  arbitraryData?: Record<string, string>;

  constructor(username: string, title: string, message: string, action: NotificationAction, arbitraryData?: Record<string, string>) {
    this.username = username;
    this.title = title;
    this.message = message;
    this.action = action;
    this.arbitraryData = arbitraryData;
  }
}
