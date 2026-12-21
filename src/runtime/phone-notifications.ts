/** Old device notices mirror real SMS; the Messages inbox owns their unread state. */
export const isSmsPhoneNotice = (id: string): boolean => id.startsWith('message:');

/** The same per-device receipt is projected into exactly one inbox, including old saves. */
export type PhoneNoticeInbox = 'notifications' | 'mail';
const mailPrefixes: ReadonlySet<string> = new Set(['transfer', 'allowance', 'interest', 'order', 'event', 'finance', 'stock-div']);
export function phoneNoticeInbox(id: string): PhoneNoticeInbox | null {
  if (isSmsPhoneNotice(id)) return null;
  return mailPrefixes.has(id.split(':', 1)[0]!) ? 'mail' : 'notifications';
}
