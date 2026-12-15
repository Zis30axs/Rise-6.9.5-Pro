import { isBikeableTrip, locations, reduceState } from '../../runtime/model';
import { gameMinute } from '../../runtime/game-calendar';
import type { WorldState } from '../types';
import { INTERACTION_DURATION_MS } from '../interaction-controller';
import { streetArt, travelSprite } from './cast';
import { callsOut, residentAt, type Resident, type Slot } from './residents';
import { vehicleLabels, type TravelScene } from './route';

const names: Record<Resident, string> = {
  'bang-tomori': '灯', 'bang-anon': '爱音', 'bang-taki': '立希', 'bang-rana': '乐奈',
  'bang-mutsumi': '小睦', 'bang-uika': '初华', 'bang-umiri': '海铃', 'bang-nyamu': '喵梦',
  'poppin-tae': '多惠',
};
export interface Sighting {
  slot: Slot;
  id: Resident;
  name: string;
  call?: string;
}

export interface Meeting extends Sighting {
  question: string;
  detail: string;
  unavailable?: boolean;
}

// Give the player time to tap a stationary target even on a fast bicycle.
// These pauses concern the live interaction only. Saved story replays stay read-only.
export const SIGHTING_MS = 2100;
const cues = { departure: .06, road: .45, destination: .92 };
export function sightingStops(scene?: TravelScene) {
  if (!scene?.residents || !travelSprite(scene.actor)) return [];
  const art = streetArt(scene.residents);
  const stops: { at: number; person: Sighting }[] = [];
  for (const slot of ['departure', 'road', 'destination'] as const) {
    const id = scene.residents[slot];
    if (!id || !art[slot]) continue;
    const call = callsOut(scene.actor, id, slot) ? '小祥小祥！快过来！' : undefined;
    stops.push({ at: cues[slot] * INTERACTION_DURATION_MS, person: { slot, id, name: names[id], call } });
  }
  return stops;
}

// The original journey has not been committed. A detour replaces it, starting
// from the same save. Never patch the clock, positions or money by hand.
export function planMeeting(before: WorldState, arrival: WorldState, scene: TravelScene, person: Sighting) {
  const { slot, id, name, call } = person;
  const question = call ? '初华…？要不要去一趟？' : '欸？是' + name + '，要不要看看她？';
  const meeting: Meeting = { ...person, question, detail: slot === 'departure'
    ? '暂不出发，留在' + scene.from.name : '抵达后和她打招呼' };
  let next = slot === 'departure' ? before : arrival;
  if (slot === 'road') {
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
