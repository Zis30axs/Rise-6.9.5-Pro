import { getCampusInterior } from '../../runtime/campus-interiors';
import { homeRoom } from '../../runtime/home-floor-plan';
import { hereResidentialDoor } from '../../runtime/residential-doors';
import type { WorldState } from '../types';
import { positionOf } from './maps';

type MapPresence = Pick<WorldState, 'interior' | 'locationId' | 'scene'>;

/** Detailed rooms live in floor-plan space; on a street map they share the building pin. */
export function positionOfMapPresence(view: MapPresence) {
  const roomId = view.interior?.roomId;
  if (roomId) {
    const address = homeRoom(roomId)?.plan.address;
    const parent = getCampusInterior(roomId)?.parentLocationId;
    return positionOf(roomId) ?? (address ? positionOf(address) : undefined)
      ?? (parent ? positionOf(parent) : undefined) ?? positionOf(view.locationId);
  }
  const door = hereResidentialDoor(view);
  return (door ? positionOf(door.id) : undefined) ?? positionOf(view.locationId);
}
