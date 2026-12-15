import { bedSleepAccess } from '../runtime/bed-sleep';
import { bedRestOptions, type InteriorInteraction } from '../runtime/campus-interiors';
import { hotelAtLocation, hotelForRoom } from '../runtime/hotels';
import { activeHotelStay, hotelActivityBlocked, hotelForService, HOTEL_WALK_MINUTES } from '../runtime/lodging';
import { getLocationServices, isCounterService } from '../runtime/location-services';
import { gameMinute } from '../runtime/protagonist-world';
import { formatGameNumber } from './format-game-number';
import type { WorldState } from './types';

/** A door on the travel stop, or the floor plan when already inside. Never a purchase. */
export function hotelEntry(state: WorldState) {
  const inside = !!state.interior;
  const hotel = inside ? hotelForRoom(state.interior?.roomId) : hotelAtLocation(state.locationId);
  if (!hotel) return null;
  const stay = activeHotelStay(state, hotel.id);
  return {
    hotel, inside, stay,
    label: hotel.id === 'hotel-lune' && inside && !stay ? '自助入住' : inside ? (stay ? '旅馆户型图' : '旅馆前台') : (stay ? '返回旅馆' : '去旅馆前台'),
    detail: stay ? stay.roomNumber + ' 号房' : hotel.id === 'hotel-lune' ? '¥3,800 起' : '¥' + formatGameNumber(hotel.price) + ' / 晚',
    walk: inside ? '' : ' · 步行 ' + HOTEL_WALK_MINUTES + ' 分钟',
  };
}

/** Booking and returning a key have their own desk, never a generic instant-use chip. */
export function quickLocationServices(state: WorldState) {
  return getLocationServices(state).filter(item => !isCounterService(item.id) && !hotelForService(item.id));
}

export function hotelRoomBlock(state: WorldState, item: InteriorInteraction) {
  return item.bedSleep ? bedSleepAccess(state).blockedReason : hotelActivityBlocked(state, item.minutes);
}

export function bedRestChoices(state: WorldState) {
  const hotel = hotelForRoom(state.interior?.roomId);
  const stay = hotel && activeHotelStay(state, hotel.id);
  const remaining = stay ? stay.expiresAt - gameMinute(state) : Infinity;
  return bedRestOptions.map(option => {
    const blocked = hotel ? hotelActivityBlocked(state, option.minMinutes) : null;
    const min = option.minMinutes;
    const max = blocked ? option.maxMinutes : Math.min(option.maxMinutes, remaining);
    const hours = min % 60 === 0 && max % 60 === 0;
    const unit = hours ? 60 : 1;
    const duration = (min === max ? String(min / unit) : min / unit + '–' + max / unit) + (hours ? ' 小时' : ' 分钟');
    const low = Math.floor(min * .4), high = Math.floor(max * .4);
    const energy = option.energyDelta === 100 ? '精力恢复至 100'
      : '恢复至多 ' + (low === high ? low : low + '–' + high) + ' 点精力';
    return { option, max, duration, energy, blocked };
  });
}
