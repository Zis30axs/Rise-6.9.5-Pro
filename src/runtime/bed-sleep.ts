import { travelLocalClock } from './california';
import { BED_SLEEP_ACTIVITY_ID, getCampusInterior } from './campus-interiors';
import type { WorldState } from '../frontend/types';
import { canUseHomeBed, homeRoom, sameHome } from './home-floor-plan';
import { protagonistHomeRooms } from './natural-interactions';
import { restEnergyBonus } from './talent-effects';
import { hotelForRoom } from './hotels';
import { activeHotelStay } from './lodging';
import { GAME_DAY_LIMIT, gameMinute } from './game-calendar';
import { adjustEnergy, energyDifference } from './energy';
import { applyTrainingRecovery } from './neighborhood-gym';
import { getIllnessDebuffs } from './illness';
import { dailyEnergyAfter } from './weather';
import type { ProtagonistId } from './dual-protagonists';

export { BED_SLEEP_ACTIVITY_ID as BED_SLEEP_ID };
export const MIN_SLEEP_MINUTES = 15;
export const MAX_SLEEP_MINUTES = 9 * 60;
export const LONG_SLEEP_MINUTES = 7 * 60;

export const bedSleepPresets = [
  { id: 'dorm-rest-short', label: '小睡', minutes: 20 },
  { id: 'dorm-rest-medium', label: '补觉', minutes: 90 },
  { id: 'dorm-rest-long', label: '长睡', minutes: 480 },
] as const;

export const sleepClockAt = (minute: number): WorldState['clock'] => ({
  day: Math.floor(minute / 1440) + 1, hour: Math.floor(minute / 60) % 24, minute: minute % 60,
});
export const sleepTimeLabel = (clock: WorldState['clock']) =>
  String(clock.hour).padStart(2, '0') + ':' + String(clock.minute).padStart(2, '0');

/** Extra-cautious: the room catalogue marks several sofas and baths as 'bed'
 * for collision geometry. Only an explicit bed-sleep activity grants access.
 */
export function bedSleepAccess(state: WorldState, expectedRoomId = state.interior?.roomId, owner: ProtagonistId = state.protagonists?.accounts.active ?? 'soyo') {
  const room = getCampusInterior(expectedRoomId);
  const activity = room?.interactions.find(item => item.bedSleep);
  const placeId = expectedRoomId ?? state.locationId;
  const hotel = hotelForRoom(placeId);
  const stay = hotel && hotel.roomId === placeId ? activeHotelStay(state, hotel.id, owner) : null;
  const at = gameMinute(state);
  const remaining = stay ? stay.expiresAt - at : Infinity;
  const maximum = Math.min(MAX_SLEEP_MINUTES, remaining, GAME_DAY_LIMIT * 1440 - at - 1);
  const blockedReason = !activity || !room || !state.interior || state.interior.roomId !== room.id || state.locationId !== room.id
    ? '请先到有床可用的房间。'
    : hotel && !stay ? '请先到旅馆前台办理入住。'
    : !hotel && homeRoom(room.id) && !canUseHomeBed(room.id, owner)
      ? '这间卧室目前不对你开放。'
      : maximum < MIN_SLEEP_MINUTES
        ? stay && remaining < MIN_SLEEP_MINUTES ? '离退房不足 15 分钟，不能再睡了。' : '已到达可用时间上限。' : null;
  return { room, activity, stay, maximum, remaining, blockedReason, start: travelLocalClock(placeId, state.clock), at };
}

export function bedSleepEnergyCeiling(minutes: number) {
  return minutes >= LONG_SLEEP_MINUTES ? 100 : Math.floor(minutes * .4);
}

/** No state writes, elapsed time rolls, or consumed resources while browsing options.
 * Keep midnight, illness and clamping identical to the committed result.
 */
export function bedSleepQuote(state: WorldState, minutes: number, expectedRoomId?: string, owner?: ProtagonistId) {
  const access = bedSleepAccess(state, expectedRoomId, owner);
  const blockedReason = access.blockedReason ??
    (!Number.isSafeInteger(minutes) || minutes < MIN_SLEEP_MINUTES || minutes > access.maximum
      ? access.stay && minutes > access.remaining ? `距退房只剩 ${access.remaining} 分钟。` : '请选择可用范围内的休息时长。'
      : null);
  const valid = !blockedReason;
  const clock = valid ? sleepClockAt(access.at + minutes) : state.clock;
  const wake = travelLocalClock(access.room?.id ?? state.locationId, clock);
  const recovery = valid ? Math.max(1, Math.round(bedSleepEnergyCeiling(minutes) * getIllnessDebuffs(state.player).bedRestEnergyMultiplier)) : 0;
  const who = owner ?? state.protagonists?.accounts.active ?? 'soyo';
  const home = access.room?.id === 'dorm-room' || sameHome(access.room?.id, protagonistHomeRooms[who]);
  const rhythmBonus = valid ? restEnergyBonus(state, minutes, home, clock.day) : 0;
  const bedEnergyAfter = adjustEnergy(dailyEnergyAfter(adjustEnergy(state.player.energy, recovery), state.clock.day, clock.day), rhythmBonus);
  const projectedPlayer = { ...state.player, energy: bedEnergyAfter };
  if (valid) applyTrainingRecovery(state, { clock, gymTraining: state.gymTraining }, owner ?? state.protagonists?.accounts.active ?? 'soyo', projectedPlayer);
  return { ...access, blockedReason, clock, wake, minutes, bedEnergyAfter, rhythmBonus,
    bedEnergyRecovered: energyDifference(bedEnergyAfter, state.player.energy),
    energyAfter: projectedPlayer.energy, energyRecovered: energyDifference(projectedPlayer.energy, state.player.energy) };
}
