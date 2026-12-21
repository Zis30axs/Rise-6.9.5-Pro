import { islandAddress } from '../../runtime/shikine';
import { estatePin } from '../../runtime/tsurumaki-estate';
import type { ProtagonistId } from '../../runtime/dual-protagonists';
import { beijingTravelLeg, isBeijingLocation } from '../../runtime/beijing';
import { internationalLeg, isCaliforniaLocalLocation, isOverseasLocation, travelLocalClock } from '../../runtime/california';
import { isLondonLocation } from '../../runtime/london';
import { isMoscowLocation } from '../../runtime/moscow';
import { isParisLocation } from '../../runtime/paris';
import { dayPhase } from '../../runtime/day-phase';
import { hostedHomeVisit } from '../../runtime/world-presence';
import { homeRoom, sameHome } from '../../runtime/home-floor-plan';
import { activeHotelStay } from '../../runtime/lodging';
import { indoorWalk, type IndoorWalk } from './indoor';
import { campusPath, inCorridor, openAir, thresholdWalk } from './campus';
import { getCampusInterior } from '../../runtime/campus-interiors';
import { hotelForRoom } from '../../runtime/hotels';
import { locations } from '../../runtime/model';
import { hereResidentialDoor, residentialDoor, residentialDoorLabel, sameBuildingPassage, streetOrigin } from '../../runtime/residential-doors';
import { resolveWeather } from '../../runtime/weather';
import type { TransitJourney, WorldAction, WorldState } from '../types';
import { travelResidents, type TravelResidents } from './residents';

export type CastId = Exclude<ProtagonistId, 'custom'>;
export type TravelAction = Extract<WorldAction, { type: 'novel_travel' | 'ride_transit' | 'enter_interior' | 'leave_interior' }>;
export const vehicleLabels = {
  walk: '步行', bike: '骑行', bus: '公交', tram: '轻轨', train: '列车', plane: '航班', boat: '渡船', taxi: '出租车',
};
type TravelKind = keyof typeof vehicleLabels;

function regionFor(id: string) {
  const anchor = hotelForRoom(id)?.locationId ?? id;
  if (islandAddress(anchor)) return 'shikine';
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
  actor: ProtagonistId;
  day?: number;
  passage?: boolean;
  residents?: TravelResidents;
  campus?: ReturnType<typeof campusPath>;
  exit?: IndoorWalk;
  entry?: IndoorWalk;
  from: NonNullable<ReturnType<typeof place>>;
  to: NonNullable<ReturnType<typeof place>>;
  mode: Exclude<TravelKind, 'tram'>;
  mood: 'sun' | 'gold' | 'night' | 'rain' | 'snow';
  direction: 1 | -1;
}

