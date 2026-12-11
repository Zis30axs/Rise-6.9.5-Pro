import type { WorldState } from '../frontend/types';
import { isProtagonistId, type ProtagonistId } from './dual-protagonists';

export const CLEANLINESS_GUARD_ID = 'cleanliness_guard';
export const CLEANLINESS_GUARD_TITLE = '清洁卫士';
export const HYGIENE_REQUIRED = 25;
export const CLEANLINESS_DAILY_HEALTH = 2;
type HygieneClock = Pick<WorldState, 'clock' | 'hygiene'>;
interface HygieneReceipt { owner: ProtagonistId; at: number }
export interface HygieneState { receipts: HygieneReceipt[] }

const minuteAt = (clock: WorldState['clock']) => (clock.day - 1) * 1440 + clock.hour * 60 + clock.minute;

export function parseHygiene(value: unknown, clock: WorldState['clock']): HygieneState {
  const invalid = (): never => { throw new Error('卫生记录无效。'); };
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 1 || !Object.hasOwn(value, 'receipts')) return invalid();
  const rows = (value as { receipts?: unknown }).receipts;
  if (!Array.isArray(rows) || rows.length > HYGIENE_REQUIRED * 5) return invalid();
  const counts = new Map<ProtagonistId, number>();
  const seen = new Set<string>();
  return { receipts: rows.map((row: unknown) => {
    if (!row || typeof row !== 'object' || Object.keys(row).length !== 2) return invalid();
    const { owner, at } = row as Partial<HygieneReceipt>;
    if (owner === undefined || !isProtagonistId(owner) || typeof at !== 'number' ||
      !Number.isSafeInteger(at) || at < 0 || at > minuteAt(clock)) return invalid();
    const key = owner + ':' + at;
    const count = (counts.get(owner) ?? 0) + 1;
    if (seen.has(key) || count > HYGIENE_REQUIRED) return invalid();
    seen.add(key);
    counts.set(owner, count);
    return { owner, at };
  }) };
}

export function hygieneProgress(state: HygieneClock, owner: ProtagonistId) {
  const rows = (state.hygiene?.receipts ?? []).filter(row => row.owner === owner && row.at <= minuteAt(state.clock)).sort((a, b) => a.at - b.at);
  return { count: rows.length, grantedAt: rows[HYGIENE_REQUIRED - 1]?.at ?? null };
}

export function recordHygiene(state: HygieneClock, owner: ProtagonistId): HygieneState {
  const receipts = [...(state.hygiene?.receipts ?? [])];
  const at = minuteAt(state.clock);
  if (hygieneProgress(state, owner).count < HYGIENE_REQUIRED && !receipts.some(row => row.owner === owner && row.at === at))
    receipts.push({ owner, at });
  return { receipts };
}

export function applyHygieneRecovery(before: HygieneClock, after: HygieneClock, owner: ProtagonistId, player: WorldState['player']): void {
  if (after.clock.day <= before.clock.day) return;
  const { grantedAt } = hygieneProgress(after, owner);
  if (grantedAt === null) return;
  const firstDay = Math.max(before.clock.day, Math.floor(grantedAt / 1440) + 1);
  const days = Math.max(0, after.clock.day - firstDay);
  if (days) player.health = Math.min(100, player.health + days * CLEANLINESS_DAILY_HEALTH);
}
