import { sceneLandmarks } from '../frontend/scene-layout';
import type { WorldState } from '../frontend/types';
import { INTERIOR_ENTRANCE_RANGE, campusInteriors, getCampusInterior, type CampusInterior } from './campus-interiors';
import { homeRoom, isHiddenHomeRoom } from './home-floor-plan';
import { protagonistHomeRooms } from './natural-interactions';
import { sceneLocationId } from './scene-context';
import type { ProtagonistId } from './dual-protagonists';

const districtAnchors = new Map(sceneLandmarks.map(landmark => [sceneLocationId(landmark.id), landmark]));

type DoorState = Pick<WorldState, 'locationId' | 'scene' | 'interior'>;
export const residentialDoor = (id: string | null | undefined) => {
  const room = getCampusInterior(id);
  return room?.privateHome ? room : undefined;
};
export const ownsResidentialDoor = (owner: ProtagonistId, roomId: string) => protagonistHomeRooms[owner] === roomId;

// Explicit passages only. Coincident map pins or overlapping scene radii do
// not establish a connection between two buildings.
export const buildingPassages = [
  ['clinic', 'clinic-room'], ['onigawara-laundry', 'onigawara-laundry-home'], ['ring-entrance', 'ring-desk'], ['ring-desk', 'ring-studio'],
] as const;
export function sameBuildingPassage(from: string, to: string): boolean {
  return buildingPassages.some(([front, back]) => (from === front && to === back) || (from === back && to === front));
}

/** A door is an exterior pose, not a new location ID or a save migration.
 * Some old entrances are less than five metres apart. Resolve the nearest
 * once, with the catalog order breaking exact ties as it did in old saves.
 */
export function residentialDoorsInReach(state: DoorState): CampusInterior[] {
  const { scene, locationId } = state;
  if (!scene || state.interior || sceneLocationId(scene.areaId) !== locationId) return [];
  // A trip to the public district anchor is not a trip to a private threshold.
  const anchor = districtAnchors.get(locationId);
  if (anchor && scene.x === anchor.x && scene.z === anchor.z) return [];
  // A public entry (notably the clinic's front door) may fall within the
  // old approach radius of a different residential entrance. Respect the exact address.
  if (campusInteriors.some(room => !room.privateHome && room.parentLocationId === locationId &&
      room.entrance.x === scene.x && room.entrance.z === scene.z && !isHiddenHomeRoom(room.id))) return [];
  const nearby: { room: CampusInterior; distance: number }[] = [];
  for (const room of campusInteriors) {
    if (!room.privateHome || room.parentLocationId !== locationId) continue;
    const distance = Math.hypot(scene.x - room.entrance.x, scene.z - room.entrance.z);
    if (distance <= INTERIOR_ENTRANCE_RANGE) nearby.push({ room, distance });
  }
  // Old scene coordinates are not the current street network. Only one
  // threshold can be touched; travelling to another one requires a route.
  const nearest = nearby.sort((a, b) => a.distance - b.distance)[0];
  return nearest ? [nearest.room] : [];
}

export function hereResidentialDoor(state: DoorState): CampusInterior | undefined {
  return residentialDoorsInReach(state)[0];
}

export function isAtResidentialDoor(state: DoorState, room: CampusInterior): boolean {
  return hereResidentialDoor(state)?.id === room.id;
}

/** The street address used for travel, the live map and each protagonist's radar entry. */
export function streetOrigin(state: DoorState): string {
  const id = state.interior?.roomId ?? hereResidentialDoor(state)?.id ?? state.locationId;
  return homeRoom(id)?.plan.address ?? id;
}

export const residentialDoorLabel = (room: CampusInterior) => (room.doorLabel ?? room.label) + '门口';
