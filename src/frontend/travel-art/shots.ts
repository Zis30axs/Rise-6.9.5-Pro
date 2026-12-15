import type { TravelScene } from './route';

// Only affects the illustration. No change to game time or ordinary actions.
export const TRAVEL_DURATION_MS = 2800;
export const ROAD_CUE = .45;
export const roadMidpoint = (mode: TravelScene['mode']) => mode === 'bike' ? .53 : .50;

interface Shot {
  start: number;
  name: string;
  cue: number;
  still?: boolean;
}

// The start is a percentage of the actual interaction. Cue is the corresponding
// fraction of the SVG's timeline. Keep character strides at their native speed.
const departure = { start: 0, name: 'departure', cue: .052, still: true };
const destination = { start: 86, name: 'destination', cue: .918, still: true };
function street(mode: 'walk' | 'bike', duration: number) {
  // Enter the tracking shot early enough to reach the passer-by without a jump.
  const cue = roadMidpoint(mode) - (ROAD_CUE - .15) * TRAVEL_DURATION_MS / (1000 * duration);
  const shots: Shot[] = [departure, { start: 15, name: 'moving', cue }, { ...destination, start: 77 }];
  return { shots, duration };
}
const aboard: Shot[] = [
  departure,
  { start: 12, name: 'departing', cue: .206 },
  { start: 36, name: 'cabin', cue: .426 },
  { start: 64, name: 'approaching', cue: .703 },
  destination,
];

export function travelShots(mode: TravelScene['mode']) {
  if (mode === 'bike') return street(mode, 7.35);
  if (mode === 'walk') return street(mode, 18.6);
  return { shots: aboard, duration: mode === 'plane' ? 2.55 : 5.5 };
}
