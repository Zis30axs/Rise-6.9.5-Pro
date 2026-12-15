import type { WorldState } from '../frontend/types';
import { travelLocalClock } from './california';
import { isProtagonistId, type ProtagonistId } from './dual-protagonists';
import { GAME_DAY_LIMIT, gameCalendar, gameMinute } from './game-calendar';
import { luneRates } from './leisure-data';
import { HOTELS, hotelForRoom, type Hotel } from './hotels';

/** The last paid stay for each owner. All instants are absolute world minutes. */
export interface HotelStay {
  hotelId: string;
  roomNumber: string;
  price: number;
  checkedInAt: number;
  expiresAt: number;
  checkedOutAt?: number;
}
export type LodgingState = Partial<Record<ProtagonistId, HotelStay>>;
type StayView = Pick<WorldState, 'clock' | 'lodging' | 'protagonists'>;
const roomNumbers: Record<ProtagonistId, string> = { soyo: '101', sakiko: '102', emma: '103', renako: '104', custom: '105' };
const clockAt = (at: number) => ({ day: Math.floor(at / 1440) + 1, hour: Math.floor(at % 1440 / 60), minute: at % 60 });
const limit = GAME_DAY_LIMIT * 1440;
export const HOTEL_DESK_MINUTES = { checkIn: 5, checkOut: 2 };
export const HOTEL_WALK_MINUTES = 3;

export function hotelForService(serviceId: string): Hotel | undefined {
  if (luneRates.some(rate => rate.id === serviceId)) return HOTELS.find(h => h.id === 'hotel-lune');
  return HOTELS.find(h => serviceId === h.id + '-check-in' || serviceId === h.id + '-check-out');
}

export function activeHotelStay(state: StayView, hotelId?: string, owner = state.protagonists?.accounts.active ?? 'soyo'): HotelStay | null {
  const stay = state.lodging?.[owner];
  if (!stay || (hotelId !== undefined && stay.hotelId !== hotelId) || stay.checkedOutAt !== undefined) return null;
  const now = gameMinute(state);
  return stay.checkedInAt <= now && now < stay.expiresAt ? stay : null;
}

export function isHotelGuestRoom(id: string): boolean {
  return hotelForRoom(id)?.roomId === id;
}

export function isPrivateHotelRoom(id: string | undefined | null): boolean {
  const hotel = hotelForRoom(id);
  return !!hotel && id !== hotel.lobbyId;
}

/** Find the first local 11:00 at least eight elapsed hours after the desk hands over the key.
 * Reproject the target to account for a DST change between arrival and checkout. */
function nextCheckout(hotel: Hotel, checkedInAt: number): number {
  const earliest = checkedInAt + 8 * 60;
  if (earliest >= limit) return limit;
  const local = travelLocalClock(hotel.locationId, clockAt(earliest));
  const targetDay = local.day + Number(local.hour * 60 + local.minute > 660);
  const difference = (clock: WorldState['clock']) => (targetDay - clock.day) * 1440 + 660 - clock.hour * 60 - clock.minute;
  let at = earliest + difference(local);
  if (at >= limit) return limit;
  at += difference(travelLocalClock(hotel.locationId, clockAt(at)));
  return Math.min(at, limit);
}

export function hotelCheckoutLabel(stay: HotelStay): string {
  const hotel = HOTELS.find(h => h.id === stay.hotelId);
  if (!hotel || stay.expiresAt >= limit) return '暂时无法办理';
  const local = travelLocalClock(hotel.locationId, clockAt(stay.expiresAt));
  const { month, date } = gameCalendar(Math.max(1, local.day));
  const time = String(local.hour).padStart(2, '0') + ':' + String(local.minute).padStart(2, '0');
  return `${month}月${date}日 ${time}`;
}

function prepareStay(state: StayView, hotel: Hotel, owner: ProtagonistId, serviceId?: string): HotelStay {
  const checkedInAt = gameMinute(state) + HOTEL_DESK_MINUTES.checkIn;
  const rate = hotel.id === 'hotel-lune' && luneRates.find(r => r.id === serviceId);
  return { hotelId: hotel.id, roomNumber: roomNumbers[owner], price: rate ? rate.price : hotel.price,
    checkedInAt, expiresAt: rate && rate.short ? checkedInAt + 180 : nextCheckout(hotel, checkedInAt) };
}

export function hotelStayQuote(state: StayView, hotel: Hotel, owner = state.protagonists?.accounts.active ?? 'soyo', serviceId?: string) {
  const stay = prepareStay(state, hotel, owner, serviceId);
  return { ...stay, checkoutLabel: hotelCheckoutLabel(stay) };
}

