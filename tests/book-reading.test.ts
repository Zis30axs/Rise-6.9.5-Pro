import { describe, expect, it } from 'vitest';
import { AFTER_RAIN_DURATION, AFTER_RAIN_SPIRIT_ID, MYGO_RAIN_BOOK_ID, bookReadingProgress, rainReadingWalkDiscount } from '../src/runtime/book-reading';
import { applyStoryActions, createInitialState, getNovelTravelQuote, parseState, reduceState } from '../src/runtime/model';
import { gameMinute, personState } from '../src/runtime/protagonist-world';
import type { WorldState } from '../src/frontend/types';

const id = 'book-night-train';
const bookshop = (): WorldState => ({ ...createInitialState(), locationId: 'bookshop' });
const buy = (state: WorldState, itemId = id) => reduceState(state, { type: 'buy_item', itemId, quantity: 1 });
const equip = (state: WorldState, itemId = id) => reduceState(state, { type: 'equip_item', itemId, slot: 'permanent-1' });
const wait = (state: WorldState, minutes: number) => reduceState(state, { type: 'wait', minutes });
const notices = (state: WorldState, owner = 'soyo' as const) => state.protagonists!.devices[owner].notifications.filter(row => row.id.startsWith('book-reading:'));

describe('equipped books', () => {
  it('uses the ordinary store transaction and refuses off-site, closed, and consumable paths', () => {
    expect(() => buy(createInitialState())).toThrow();
    expect(() => buy({ ...bookshop(), clock: { day: 1, hour: 22, minute: 0 } })).toThrow(/打烊/);
    const purchased = buy(bookshop());
    expect(purchased.player.balance).toBe(bookshop().player.balance - 580);
    expect(purchased.inventory.find(row => row.itemId === id)).toEqual({ itemId: id, quantity: 1 });
    expect(() => reduceState(purchased, { type: 'use_item', itemId: id })).toThrow(/装备/);
    expect(bookReadingProgress(wait(purchased, 120), id)?.hours).toBe(0);
  });

  it('settles mixed actions in order and resumes fractional hours across saves and unequips', () => {
    const purchased = buy(bookshop());
    let state = applyStoryActions(purchased, [
      { type: 'rest', kind: 'wait', minutes: 30 }, { type: 'equip', itemId: id }, { type: 'rest', kind: 'wait', minutes: 59 },
      { type: 'unequip', itemId: id }, { type: 'rest', kind: 'wait', minutes: 30 },
    ]);
    expect(state.bookReading?.[id]?.minutes).toBe(59);
    expect(bookReadingProgress(state, id)?.hours).toBe(0);
    state = parseState(JSON.parse(JSON.stringify(state)));
    state = wait(equip(state), 1);
    expect(bookReadingProgress(state, id)?.hours).toBe(1);
    expect(notices(state)).toHaveLength(0);
  });

  it('keeps independent reading clocks and notifies only the owner, once', () => {
    const start = equip(buy(bookshop()));
    const completionAt = gameMinute(start) + 180;
    let state = wait(start, 60);
    state = reduceState(state, { type: 'switch_protagonist', target: 'sakiko' });
    expect(state.bookReading?.[id]).toBeUndefined();
    state = wait(state, 120);
    expect(personState(state, 'soyo').bookReading?.[id]?.completedAt).toBe(completionAt);
    expect(notices(state)).toMatchObject([{ at: completionAt, read: false }]);
    expect(state.protagonists!.devices.sakiko.notifications.some(row => row.id.startsWith('book-reading:'))).toBe(false);
    state = wait(reduceState(state, { type: 'switch_protagonist', target: 'soyo' }), 120);
    expect(bookReadingProgress(state, id)?.complete).toBe(true);
    expect(notices(state)).toHaveLength(1);
  });

  it('grants the manga reward once and expires the owner’s rain discount after three game days', () => {
    const initial = bookshop();
    initial.player.energy = 10;
    const purchased = buy(initial, MYGO_RAIN_BOOK_ID);
    const equipped = equip(purchased, MYGO_RAIN_BOOK_ID);
    const complete = wait(wait(equipped, 120), 120);
    const baseline = wait(wait(purchased, 120), 120);
    expect(complete.player.energy).toBe(baseline.player.energy + 20);
    const at = gameMinute(complete);
    expect(complete.protagonists!.strategy!.people.soyo.spirits).toContainEqual({
      id: AFTER_RAIN_SPIRIT_ID, grantedAt: at, expiresAt: at + AFTER_RAIN_DURATION,
    });
    expect(notices(complete)).toHaveLength(1);
    expect(rainReadingWalkDiscount(complete, at, 'rain')).toBe(true);
    expect(rainReadingWalkDiscount(complete, at, 'sunny')).toBe(false);
    expect(rainReadingWalkDiscount(complete, at + AFTER_RAIN_DURATION, 'rain')).toBe(false);
    const wet = { ...complete, weather: { id: 'rain' as const, day: complete.clock.day } };
    const walk = getNovelTravelQuote(wet, 'junction');
    const ordinaryWalk = getNovelTravelQuote({ ...wet, bookReading: {} }, 'junction');
    expect(walk.blockedReason).toBeNull();
    expect(walk.rides).toHaveLength(0);
    expect(walk.rainReadingDiscount).toBe(true);
    expect(walk.calculatedEnergyCost).toBeCloseTo(ordinaryWalk.calculatedEnergyCost * .8, 1);
    expect(notices(wait(complete, 60))).toHaveLength(1);
  });
});
