import type { DayPhase } from '../runtime/day-phase';

type BackdropLight = 'dusk' | 'night' | 'none';

/** Only grade a fallback that's brighter than the current game time.
 * An authored dark illustration (e.g. a windowless venue) is never brightened. */
export function fallbackBackdropLight(phase: DayPhase, imagePhase: DayPhase): BackdropLight {
  if (phase === 'night' && imagePhase !== 'night') return 'night';
  if (phase === 'dusk' && imagePhase === 'day') return 'dusk';
  return 'none';
}
