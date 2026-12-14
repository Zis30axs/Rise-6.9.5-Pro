import type { WorldState } from '../frontend/types';
import { isProtagonistId, type ProtagonistId } from './dual-protagonists';
import { fortuneKiosk, FORTUNE_SIGNS, SCRATCH_PRICE, SCRATCH_DAILY_LIMIT, SCRATCH_PITY_BLANKS, SCRATCH_TIERS } from './fortune-kiosk-data';

interface FortuneTicket { serial: number; tier: number; settled: boolean; guaranteed: boolean }
interface FortuneSign { day: number; grantedAt: number; index: number }
interface FortuneProfile {
  serial: number; boughtDay: number; count: number; blanks: number;
  ticket?: FortuneTicket; sign?: FortuneSign;
}
export interface FortuneKioskState {
  seed: number;
  people: Partial<Record<ProtagonistId, FortuneProfile>>;
}
export type FortuneKioskAction =
  | { type: 'fortune_kiosk'; command: 'buy' | 'reveal'; owner: ProtagonistId; serial: number }
  | { type: 'fortune_kiosk'; command: 'draw'; owner: ProtagonistId; day: number };

const integer = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
const row = (o: unknown): Record<string, unknown> | null =>
  o && typeof o === 'object' && !Array.isArray(o) ? o as Record<string, unknown> : null;
const invalid = (): never => { throw new Error('福运亭记录无效，未改动存档。'); };
const maxDay = 365000;

export function parseFortuneKiosk(value: unknown): FortuneKioskState {
  const data = row(value), people = row(data?.people), seed = data?.seed;
  if (!integer(seed, 0, 0xffffffff) || !people) return invalid();
  const result: FortuneKioskState = { seed, people: {} };
  for (const [owner, value] of Object.entries(people)) {
    const record = row(value);
    if (!isProtagonistId(owner) || !record) return invalid();
    const { serial, boughtDay, count, blanks } = record;
    if (!integer(serial, 0, maxDay * SCRATCH_DAILY_LIMIT) || !integer(boughtDay, 0, maxDay)
        || !integer(count, 0, SCRATCH_DAILY_LIMIT) || !integer(blanks, 0, SCRATCH_PITY_BLANKS)
        || count > serial || blanks > serial || (serial === 0) !== (boughtDay === 0) || (serial === 0) !== (count === 0)) return invalid();
    const profile: FortuneProfile = { serial, boughtDay, count, blanks };
    if (serial !== 0) {
      const ticket = row(record.ticket);
      if (!ticket || ticket.serial !== serial || !integer(ticket.tier, 0, SCRATCH_TIERS.length - 1)
          || typeof ticket.settled !== 'boolean' || typeof ticket.guaranteed !== 'boolean'
          || (ticket.guaranteed && !ticket.tier)) return invalid();
      profile.ticket = { serial, tier: ticket.tier, settled: ticket.settled, guaranteed: ticket.guaranteed };
    }
    if (record.sign !== undefined) {
      const s = row(record.sign);
      if (!s || !integer(s.day, 1, maxDay) || !integer(s.grantedAt, (s.day - 1) * 1440, s.day * 1440 - 1)
          || !integer(s.index, 0, FORTUNE_SIGNS.length - 1)) return invalid();
      profile.sign = { day: s.day, grantedAt: s.grantedAt, index: s.index };
    }
    // Deliberately allow future receipts: developer rewind must not restore draws or ticket limits.
    // Their effects only apply during the original date and after the original draw time.
    result.people[owner] = profile;
  }
  return result;
}

export const atFortuneKiosk = (state: Pick<WorldState, 'locationId' | 'interior'>) =>
  state.locationId === fortuneKiosk.id && !state.interior;
const minuteOfDay = ({ hour, minute }: WorldState['clock']): number => hour * 60 + minute;
export function fortuneKioskOpen(clock: WorldState['clock']): boolean {
  const minute = minuteOfDay(clock);
  return minute >= fortuneKiosk.opens && minute < fortuneKiosk.closes;
}

export function fortuneKioskView(state: WorldState, owner: ProtagonistId) {
  const p = state.fortuneKiosk?.people[owner];
  const ticket = p?.ticket;
  const open = fortuneKioskOpen(state.clock);
  const day = state.clock.day;
  const bought = p && p.boughtDay >= day ? p.count : 0;
  const dailyDrawUsed = !!p?.sign && p.sign.day >= day;
  return {
    open, bought, dailyDrawUsed, nextSerial: (p?.serial ?? 0) + 1, blanks: p?.blanks ?? 0,
    ticket: ticket && {
      serial: ticket.serial, settled: ticket.settled, guaranteed: ticket.guaranteed,
      result: ticket.settled ? SCRATCH_TIERS[ticket.tier] : undefined,
    },
    sign: p?.sign?.day === day && p.sign.grantedAt <= (day - 1) * 1440 + minuteOfDay(state.clock)
      ? FORTUNE_SIGNS[p.sign.index] : undefined,
  };
}

