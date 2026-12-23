import { getCampusInterior } from '../runtime/campus-interiors';
import { GAME_START_DATE, gameMinute } from '../runtime/game-calendar';
import { homeRoom } from '../runtime/home-floor-plan';
import { hotelForRoom } from '../runtime/hotels';
import { atOrderAddress, deliveryStoreStatus, phoneOrderItem } from '../runtime/phone-commerce';
import { activeProtagonist, type PhoneOrder } from '../runtime/protagonist-world';
import { travelLocalClock } from '../runtime/california';
import type { WorldState } from './types';

export type PickupKind = PhoneOrder['kind'];
export type PickupPlace = 'home' | 'lobby' | 'curb';
export function pickupPlace(state: WorldState): PickupPlace {
  const hotel = hotelForRoom(state.locationId);
  if (hotel) return state.locationId === hotel.lobbyId ? 'lobby' : 'home';
  const room = getCampusInterior(state.interior?.roomId ?? state.locationId);
  if (!state.interior || !room || room.outdoors) return 'curb';
  return room.privateHome || homeRoom(state.interior.roomId)?.plan.address === 'dorm-room' ? 'home' : 'lobby';
}

export function pickupOrders(state: WorldState) {
  const owner = activeProtagonist(state), now = gameMinute(state);
  return (state.protagonists?.orders ?? [])
    .filter(o => o.owner === owner && atOrderAddress(state.locationId, o) && o.status === 'delivered' && o.due <= now)
    .flatMap(order => {
      const item = phoneOrderItem(order.kind, order.itemId, order.storeId);
      if (!item) return [];
      const shop = order.kind === 'shop' ? '购物订单' : deliveryStoreStatus(order.storeId, state.clock).label;
      const day = Math.floor(order.due / 1440) + 1;
      const local = travelLocalClock(order.address, { day, hour: Math.floor(order.due % 1440 / 60), minute: order.due % 60 });
      const date = new Date(Date.parse(GAME_START_DATE) + (local.day - 1) * 86400000);
      const delivered = `${date.getUTCMonth() + 1}月${date.getUTCDate()}日 ${String(local.hour).padStart(2,'0')}:${String(local.minute).padStart(2,'0')}`;
      return [{ order, item, shop, delivered, steam: order.kind === 'delivery' && item.category === 'meal' }];
    })
    .sort((a,b) => a.order.due - b.order.due || a.order.id.localeCompare(b.order.id));
}
export type PickupOrder = ReturnType<typeof pickupOrders>[number];
