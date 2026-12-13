import { describe, expect, it } from 'vitest';
import { travelLocalClock } from '../src/runtime/california';
import { getLocationServiceQuote, getLocationServices, getLocationStatus } from '../src/runtime/location-services';
import { createInitialState, getNovelTravelQuote, parseState, reduceState } from '../src/runtime/model';
import { moscowPlaces } from '../src/runtime/moscow';
import { validateStoryActions } from '../src/runtime/story-actions';

function at(locationId: string, hour = 17, minute = 0) {
  const state = createInitialState();
  state.locationId = locationId;
  state.clock = { day: 2, hour, minute };
  return parseState(state);
}

describe('Moscow public stops', () => {
  it.each(moscowPlaces)('$name: offers local activities through the story and service ledger', ({ id }) => {
    const start = at(id);
    const options = getLocationServices(start);
    expect(options.length).toBeGreaterThan(0);
    for (const service of options) {
      const serviceId = service.id;
      expect(validateStoryActions([{ type: 'service', serviceId }], start)).toHaveLength(1);
      const quote = getLocationServiceQuote(start, serviceId);
      expect(quote.blockedReason).toBeNull();
      const after = parseState(reduceState(start, { type: 'location_service', serviceId }));
      expect(after).toMatchObject({ locationId: id, scene: null, interior: null, player: quote.playerAfter });
      expect(after.clock).toEqual({ day: 2, hour: 17, minute: service.minutes });
      expect(after.journal.at(-1)?.text).toContain(service.label);
      expect(after.journal.at(-1)?.text).not.toMatch(/LLM|world_actions|占位|测试|接口/);
    }
  });

  it('closes only the station canteen on Moscow time and allows the last full meal', () => {
    const stop = 'moscow-belorussky', serviceId = 'moscow-pelmeni';
    const last = at(stop, 4, 45);
    expect(travelLocalClock(stop, last.clock)).toEqual({ day: 1, hour: 22, minute: 45 });
    const fed = reduceState(last, { type: 'location_service', serviceId });
    expect(fed.player.balance).toBe(last.player.balance - 580);
    expect(getLocationStatus(stop, fed.clock)).toMatchObject({ isOpen: false, minutesUntilOpen: 420 });
    expect(getLocationServiceQuote(at(stop, 4, 46), serviceId).blockedReason).toBeTruthy();
    expect(getLocationServiceQuote(at(stop, 12), serviceId).blockedReason).toBeNull();
    expect(getNovelTravelQuote(fed, 'moscow-svo')).toMatchObject({ blockedReason: null, fare: 1250 });
    expect(getNovelTravelQuote(at('moscow-svo', 5), stop).blockedReason).toBeNull();
    const short = at(stop);
    short.player.balance = 579;
    expect(() => reduceState(short, { type: 'location_service', serviceId })).toThrow(/余额不足/);
  });

  it('keeps the museum sketch outside, the bells on the square and the Kremlin a sight', () => {
    const outside = at('moscow-historical-museum');
    expect(getLocationStatus(outside.locationId, outside.clock)?.label).toContain('门前');
    const listen = { type: 'location_service', serviceId: 'moscow-spasskaya-chimes' } as const;
    expect(() => reduceState(outside, listen)).toThrow(/当前地点/);
    const square = reduceState(outside, { type: 'novel_travel', locationId: 'moscow-red-square' });
    expect(reduceState(square, listen).locationId).toBe('moscow-red-square');
    expect(() => validateStoryActions([{ type: 'travel', locationId: 'moscow-kremlin' }], square)).toThrow();
    expect(getNovelTravelQuote(square, 'moscow-svo').blockedReason).toBeTruthy();
  });
});
