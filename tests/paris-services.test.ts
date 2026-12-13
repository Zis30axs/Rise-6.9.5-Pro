import { describe, expect, it } from 'vitest';
import { gameDayFromISO } from '../src/runtime/game-calendar';
import { getLocationServiceQuote, getLocationServices, getLocationStatus } from '../src/runtime/location-services';
import { applyStoryActions, createInitialState, getNovelTravelQuote, parseState, reduceState } from '../src/runtime/model';
import { validateStoryActions } from '../src/runtime/story-actions';

function at(locationId: string) {
  const state = createInitialState();
  state.locationId = locationId;
  state.clock = { day: 1, hour: 17, minute: 20 }; // Thursday, 10:20 in Paris.
  state.player = { ...state.player, energy: 55, morale: 50, stress: 40, satiety: 35, foodEnergy: 700 };
  return state;
}

describe('巴黎街区的地点活动', () => {
  it.each([
    ['paris-notre-dame', 'paris-notre-dame-roses', 'paris-notre-dame-baguette'],
    ['paris-louvre', 'paris-louvre-marly', 'paris-louvre-denon'],
    ['paris-alexandre', 'paris-alexandre-nymphs', 'paris-alexandre-river'],
    ['paris-eiffel', 'paris-eiffel-stairs', 'paris-eiffel-lift'],
  ])('%s 的两种选择走同一份报价、正文与按钮结算', (locationId, first, second) => {
    const state = at(locationId);
    expect(getLocationServices(state).map(service => service.id)).toEqual(expect.arrayContaining([first, second]));
    for (const serviceId of [first, second]) {
      const quote = getLocationServiceQuote(state, serviceId);
      expect(quote.blockedReason).toBeNull();
      const actions = validateStoryActions([{ type: 'service', serviceId }], state);
      const story = applyStoryActions(state, actions);
      const paid = parseState(reduceState(state, { type: 'location_service', serviceId }));
      expect(paid.locationId).toBe(locationId);
      expect(paid.player).toEqual(quote.playerAfter);
      expect(paid.player.balance).toBe(state.player.balance - quote.price);
      expect(paid.clock.hour * 60 + paid.clock.minute).toBe(17 * 60 + 20 + quote.minutes);
      expect(story.player).toEqual(paid.player);
      expect(story.clock).toEqual(paid.clock);
      expect(paid.journal.at(-1)?.text).toContain(quote.service!.completionDescription ?? quote.service!.description);
      expect(getLocationServiceQuote(at('cdg-airport'), serviceId).blockedReason).toBeTruthy();
    }
  });

  it('东京已到周三，巴黎仍是周二：展厅闭馆，河岸路线照常通行', () => {
    const state = at('paris-louvre');
    state.clock = { day: gameDayFromISO('2025-09-03'), hour: 0, minute: 15 };
    expect(getLocationStatus(state.locationId, state.clock)).toMatchObject({ isOpen: false, minutesUntilOpen: 945 });
    expect(() => reduceState(state, { type: 'location_service', serviceId: 'paris-louvre-marly' })).toThrow();
    expect(getNovelTravelQuote(state, 'paris-alexandre').blockedReason).toBeNull();
    expect(getNovelTravelQuote(state, 'paris-notre-dame').blockedReason).toBeNull();
  });

  it('16:45 闭馆前只够走马利庭院一线', () => {
    const state = at('paris-louvre');
    state.clock = { day: 1, hour: 23, minute: 45 };
    expect(getLocationServiceQuote(state, 'paris-louvre-marly').blockedReason).toBeNull();
    expect(getLocationServiceQuote(state, 'paris-louvre-denon').blockedReason).toBeTruthy();
  });

  it('登塔时可用较高票价节省体力，精力和余额各自校验', () => {
    const state = at('paris-eiffel');
    state.player.energy = 10;
    expect(getLocationServiceQuote(state, 'paris-eiffel-stairs').blockedReason).toMatch(/精力不足/);
    expect(getLocationServiceQuote(state, 'paris-eiffel-lift').blockedReason).toBeNull();
    state.player.energy = 50;
    state.player.balance = 1400;
    expect(getLocationServiceQuote(state, 'paris-eiffel-stairs').blockedReason).toBeNull();
    expect(getLocationServiceQuote(state, 'paris-eiffel-lift').blockedReason).toMatch(/余额不足/);
  });
});
