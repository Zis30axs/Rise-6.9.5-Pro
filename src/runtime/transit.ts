import { shiomi } from './shiomi-beach';
import { fortuneKioskPin } from './fortune-kiosk-data';
import { cityVenuePins } from './city-venue-pins';
import { highSchoolAt, highSchoolPins, highSchoolStopPins, highSchoolStops, highSchoolStreetId } from './high-schools';
import { universityPins, universityStreetId } from './university-campus';
import { shopPin } from './edogawa';
import map from '../frontend/flat-map/data.json';
import { budokanPins } from './budokan';
import { marketStreetPin } from './market-street';
import { highland, highlandStop } from './highland';
import { asukayamaPark } from './asukayama';
import type { InteriorPresence, ScenePresence, TransitState } from '../frontend/types';
import { hereResidentialDoor } from './residential-doors';
import { tokyoStreetWalkMinutes } from './tokyo-mobility';

export type TransitVehicleId = 'btr82a' | 'zbd04a';

export const TRANSIT_STOP_RANGE = 6;
export const TRANSIT_SEQUENCE_LIMIT = 1_000_000_000;

export interface TransitStop {
  id: typeof shiomi.id | 'campus' | 'home' | 'commercial' | 'city-park' | 'downtown' | 'grand-commercial' | 'takao-mountain' | 'asukayama-park' | 'highland' | 'hanasakigawa-stop' | 'haneoka-stop';
  label: string;
  locationId: string;
  x: number;
  z: number;
  yaw: number;
}

/** Historical stop IDs/coordinates are save-compatible; labels describe Tokyo neighborhoods. */
export const transitStops: readonly TransitStop[] = [
  { id: 'campus', label: '高田校园接驳站', locationId: 'bus-stop', x: 46, z: 38, yaw: 3.141 },
  { id: 'home', label: '杂司谷住宅区站', locationId: 'home', x: -180, z: 150, yaw: 0 },
  { id: 'commercial', label: '池袋／东池袋站', locationId: 'commercial', x: 180, z: 150, yaw: 0 },
  { id: 'downtown', label: '目白／目白台站', locationId: 'downtown', x: -20, z: 185, yaw: 0 },
  { id: 'city-park', label: '神田川绿道站', locationId: 'city-park', x: 180, z: -150, yaw: 0 },
  { id: 'grand-commercial', label: '新宿／大型商业区站', locationId: 'grand-commercial', x: -180, z: -150, yaw: 0 },
  { id: shiomi.id, label: '潮见湾栈道口站', locationId: shiomi.id, x: shiomi.x, z: shiomi.z, yaw: 0 },
  { id: highland.id, label: '高原住宅区坡脚站', locationId: highland.id, ...highlandStop, yaw: 0 },
  { id: asukayamaPark.id, label: '王子站·飞鸟山公园口', locationId: asukayamaPark.id, x: asukayamaPark.x, z: asukayamaPark.z, yaw: 0 },
  ...highSchoolStops.map(s=>({id:s.id,label:s.name,locationId:s.id,x:s.x,z:s.z,yaw:0})),
  { id: 'takao-mountain', label: '高尾山风景区站', locationId: 'takao-mountain', x: 0, z: -175, yaw: 0 },
];

export const transitVehicles = [
  { id: 'btr82a', label: '都营巴士·地区接驳' },
  { id: 'zbd04a', label: '东京Metro·副都心线联程' },
] as const;

export interface TransitRoute { stop: TransitStop; minutes: number; fare: number }
const cityRoutes = [
  { stopId: 'home', minutes: 12, fare: 180 },
  { stopId: 'commercial', minutes: 18, fare: 210 },
  { stopId: 'city-park', minutes: 16, fare: 180 },
  { stopId: 'downtown', minutes: 12, fare: 240 },
  { stopId: 'grand-commercial', minutes: 20, fare: 220 },
  { stopId: shiomi.id, minutes: 54, fare: 390 },
  { stopId: highland.id, minutes: 24, fare: 220 },
  { stopId: asukayamaPark.id, minutes: 28, fare: 220 },
  { stopId:'hanasakigawa-stop',minutes:8,fare:170 },
  { stopId:'haneoka-stop',minutes:14,fare:190 },
  { stopId: 'takao-mountain', minutes: 25, fare: 260 },
] as const;

export function createTransitState(): TransitState { return { sequence: 0, lastRide: null }; }

