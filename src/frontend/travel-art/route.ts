import type { ProtagonistId } from '../../runtime/dual-protagonists';
import { beijingTravelLeg, isBeijingLocation } from '../../runtime/beijing';
import { internationalLeg, isCaliforniaLocalLocation, isOverseasLocation, travelLocalClock } from '../../runtime/california';
import { isLondonLocation } from '../../runtime/london';
import { isMoscowLocation } from '../../runtime/moscow';
import { isParisLocation } from '../../runtime/paris';
import { dayPhase } from '../../runtime/day-phase';
import { hotelForRoom } from '../../runtime/hotels';
import { locations } from '../../runtime/model';
import { hereResidentialDoor, residentialDoor, residentialDoorLabel } from '../../runtime/residential-doors';
import { resolveWeather } from '../../runtime/weather';
import type { TransitJourney, WorldAction, WorldState } from '../types';
import { travelResidents, type TravelResidents } from './residents';

export type CastId = Exclude<ProtagonistId, 'custom'>;
export type TravelAction = Extract<WorldAction, { type: 'novel_travel' | 'ride_transit' }>;
export const vehicleLabels = {
  walk: '步行', bike: '骑行', bus: '公交', tram: '轻轨', train: '列车', plane: '航班', boat: '渡船', taxi: '出租车',
};
type TravelKind = keyof typeof vehicleLabels;

function regionFor(id: string) {
  const anchor = hotelForRoom(id)?.locationId ?? id;
  if (isBeijingLocation(anchor)) return 'beijing';
  if (isCaliforniaLocalLocation(anchor)) return 'california';
  if (isLondonLocation(anchor)) return 'london';
  if (isParisLocation(anchor)) return 'paris';
  if (isMoscowLocation(anchor)) return 'moscow';
  return 'tokyo';
}

function place(id: string) {
  const location = locations.find(loc => loc.id === id);
  if (!location) return;
  const door = residentialDoor(id);
  const kind = door ? 'home' : /机场|航站楼/.test(location.name) ? 'airport'
    : /车站|交通站|站$/.test(location.name) ? 'station' : 'street';
  return { id, name: location.name, region: regionFor(id), kind, x: door?.entrance.x ?? location.x };
}

export interface TravelScene {
  actor: CastId;
  day?: number;
  residents?: TravelResidents;
  from: NonNullable<ReturnType<typeof place>>;
  to: NonNullable<ReturnType<typeof place>>;
  mode: Exclude<TravelKind, 'tram'>;
  mood: 'sun' | 'gold' | 'night' | 'rain' | 'snow';
  direction: 1 | -1;
}

/** Read the leg that was actually taken. Never ask the planner to roll another trip. */
function travelKind(before: WorldState, after: WorldState, action: TravelAction): TravelKind {
  if (action.type === 'ride_transit') return action.vehicleId === 'zbd04a' ? 'train' : 'bus';
  if (action.mode) return action.mode;
  if (after.transit.sequence !== before.transit.sequence)
    return after.transit.lastRide?.vehicleId === 'zbd04a' ? 'train' : 'bus';
  const leg = beijingTravelLeg(before.locationId, action.locationId) ?? internationalLeg(before.locationId, action.locationId);
  if (!leg) return 'walk';
  if (/航班|飞机/.test(leg.method)) return 'plane';
  if (/船|轮渡|水上/.test(leg.method)) return 'boat';
  if (/出租|打车|的士/.test(leg.method)) return 'taxi';
  if (/铁路|地铁|电车|快线|列车|轻轨|RER|CDGVAL|线/.test(leg.method)) return 'train';
  return leg.mode === 'bus' || /巴士|公交|接驳车|市内交通/.test(leg.method) ? 'bus' : 'walk';
}

/** Only retain drawing data on the presentation. The save and the money/time transaction stay untouched. */
export function illustratedJourney(
  actor: ProtagonistId, before: WorldState, after: WorldState, action: TravelAction, ride?: TransitJourney,
): TransitJourney | undefined {
  if (actor === 'custom') return ride;
  const fromId = before.interior?.roomId ?? hereResidentialDoor(before)?.id ?? before.locationId;
  const toId = action.type === 'novel_travel' ? action.locationId : after.locationId;
  // A walk across the guest floor must not start a street trip or a roadside meeting.
  if (hotelForRoom(fromId) && hotelForRoom(fromId) === hotelForRoom(toId)) return ride;
  if (fromId === toId || (before.clock.day === after.clock.day && before.clock.hour === after.clock.hour &&
    before.clock.minute === after.clock.minute && before.locationId === after.locationId)) return ride;
  const from = place(fromId), to = place(toId);
  if (!from || !to) return ride;
  const kind = ride?.kind ?? travelKind(before, after, action);
  const departureHour = ride?.departureHour ?? travelLocalClock(before.locationId, before.clock).hour;
  const weather = ride ? ride.weather : isOverseasLocation(before.locationId) ? null : resolveWeather(before).id;
  const phase = dayPhase(departureHour);
  const mood = weather === 'snow' ? 'snow' : weather === 'rain' || weather === 'storm' ? 'rain'
    : phase === 'night' ? 'night' : phase === 'dusk' ? 'gold' : 'sun';
  const door = residentialDoor(toId);
  const scene: TravelScene = {
    actor, day: before.clock.day, from, to, mode: kind === 'tram' ? 'train' : kind, mood,
    direction: (from.x === to.x ? from.id > to.id : from.x > to.x) ? -1 : 1,
  };
  scene.residents = travelResidents(before, after, scene);
  return {
    kind, from: ride?.from ?? from.name, to: ride?.to ?? (door ? residentialDoorLabel(door) : to.name),
    departureHour, weather, ...(ride?.via ? { via: ride.via } : {}),
    scene,
  };
}
