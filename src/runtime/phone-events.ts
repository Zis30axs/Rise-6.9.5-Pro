import type { WorldState } from '../frontend/types';
import { RING_STUDIO_ID } from './ring-venue';
import { budokanHall } from './budokan';
import { isProtagonistId, type ProtagonistId } from './dual-protagonists';
import { GAME_DAY_LIMIT, gameWeekday } from './game-calendar';

const DAY = 1440;
const LIMIT = GAME_DAY_LIMIT * DAY - 1;
const BOOKING_HORIZON = 14 * DAY;
const HISTORY_WINDOW = 14 * DAY;
const MAX_ROWS = 2000;
const CHECK_IN_MINUTES = 25;

type EventKind = '演出' | '工坊' | '市集';
export interface PhoneEventEffects { energy: number; morale: number; stress: number }
interface EventListing {
  title: string; category: EventKind; host: string; venue: string; locationId: string;
  summary: string; directions: string; weekday: number; minuteOfDay: number; duration: number; effects: PhoneEventEffects;
}
export const PHONE_EVENT_LISTINGS = {
  'ring-open-stage': { title: '放课后试音夜', category: '演出', host: 'RiNG', venue: 'RiNG · 排练室', locationId: RING_STUDIO_ID,
    directions: '到商店街的 RiNG 前台，从玻璃门进排练室。',
    summary: '三组校园乐队轮流演两首歌。拾音还没调到最舒服的时候，台下可以听见琴弦本身的声音。',
    weekday: 5, minuteOfDay: 18 * 60 + 30, duration: 60, effects: { energy: -5, morale: 11, stress: -7 } },
  'edogawa-bass-care': { title: '琴行工作台开放日', category: '工坊', host: '江户川乐器店', venue: '江户川乐器店 · 维修台', locationId: 'edogawa-music',
    directions: '地图中选江户川乐器店，进店后去柜台尽头的维修台。',
    summary: '从擦弦、调音到换弦，多惠在维修台旁做一遍，参加者可以借店里的旧琴练手。',
    weekday: 6, minuteOfDay: 14 * 60, duration: 45, effects: { energy: -4, morale: 7, stress: -5 } },
  'harajuku-sunday-swap': { title: '表参道周日交换集', category: '市集', host: '表参道商店街', venue: '原宿 · 表参道', locationId: 'harajuku-pop-up',
    directions: '地图中选原宿·表参道，沿街走到手作摊位。',
    summary: '手作发夹、淘汰的唱片和学生画的明信片摆满一条街。可以空手来逛，也可以带一件想交换的东西。',
    weekday: 7, minuteOfDay: 11 * 60 + 30, duration: 90, effects: { energy: -6, morale: 9, stress: -4 } },
  'pasupare-budokan-live': { title: 'Pastel*Palettes 武道馆专场', category: '演出', host: 'Pastel*Palettes', venue: '日本武道馆 · 主馆', locationId: budokanHall.id,
    directions: '地图中选日本武道馆，从九段下穿过田安门进主馆看台。',
    summary: '丸山彩主唱的 Pastel*Palettes 专场演出。其余成员平日各自跑通告、演出当天才在后台汇合，开场前常能先在主馆遇到提前试音的彩。',
    weekday: 6, minuteOfDay: 18 * 60, duration: 90, effects: { energy: -7, morale: 14, stress: -9 } },
  'poppin-budokan-live': { title: 'Poppin’Party 武道馆专场', category: '演出', host: 'Poppin’Party', venue: '日本武道馆 · 主馆', locationId: budokanHall.id,
    directions: '地图中选日本武道馆，从九段下穿过田安门进主馆看台。',
    summary: '香澄、多惠、里美、沙绫与有咲五人齐聚日本武道馆主馆的专场演出。多惠在江户川乐器店打烊后赶来汇合，开场前五人全员都在场馆内试音。',
    weekday: 7, minuteOfDay: 20 * 60, duration: 90, effects: { energy: -7, morale: 15, stress: -10 } },
} as const satisfies Readonly<Record<string, EventListing>>;
export type PhoneEventId = keyof typeof PHONE_EVENT_LISTINGS;
type Status = 'reserved' | 'cancelled' | 'attended' | 'expired';
interface PhoneEventBooking {
  owner: ProtagonistId;
  eventId: PhoneEventId;
  start: number;
  reservedAt: number;
  changedAt: number;
  status: Status;
  cycle: number;
}
export interface PhoneEventState { bookings: PhoneEventBooking[] }
export interface PhoneEventCommand {
  type: 'event_reserve' | 'event_cancel' | 'event_check_in';
  eventId: PhoneEventId;
  start: number;
}
export interface PhoneEventRow {
  id: string;
  eventId: PhoneEventId;
  title: string;
  category: EventKind;
  host: string;
  venue: string;
  locationId: string;
  summary: string;
  directions: string;
  start: number;
  end: number;
  checkInUntil: number;
  status: Status | 'available';
  canReserve: boolean;
  canCancel: boolean;
  canCheckIn: boolean;
  atVenue: boolean;
}
interface EventNotice { id: string; text: string; at: number }
const entries = Object.entries(PHONE_EVENT_LISTINGS) as [PhoneEventId, EventListing][];
const ticket = (id: PhoneEventId, start: number) => 'event:' + id + ':' + start;
const checkInUntil = (id: PhoneEventId, start: number) => start + Math.min(CHECK_IN_MINUTES, PHONE_EVENT_LISTINGS[id].duration);
const endAt = (id: PhoneEventId, start: number) => start + PHONE_EVENT_LISTINGS[id].duration;

