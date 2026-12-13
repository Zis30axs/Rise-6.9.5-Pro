import type { WorldState } from '../frontend/types';
import type { StoreItem } from './convenience-store';
import type { ProtagonistId } from './dual-protagonists';
import { isInternationalLocation } from './california';

/** A self-contained, fully offline Easter egg. Not a real subscription or reset service. */
export const MYSTERY_VISITOR_ID = 'rare-mysterious-visitor';
export const MYSTERY_VISITOR_NAME = '山姆奥特曼';
export const SECOND_MYSTERY_VISITOR_ID = 'rare-bay-area-researcher';
export const SECOND_MYSTERY_VISITOR_NAME = '达里奥·阿莫迪';
export const MAX20X_ITEM_ID = 'max20x-collector-ticket';
export const KYC_ITEM_ID = 'kyc-collector-ticket';
export const LAST_DECISION_ITEM_ID = 'last-decision-collector-ticket';
export const FULL_RESET_ITEM_ID = 'full-reset-collector-ticket';
export const PRO500_ITEM_ID = 'pro500-collector-ticket';
export const MYSTERY_GIFT_RESET_COUNT = 10;
export const MYSTERY_VISITOR_ONE_IN = 1_000;

const inertEffects = Object.freeze({ energy: 0, satiety: 0, stress: 0, health: 0, morale: 0 });
export const mysteryVisitorItems: readonly StoreItem[] = Object.freeze([
  Object.freeze({
    id: FULL_RESET_ITEM_ID, name: 'Full Reset', brand: MYSTERY_VISITOR_NAME, tier: 'premium',
    category: 'collectible', price: 0, packSize: 1, purchaseUnit: '枚', useUnit: '枚',
    kcal: 0, useMinutes: 0, effects: inertEffects,
  }),
  Object.freeze({
    id: PRO500_ITEM_ID, name: 'Pro 500', brand: MYSTERY_VISITOR_NAME, tier: 'premium',
    category: 'collectible', price: 0, packSize: 1, purchaseUnit: '张', useUnit: '张',
    kcal: 0, useMinutes: 0, effects: inertEffects,
  }),
]);

/** Rewards issued by the second mystery visitor, with no real account or identity check. */
export const secondMysteryVisitorItems: readonly StoreItem[] = Object.freeze([
  Object.freeze({
    id: MAX20X_ITEM_ID, name: 'Max 20x', brand: SECOND_MYSTERY_VISITOR_NAME, tier: 'premium',
    category: 'collectible', price: 0, packSize: 1, purchaseUnit: '张', useUnit: '张',
    kcal: 0, useMinutes: 0, effects: inertEffects,
  }),
  Object.freeze({
    id: KYC_ITEM_ID, name: 'KYC', brand: SECOND_MYSTERY_VISITOR_NAME, tier: 'premium',
    category: 'collectible', price: 0, packSize: 1, purchaseUnit: '张', useUnit: '张',
    kcal: 0, useMinutes: 0, effects: inertEffects,
  }),
  Object.freeze({
    id: LAST_DECISION_ITEM_ID, name: 'Last Decision', brand: SECOND_MYSTERY_VISITOR_NAME, tier: 'premium',
    category: 'collectible', price: 0, packSize: 1, purchaseUnit: '张', useUnit: '张',
    kcal: 0, useMinutes: 0, effects: inertEffects,
  }),
]);

export interface MysteryVisitorState {
  /** Shared receipts, but the award belongs to one protagonist's own backpack. */
  claimedBy: Partial<Record<ProtagonistId, true>>;
  /** Recorded on departure, so the first office visit remains available until leaving. */
  visitedOfficeBy?: Partial<Record<ProtagonistId, true>>;
}

const owners: readonly ProtagonistId[] = ['soyo', 'sakiko', 'emma', 'renako', 'custom'];
export function parseMysteryVisitorState(value: unknown): MysteryVisitorState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('神秘访客记录格式无效。');
  const row = value as Record<string, unknown>;
  if (Object.keys(row).some(key => key !== 'claimedBy' && key !== 'visitedOfficeBy'))
    throw new Error('神秘访客领取记录格式无效。');
  function receipts(value: unknown): MysteryVisitorState['claimedBy'] {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error('神秘访客记录格式无效。');
    const raw = value as Record<string, unknown>;
    if (Object.entries(raw).some(([key, val]) => !owners.includes(key as ProtagonistId) || val !== true))
      throw new Error('神秘访客记录角色无效。');
    return raw as MysteryVisitorState['claimedBy'];
  }
  return { claimedBy: receipts(row.claimedBy),
    ...(Object.hasOwn(row, 'visitedOfficeBy') ? { visitedOfficeBy: receipts(row.visitedOfficeBy) } : {}) };
}

export function completeMysteryOfficeVisit(next: WorldState, from: string, owner: ProtagonistId): void {
  if (next.locationId === from) return;
  const key = from === 'california-openai' ? 'mysteryVisitor'
    : from === 'california-anthropic' ? 'anthropicVisitor' : null;
  if (!key || next[key]?.visitedOfficeBy?.[owner]) return;
  next[key] = { claimedBy: {}, ...next[key], visitedOfficeBy: { ...next[key]?.visitedOfficeBy, [owner]: true } };
}

export function mysteryVisitorClaimed(state: Pick<WorldState, 'mysteryVisitor' | 'protagonists'>): boolean {
  return state.mysteryVisitor?.claimedBy[state.protagonists?.accounts.active ?? 'soyo'] === true;
}

/** FNV-1a yields one stable roll per protagonist/place/day/scene seed.
 * Merely rendering, reopening the map or reloading cannot reroll this chance.
 */
function hash(seed: string): number {
  let value = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    value ^= seed.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export function mysteryVisitorPresent(state: Pick<WorldState, 'clock' | 'locationId' | 'scene' | 'interior' | 'protagonists' | 'mysteryVisitor'>): boolean {
  if (state.interior) return false;
  const owner = state.protagonists?.accounts.active ?? 'soyo';
  const atOffice = state.locationId === 'california-openai';
  if (atOffice && !state.mysteryVisitor?.visitedOfficeBy?.[owner]) return true;
  if (!atOffice && mysteryVisitorClaimed(state)) return false;
  if (!state.scene && !isInternationalLocation(state.locationId)) return false;
  const seed = state.scene?.seed ?? 'overseas-v1';
  return hash(`mystery-v1|${seed}|${owner}|${state.locationId}|${state.clock.day}`) % MYSTERY_VISITOR_ONE_IN === 0;
}


/** A second independent rare roll; it does not replace or consume the original encounter. */
export function secondMysteryVisitorPresent(state: Pick<WorldState, 'clock' | 'locationId' | 'scene' | 'interior' | 'protagonists' | 'anthropicVisitor'>): boolean {
  if (state.interior) return false;
  const owner = state.protagonists?.accounts.active ?? 'soyo';
  const atOffice = state.locationId === 'california-anthropic';
  if (atOffice && !state.anthropicVisitor?.visitedOfficeBy?.[owner]) return true;
  if (!atOffice && state.anthropicVisitor?.claimedBy[owner]) return false;
  if (!state.scene && !isInternationalLocation(state.locationId)) return false;
  return hash(`bay-visitor-v1|${state.scene?.seed ?? 'overseas-v1'}|${owner}|${state.locationId}|${state.clock.day}`) % MYSTERY_VISITOR_ONE_IN === 0;
}
