import { hotelForRoom } from '../../runtime/hotels';
import { getCampusInterior } from '../../runtime/campus-interiors';
import { streetOrigin } from '../../runtime/residential-doors';
import type { WorldState } from '../types';
import { positionOf } from './maps';
import { tokyoAtlasPin } from './tokyo-atlas';

type MapPresence = Pick<WorldState, 'interior' | 'locationId' | 'scene'>;

/** Scene metres, travel-graph coordinates and the Tokyo drawing are different grids. */
export function positionOfMapAddress(id: string) {
  const place = positionOf(id);
  if (place?.region !== 'tokyo') return place;
  const pin = tokyoAtlasPin(place.pin.id);
  return pin && { region: place.region, pin };
}

/** The switch camera and live location use the same address as the trip origin. */
export function positionOfMapPresence(view: MapPresence) {
  const hotel = hotelForRoom(view.interior?.roomId ?? view.locationId);
  if (hotel?.id === 'hotel-lune') return positionOfMapAddress(hotel.lobbyId);
  const address = positionOfMapAddress(streetOrigin(view));
  if (address) return address;
  const parent = getCampusInterior(view.interior?.roomId)?.parentLocationId;
  return (parent && positionOfMapAddress(parent)) || positionOfMapAddress(view.locationId);
}