function exact(raw: unknown, fields: readonly string[]): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
    Object.keys(raw).length !== fields.length || !fields.every(k => Object.hasOwn(raw, k))) throw new Error('活动记录无法读取。');
  return raw as Record<string, unknown>;
}
function time(value: unknown, min = 0, max = LIMIT): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new Error('不是有效的活动时间。');
  return value;
}
function eventId(value: unknown): PhoneEventId {
  if (typeof value !== 'string' || !Object.hasOwn(PHONE_EVENT_LISTINGS, value)) throw new Error('找不到这场活动。');
  return value as PhoneEventId;
}
function assertOccurrence(value: unknown, id: PhoneEventId): number {
  const info = PHONE_EVENT_LISTINGS[id];
  const start = time(value, 0, LIMIT - info.duration);
  const day = Math.floor(start / DAY) + 1;
  if (gameWeekday(day) !== info.weekday || start % DAY !== info.minuteOfDay) throw new Error('找不到这场活动的场次。');
  return start;
}
function bookingKey(owner: ProtagonistId, id: PhoneEventId, start: number): string {
  return owner + ':' + ticket(id, start);
}

export function createPhoneEvents(): PhoneEventState { return { bookings: [] }; }

export function parsePhoneEventCommand(raw: unknown): PhoneEventCommand | null {
  const type = (raw as { type?: unknown } | null)?.type;
  if (type !== 'event_reserve' && type !== 'event_cancel' && type !== 'event_check_in') return null;
  const info = exact(raw, ['type', 'eventId', 'start']);
  const id = eventId(info.eventId);
  return { type, eventId: id, start: assertOccurrence(info.start, id) };
}

