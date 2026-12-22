import { isNpcUnderCourtRestriction } from '../../runtime/court-legal-effects';
import { AVE_MUJICA_MEMBER_IDS, BAND_VOCALIST_IDS, EXTRA_BAND_MEMBER_IDS, MYGO_MEMBER_IDS, residentPresence } from '../../runtime/npc-cast';
import { activeOtherSideNpcLocation } from '../../runtime/other-side';
import { poppinLineup } from '../../runtime/poppin-party';
import { RING_DESK_ID, RING_ENTRANCE_ID } from '../../runtime/ring-venue';
import { residentSocialAgendaPresence } from '../../runtime/social-agenda';
import type { WorldState } from '../types';
import type { TravelScene } from './route';
import { campusPlace } from './campus';
import { isStreetTrip } from './shots';

export const residents = [
  ...MYGO_MEMBER_IDS, ...AVE_MUJICA_MEMBER_IDS, ...poppinLineup.map(person => person.id), ...BAND_VOCALIST_IDS, ...EXTRA_BAND_MEMBER_IDS,
] as const;
export type Resident = typeof residents[number];
export type Slot = 'departure' | 'road' | 'destination';
export type TravelResidents = Partial<Record<Slot, Resident>>;

// Honor the same precedence as worldScenePeople, including the gap between
// setting out for an appointment and actually getting there.
export function residentAt(state: WorldState, id: Resident) {
  const { day, hour } = state.clock;
  if (isNpcUnderCourtRestriction(state, id, day, hour)) return;
  const agenda = residentSocialAgendaPresence(state, id);
  if (agenda?.phase === 'travel') return;
  const fixed = agenda ?? activeOtherSideNpcLocation(state, id);
  if (fixed) return { place: fixed.locationId, outdoors: false };
  const routine = residentPresence(id, state.clock, state.npcProfessions?.people[id]?.majorId, state.weather);
  if (routine?.available) return { place: routine.locationId, outdoors: !!routine.anchorId };
}

function matches(place: TravelScene['to'], location?: string) {
  return place.kind !== 'home' && (place.id === location ||
    (place.id === RING_ENTRANCE_ID && location === RING_DESK_ID));
}

// Draw once per leg, without consuming gameplay randomness or changing a
// resident's location. Repainting and reduced motion use the very same IDs.
export function travelResidents(
  before: WorldState, after: WorldState, { from, to, mode, campus }: TravelScene,
): TravelResidents {
  if (from.region !== 'tokyo' || to.region !== 'tokyo' || mode === 'plane' || mode === 'boat') return {};
  const { day, hour, minute } = before.clock;
  let seed = ((day * 24 + hour) * 60 + minute) >>> 0;
  for (const ch of from.id + '/' + to.id + '/' + mode)
    seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const draw = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const starts: Resident[] = [], ends: Resident[] = [], passing: Resident[] = [];
  for (const id of residents) {
    const begin = residentAt(before, id), end = residentAt(after, id);
    // Favor the arrival shot if a resident could appear at both ends.
    if (matches(to, end?.place)) ends.push(id);
    else if (matches(from, begin?.place)) starts.push(id);
    else if (begin?.outdoors && end?.outdoors && (!campus ||
      (campusPlace(begin.place)?.school === campus.from.school && campusPlace(end.place)?.school === campus.to.school))) passing.push(id);
  }
  const result: TravelResidents = {};
  const pick = (pool: Resident[]) => pool[Math.floor(draw() * pool.length)];
  if (ends.length) result.destination = pick(ends);
  if (starts.length) result.departure = pick(starts);
  if (isStreetTrip(mode) && passing.length && draw() < .4)
    result.road = pick(passing);
  return result;
}
