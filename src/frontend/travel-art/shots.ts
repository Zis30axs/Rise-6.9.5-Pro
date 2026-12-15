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

export function travelShots(mode: TravelScene['mode']) {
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
  paint(position: number): void;
  finish(): void;
}

/** One visible-time clock for both live journeys and read-only story replays. */
export function playTravel(host: Window, mode: TravelScene['mode'], playback: Playback) {
  const motion = host.matchMedia?.(REDUCED_MOTION);
  const duration = travelShots(mode).duration * 1000;
  let position = 0, held = 0, last: number | undefined, frame: number;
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
      if (position < 1) {
        const span = motion?.matches ? 1200 : duration;
        position = Math.min(input.stopAt ?? 1, position + delta * input.speed / span);
        playback.paint(position);
        return;
      }
      // First render the settled destination, then hand control back on a later frame.
      held += delta;
      if (held < ARRIVAL_HOLD_MS) return;
    }
    dispose();
    playback.finish();
  }
  host.document.addEventListener('visibilitychange', reset);
  frame = host.requestAnimationFrame(tick);
  return dispose;
}