export function parsePhoneEvents(raw: unknown, owners: readonly ProtagonistId[], now: number): PhoneEventState {
  time(now);
  if (raw === undefined) return createPhoneEvents();
  const box = exact(raw, ['bookings']);
  if (!Array.isArray(box.bookings) || box.bookings.length > MAX_ROWS) throw new Error('活动报名记录无效。');
  const ids = new Set<string>();
  const bookings = Array.from(box.bookings, input => {
    const r = exact(input, ['owner', 'eventId', 'start', 'reservedAt', 'changedAt', 'status', 'cycle']);
    if (!isProtagonistId(r.owner) || !owners.includes(r.owner)) throw new Error('这张活动票没有对应的主角。');
    const id = eventId(r.eventId), start = assertOccurrence(r.start, id);
    const key = bookingKey(r.owner, id, start);
    if (ids.has(key)) throw new Error('这张活动票已重复登记。');
    ids.add(key);
    const reservedAt = time(r.reservedAt, Math.max(0, start - BOOKING_HORIZON), Math.min(now, start - 1));
    const changedAt = time(r.changedAt, reservedAt, now);
    const cycle = time(r.cycle, 1, 99);
    const status = r.status;
    if (status === 'reserved' ? changedAt !== reservedAt
      : status === 'cancelled' ? changedAt >= start
      : status === 'attended' ? changedAt < start || changedAt >= checkInUntil(id, start)
      : status === 'expired' ? changedAt !== checkInUntil(id, start)
      : true) throw new Error('这张活动票的时间与状态不符。');
    return { owner: r.owner, eventId: id, start, reservedAt, changedAt, cycle, status: status as Status };
  });
  return { bookings };
}

function statusAt(booking: PhoneEventBooking | undefined, now: number): PhoneEventRow['status'] {
  if (!booking) return 'available';
  if (booking.status === 'reserved' && now >= checkInUntil(booking.eventId, booking.start)) return 'expired';
  return booking.status;
}
function bookedRows(state: PhoneEventState | undefined, owner: ProtagonistId): PhoneEventBooking[] {
  return state?.bookings.filter(x => x.owner === owner) ?? [];
}
function row(booking: PhoneEventBooking | undefined, id: PhoneEventId, start: number, now: number, locationId: string): PhoneEventRow {
  const info = PHONE_EVENT_LISTINGS[id], later = checkInUntil(id, start);
  const status = statusAt(booking, now);
  const atVenue = locationId === info.locationId;
  return { id: ticket(id, start), eventId: id, title: info.title, category: info.category, host: info.host, venue: info.venue,
    locationId: info.locationId, summary: info.summary, directions: info.directions, start, end: endAt(id, start), checkInUntil: later, status,
    canReserve: (status === 'available' || status === 'cancelled') && now < start && start - now <= BOOKING_HORIZON && (booking?.cycle ?? 0) < 99,
    canCancel: status === 'reserved' && now < start,
    canCheckIn: status === 'reserved' && now >= start && now < later && atVenue, atVenue };
}
/** Shared arrival identifier: indoor events require the actual room, not its entrance or district. */
export function eventVenueLocation(s: Pick<WorldState, 'locationId' | 'interior'>): string {
  if (s.interior) return s.interior.roomId;
  return s.locationId === RING_STUDIO_ID || s.locationId === 'edogawa-music' ? '' : s.locationId;
}

export function eventBoard(state: PhoneEventState | undefined, owner: ProtagonistId, now: number, locationId: string): PhoneEventRow[] {
  time(now);
  const own = bookedRows(state, owner);
  const byId = new Map(own.map(book => [ticket(book.eventId, book.start), book]));
  const found: PhoneEventRow[] = [];
  const today = Math.floor(now / DAY) + 1;
  for (let day = today; day <= Math.min(GAME_DAY_LIMIT, today + 14); day++) {
    const weekday = gameWeekday(day);
    for (const [id, info] of entries) {
      if (weekday !== info.weekday) continue;
      const start = (day - 1) * DAY + info.minuteOfDay, key = ticket(id, start);
      const previous = byId.get(key);
      if (start > now + BOOKING_HORIZON || endAt(id, start) > LIMIT) continue;
      byId.delete(key);
      if (!previous && start <= now) continue;
      found.push(row(previous, id, start, now, locationId));
    }
  }
  for (const previous of byId.values()) {
    if (previous.start + HISTORY_WINDOW >= now) found.push(row(previous, previous.eventId, previous.start, now, locationId));
  }
  return found.sort((a, b) => a.start - b.start || a.title.localeCompare(b.title));
}
export function phoneEventCalendar(state: PhoneEventState | undefined, owner: ProtagonistId, now: number) {
  return bookedRows(state, owner).filter(r => statusAt(r, now) === 'reserved').map(r => {
    const info = PHONE_EVENT_LISTINGS[r.eventId];
    return { id: ticket(r.eventId, r.start), title: info.title, locationId: info.locationId, start: r.start, duration: info.duration };
  });
}

