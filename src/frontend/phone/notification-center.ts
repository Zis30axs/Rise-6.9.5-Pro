import { phoneNoticeInbox, type PhoneNoticeInbox } from '../../runtime/phone-notifications';
import type { CalendarEvent, PhoneNotification } from '../../runtime/protagonist-world';

const noticeSources = {
  calendar: { label: '日历', glyph: 'today' },
  social: { label: '见面提醒', glyph: 'clock' },
  transfer: { label: 'Appie Pay', glyph: 'card' },
  allowance: { label: 'Appie Pay', glyph: 'card' },
  interest: { label: 'Appie Pay', glyph: 'card' },
  order: { label: '订单', glyph: 'receipt' },
  hotel: { label: '旅馆入住', glyph: 'receipt' },
  'stock-div': { label: '东都证券', glyph: 'card' },
  'book-reading': { label: '阅读', glyph: 'book' },
  spirit: { label: '民族精神', glyph: 'collectible' },
  talent: { label: '天赋', glyph: 'layers' },
  access: { label: '设备安全', glyph: 'lock' },
} as const;

const systemSource = { label: '系统', glyph: 'bell' } as const;

export function phoneNoticeSource(id: string) {
  const prefix = id.split(':', 1)[0]!;
  return Object.hasOwn(noticeSources, prefix) ? noticeSources[prefix as keyof typeof noticeSources] : systemSource;
}

/** Personal device metadata only: no inbox, model output or history reconstruction. */
export function phoneNoticeRows(notices: readonly PhoneNotification[] = [], inbox: PhoneNoticeInbox = 'notifications') {
  // Reverse before a stable sort so the latest arrival wins when timestamps coincide.
  return notices.filter(n => phoneNoticeInbox(n.id) === inbox).reverse().sort((a, b) => b.at - a.at);
}

export function phoneNoticeUnread(notices: readonly PhoneNotification[] = [], inbox: PhoneNoticeInbox = 'notifications') {
  return notices.reduce((count, n) => count + Number(!n.read && phoneNoticeInbox(n.id) === inbox), 0);
}

/** Compare the entire key: an event ID can itself contain colons, and
 * editing the appointment time invalidates the old notification shortcut. */
export function phoneCalendarNoticeId(event: Pick<CalendarEvent, 'id' | 'start'>) {
  return 'calendar:' + event.id + ':' + event.start;
}
