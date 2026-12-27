import { isProtagonistId, PROTAGONISTS, type ProtagonistId } from './dual-protagonists';
import type { WorldState } from '../frontend/types';

export type ParcelRecipient = ProtagonistId;
export type ParcelStockRecipient = Exclude<ParcelRecipient, 'custom'>;
export const parcelRecipients = PROTAGONISTS as readonly ParcelStockRecipient[];
export const isParcelRecipient = isProtagonistId;

type Unsigned = { recipient: null; accent?: never };
type Signed = { recipient: ParcelStockRecipient; accent?: never } | { recipient: 'custom'; accent: string };
export type ParcelOpeningState =
  | ({ phase: 'pending' | 'arrived' } & Unsigned)
  | ({ phase: 'registration' | 'collection' } & Signed)
  | ({ phase: 'complete' } & (Signed | Unsigned));

export type ParcelOpeningAction =
  | { type: 'arrive' }
  | { type: 'open'; recipient: ParcelStockRecipient }
  | { type: 'open'; recipient: 'custom'; accent: string; expectedName: string; expectedAvatar: string | null; customDescription?: string; manualCustom?: boolean }
  | { type: 'enroll'; majorId: string }
  | { type: 'collect' };

export const DEFAULT_PERSONA_ACCENT = '#9a5a3b';
export function normalizeParcelAccent(value: unknown): string | null {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

export function parseParcelOpening(value: unknown): ParcelOpeningState {
  if (value && typeof value === 'object' && !Array.isArray(value)
      && Object.hasOwn(value, 'phase') && Object.hasOwn(value, 'recipient')) {
    const { phase, recipient, accent } = value as Record<string, unknown>;
    const keys = Object.keys(value);
    if (keys.length === 2 && (phase === 'pending' || phase === 'arrived' || phase === 'complete') && recipient === null)
      return { phase, recipient };
    if (phase === 'registration' || phase === 'collection' || phase === 'complete') {
      if (keys.length === 2 && isParcelRecipient(recipient) && recipient !== 'custom') return { phase, recipient };
      const safeColor = normalizeParcelAccent(accent);
      if (keys.length === 3 && Object.hasOwn(value, 'accent') && recipient === 'custom' && safeColor)
        return { phase, recipient, accent: safeColor };
    }
  }
  throw new Error('新生包裹记录无法读取，原记录已保留。');
}

export function parcelPersonaAccent(state: Pick<WorldState, 'protagonists'>): string | null {
  const opening = state.protagonists?.parcelOpening;
  return opening?.recipient === 'custom' ? opening.accent : null;
}

/** No migration creates a marker, and no earlier-than-present game phase is replayed. */
export function activeParcelOpening(state: WorldState): Exclude<ParcelOpeningState, { phase: 'complete' }> | null {
  const world = state.protagonists;
  const parcel = world?.parcelOpening;
  if (!world || !parcel || parcel.phase === 'complete') return null;
  if (parcel.recipient !== null && world.accounts.active !== parcel.recipient) return null;
  if (parcel.phase === 'collection' ? !state.academics : !!state.academics) return null;
  return parcel;
}
