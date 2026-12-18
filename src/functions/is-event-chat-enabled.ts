/**
 * Event chat feature toggle (runtime server env var, read in Server Components and passed down as a prop).
 * Enabled only when `EVENT_CHAT_ENABLED` is exactly `true`; unset or any other value keeps the chat disabled.
 */
export function isEventChatEnabled(): boolean {
  return process.env.EVENT_CHAT_ENABLED === 'true';
}
