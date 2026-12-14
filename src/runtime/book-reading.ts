import { has,profile } from './talent-state';
import type { WorldState } from '../frontend/types';
import type { StoreItem } from './convenience-store';
import { GAME_DAY_LIMIT } from './game-calendar';

type ReadingReward = Readonly<{ morale?: number; stress?: number; energy?: number }>;
type BookItem = StoreItem & { readonly readingHours: number; readonly readingReward: ReadingReward };
const MINUTES_PER_HOUR = 60;
export const MYGO_RAIN_BOOK_ID = 'book-mygo-rain';
export const AFTER_RAIN_SPIRIT_ID = 'reading_after_rain';
export const AFTER_RAIN_SPIRIT_TITLE = '雨后天晴';
export const AFTER_RAIN_DURATION = 3 * 1440;
export const AFTER_RAIN_WALK_MULTIPLIER = .8;
export const AFTER_RAIN_WALK_SAVINGS = Math.round((1 - AFTER_RAIN_WALK_MULTIPLIER) * 100);
const book = (id: string, name: string, readingHours: number, price: number, description: string, readingReward: ReadingReward): BookItem =>
  Object.freeze({ id, name, readingHours, price, description, readingReward: Object.freeze(readingReward),
    brand: '街角书店', category: 'book', tier: 'standard', equipmentKind: 'permanent',
    packSize: 1, purchaseUnit: '本', useUnit: '本', kcal: 0, useMinutes: 0,
    effects: Object.freeze({ energy: 0, satiety: 0, stress: 0, health: 0 }) });

export const bookCatalog: readonly BookItem[] = Object.freeze([
  book(MYGO_RAIN_BOOK_ID, '《BanG Dream！It‘s MyGO！！！！！ 雨中祈晴》', 4, 980, '从雨中的相遇读起，重访 MyGO!!!!! 几个人走过的日子。', { energy: 20 }),
  book('book-night-train', '《末班电车》', 3, 580, '错过末班电车的一晚，几个陌生人沿着铁路走回家。', { morale: 3, stress: -4 }),
  book('book-music-in-the-room', '《一间房的音乐》', 5, 880, '从练团室到小剧场，记下乐手们第一次登台之前的故事。', { morale: 6, stress: -2 }),
  book('book-paper-wing','《纸翼的弧线》',3,720,'在社团活动室的一角，有人用一整个秋天记录纸飞机的落点。',{ morale:5,stress:-2 }),
  book('book-after-curtain', '《谢幕之后》', 4, 690, '散场后，灯光师和几位学生把舞台拆回一座空荡的讲堂。', { morale: 4, stress: -3 }),
  book('book-weekend-tokyo', '《东京周末散步》', 4, 760, '沿着河道、公园和小巷慢慢走，顺手留几页空白给自己的路线。', { morale: 4, stress: -3 }),
]);

export function getBook(itemId: string): BookItem | undefined {
  return bookCatalog.find(item => item.id === itemId);
}

/** Per reader and title, including progress retained after giving the copy away. */
export type BookReadingState = Record<string, { minutes: number; completedAt?: number; rewarded?: true; notified?: true }>;
type ReadingView = Pick<WorldState, 'inventory' | 'bookReading' | 'talents'>;

export function parseBookReading(value: unknown): BookReadingState {
  const invalid = (): never => { throw new Error('读书记录对不上。'); };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid();
  const entries = Object.entries(value);
  if (entries.length > bookCatalog.length) return invalid();
  const result: BookReadingState = {};
  for (const [id, raw] of entries) {
    const item = getBook(id);
    if (!item || !raw || typeof raw !== 'object' || Array.isArray(raw)) return invalid();
    const { minutes, completedAt, rewarded, notified, ...unknown } = raw;
    const total = item.readingHours * MINUTES_PER_HOUR;
    if (Object.keys(unknown).length || !Number.isSafeInteger(minutes) || minutes < 1 || minutes > total
      || (minutes === total) !== (completedAt !== undefined)
      || (completedAt !== undefined && (!Number.isSafeInteger(completedAt) || completedAt < 0 || completedAt >= GAME_DAY_LIMIT * 1440))
      || (rewarded !== undefined && (rewarded !== true || completedAt === undefined))
      || (notified !== undefined && (notified !== true || completedAt === undefined))) return invalid();
    result[id] = { minutes, ...(completedAt !== undefined ? { completedAt } : {}), ...(rewarded ? { rewarded } : {}), ...(notified ? { notified } : {}) };
  }
  return result;
}

export function bookReadingProgress(state: ReadingView, itemId: string) {
  const item = getBook(itemId);
  if (!item) return null;
  const entry = state.bookReading?.[itemId];
  return { item, hours: Math.floor((entry?.minutes ?? 0) / MINUTES_PER_HOUR),
    complete: entry?.completedAt !== undefined, equipped: state.inventory.some(row => row.itemId === itemId &&
      (row.equipped === 'permanent-1' || row.equipped === 'permanent-2')) };
}

/** Accumulate only elapsed game minutes while the book is in a permanent slot. */
export function advanceBookReading(state: ReadingView, from: number, to: number): void {
  if (to <= from) return;
  for (const row of state.inventory) {
    if (row.quantity <= 0 || (row.equipped !== 'permanent-1' && row.equipped !== 'permanent-2')) continue;
    const item = getBook(row.itemId);
    if (!item) continue;
    const reading = state.bookReading ??= {};
    const entry = reading[item.id] ??= { minutes: 0 };
    if (entry.completedAt !== undefined) continue;
    const remaining = item.readingHours * MINUTES_PER_HOUR - entry.minutes;
    const fast=has(state,'read'),counter='pages:'+item.id;
    const carry=fast?(profile(state).used[counter]??0):0;
    const gain=(elapsed:number)=>elapsed+(fast?15*Math.floor((carry+elapsed)/120):0);
    const duration=to-from;
    if(gain(duration)>=remaining){
      let lo=1,hi=duration;
      while(lo<hi){const mid=Math.floor((lo+hi)/2);if(gain(mid)>=remaining)hi=mid;else lo=mid+1}
      entry.completedAt=from+lo;
      entry.minutes+=remaining;
      if(fast)delete profile(state).used[counter];
    }else{
      entry.minutes+=gain(duration);
      if(fast)profile(state).used[counter]=(carry+duration)%120;
    }
  }
}

export function rainReadingSpirit(state: Pick<WorldState, 'bookReading'>, now: number) {
  const grantedAt = state.bookReading?.[MYGO_RAIN_BOOK_ID]?.completedAt;
  if (grantedAt === undefined) return null;
  const expiresAt = Math.min(grantedAt + AFTER_RAIN_DURATION, GAME_DAY_LIMIT * 1440 - 1);
  return grantedAt <= now && now < expiresAt ? { id: AFTER_RAIN_SPIRIT_ID, grantedAt, expiresAt } : null;
}

export function rainReadingWalkDiscount(state: Pick<WorldState, 'bookReading'>, now: number, weather: string): boolean {
  return (weather === 'rain' || weather === 'storm') && !!rainReadingSpirit(state, now);
}

export function bookRewardText(item: BookItem): string {
  if (item.id === MYGO_RAIN_BOOK_ID)
    return `读完后：精力 +20 · ${AFTER_RAIN_SPIRIT_TITLE}（3 天内雨天户外步行精力消耗 −${AFTER_RAIN_WALK_SAVINGS}%）`;
  return `读完后：精神 +${item.readingReward.morale} · 压力 −${Math.abs(item.readingReward.stress ?? 0)}`;
}
