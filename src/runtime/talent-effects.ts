import type { WorldState, AcademicGain } from '../frontend/types';
import { adjustEnergy } from './energy';
import { gameMinute } from './game-calendar';
import { discovered, has, profile, type Holder } from './talent-state';

const subjects: Record<string, [string, string]> = {
  mathematics: ['math-linear-algebra', 'math-probability'],
  'computer-science': ['cs-programming', 'cs-algorithms'],
  'chinese-literature': ['literature-modern', 'linguistics'],
  economics: ['econ-micro', 'econ-statistics'],
  design: ['design-visual', 'design-interaction'],
  music: ['music-theory', 'music-composition'],
  law: ['law-foundations', 'law-evidence'],
  psychology: ['psych-general', 'psych-social'],
  biology: ['bio-cell', 'bio-genetics'],
};
export const eligibleToday = (s: WorldState, key: string) => s.talents?.used[key] !== s.clock.day;
export function useToday(s: WorldState, key: string) {
  profile(s).used[key] = s.clock.day;
}
type Channel = AcademicGain['channel'];
const quarter = (n: number) => Math.round(n * 4) / 4;
export function studyExtra(
  s: WorldState,
  subject: string,
  channel: Channel,
  base: number,
  cross: boolean,
  mode = 'study',
  commit = false,
) {
  const major = s.academics?.majorId;
  if (!major || !s.talents) return 0;
  const [library, group] = subjects[major];
  const once = (key: string) => {
    if (!eligibleToday(s, key)) return false;
    if (commit) useToday(s, key);
    return true;
  };
  let extra = 0;
  if (cross && discovered(s, 'minor')) extra += quarter(base * 0.1);
  if (!cross && channel === 'classroom' && mode === 'study' && has(s, major + '.base') && once('class'))
    extra += quarter(base * 0.08);
  if (channel === 'study-room' && subject === library && has(s, major + '.library')) extra += quarter(base * 0.12);
  if (mode === 'group') {
    if (discovered(s, 'crossover')) extra += 2;
    if (subject === group && has(s, major + '.group') && once('group')) extra += 3;
  }
  if (
    major === 'mathematics' &&
    channel === 'study-room' &&
    subject === 'math-probability' &&
    has(s, 'mathematics.special') &&
    once('probability')
  )
    extra += 4;
  return extra;
}
// Validate the original receipt independently of the talents currently equipped.
export function validStudyExtra(
  major: string,
  subject: string,
  channel: Channel,
  base: number,
  cross: boolean,
  bonus: number,
) {
  if (!bonus) return true;
  if (cross) return bonus === quarter(base * 0.1);
  const [library, group] = subjects[major];
  if (channel === 'study-room')
    return (
      (subject === library && bonus === quarter(base * 0.12)) ||
      (major === 'mathematics' && subject === 'math-probability' && bonus === 4)
    );
  return (
    channel === 'classroom' &&
    (bonus === quarter(base * 0.08) || bonus === 2 || (subject === group && (bonus === 3 || bonus === 5)))
  );
}
export function walkTime(s: WorldState, from: string, to: string, minutes: number) {
  return minutes && has(s, 'lanes') && s.talents?.walks.includes(from + '>' + to)
    ? Math.max(1, Math.round(minutes * 0.9))
    : minutes;
}
export function rememberTrip(s: WorldState, from: string, to: string, walk: boolean, bus: boolean) {
  const p = profile(s);
  if (!p.places.includes(to) && p.places.length < 15) p.places.push(to);
  const key = from + '>' + to;
  if (walk && !p.walks.includes(key)) {
    p.walks.push(key);
    if (p.walks.length > 96) p.walks.shift();
  }
  if (bus) p.used.bus = gameMinute(s) + 1;
}
export function transitSaving(s: WorldState, walk: number) {
  const last = s.talents?.used.bus;
  return has(s, 'transfer') &&
    eligibleToday(s, 'transfer') &&
    last &&
    gameMinute(s) + 1 >= last &&
    gameMinute(s) + 1 - last <= 30
    ? Math.min(5, walk)
    : 0;
}
export function movingEnergy(s: Holder, energy: number, minutes: number, bike = false) {
  const rate = (has(s, 'orient') ? 0.92 : 1) * (discovered(s, 'local') ? 0.95 : 1);
  return Math.max(0, Math.round(energy * rate * 100) / 100 - (bike && minutes > 20 && has(s, 'light') ? 2 : 0));
}
export function weatherCost(s: Holder, weather: string, cost: number) {
  return has(s, 'rain') && (weather === 'rain' || weather === 'storm') ? cost * 0.5 : cost;
}
export const gymVisit = (id: string) => id === 'gym-cardio' || id === 'gym-strength';
export function exerciseDelta(s: WorldState, delta: number, minutes: number, running: boolean, training: boolean) {
  if (delta >= 0) return delta;
  let cost = -delta;
  if (running && minutes > 20 && has(s, 'pace')) cost *= 1 - (0.15 * (minutes - 20)) / minutes;
  if (training && has(s, 'train') && eligibleToday(s, 'train')) cost -= 3;
  return -Math.max(0, Math.round(cost * 100) / 100);
}
export function finishTraining(s: WorldState, startDay: number) {
  profile(s).used.workout = gameMinute(s);
  if (has(s, 'train')) profile(s).used.train = startDay;
}
export function restEnergyBonus(s: WorldState, minutes: number, home: boolean, day = s.clock.day) {
  return home && minutes >= 30 && has(s, 'rhythm') && s.talents?.used.rhythm !== day ? 3 : 0;
}
export function restEffects(s: WorldState, minutes: number, sleep: boolean, home: boolean) {
  const start = gameMinute(s) - minutes;
  const bonus = restEnergyBonus(s, minutes, home);
  if (bonus) {
    useToday(s, 'rhythm');
    s.player.energy = adjustEnergy(s.player.energy, bonus);
  }
  if (sleep && minutes >= 420 && start % 1440 < 1380 && Math.floor(start / 1440) < s.clock.day - 1 && has(s, 'sleep')) {
    useToday(s, 'slept');
    s.player.stress = Math.max(0, s.player.stress - 4);
  }
  if (
    ['pocket-park', 'city-park', 'asukayama', 'asukayama-park', 'promenade'].includes(s.locationId) &&
    has(s, 'breath') &&
    eligibleToday(s, 'breath')
  ) {
    useToday(s, 'breath');
    s.player.stress = Math.max(0, s.player.stress - 4);
  }
}
export function morningRefund(s: WorldState, beforeEnergy: number, start: number) {
  const day = Math.floor(start / 1440) + 1;
  if (
    has(s, 'morning') &&
    s.talents?.used.slept === day &&
    start % 1440 < 720 &&
    s.talents.used.morning !== day &&
    s.player.energy < beforeEnergy
  ) {
    s.talents.used.morning = day;
    s.player.energy = Math.min(beforeEnergy, adjustEnergy(s.player.energy, 3));
  }
}
