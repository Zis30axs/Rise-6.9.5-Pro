import { sceneLandmarks } from '../frontend/scene-layout';
import type { WorldState } from '../frontend/types';
import { INTERIOR_ENTRANCE_RANGE, campusInteriors, getCampusInterior, type CampusInterior } from './campus-interiors';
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

export function isAtResidentialDoor(state: DoorState, room: CampusInterior): boolean {
  const scene = state.scene;
  // A trip to the public district anchor is not a trip to a private threshold.
  const anchor = districtAnchors.get(room.parentLocationId);
  if (scene && anchor && scene.x === anchor.x && scene.z === anchor.z) return false;
  return !!scene && !state.interior && state.locationId === room.parentLocationId
    && sceneLocationId(scene.areaId) === room.parentLocationId
    && Math.hypot(scene.x - room.entrance.x, scene.z - room.entrance.z) <= INTERIOR_ENTRANCE_RANGE;
}

/** A door is a real exterior pose, not a new location ID or a save migration. */
export function hereResidentialDoor(state: DoorState): CampusInterior | undefined {
  const scene = state.scene;
  if (!scene || state.interior) return undefined;
  return campusInteriors.filter(room => room.privateHome && isAtResidentialDoor(state, room))
    .sort((a,b) => Math.hypot(scene.x-a.entrance.x,scene.z-a.entrance.z) - Math.hypot(scene.x-b.entrance.x,scene.z-b.entrance.z))[0];
}
export const residentialDoorLabel = (room: CampusInterior) => (room.doorLabel ?? room.label) + '门口';
