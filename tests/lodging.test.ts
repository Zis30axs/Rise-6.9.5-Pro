import { describe, expect, it } from 'vitest';
import { travelLocalClock } from '../src/runtime/california';
import { gameDayFromISO, gameMinute } from '../src/runtime/game-calendar';
import { HOTELS } from '../src/runtime/hotels';
import { getLocationServiceQuote } from '../src/runtime/location-services';
import { activeHotelStay, hotelStayQuote, parseLodging } from '../src/runtime/lodging';
import { applyStoryActions, createInitialState, getNovelTravelQuote, parseState, reduceState } from '../src/runtime/model';
import { personState, phoneAccess, protagonistNearby } from '../src/runtime/protagonist-world';
import { worldScenePeople } from '../src/runtime/world-presence';

const inn = HOTELS.find(h => h.id === 'hotel-beijing')!;
const checkIn = { type: 'location_service', serviceId: inn.id + '-check-in' } as const;
const book = { type: 'service', serviceId: checkIn.serviceId } as const;
const toRoom = { type: 'novel_travel', locationId: inn.roomId } as const;

function atStop(minute = 52) {
  const state = createInitialState();
  state.locationId = inn.locationId;
  state.player.balance = 50_000;
  state.clock = { day: 2, hour: 3, minute }; // Local 02:52 + walk + reception = 03:00.
  return state;
}
const desk = (minute = 52) => reduceState(atStop(minute), { type: 'enter_interior', roomId: inn.lobbyId });
const guest = () => reduceState(reduceState(desk(), checkIn), toRoom);

