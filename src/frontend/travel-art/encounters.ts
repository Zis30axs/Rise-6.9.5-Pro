import { isBikeableTrip, locations, reduceState } from '../../runtime/model';
import { gameMinute } from '../../runtime/game-calendar';
import type { WorldState } from '../types';
import { isStreetTrip, roadMidpoint } from './shots';
import { callingSlot, encounterLines } from './lines';
import { streetArt, travelSprite } from './cast';
import { residentAt, type Resident, type Slot } from './residents';
import { vehicleLabels, type TravelScene } from './route';

export interface Sighting {
  slot: Slot;
  id: Resident;
  name: string;
  call?: string;
}

export interface Meeting extends Sighting {
  voice?: string;
  question: string;
  detail: string;
  unavailable?: boolean;
}

// Give the player time to tap a stationary target even on a fast bicycle.
// These pauses concern the live interaction only. Saved story replays stay read-only.
export const SIGHTING_MS = 2100;
export function sightingStops(scene?: TravelScene) {
  if (!scene?.residents || !travelSprite(scene.actor)) return [];
  // Wait for the final, disembarked frame even at 4× or with reduced motion.
  const street = isStreetTrip(scene.mode);
  const cues = { departure: .06, road: roadMidpoint(scene.mode), destination: street ? .92 : 1 };
  const caller = callingSlot(scene);
  const art = streetArt(scene.residents, undefined, caller);
  const stops: { at: number; person: Sighting }[] = [];
  for (const slot of ['departure', 'road', 'destination'] as const) {
    const id = scene.residents[slot];
    if (!id || !art[slot] || (slot === 'road' && !street)) continue;
    const { name, voice } = encounterLines(scene, id, slot);
    const call = caller === slot ? voice : undefined;
    stops.push({ at: cues[slot], person: { slot, id, name, call } });
  }
  return stops;
}

// The original journey has not been committed. A detour replaces it, starting
// from the same save. Never patch the clock, positions or money by hand.
export function planMeeting(before: WorldState, arrival: WorldState, scene: TravelScene, person: Sighting) {
  const { slot, id } = person;
  const { question, voice } = encounterLines(scene, id, slot);
  const arrivalDetail = isStreetTrip(scene.mode) ? '抵达后和她打招呼' : '下车后和她打招呼';
  const meeting: Meeting = { ...person, question, voice, detail: slot === 'departure'
    ? '暂不出发，留在' + scene.from.name : arrivalDetail };
  let next = slot === 'departure' ? before : arrival;
  if (slot === 'road') {
    if (!isStreetTrip(scene.mode)) throw new Error('等下车再去找她吧。');
    const along = residentAt(before, id);
    if (!along?.outdoors) throw new Error('她已经走远了。');
    const locationId = along.place;
    const mode = scene.mode === 'bike' && isBikeableTrip(before.locationId, locationId) ? 'bike' : 'walk';
    next = reduceState(before, { type: 'novel_travel', locationId, mode });
    if (residentAt(next, id)?.place !== locationId) throw new Error('赶到时她已经离开了。');
    const place = locations.find(item => item.id === locationId);
    if (!place) throw new Error('没能找到她的位置。');
    meeting.detail = '改去' + place.name + ' · 全程' + vehicleLabels[mode] + ' ' + (gameMinute(next) - gameMinute(before)) + ' 分钟';
  }
  const faced = reduceState(next, { type: 'encounter', personId: id });
  if (faced.scene?.encounterId !== id) throw new Error('现在还没法走到她身边。');
  return { meeting, faced };
}
