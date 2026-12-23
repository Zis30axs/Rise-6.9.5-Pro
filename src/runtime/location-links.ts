import { estate, estateNearby } from './tsurumaki-estate';
import { highSchools } from './high-schools';
import { universityBuildings, universityRoomIndex, universityPlazas } from './university-campus';
import { canVisitHomeRoom, homeRoom, homeFloorNeighbors, isHiddenHomeRoom } from './home-floor-plan';
import type { WorldState } from '../frontend/types';
import { novelScenePlaces, getCampusInterior } from './campus-interiors';
import { buildingPassages, hereResidentialDoor, residentialDoor, residentialDoorLabel } from './residential-doors';
import { hostedHomeVisit } from './world-presence';
import { novelDestinations } from './model';
import { hanedaWalkLeg, internationalConnections } from './california';
import { beijingConnections } from './beijing';
import { getTransitRoutes, transitStops } from './transit';
import { budokan } from './budokan';
import { fortuneKiosk } from './fortune-kiosk-data';
import { hotelForRoom } from './hotels';
import { activeHotelStay } from './lodging';

export interface AdjacentLocation {
  id: string;
  label: string;
  kind: 'enter' | 'exit' | 'nearby' | 'transit' | 'flight';
}

/** Undirected connections between the existing reachable outdoor landmarks. */
const outdoorLinks: readonly (readonly [string, string])[] = [
  ...highSchools.map(s=>[s.anchor,s.bus] as const),
  ...universityPlazas.map(b => [b.parent, b.y < -40 ? 'teaching' : 'promenade'] as const),
  ...universityPlazas.flatMap(b => universityBuildings.filter(other => other !== b && Math.hypot(b.x-other.x,b.y-other.y) <= 38)
    .map(other => [b.parent, other.parent] as const)),
  ['gate', 'library'], ['gate', 'cafe'], ['gate', 'junction'], ['gate', 'bus-stop'],
  ['gate', 'promenade'], ['promenade', 'library'], ['promenade', 'cafe'], ['promenade', 'dorm'], ['promenade', 'sports'],
  ['library', 'teaching'], ['library', 'dorm'], ['library', 'cafe'],
  ['dorm', 'teaching'], ['teaching', 'sports'], ['sports', 'cafe'],
  ['junction', 'bookshop'], ['junction', 'construction-site'], ['junction', 'convenience'], ['junction', 'bus-stop'],
  ['bookshop', 'convenience'], ['bookshop', 'construction-site'], ['convenience', 'street-cafe'],
  ['street-cafe', 'bus-stop'], ['street-cafe', 'pocket-park'], ['convenience', 'pocket-park'],
  ['pocket-park', 'courthouse'], ['construction-site', 'courthouse'],
  ['grand-commercial', 'circle'], ['bus-stop', budokan.id],
  ['market', fortuneKiosk.id],
];

/** Only offer destinations supported by the existing travel engine; rooms expose their door first. */
export function getAdjacentLocations(state: WorldState | Pick<WorldState, 'locationId' | 'interior'> & Partial<Pick<WorldState, 'scene' | 'protagonists' | 'lodging' | 'clock'>>): AdjacentLocation[] {
  const room = getCampusInterior(state.interior?.roomId ?? state.locationId);
  const origin = room?.parentLocationId ?? state.locationId;
  const result: AdjacentLocation[] = [];
  const add = (id: string, kind: AdjacentLocation['kind']) => {
    const destination = novelDestinations.find(item => item.id === id);
    if (!destination || id === state.locationId || result.some(item => item.id === id)) return;
    const door = residentialDoor(id);
    // Location-only queries are a catalogue. In a live save the current
    // threshold has its own button and other homes require actual map travel.
    if (door && !room && state.scene !== undefined) return;
    result.push({ id, label: door ? residentialDoorLabel(door) : destination.name, kind: door ? 'nearby' : kind });
  };
  if (room) {
    const floorRoom = homeRoom(room.id);
    const linkedFront = buildingPassages.find(([, back]) => back === floorRoom?.plan.address)?.[0];
    if (linkedFront && (room.id === floorRoom?.plan.address || floorRoom?.room.key === 'entry')) add(linkedFront, 'exit');
    if (floorRoom) {
      const hotel = hotelForRoom(room.id);
      const { clock, lodging, protagonists } = state;
      const stay = hotel && clock ? activeHotelStay({ clock, lodging, protagonists }, hotel.id) : null;
      if (floorRoom.room.key === 'entry') {
        if (hotel) add(hotel.locationId, 'exit');
        else result.push({ id: room.parentLocationId, label: '门外', kind: 'exit' });
      }
      const visit = 'schema_version' in state ? hostedHomeVisit(state) : undefined;
      for (const id of homeFloorNeighbors(room.id)) {
        if (!canVisitHomeRoom(id, state.protagonists?.accounts.active ?? 'soyo', stay?.hotelId, visit)) continue;
        result.push({ id, label: homeRoom(id)!.room.name, kind: 'enter' });
      }
      return result;
    }
    add(room.parentLocationId, 'exit');
    if (room.parentLocationId === estate.id) {
      for (const id of estateNearby(room.id)) add(id, 'nearby');
      return result;
    }
    if (room.id === 'tsukinomori-gate') add('tsukinomori-campus','nearby');
    if (hanedaWalkLeg(room.id, 'haneda-airport')) add('haneda-airport', 'nearby');
    // These doors connect two rooms in a single building.
    for (const [front, back] of buildingPassages) {
      if (room.id === front) add(back, 'enter');
      if (room.id === back) add(front, 'exit');
    }
    return result;
  }
  const threshold = state.scene && hereResidentialDoor({ ...state, scene: state.scene });
  if (threshold) {
    if (hanedaWalkLeg(threshold.id, 'haneda-airport')) add('haneda-airport', 'nearby');
    const front = buildingPassages.find(([, back]) => back === threshold.id)?.[0];
    if (front) add(front, 'enter');
    return result;
  }
  if (origin === estate.id) {
    for (const id of estateNearby(origin)) add(id, 'enter');
  } else novelScenePlaces.filter(item => item.parentLocationId === origin && !isHiddenHomeRoom(item.id) &&
    (!universityRoomIndex.has(item.id) || universityRoomIndex.get(item.id)!.building.address === item.id)).forEach(item => add(item.id, 'enter'));
  for (const [from, to] of outdoorLinks) {
    if (from === origin) add(to, 'nearby');
    if (to === origin) add(from, 'nearby');
  }
  const stop = transitStops.find(stop => stop.locationId === origin);
  if (stop) for (const route of getTransitRoutes(stop.id)) add(route.stop.locationId, 'transit');
  for (const leg of [...internationalConnections(origin), ...beijingConnections(origin)]) {
    const walk = leg.fare === 0 && leg.method.endsWith('步行');
    add(leg.to, leg.method.includes('航班') ? 'flight' : walk ? 'nearby' : 'transit');
  }
  return result;
}
