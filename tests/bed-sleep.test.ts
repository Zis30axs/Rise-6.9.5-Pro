import { describe, expect, it } from 'vitest';
import { BED_SLEEP_ID, bedSleepAccess, bedSleepQuote, sleepClockAt } from '../src/runtime/bed-sleep';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { gameMinute } from '../src/runtime/game-calendar';
import { HOTELS } from '../src/runtime/hotels';
import { activeHotelStay } from '../src/runtime/lodging';
import { applyStoryActions, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

const fresh = () => reduceState(enableProtagonists(createInitialState()), { type: 'choose_academics', majorId: 'music' });
const atDorm = () => reduceState(fresh(), { type: 'debug_update', locationId: 'dorm-room', clock: { day: 1, hour: 23, minute: 51 }, player: { energy: 25 } });

describe('房间睡眠使用玩家选定的时间', () => {
  it('比较不改变存档，精确跨午夜，结算与预览同值，重读不再续睡', () => {
    const state = atDorm();
    const before = JSON.stringify(state);
    const short = bedSleepQuote(state, 25);
    const full = bedSleepQuote(state, 421);
    expect(short.blockedReason).toBeNull();
    expect(short.wake).toEqual({ day: 2, hour: 0, minute: 16 });
    expect(short.energyAfter).toBeGreaterThan(state.player.energy);
    expect(full.wake).toEqual({ day: 2, hour: 6, minute: 52 });
    expect(full.energyAfter).toBeGreaterThan(short.energyAfter);
    expect(JSON.stringify(state)).toEqual(before);
    const done = reduceState(state, { type: 'interior_rest', roomId: 'dorm-room', minutes: 25 });
    const loaded = parseState(JSON.parse(JSON.stringify(done)));
    expect(gameMinute(loaded) - gameMinute(state)).toBe(25);
    expect(loaded.player.energy).toBe(short.energyAfter);
    expect(loaded.interior?.lastRest).toEqual({ optionId: BED_SLEEP_ID, minutes: 25, energyRecovered: short.bedEnergyRecovered });
    expect(loaded.journal.filter(entry => entry.text.includes('睡了 25 分钟'))).toHaveLength(1);
  });

  it('有授权的家中床、宿舍床和独有单间床共用入口，不把沙发、浴室或借住边界当床', () => {
    const state = fresh();
    for (const roomId of ['soyo-house-bedroom', 'toyokawa-house-bed1', 'emma-yuki-home-bed1', 'amaori-family-home-renako', 'majo-studio'])
      expect(getCampusInterior(roomId)?.interactions.some(item => item.bedSleep)).toBe(true);
    const ownRoom = reduceState(state, { type: 'debug_update', locationId: 'soyo-house-bedroom' });
    expect(bedSleepAccess(ownRoom).blockedReason).toBeNull();
    expect(reduceState(ownRoom, { type: 'interior_rest', roomId: 'soyo-house-bedroom', minutes: 17 }).interior?.lastRest?.minutes).toBe(17);
    const sofa = reduceState(state, { type: 'debug_update', locationId: 'soyo-house' });
    expect(() => reduceState(sofa, { type: 'interior_rest', roomId: 'soyo-house', minutes: 480 })).toThrow(/有床/);
    expect(() => reduceState(ownRoom, { type: 'interior_rest', roomId: 'toyokawa-house-bed1', minutes: 17 })).toThrow(/有床/);
    expect(bedSleepAccess(ownRoom, 'soyo-house-bedroom', 'sakiko').blockedReason).toMatch(/不对你开放/);
    expect(getCampusInterior(HOTELS[0].bathroomId)?.interactions.some(item => item.bedSleep)).toBe(false);
  });

  it('任意整数分钟只能在范围内，普通等待不受影响，小说里的明确睡眠共用检查', () => {
    const state = atDorm();
    for (const minutes of [NaN, 14, 19.5, 541]) {
      expect(bedSleepQuote(state, minutes).blockedReason).toBeTruthy();
      expect(() => reduceState(state, { type: 'interior_rest', roomId: 'dorm-room', minutes })).toThrow();
    }
    const valid = applyStoryActions(state, [{ type: 'rest', kind: 'sleep', minutes: 36 }]);
    expect(valid.interior?.lastRest?.minutes).toBe(36);
    expect(() => applyStoryActions(fresh(), [{ type: 'rest', kind: 'sleep', minutes: 36 }])).toThrow(/有床/);
    const waiting = applyStoryActions(fresh(), [{ type: 'rest', kind: 'wait', minutes: 8 }]);
    expect(gameMinute(waiting) - gameMinute(fresh())).toBe(8);
  });

  it.each(HOTELS)('$name 按当地时间对照起床，精确睡到退房且不续费', hotel => {
    const state = reduceState(createInitialState(), { type: 'debug_update', locationId: hotel.locationId });
    state.player.balance = 100_000;
    const lobby = reduceState(state, { type: 'novel_travel', locationId: hotel.lobbyId });
    const paid = reduceState(lobby, { type: 'location_service', serviceId: hotel.id + '-check-in' });
    const room = reduceState(paid, { type: 'novel_travel', locationId: hotel.roomId });
    const at = activeHotelStay(room)!.expiresAt;
    const late = reduceState(room, { type: 'debug_update', clock: sleepClockAt(at - 19) });
    expect(bedSleepQuote(late, 20).blockedReason).toMatch(/退房/);
    expect(bedSleepQuote(late, 19).wake).toMatchObject({ hour: 11, minute: 0 });
    const done = reduceState(late, { type: 'interior_rest', roomId: hotel.roomId, minutes: 19 });
    expect(gameMinute(done)).toBe(at);
    expect(done.player.balance).toBe(late.player.balance);
    expect(done.locationId).toBe(hotel.lobbyId);
    expect(activeHotelStay(done)).toBeNull();
  });
});
