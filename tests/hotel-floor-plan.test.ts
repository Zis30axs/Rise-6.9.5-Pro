import { describe, expect, it } from 'vitest';
import { getCampusInterior, getInteriorActivity } from '../src/runtime/campus-interiors';
import { cityOfLocation } from '../src/runtime/city';
import { homeFloorNeighbors, homeFloorRoute, homeRoom, homeRooms, isHiddenHomeRoom } from '../src/runtime/home-floor-plan';
import { HOTELS } from '../src/runtime/hotels';
import { isHygieneInteraction } from '../src/runtime/home-room-activities';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { positionOfMapPresence } from '../src/frontend/flat-map/presence';

describe('旅馆平面图', () => {
  it.each(HOTELS)('$name 的客房和浴室只通过相连的房门开放', hotel => {
    const { lobbyId, roomId, bathroomId } = hotel;
    const route = [lobbyId, roomId, bathroomId];
    expect(homeFloorNeighbors(lobbyId)).toEqual([roomId]);
    expect(homeFloorNeighbors(bathroomId)).toEqual([roomId]);
    expect(homeFloorRoute(lobbyId, roomId, 'soyo')).toBeNull();
    expect(homeFloorRoute(lobbyId, bathroomId, 'soyo', HOTELS.find(h => h !== hotel)!.id)).toBeNull();
    expect(homeFloorRoute(lobbyId, bathroomId, 'soyo', hotel.id)).toEqual(route);
    expect(homeFloorRoute(bathroomId, lobbyId, 'soyo', hotel.id)).toEqual([...route].reverse());
    for (const id of route) {
      const { plan, room } = homeRoom(id)!;
      expect(homeRooms.has(id)).toBe(false);
      expect(plan.address).toBe(lobbyId);
      expect(isHiddenHomeRoom(id)).toBe(id !== lobbyId);
      expect(getCampusInterior(id)?.description).toBe(room.detail);
      expect(cityOfLocation(id)).toEqual(cityOfLocation(hotel.locationId));
      const [x, y, w, h] = room.rect;
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(plan.extent[0]);
      expect(y + h).toBeLessThanOrEqual(plan.extent[1]);
      for (const neighbor of homeFloorNeighbors(id)) {
        const [nx, ny, nw, nh] = homeRoom(neighbor)!.room.rect;
        expect(x + w === nx || nx + nw === x).toBe(true);
        expect(Math.min(y+h, ny+nh) - Math.max(y, ny)).toBeGreaterThan(0);
      }
    }
    const guest = getCampusInterior(roomId)!, bath = getCampusInterior(bathroomId)!;
    expect(getInteriorActivity(getCampusInterior(lobbyId)!, 'dorm-rest')).toBeUndefined();
    expect(getInteriorActivity(bath, 'dorm-rest-short')).toBeUndefined();
    expect(getInteriorActivity(guest, 'dorm-rest-short', {
      optionId: 'dorm-rest-short', minutes: 20, energyRecovered: 8,
    })?.result).toContain(hotel.name);
    expect(bath.interactions.some(item => item.id === bathroomId + '-shower' && isHygieneInteraction(bathroomId, item.id))).toBe(true);
  });

  it.each(HOTELS)('$name 办理入住才显示客房入口，退房后收回，出门返回原站点', hotel => {
    const stop = hotel.id === 'hotel-lune'
      ? reduceState(createInitialState(), { type: 'novel_travel', locationId: 'commercial' })
      : { ...createInitialState(), locationId: hotel.locationId };
    stop.player.balance = 100_000;
    const lobby = reduceState(parseState(stop), { type: 'novel_travel', locationId: hotel.lobbyId });
    const doors = (state: typeof lobby) => getAdjacentLocations(state).map(item => item.id);
    expect(doors(lobby)).toEqual([hotel.locationId]);
    const paid = reduceState(lobby, { type: 'location_service', serviceId: hotel.id + '-check-in' });
    expect(doors(paid)).toContain(hotel.roomId);
    expect(doors(paid)).not.toContain(hotel.bathroomId);
    const bath = parseState(reduceState(paid, { type: 'novel_travel', locationId: hotel.bathroomId }));
    expect(doors(bath)).toEqual([hotel.roomId]);
    expect(positionOfMapPresence(bath)?.pin.id).toBe(hotel.id === 'hotel-lune' ? hotel.lobbyId : hotel.locationId);
    const returned = reduceState(bath, { type: 'novel_travel', locationId: hotel.lobbyId });
    const checkedOut = reduceState(returned, { type: 'location_service', serviceId: hotel.id + '-check-out' });
    expect(doors(checkedOut)).toEqual([hotel.locationId]);
    expect(reduceState(checkedOut, { type: 'leave_interior' })).toMatchObject({
      locationId: hotel.locationId, interior: null, scene: hotel.id === 'hotel-lune' ? expect.objectContaining({ x:165, z:140 }) : null,
    });
  });
});
