import type { TravelScene } from './route';

// Fractions of a single, complete SVG pass. These are camera changes only;
// none of them should seek the traveller past a section of the route.
export const roadMidpoint = (mode: TravelScene['mode']) => mode === 'bike' ? .53 : .50;
export const isStreetTrip = (mode: TravelScene['mode']) => mode === 'walk' || mode === 'bike';
const departure = { start: 0, name: 'departure' };
const street = [departure, { start: .10, name: 'moving' }, { start: .875, name: 'destination' }];
const aboard = [
  departure,
  { start: .118, name: 'departing' },
  { start: .395, name: 'cabin' },
  { start: .623, name: 'approaching' },
  { start: .863, name: 'destination' },
];

export function travelShots(mode: TravelScene['mode'], passage = false) {
  if (passage) return { shots: street, duration: 2.8 };
  if (mode === 'bike') return { shots: street, duration: 7.35 };
  if (mode === 'walk') return { shots: street, duration: 18.6 };
  return { shots: aboard, duration: mode === 'plane' ? 2.55 : 5.5 };
}

export type TravelSpeed = 1 | 2 | 4;
export const ARRIVAL_HOLD_MS = 460;
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

interface Playback {
  // A missing instruction pauses the clock, e.g. while the player answers.
  read(delta: number): { speed: TravelSpeed; stopAt?: number; skip?: boolean } | undefined;
  paint(position: number, threshold?: TravelScene['entry']): void;
  finish(): void;
}

/** One visible-time clock for both live journeys and read-only story replays. */
export function playTravel(host: Window, mode: TravelScene['mode'] | { durationMs: number }, playback: Playback, scene?: TravelScene) {
  const motion = host.matchMedia?.(REDUCED_MOTION);
  // Indoor thresholds bookend a real trip. They never re-run the planner,
  // restart an encounter, or create another timer/settlement.
  const legs = [...(scene?.exit ? [scene.exit] : []), undefined, ...(scene?.entry ? [scene.entry] : [])];
  let leg = 0, position = 0, held = 0, last: number | undefined, frame: number;
  const start = () => {
    held = 0;
    position = (legs[leg] || typeof mode !== 'string') && motion?.matches ? 1 : 0;
    playback.paint(position, legs[leg]);
  };
  if (scene?.exit || (typeof mode !== 'string' && motion?.matches)) start();
  let active = true;
  const reset = () => { last = undefined; };
  function dispose() {
    active = false;
    host.cancelAnimationFrame(frame);
    host.document.removeEventListener('visibilitychange', reset);
  }
  function tick(now: number) {
    if (!active) return;
    frame = host.requestAnimationFrame(tick);
    if (host.document.hidden) { reset(); return; }
    // Do not spend a trip (or a tap window) while the tab is suspended.
    const delta = Math.min(100, Math.max(0, now - (last ?? now)));
    last = now;
    const input = playback.read(delta);
    if (!input || !active) return;
    if (!input.skip) {
      const current = legs[leg] ?? mode;
      const indoor = typeof current !== 'string';
      if (position < 1) {
        const span = motion?.matches ? 1200 : indoor ? current.durationMs : travelShots(current, scene?.passage).duration * 1000;
        position = indoor && motion?.matches ? 1
          : Math.min(indoor ? 1 : input.stopAt ?? 1, position + delta * input.speed / span);
        playback.paint(position, legs[leg]);
        return;
      }
      held += delta;
      if (held < (indoor ? 210 : ARRIVAL_HOLD_MS)) return;
      if (++leg < legs.length) { start(); return; }
    }
    dispose();
    playback.finish();
  }
  host.document.addEventListener('visibilitychange', reset);
  frame = host.requestAnimationFrame(tick);
  return dispose;
}