describe('旅馆房卡与账单', () => {
  it('只有在对应的前台才能付费，不能用剧情、地图或室内入口跳过前台', () => {
    const stop = atStop(), lobby = desk();
    expect(() => reduceState(stop, checkIn)).toThrow();
    expect(() => reduceState(stop, { type: 'enter_interior', roomId: HOTELS[0].lobbyId })).toThrow();
    expect(() => applyStoryActions(lobby, [{ type: 'rest', kind: 'sleep', minutes: 480 }])).toThrow();
    for (const locationId of [inn.roomId, inn.bathroomId]) {
      expect(getNovelTravelQuote(lobby, locationId).blockedReason).toBeTruthy();
      expect(() => reduceState(stop, { type: 'enter_interior', roomId: locationId })).toThrow();
      expect(() => applyStoryActions(lobby, [{ type: 'travel', locationId }])).toThrow();
      for (const mode of ['walk', 'bike', 'tram'] as const)
        expect(() => reduceState(lobby, { type: 'novel_travel', locationId, mode })).toThrow();
    }
    const before = JSON.stringify(lobby);
    expect(() => applyStoryActions(lobby, [book, { type: 'travel', locationId: HOTELS[0].roomId }])).toThrow();
    expect(JSON.stringify(lobby)).toBe(before);
  });

  it('老存档也只扣一次款，收据随手机保存，另一位住客有独立房号', () => {
    const lobby = desk(), quoted = hotelStayQuote(lobby, inn);
    const paid = parseState(JSON.parse(JSON.stringify(reduceState(lobby, checkIn))));
    expect(paid.player.balance).toBe(50_000 - inn.price);
    expect(paid.protagonists!.accounts.ledger.filter(row => row.actor === 'soyo')).toMatchObject([
      { deltaCents: -inn.price * 100, note: expect.stringContaining(inn.name) },
    ]);
    const notices = paid.protagonists!.devices.soyo.notifications.filter(n => n.id.startsWith('hotel:'));
    expect(notices).toHaveLength(1);
    expect(notices[0]).toMatchObject({ at: quoted.checkedInAt, read: false });
    for (const text of [inn.name, '¥' + inn.price, quoted.roomNumber, quoted.checkoutLabel])
      expect(notices[0].text).toContain(text);
    expect(() => reduceState(paid, checkIn)).toThrow(/已入住/);
    expect(() => applyStoryActions(paid, [book])).toThrow(/已入住/);

    const room = reduceState(paid, toRoom);
    Object.assign(personState(room, 'sakiko'), { locationId: inn.lobbyId, scene: null, interior: lobby.interior });
    const other = reduceState(room, { type: 'switch_protagonist', target: 'sakiko' });
    expect(activeHotelStay(other)).toBeNull();
    expect(other.protagonists!.devices.sakiko.notifications.some(n => n.id.startsWith('hotel:'))).toBe(false);
    expect(() => reduceState(other, toRoom)).toThrow();
    const both = applyStoryActions(other, [book, { type: 'travel', locationId: inn.roomId }]);
    expect(activeHotelStay(both)?.roomNumber).toBe('102');
    expect(both.lodging?.soyo?.roomNumber).toBe('101');
    expect(protagonistNearby(both, 'soyo')).toBe(false);
    expect(phoneAccess(both, 'soyo').read).toBe(false);
    expect(worldScenePeople(both).some(p => p.protagonistId === 'soyo')).toBe(false);
  });

  it('恰好够睡十五分钟时可休息到退房，超过时限自动回到大堂', () => {
    const room = guest(), stay = activeHotelStay(room)!;
    expect(stay.expiresAt - gameMinute(room)).toBe(480);
    expect(() => applyStoryActions(room, [{ type: 'rest', kind: 'sleep', minutes: 481 }])).toThrow(/退房/);
    const late = applyStoryActions(room, [{ type: 'rest', kind: 'wait', minutes: 465 }]);
    const bed = reduceState(late, { type: 'novel_approach', interactionId: 'dorm-rest' });
    const awake = reduceState(bed, { type: 'interior_rest', optionId: 'dorm-rest-short' });
    expect(gameMinute(awake)).toBe(stay.expiresAt);
    expect(awake.locationId).toBe(inn.lobbyId);
    expect(awake.lodging?.soyo).toBeUndefined();
    expect(() => reduceState(awake, toRoom)).toThrow();
    const expired = applyStoryActions(room, [{ type: 'rest', kind: 'wait', minutes: 481 }]);
    expect(expired.interior?.roomId).toBe(inn.lobbyId);
    expect(expired.player.balance).toBe(room.player.balance);
    expect(reduceState(expired, { type: 'leave_interior' }).locationId).toBe(inn.locationId);
  });

  it('以发卡时刻计算退房；已付房价和时限独立于新报价', () => {
    const lobby = desk(53), quote = hotelStayQuote(lobby, inn);
    expect(quote.expiresAt - quote.checkedInAt).toBe(31 * 60 + 59);
    const stay = activeHotelStay(reduceState(lobby, checkIn))!;
    expect(stay.expiresAt).toBe(quote.expiresAt);
    const historic = { ...stay, price: stay.price - 600, expiresAt: stay.expiresAt - 60 };
    expect(parseLodging({ soyo: historic })).toEqual({ soyo: historic });
    expect(() => parseLodging({ soyo: { ...stay, expiresAt: stay.checkedInAt + 60 } })).toThrow();
    expect(() => parseLodging({ sakiko: stay })).toThrow();
  });

  it.each(['2026-03-29', '2026-10-25'])('伦敦换钟日 %s 仍在当地 11:00 退房', iso => {
    const clock = { day: gameDayFromISO(iso), hour: 2, minute: 55 };
    const stay = hotelStayQuote({ clock }, HOTELS[0]);
    const at = stay.expiresAt;
    const local = travelLocalClock(HOTELS[0].roomId, {
      day: Math.floor(at / 1440) + 1, hour: Math.floor(at % 1440 / 60), minute: at % 60,
    });
    expect(local).toEqual({ day: clock.day, hour: 11, minute: 0 });
    expect(at - stay.checkedInAt).toBeGreaterThanOrEqual(480);
  });

  it('收件箱已满时不扣费也不发卡', () => {
    const lobby = reduceState(guest(), { type: 'novel_travel', locationId: inn.lobbyId });
    const out = reduceState(lobby, { type: 'location_service', serviceId: inn.id + '-check-out' });
    out.protagonists!.devices.soyo.notifications = Array.from({ length: 200 }, (_, i) =>
      ({ id: 'notice-' + i, text: '未读通知', at: i, read: false }));
    expect(getLocationServiceQuote(out, checkIn.serviceId).blockedReason).toMatch(/未读通知/);
    expect(() => reduceState(out, checkIn)).toThrow(/未读通知/);
    expect(out.player.balance).toBe(lobby.player.balance);
    expect(activeHotelStay(out)).toBeNull();
  });
});