export function activeFortuneSign(state: WorldState, owner: ProtagonistId) {
  const s = state.fortuneKiosk?.people[owner]?.sign;
  if (!s || s.day !== state.clock.day || s.grantedAt > (s.day - 1) * 1440 + minuteOfDay(state.clock)) return;
  return { ...s, definition: FORTUNE_SIGNS[s.index] };
}

// Fixed when the receipt is issued, never when the UI decides to uncover it.
function roll(seed: number, key: string, total: number): number {
  let hash = seed ^ 0x9e3779b9;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x21f0aaad);
  hash = Math.imul(hash ^ (hash >>> 15), 0x735a2d97);
  return Math.floor(((hash ^ (hash >>> 15)) >>> 0) / 0x100000000 * total);
}

function ticketTier(seed: number, owner: ProtagonistId, serial: number): number {
  let bucket = roll(seed, 'ticket:' + owner + ':' + serial, 100);
  return SCRATCH_TIERS.findIndex(tier => (bucket -= tier.odds) < 0);
}

export function fortuneKioskCommand(state: WorldState, action: FortuneKioskAction, owner: ProtagonistId) {
  if (action.owner !== owner) throw new Error('请使用当前主角自己的票与签。');
  if (!atFortuneKiosk(state)) throw new Error('请到福运亭柜台前。');
  const old = state.fortuneKiosk?.people[owner], day = state.clock.day;
  if (action.command === 'draw') {
    if (action.day !== day) throw new Error('日期已更新，请重新查看签筒。');
    if (old?.sign && old.sign.day >= day) return;
  } else if (action.command === 'reveal') {
    if (!old?.ticket || old.ticket.serial !== action.serial) throw new Error('请查看手上这张刮卡。');
    if (old.ticket.settled) return;
  } else if (action.command === 'buy') {
    if (action.serial === old?.serial) return;
    if (!integer(action.serial, 1, maxDay * SCRATCH_DAILY_LIMIT) || action.serial !== (old?.serial ?? 0) + 1)
      throw new Error('这张票的序号已变动，请再试一次。');
    if (old?.ticket && !old.ticket.settled) throw new Error('先揭晓手上这张，再拿下一张。');
    if (old && old.boughtDay > day) throw new Error('请回到已有购票记录的日期。');
    if (old?.boughtDay === day && old.count >= SCRATCH_DAILY_LIMIT) throw new Error('今天已取满八张，明天再来。');
    if (state.player.balance < SCRATCH_PRICE) throw new Error('游戏内余额不足。');
  } else {
    throw new Error('福运亭没有这项操作。');
  }
  if (action.command !== 'reveal' && !fortuneKioskOpen(state.clock)) throw new Error('福运亭营业时间 ' + fortuneKiosk.hours + '。');
  const ledger = state.fortuneKiosk ?? {
    seed: globalThis.crypto ? globalThis.crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 0x100000000),
    people: {},
  };
  const p: FortuneProfile = { ...(old ?? { serial: 0, boughtDay: 0, count: 0, blanks: 0 }) };
  const updated = { seed: ledger.seed, people: { ...ledger.people, [owner]: p } };
  if (action.command === 'draw') {
    const index = roll(ledger.seed, 'sign:' + owner + ':' + day, FORTUNE_SIGNS.length);
    p.sign = { day, grantedAt: (day - 1) * 1440 + minuteOfDay(state.clock), index };
    return { ledger: updated, delta: 0, journal: '在福运亭抽到「' + FORTUNE_SIGNS[index].name + '」，今日有效。', reason: '福运亭 · 一日签' };
  }
  if (action.command === 'buy') {
    const serial = action.serial, natural = ticketTier(ledger.seed, owner, serial);
    const guaranteed = p.blanks >= SCRATCH_PITY_BLANKS;
    p.ticket = { serial, tier: guaranteed && natural === 0 ? 1 : natural, settled: false, guaranteed };
    p.serial = serial;
    p.count = p.boughtDay === day ? p.count + 1 : 1;
    p.boughtDay = day;
    return { ledger: updated, delta: -SCRATCH_PRICE, journal: '在福运亭用 ¥200 取了一张刮卡。', reason: '福运亭 · 刮卡' };
  }
  const ticket = old!.ticket!;
  const tier = SCRATCH_TIERS[ticket.tier], payout = SCRATCH_PRICE * tier.multiplier;
  if (state.player.balance + payout > 20_000_000) throw new Error('余额快满了，留出空间后再兑奖，卡还在。');
  p.ticket = { ...ticket, settled: true };
  p.blanks = payout ? 0 : Math.min(p.blanks + 1, SCRATCH_PITY_BLANKS);
  return { ledger: updated, delta: payout, journal: '揭晓福运亭刮卡「' + tier.name + '」，返还 ¥' + payout + '。', reason: '福运亭 · 刮卡返还' };
}