export function getNearbyTransitStop(scene: ScenePresence | null, interior: InteriorPresence | null = null): TransitStop | null {
  if (!scene || interior || !Number.isFinite(scene.x) || !Number.isFinite(scene.z)) return null;
  return transitStops.find(stop => Math.hypot(scene.x - stop.x, scene.z - stop.z) <= TRANSIT_STOP_RANGE) ?? null;
}

type TransitPosition = { locationId: string; scene: ScenePresence | null; interior?: InteriorPresence | null };

/** Keep the district fallback for legacy street saves, but never board at a home threshold. */
export function getBoardingStop(state: TransitPosition): TransitStop | null {
  if (state.interior || hereResidentialDoor({ ...state, interior: state.interior ?? null })) return null;
  return getNearbyTransitStop(state.scene) ?? transitStops.find(stop => stop.locationId === state.locationId) ?? null;
}

// Through services between neighboring districts, not a route to every landmark.
const crossTownBus = [
  ['grand-commercial', 'home', 18, 210],
  ['home', 'downtown', 10, 180],
  ['downtown', 'commercial', 12, 180],
  ['commercial', 'city-park', 15, 200],
  ['commercial','hanasakigawa-stop',9,170], ['haneoka-stop','city-park',10,180], ['commercial','haneoka-stop',8,170],
  ['city-park', 'asukayama-park', 13, 190],
  ['asukayama-park', 'highland', 14, 200],
  ['grand-commercial', 'takao-mountain', 18, 230],
] as const satisfies readonly (readonly [TransitStop['id'], TransitStop['id'], number, number])[];

export function getTransitRoutes(stopId: string, vehicleId: TransitVehicleId = 'btr82a'): TransitRoute[] {
  const viaCampus = stopId === 'campus' ? cityRoutes.map(route => ({
    stop: transitStops.find(stop => stop.id === route.stopId)!, minutes: route.minutes,
    fare: route.stopId === 'downtown' && vehicleId === 'btr82a' ? 200 : route.fare,
  })) : cityRoutes.filter(route => route.stopId === stopId).map(route => ({
    stop: transitStops[0]!, minutes: route.minutes,
    fare: route.stopId === 'downtown' && vehicleId === 'btr82a' ? 200 : route.fare,
  }));
  if (vehicleId !== 'btr82a') return viaCampus;
  return [...viaCampus, ...crossTownBus.flatMap(([a,b,minutes,fare]) => {
    const other = a === stopId ? b : b === stopId ? a : null;
    return other ? [{stop: transitStops.find(stop => stop.id === other)!, minutes, fare}] : [];
  })];
}

/** Catchment is for walking to the stop, not for boarding from a landmark. */
const tokyoBusPins = new Map([...map.tokyo.pins.filter(p => p.kind === 'place'), ...cityVenuePins, ...budokanPins, shopPin, marketStreetPin, fortuneKioskPin, ...universityPins, ...highSchoolPins, ...highSchoolStopPins].map(p => [p.id, p]));
export function busMapDistance(a: string, b: string): number {
  const from = tokyoBusPins.get(highSchoolStreetId(universityStreetId(a))), to = tokyoBusPins.get(highSchoolStreetId(universityStreetId(b)));
  return from && to ? Math.hypot(from.x - to.x, from.y - to.y) : Infinity;
}
export function nearbyTokyoBusStop(locationId: string): TransitStop | undefined {
  const exact = transitStops.find(stop => stop.locationId === locationId);
  if (exact) return exact;
  const school = highSchoolAt(locationId);
  if (school) return transitStops.find(stop=>stop.locationId===school.bus);
  if (tokyoBusPins.get(universityStreetId(locationId))?.group === '校园与南门') return transitStops[0];
  return transitStops.filter(stop => stop.id !== 'takao-mountain' && stop.id !== shiomi.id && !highSchoolStops.some(s=>s.id===stop.id) && busMapDistance(locationId, stop.locationId) <= 90)
    .sort((a,b) => busMapDistance(locationId,a.locationId) - busMapDistance(locationId,b.locationId))[0];
}

/** Use the same catchment as map trips, including the district fallback. */
export function residentialTransitStop(state: TransitPosition): TransitStop | null {
  const door = hereResidentialDoor({ ...state, interior: state.interior ?? null });
  return door ? nearbyTokyoBusStop(door.id) ?? nearbyTokyoBusStop(state.locationId) ?? null : null;
}