/** Read the leg that was actually taken. Never ask the planner to roll another trip. */
function travelKind(before: WorldState, after: WorldState, action: TravelAction): TravelKind {
  if (action.type === 'ride_transit') return action.vehicleId === 'zbd04a' ? 'train' : 'bus';
  if (action.type === 'enter_interior' || action.type === 'leave_interior') return 'walk';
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

function light(hour: number, weather: TransitJourney['weather']): TravelScene['mood'] {
  const phase = dayPhase(hour);
  return weather === 'snow' ? 'snow' : weather === 'rain' || weather === 'storm' ? 'rain'
    : phase === 'night' ? 'night' : phase === 'dusk' ? 'gold' : 'sun';
}

// Some saved rides carry stop labels rather than location IDs. Use only the
// recorded endpoints, time and weather. Never re-plan the trip for a replay.
export function recordedRide(actor: ProtagonistId, ride: TransitJourney): TransitJourney {
  if (ride.scene || ride.indoor) return ride;
  const stop = (label: string, x: number) => {
    const pin = locations.find(item => item.name === label);
    return (pin && place(pin.id)) ?? { id: label, name: label, region: 'tokyo', kind: 'station', x };
  };
  const from = stop(ride.from, 0), to = stop(ride.to, 1);
  return { ...ride, scene: { actor, from, to, direction: from.x > to.x ? -1 : 1,
    mood: light(ride.departureHour, ride.weather), mode: ride.kind === 'tram' ? 'train' : ride.kind } };
}

/** Only retain drawing data on the presentation. The save and the money/time transaction stay untouched. */
export function illustratedJourney(
  actor: ProtagonistId, before: WorldState, after: WorldState, action: TravelAction, ride?: TransitJourney,
): TransitJourney | undefined {
  const origin = before.interior?.roomId, destination = after.interior?.roomId;
  const fromId = origin ?? hereResidentialDoor(before)?.id ?? before.locationId;
  const toId = action.type === 'novel_travel' ? action.locationId : action.type === 'enter_interior' ? action.roomId : after.locationId;
  // Buildings without a surveyed floor plan use a short doorway shot.
  // Do not fabricate a street trip, room map, or outdoor encounters for them.
  function passage(): TransitJourney | undefined {
    if (ride) return ride;
    if (origin === destination && before.locationId === after.locationId && fromId === toId) return;
    const door = (id: string, x: number) => ({
      id, x, name: homeRoom(id)?.room.name ?? getCampusInterior(id)?.label ?? place(id)?.name ?? '门口',
      region: regionFor(id), kind: 'door',
    });
    const from = door(fromId, 0), to = door(toId, 1);
    return { kind: 'walk', from: from.name, to: to.name, departureHour: before.clock.hour, weather: null,
      scene: { actor, from, to, direction: action.type === 'leave_interior' ? -1 : 1, mode: 'walk',
        mood: light(before.clock.hour, null), passage: true } };
  }
  if (hotelForRoom(fromId) && hotelForRoom(fromId) === hotelForRoom(toId) && !sameHome(fromId, toId)) return passage();
  const campus = !ride && action.type !== 'ride_transit' ? campusPath(fromId, toId, before.clock) : undefined;
  const courtyard = openAir(campus?.from) || openAir(campus?.to);
  // A street address can double as a living room. Check both actual interiors
  // against the same floor-plan identity, never district names or outdoor pins.
  if (!ride && action.type === 'novel_travel' && origin && destination &&
      destination === action.locationId && sameHome(origin, destination) && !courtyard) {
    const indoor = indoorWalk(origin, destination, actor, activeHotelStay(before, undefined, actor)?.hotelId, undefined, hostedHomeVisit(before));
    if (!indoor) return passage();
    return { indoor: inCorridor(indoor, before), kind: 'walk', departureHour: before.clock.hour, weather: null,
      from: homeRoom(origin)!.room.name, to: homeRoom(destination)!.room.name };
  }
  // Only use a threshold when the settled snapshot actually crossed it.
  // Some outdoor places (e.g. school fields) also have an interior record.
  const entered = destination && (action.type === 'enter_interior' || destination === toId);
  const entry = entered && origin !== destination ? thresholdWalk(destination, actor, after, 'entry') : undefined;
  const exit = origin && origin !== destination ? thresholdWalk(origin, actor, before, 'exit') : undefined;
  const insideOnly = (indoor: IndoorWalk): TransitJourney => ({
    indoor, kind: 'walk', departureHour: before.clock.hour, weather: null,
    from: indoor.edge === 'entry' ? '门口' : homeRoom(indoor.rooms[0])!.room.name,
    to: indoor.edge === 'exit' ? '门口' : homeRoom(indoor.rooms.at(-1))!.room.name,
  });
  const garden = estatePin.has(fromId) && estatePin.has(toId);
  if (!garden && action.type === 'enter_interior') return entry ? insideOnly(entry) : passage();
  if (!garden && action.type === 'leave_interior') return exit ? insideOnly(exit) : passage();
  if (!ride && sameBuildingPassage(streetOrigin(before), toId)) return exit ? insideOnly(exit) : passage();
  if (exit && !ride && !destination && (getCampusInterior(origin)?.parentLocationId === toId ||
      hereResidentialDoor(after)?.id === homeRoom(origin)?.plan.address)) return insideOnly(exit);
  if (entry && !ride && campus?.from.kind === 'building' && campus.from.address === campus.to.address)
    return insideOnly(entry);
  if (fromId === toId) return entry ? insideOnly(entry) : exit ? insideOnly(exit) : passage();
  if (before.clock.day === after.clock.day && before.clock.hour === after.clock.hour &&
      before.clock.minute === after.clock.minute && before.locationId === after.locationId && origin === destination &&
      hereResidentialDoor(before)?.id === hereResidentialDoor(after)?.id) return ride;
  const from = place(fromId), to = place(toId);
  if (!from || !to) return passage();
  const kind = ride?.kind ?? travelKind(before, after, action);
  const departureHour = ride?.departureHour ?? travelLocalClock(before.locationId, before.clock).hour;
  const weather = ride ? ride.weather : isOverseasLocation(before.locationId) ? null : resolveWeather(before).id;
  const mood = light(departureHour, weather);
  const door = residentialDoor(toId);
  const scene: TravelScene = {
    actor, day: before.clock.day, from, to, mode: kind === 'tram' ? 'train' : kind, mood,
    ...(campus && (kind === 'walk' || kind === 'bike') ? { campus } : {}),
    ...(exit ? { exit } : {}), ...(entry ? { entry } : {}),
    direction: (from.x === to.x ? from.id > to.id : from.x > to.x) ? -1 : 1,
  };
  scene.residents = travelResidents(before, after, scene);
  return {
    kind, from: ride?.from ?? from.name, to: ride?.to ?? (door ? residentialDoorLabel(door) : to.name),
    departureHour, weather, ...(ride?.via ? { via: ride.via } : {}),
    scene,
  };
}