function notice(booking: PhoneEventBooking, text: string): EventNotice {
  return { id: ticket(booking.eventId, booking.start) + ':' + booking.cycle + ':' + booking.status,
    text, at: booking.changedAt };
}
export function applyPhoneEvent(source: PhoneEventState, context: { owner: ProtagonistId; now: number; locationId: string },
  raw: PhoneEventCommand): { state: PhoneEventState; effects: PhoneEventEffects | null; notice: EventNotice | null } {
  const { owner, now, locationId } = context;
  if (!isProtagonistId(owner)) throw new Error('这部手机没有主人。');
  time(now);
  const command = parsePhoneEventCommand(raw);
  if (!command) throw new Error('无法识别这个活动操作。');
  const { eventId: id, start, type } = command, info = PHONE_EVENT_LISTINGS[id];
  const index = source.bookings.findIndex(r => r.owner === owner && r.eventId === id && r.start === start);
  const previous = index < 0 ? undefined : source.bookings[index];
  const noOp = { state: source, effects: null, notice: null };
  function write(booking: PhoneEventBooking, summary: string, effects: PhoneEventEffects | null = null) {
    const bookings = source.bookings.slice();
    if (index < 0) bookings.push(booking); else bookings[index] = booking;
    return { state: { bookings }, effects, notice: notice(booking, summary) };
  }
  if (type === 'event_reserve') {
    if (previous?.status === 'reserved' && now < checkInUntil(id, start)) return noOp;
    if (now >= start || start - now > BOOKING_HORIZON || previous?.status === 'attended' || previous?.status === 'expired') throw new Error('这场活动已停止报名。');
    if (!previous && source.bookings.length >= MAX_ROWS || (previous?.cycle ?? 0) >= 99) throw new Error('活动报名记录已满。');
    if (bookedRows(source, owner).some(b => b.status === 'reserved' && b.start < endAt(id, start) && start < endAt(b.eventId, b.start))) {
      throw new Error('这段时间已报名另一场活动。');
    }
    return write({ owner, eventId: id, start, status: 'reserved', reservedAt: now, changedAt: now, cycle: (previous?.cycle ?? 0) + 1 },
      '已报名：' + info.title + '。活动时间和地点已加入日程。');
  }
  if (!previous) throw new Error('这场活动还没有报名。');
  if (type === 'event_cancel') {
    if (previous.status === 'cancelled') return noOp;
    if (previous.status !== 'reserved' || now >= start) throw new Error('这场活动已开始，无法取消报名。');
    return write({ ...previous, status: 'cancelled', changedAt: now }, '已取消报名：' + info.title + '。');
  }
  if (previous.status === 'attended') return noOp;
  if (previous.status !== 'reserved') throw new Error('这张活动票已失效。');
  if (now < start || now >= checkInUntil(id, start)) throw new Error('只能在开场后 25 分钟内签到。');
  if (locationId !== info.locationId) throw new Error('请到' + info.venue + '现场签到。');
  return write({ ...previous, status: 'attended', changedAt: now }, '已签到：' + info.title + '。', { ...info.effects });
}

export function settlePhoneEvents(source: PhoneEventState, now: number): {
  state: PhoneEventState; notices: (EventNotice & { owner: ProtagonistId })[];
} {
  time(now);
  const notices: (EventNotice & { owner: ProtagonistId })[] = [];
  const bookings = source.bookings.map(booking => {
    const due = checkInUntil(booking.eventId, booking.start);
    if (booking.status !== 'reserved' || now < due) return booking;
    const expired: PhoneEventBooking = { ...booking, status: 'expired', changedAt: due };
    notices.push({ ...notice(expired, '未在规定时间签到，报名已失效：' + PHONE_EVENT_LISTINGS[booking.eventId].title + '。'), owner: booking.owner });
    return expired;
  });
  return { state: notices.length ? { bookings } : source, notices };
}
