import { phoneNoticeInbox, type PhoneNoticeInbox } from '../../runtime/phone-notifications';
import { gameMinute } from '../../runtime/game-calendar';
import { bandNoticeId, bandRehearsalCalendar } from '../../runtime/ring-venue';
import { socialDueNoticeId } from '../../runtime/social-agenda';
import { stockName } from '../../runtime/stock-world';
import type { ProtagonistId } from '../../runtime/dual-protagonists';
import type { WorldState } from '../types';
import type { CalendarEvent, PhoneNotification } from '../../runtime/protagonist-world';

const noticeSources = {
  calendar: { label: '日历', glyph: 'today' },
  band: { label: '乐队日程', glyph: 'today' },
  social: { label: '见面提醒', glyph: 'clock' },
  transfer: { label: 'Appie Pay', glyph: 'card' },
  allowance: { label: 'Appie Pay', glyph: 'card' },
  event: {label:'同城活动',glyph:'receipt'},
  finance: { label: 'Appie Pay', glyph: 'card' },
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


type NoticePage = 'cityevents' | 'worldcalendar' | 'worldmessages' | 'appie' | 'settings' | 'worldshop' | 'worlddelivery' | 'worldstock';
export interface PhoneNoticeTarget { page: NoticePage; key: string; label: string }

/** Links are derived from the current handset's real record, never the text of a receipt. */
export function phoneNoticeTarget(world: WorldState, owner: ProtagonistId, id: string): PhoneNoticeTarget | null {
  const p = world.protagonists;
  if (!p || p.accounts.active !== owner) return null;
  if (id.startsWith('calendar:'))
    return p.devices[owner].calendar.some(e => phoneCalendarNoticeId(e) === id) ? {page:'worldcalendar',key:id,label:'查看日程'} : null;
  if (id.startsWith('band:')) {
    const now = gameMinute(world);
    const event = bandRehearsalCalendar(owner, now).find(e => e.reminded && bandNoticeId(e.id) === id);
    return event ? {page:'worldcalendar',key:phoneCalendarNoticeId(event),label:'查看日程'} : null;
  }
  if (id.startsWith('social:')) {
    const invitation = p.socialInvitations?.find(row=>row.owner===owner && row.source==='sms' && socialDueNoticeId(row.id)===id);
    const contact = invitation && world.contacts.find(c=>c.id===invitation.targetId || c.sourcePersonId===invitation.targetId);
    return {page:'worldmessages',key:contact?.id??'',label:contact?'查看会话':'打开消息'};
  }
  if (id.startsWith('order:')) {
    // Order IDs may contain colons; only the final approved status suffix is stripped.
    const key = /^order:(.+):(paid|arrived|received|refund)$/.exec(id)?.[1];
    const order = key && p.orders.find(row=>row.id===key && row.owner===owner);
    return order ? {page:order.kind==='shop'?'worldshop':'worlddelivery',key:'orders:'+order.id,label:'查看订单'} : null;
  }
  if (id.startsWith('stock-div:')) {
    const code = /^stock-div:[0-9]+:([^:]+)$/.exec(id)?.[1];
    return {page:'worldstock',key:code&&stockName(code)?code:'',label:code&&stockName(code)?'查看股票':'打开东都证券'};
  }
  if (id.startsWith('event:')) return {page:'cityevents',key:'',label:'打开活动票夹'};
  if (id.startsWith('finance:')) return {page:'appie',key:'finance',label:'查看钱包业务'};
  if (/^(transfer|allowance|interest|hotel):/.test(id)) return {page:'appie',key:'',label:'打开 Appie Pay'};
  if (id.startsWith('access:')) return {page:'settings',key:'',label:'查看隐私设置'};
  return null;
}