/** Pick a direct line first, otherwise one hub transfer. */
export function planTokyoBus(from: TransitStop, to: TransitStop, vehicleId: TransitVehicleId): TransitRoute[] {
  if (from.id === to.id) return [];
  const outgoing = getTransitRoutes(from.id, vehicleId);
  const direct = outgoing.find(route => route.stop.id === to.id);
  if (direct) return [direct];
  return outgoing.flatMap(first => getTransitRoutes(first.stop.id,vehicleId)
    .filter(second => second.stop.id === to.id).map(second => [first,second]))
    .sort((a,b) => a[0].minutes + a[1].minutes - b[0].minutes - b[1].minutes
      || a[0].fare + a[1].fare - b[0].fare - b[1].fare)[0] ?? [];
}

// Include both walks when choosing a bus. Keep authored stations, school gates
// and outlying stops, and only consider nearby alternatives on mapped streets.
function busAccess(address: string, primary: TransitStop) {
  const first = { stop: primary, minutes: address === primary.locationId ? 0 : tokyoStreetWalkMinutes(address, primary.locationId) };
  if (!first.minutes || highSchoolAt(address) || universityStreetId(address) !== address) return [first];
  const candidates = transitStops.flatMap(stop => {
    if (stop === primary || stop.id === 'takao-mountain' || stop.id === shiomi.id ||
        busMapDistance(address, stop.locationId) > 90) return [];
    const minutes = tokyoStreetWalkMinutes(address, stop.locationId);
    return minutes !== undefined && minutes <= 15 ? [{stop, minutes}] : [];
  });
  return [first, ...candidates];
}

export function planBusJourney(from: string, to: string, start: TransitStop, end: TransitStop, vehicle: TransitVehicleId) {
  if (start.id === end.id) return undefined;
  const starts = busAccess(from, start), ends = busAccess(to, end);
  const options = starts.flatMap(a => ends.flatMap(b => {
    const legs = planTokyoBus(a.stop, b.stop, vehicle);
    if (!legs.length) return [];
    const walking = (a.minutes ?? 15) + (b.minutes ?? 15);
    return [{ start: a.stop, end: b.stop, legs, walking,
      minutes: walking + legs.reduce((sum, leg) => sum + leg.minutes, 0),
      fare: legs.reduce((sum, leg) => sum + leg.fare, 0) }];
  }));
  return options.sort((a,b) => a.minutes - b.minutes || a.walking - b.walking || a.fare - b.fare)[0];
}

/** Novel-mode route planning chooses the rail-linked journey for Mejiro. */
export function selectTravelVehicle(originLocationId: string, destinationLocationId: string, requested?: string): string {
  if (requested) return requested;
  const downtown = (id: string) => id === 'downtown' || id === 'toyokawa-house' || id === 'kiyoaki-house' || id === 'soyo-house' || id === 'ouzuka-residence' || id === 'nikaido-house';
  return (originLocationId === 'bus-stop' && downtown(destinationLocationId))
    || (destinationLocationId === 'bus-stop' && downtown(originLocationId)) ? 'zbd04a' : 'btr82a';
}

export function isFarTransitLocation(locationId: string): boolean {
  return transitStops.some(stop => stop.id !== 'campus' && stop.locationId === locationId);
}

export function isOutsideCampus(scene: ScenePresence | null): boolean {
  return !!scene && (scene.x < -70 || scene.x > 70 || scene.z < -60 || scene.z > 90);
}

export function requiresTransitReturn(locationId: string, scene: ScenePresence | null): boolean {
  return isFarTransitLocation(locationId) || isOutsideCampus(scene);
}

/** Read-only narrative facts: viewing them never settles another ride. */
export function getTransitContext(transit: TransitState, scene: ScenePresence | null, interior: InteriorPresence | null = null) {
  const nearbyStop = getNearbyTransitStop(scene, interior);
  const ride = transit.lastRide;
  return {
    count: transit.sequence,
    nearbyStop: nearbyStop ? { id: nearbyStop.id, label: nearbyStop.label,
      routes: getTransitRoutes(nearbyStop.id, nearbyStop.id === 'downtown' ? 'zbd04a' : 'btr82a')
        .map(route => ({ toStopId: route.stop.id, destination: route.stop.label, minutes: route.minutes, fare: route.fare })) } : null,
    lastRide: ride ? {
      ...ride,
      vehicle: transitVehicles.find(vehicle => vehicle.id === ride.vehicleId)!.label,
      from: transitStops.find(stop => stop.id === ride.fromStopId)!.label,
      to: transitStops.find(stop => stop.id === ride.toStopId)!.label,
      alreadyCommitted: true,
    } : null,
  };
}
