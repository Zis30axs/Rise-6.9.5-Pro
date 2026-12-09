import type { WorldState } from '../frontend/types';
import { PROTAGONISTS, isProtagonistId, type ProtagonistId } from './dual-protagonists.ts';
import { GAME_DAY_LIMIT } from './game-calendar.ts';

export const GYM_ID = 'shinjuku-neighborhood-gym';
export const GYM_PARENT_ID = 'grand-commercial';
export const GYM_LABEL = '新宿街区健身房';
export const GYM_HOURS = '07:00–22:00';
export const GYM_OPENS = 7 * 60;
export const GYM_CLOSES = 22 * 60;
export const GYM_DESCRIPTION = '大型商业区临街的室内健身房，分有氧区、力量区和拉伸垫区。可以免费进门看看；训练各自按次结算，不需要办卡。';

export const REGULAR_TRAINING_ID = 'regular_training';
export const REGULAR_TRAINING_TITLE = '规律训练';
export const TRAINING_TRAVEL_MULTIPLIER = 0.75;
export const TRAINING_EXPOSURE_MULTIPLIER = 0.4;
export const TRAINING_DAILY_HEALTH = 4;
export const TRAINING_DAILY_ENERGY = 10;
export const TRAINING_TRAVEL_SAVINGS = Math.round((1 - TRAINING_TRAVEL_MULTIPLIER) * 100);
export const TRAINING_EXPOSURE_SAVINGS = Math.round((1 - TRAINING_EXPOSURE_MULTIPLIER) * 100);
export const TRAINING_DAYS_REQUIRED = 3;
const MINUTES_PER_DAY = 1440;
const WEEK_MINUTES = 7 * MINUTES_PER_DAY;
const MAX_GAME_MINUTE = GAME_DAY_LIMIT * MINUTES_PER_DAY - 1;
type Clock = WorldState['clock'];
interface TrainingReceipt { owner: ProtagonistId; at: number }
export interface GymTraining { receipts: TrainingReceipt[] }
const minuteAt = (clock: Clock): number => (clock.day - 1) * MINUTES_PER_DAY + clock.hour * 60 + clock.minute;
const receiptDay = (at: number): number => Math.floor(at / MINUTES_PER_DAY);

export function parseGymTraining(value: unknown, clock: Clock): GymTraining {
  const invalid = (): never => { throw new Error('健身训练存档无效。'); };
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 1 || !Object.hasOwn(value, 'receipts')) return invalid();
  const receipts: unknown = (value as Record<string, unknown>).receipts;
  if (!Array.isArray(receipts) || receipts.length > (PROTAGONISTS.length + 1) * 14) return invalid();
  const seen = new Set<string>();
  return { receipts: receipts.map((entry: unknown) => {
    if (!entry || typeof entry !== 'object' || Object.keys(entry).length !== 2) return invalid();
    const { owner, at } = entry as Partial<TrainingReceipt>;
    if (owner === undefined || !isProtagonistId(owner) || typeof at !== 'number'
      || !Number.isSafeInteger(at) || at < 0 || at > minuteAt(clock)) return invalid();
    const key = `${owner}:${receiptDay(at)}`;
    if (seen.has(key)) return invalid();
    seen.add(key);
    return { owner, at };
  }) };
}

/** Once per owner per day, on successful settlement only; keep enough days to rederive a live spirit. */
export function recordGymTraining(state: Pick<WorldState, 'gymTraining' | 'clock'>, owner: ProtagonistId): GymTraining {
  const at = minuteAt(state.clock), floor = (receiptDay(at) - 13) * MINUTES_PER_DAY;
  const receipts = (state.gymTraining?.receipts ?? []).filter(row => row.at >= floor);
  if (!receipts.some(row => row.owner === owner && receiptDay(row.at) === receiptDay(at))) receipts.push({ owner, at });
  return { receipts };
}

// A training counts for the seven calendar days ending on its own day.
function progressAt(receipts: readonly TrainingReceipt[], owner: ProtagonistId, now: number) {
  const records = [...new Set(receipts.filter(r => r.owner === owner && r.at <= now).map(r => r.at))].sort((a, b) => a - b);
  const days = records.filter(at => receiptDay(at) >= receiptDay(now) - 6).length;
  let grantedAt = 0, expiresAt = 0;
  for (let index = TRAINING_DAYS_REQUIRED - 1; index < records.length; index++) {
    const at = records[index]!;
    if (receiptDay(at) - receiptDay(records[index - TRAINING_DAYS_REQUIRED + 1]!) > 6) continue;
    const end = Math.min(MAX_GAME_MINUTE, at + WEEK_MINUTES);
    if (at >= expiresAt) grantedAt = at;
    expiresAt = end;
  }
  return { days: Math.min(days, TRAINING_DAYS_REQUIRED), active: expiresAt > now, grantedAt, expiresAt };
}

export function gymTrainingProgress(state: Pick<WorldState, 'gymTraining' | 'clock'>, owner: ProtagonistId) {
  return progressAt(state.gymTraining?.receipts ?? [], owner, minuteAt(state.clock));
}

/** Credit each entered midnight at most once on the committed clock. No rewards on load or same-day rest. */
type TrainingClock = Pick<WorldState, 'gymTraining' | 'clock'>;
export function applyTrainingRecovery(before: TrainingClock, after: TrainingClock, owner: ProtagonistId, player: WorldState['player']): void {
  if (after.clock.day <= before.clock.day || (!before.gymTraining && !after.gymTraining)) return;
  // Keep earlier receipts for long transactions that finish by pruning the log.
  const receipts = [...(before.gymTraining?.receipts ?? []), ...(after.gymTraining?.receipts ?? [])];
  const boundaries = new Set<number>();
  for (const record of receipts) {
    if (record.owner !== owner) continue;
    const first = Math.max(before.clock.day, receiptDay(record.at) + 1);
    const last = Math.min(after.clock.day - 1, receiptDay(record.at) + 7);
    for (let day = first; day <= last; day++) boundaries.add(day * MINUTES_PER_DAY);
  }
  let days = 0;
  for (const minute of boundaries) if (progressAt(receipts, owner, minute).active) days++;
  if (!days) return;
  player.health = Math.min(100, player.health + days * TRAINING_DAILY_HEALTH);
  player.energy = Math.min(100, Math.round((player.energy + days * TRAINING_DAILY_ENERGY) * 100) / 100);
}
