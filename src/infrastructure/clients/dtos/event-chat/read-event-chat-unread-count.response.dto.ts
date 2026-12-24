export class ReadEventChatUnreadCountResponseDto {
  /** Number of chat conversations with at least one unread message. */
  unreadConversations: number;
  /** Total number of unread messages across all chat conversations. */
  unreadMessages: number;

  constructor(unreadConversations: number, unreadMessages: number) {
    this.unreadConversations = unreadConversations;
    this.unreadMessages = unreadMessages;
  }
}
