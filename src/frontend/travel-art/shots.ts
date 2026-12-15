import type { TravelScene } from './route';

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
const street: Shot[] = [departure, { start: 15, name: 'moving', cue: .478 }, { ...destination, start: 77 }];
const aboard: Shot[] = [
  departure,
  { start: 12, name: 'departing', cue: .206 },
  { start: 36, name: 'cabin', cue: .426 },
  { start: 64, name: 'approaching', cue: .703 },
  destination,
];

export function travelShots(mode: TravelScene['mode']) {
  if (mode === 'bike') return { shots: street, duration: 7.35 };
  if (mode === 'walk') return { shots: street, duration: 18.6 };
  return { shots: aboard, duration: mode === 'plane' ? 2.55 : 5.5 };
}
