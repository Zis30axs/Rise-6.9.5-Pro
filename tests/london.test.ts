import { describe, expect, it } from 'vitest';
import { travelLocalClock } from '../src/runtime/california';
import { isSameCity } from '../src/runtime/city';
import { gameDayFromISO } from '../src/runtime/game-calendar';
import { getLocationServiceQuote, getLocationStatus } from '../src/runtime/location-services';
import { londonLocalClock, londonPlaces, londonServices, londonVenueHours } from '../src/runtime/london';
import { applyStoryActions, createInitialState, getNovelTravelQuote, parseState, reduceState } from '../src/runtime/model';
import { validateStoryActions } from '../src/runtime/story-actions';

describe('London via Heathrow and Paddington', () => {
  it('makes a return trip, including a late arrival and a morning visit to the music shops', () => {
    let state = createInitialState();
    state.locationId = 'haneda-airport';
    state.player.balance = 300_000;
    state.clock = { day: 1, hour: 18, minute: 45 };
    const travel = (locationId: string) => {
      expect(validateStoryActions([{ type: 'travel', locationId }], state)).toHaveLength(1);
      state = parseState(reduceState(state, { type: 'novel_travel', locationId }));
      expect(state.locationId).toBe(locationId);
    };
    const visit = (serviceId: string) => {
      expect(validateStoryActions([{ type: 'service', serviceId }], state)).toHaveLength(1);
      const quote = getLocationServiceQuote(state, serviceId);
      expect(quote.blockedReason).toBeNull();
      state = parseState(reduceState(state, { type: 'location_service', serviceId }));
      expect(state.player).toEqual(quote.playerAfter);
      expect(state.journal.at(-1)?.text).toContain(quote.service!.label);
    };
    travel('london-heathrow');
    expect(travelLocalClock(state.locationId, state.clock)).toEqual({ day: 2, hour: 1, minute: 40 });
    expect(getNovelTravelQuote(state, 'london-denmark-street').blockedReason).toBeTruthy();
    travel('hotel-heathrow-lobby');
    visit('hotel-heathrow-check-in');
    travel('hotel-heathrow-room');
    state = applyStoryActions(state, [{ type: 'rest', kind: 'sleep', minutes: 480 }]);
    travel('hotel-heathrow-lobby');
    visit('hotel-heathrow-check-out');
    travel('london-heathrow');
    travel('london-paddington');
    visit('london-paddington-pasty');
    travel('london-denmark-street');
    expect(getLocationServiceQuote(state, 'london-covent-strings').blockedReason).toMatch(/当前地点/);
    const inventory = state.inventory;
    visit('london-denmark-bass');
    visit('london-denmark-delay');
    expect(state.inventory).toEqual(inventory);
    expect(getNovelTravelQuote(state, 'london-covent-garden')).toMatchObject({ fare: 0, minutes: 7 });
    travel('london-covent-garden');
    visit('london-covent-strings');
    visit('london-covent-cream-tea');
    travel('london-denmark-street');
    travel('london-paddington');
    travel('london-heathrow');
    travel('haneda-airport');
    expect(state.player.balance).toBe(300_000 - 2 * (88_000 + 4800 + 560) - 16_800 - 1150 - 1950);
    // 3 + 5 + 480 + 2 + 3 minutes, replacing the former 510-minute shortcut.
    expect(state.clock).toEqual({ day: 3, hour: 11, minute: 50 });
  });

  it('checks full local activity windows and funds without blocking departures after closing', () => {
    const state = createInitialState();
    state.locationId = 'london-denmark-street';
    state.clock = { day: 2, hour: 1, minute: 40 }; // Previous day 17:40 BST.
    expect(getLocationServiceQuote(state, 'london-denmark-bass').blockedReason).toMatch(/打烊/);
    expect(getLocationServiceQuote(state, 'london-denmark-delay').blockedReason).toBeNull();
    state.clock.hour = 2;
    expect(getLocationStatus(state.locationId, state.clock)?.isOpen).toBe(false);
    expect(getNovelTravelQuote(state, 'london-paddington').blockedReason).toBeNull();
    state.locationId = 'london-heathrow';
    state.player.balance = 0;
    const before = JSON.stringify(state);
    expect(() => reduceState(state, { type: 'location_service', serviceId: 'london-heathrow-hotel' })).toThrow();
    const desk = reduceState(state, { type: 'enter_interior', roomId: 'hotel-heathrow-lobby' });
    expect(() => reduceState(desk, { type: 'location_service', serviceId: 'hotel-heathrow-check-in' })).toThrow(/余额不足/);
    expect(JSON.stringify(state)).toBe(before);
    expect(getLocationServiceQuote(state, 'london-heathrow-rest').blockedReason).toBeNull();
    expect(() => validateStoryActions([{ type: 'travel', locationId: 'london-anon-school' }], state)).toThrow();
  });

  it('keeps London separate from Tokyo and observes both UK clock changes', () => {
    expect(isSameCity('london-heathrow', 'london-covent-garden')).toBe(true);
    expect(isSameCity('london-heathrow', 'haneda-airport')).toBe(false);
    const spring = gameDayFromISO('2026-03-29'), autumn = gameDayFromISO('2026-10-25');
    expect(londonLocalClock({ day: spring, hour: 9, minute: 59 })).toEqual({ day: spring, hour: 0, minute: 59 });
    expect(londonLocalClock({ day: spring, hour: 10, minute: 0 }).hour).toBe(2);
    expect(londonLocalClock({ day: autumn, hour: 9, minute: 59 }).hour).toBe(1);
    expect(londonLocalClock({ day: autumn, hour: 10, minute: 0 })).toEqual({ day: autumn, hour: 1, minute: 0 });
    expect(londonLocalClock({ day: autumn, hour: 7, minute: 0 })).toEqual({ day: autumn - 1, hour: 23, minute: 0 });
  });

  it('keeps the destination cards and receipts in-world', () => {
    expect(JSON.stringify([londonPlaces, londonVenueHours, londonServices]))
      .not.toMatch(/LLM|world_actions|MVU|占位|当前版本|仅供浏览|不调用模型|[\u3040-\u30ff]/i);
  });
});