export function hotelDeskBlocked(state: WorldState, hotel: Hotel, serviceId: string, owner: ProtagonistId, authority?: WorldState): string | null {
  if (state.locationId !== hotel.lobbyId || state.interior?.roomId !== hotel.lobbyId) return '请先到这家旅馆的前台。';
  const stay = activeHotelStay(state, undefined, owner);
  if (serviceId === hotel.id + '-check-out') return stay?.hotelId === hotel.id ? null : '这里没有你的入住记录。';
  if (stay) return stay.hotelId === hotel.id ? `你已入住 ${stay.roomNumber} 号房，无需再次付款。` : '请先退掉上一间客房，或等到退房时间。';
  if (prepareStay(state, hotel, owner, serviceId).expiresAt >= limit) return '剩余时间不够办理入住。';
  const notices = (state.protagonists ?? authority?.protagonists)?.devices[owner]?.notifications;
  return notices && notices.length >= 200 && notices.every(n => !n.read) ? '未读通知已满，请先阅读。' : null;
}

export function hotelActivityBlocked(state: StayView & Pick<WorldState, 'locationId'>, minutes: number, owner = state.protagonists?.accounts.active ?? 'soyo'): string | null {
  const hotel = hotelForRoom(state.locationId);
  if (!hotel || state.locationId === hotel.lobbyId) return null;
  const stay = activeHotelStay(state, hotel.id, owner);
  if (!stay) return '请先到旅馆前台办理入住。';
  const left = stay.expiresAt - gameMinute(state);
  return minutes > left ? `距退房还剩 ${left} 分钟，时间不够了。` : null;
}

/** Called on the private transaction clone before ordinary location-service settlement. */
export function applyHotelDesk(state: WorldState, hotel: Hotel, serviceId: string, owner: ProtagonistId): string {
  if (serviceId === hotel.id + '-check-out') {
    const stay = activeHotelStay(state, hotel.id, owner);
    if (!stay) throw new Error('这里没有你的入住记录。');
    stay.checkedOutAt = gameMinute(state) + HOTEL_DESK_MINUTES.checkOut;
    return `在${hotel.name}办理退房，交回了 ${stay.roomNumber} 号房的房卡。`;
  }
  const stay = prepareStay(state, hotel, owner, serviceId);
  (state.lodging ??= {})[owner] = stay;
  const rate = luneRates.find(r => r.id === serviceId);
  return `在${hotel.name}办理入住${rate ? ' · ' + rate.name + ' · ' + rate.period : ''}。支付 ¥${stay.price}，${stay.roomNumber} 号房，当地时间 ${hotelCheckoutLabel(stay)} 退房。`;
}

export function parseLodging(raw: unknown): LodgingState {
  const invalid = (): never => { throw new Error('旅馆入住记录有误。'); };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return invalid();
  const result: LodgingState = {};
  for (const [owner, value] of Object.entries(raw)) {
    if (!isProtagonistId(owner) || !value || typeof value !== 'object' || Array.isArray(value)) return invalid();
    const { hotelId, roomNumber, price, checkedInAt, expiresAt, checkedOutAt } = value as HotelStay;
    const hotel = HOTELS.find(h => h.id === hotelId);
    // Historical bills keep the tariff and deadline paid for at the time.
    if ((hotelId === 'hotel-lune' && !luneRates.some(rate => rate.price === price && rate.short === (expiresAt - checkedInAt === 180))) ||
        !hotel || roomNumber !== roomNumbers[owner] || !Number.isSafeInteger(price) || price <= 0 || price > 20_000_000 ||
        Object.keys(value).length !== (checkedOutAt === undefined ? 5 : 6) ||
        !Number.isSafeInteger(checkedInAt) || checkedInAt < 0 || checkedInAt >= limit ||
        !Number.isSafeInteger(expiresAt) || expiresAt >= limit || (expiresAt - checkedInAt < 480 && !(hotelId === 'hotel-lune' && expiresAt - checkedInAt === 180)) || expiresAt - checkedInAt > 34 * 60 ||
        (checkedOutAt !== undefined && (!Number.isSafeInteger(checkedOutAt) || checkedOutAt < checkedInAt || checkedOutAt > expiresAt + HOTEL_DESK_MINUTES.checkOut))) return invalid();
    result[owner] = { hotelId, roomNumber, price, checkedInAt, expiresAt, ...(checkedOutAt === undefined ? {} : { checkedOutAt }) };
  }
  return result;
}
