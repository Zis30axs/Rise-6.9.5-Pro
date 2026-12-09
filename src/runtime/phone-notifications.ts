/** Old device notices mirror real SMS; the Messages inbox owns their unread state. */
export const isSmsPhoneNotice = (id: string): boolean => id.startsWith('message:');
