import { createApp, nextTick, reactive } from 'vue';
import { expect, it, vi } from 'vitest';
import FlatMap from '../src/frontend/flat-map/FlatMap.vue';
import { positionOf } from '../src/frontend/flat-map/maps';
import { submitMapTrip } from '../src/frontend/map-travel';
import type { GeneratedStory, ShellActions, ShellModel, WorldState } from '../src/frontend/types';
import { getLocationStatus } from '../src/runtime/location-services';
import { marketStreet } from '../src/runtime/market-street';
import { commitStoryTurn, createInitialState, getNovelBikeQuote, getNovelTravelQuote,
  getNovelTramQuote, getNovelWalkQuote, parseState, reduceState } from '../src/runtime/model';
import { BICYCLE_ITEM_ID } from '../src/runtime/online-shop';

const id = marketStreet.id;
const model = (state: WorldState) => ({ state, busy: false, notice: '' } as ShellModel);
function at(hour: number, minute = 0) {
  const state = createInitialState();
  state.locationId = 'bus-stop';
  state.clock = { day: 1, hour, minute };
  return state;
}

it('uses its own opening boundaries without blocking ordinary streets or forcing people to leave', () => {
  expect(positionOf(id)?.pin).toMatchObject({ name: '小吃街', kind: 'place' });
  for (const [hour, minute, isOpen] of [[15, 59, false], [16, 0, true], [22, 59, true], [23, 0, false]] as const)
    expect(getLocationStatus(id, at(hour, minute).clock)?.isOpen).toBe(isOpen);
  expect(getLocationStatus('commercial', at(2).clock)?.isOpen).toBe(false);
  expect(getNovelTravelQuote(at(2), 'commercial').blockedReason).toBeNull();
  const arrived = reduceState(at(17), { type: 'novel_travel', locationId: id });
  expect(parseState(arrived).locationId).toBe(id);
  let afterClosing = arrived;
  for (let hour=0; hour<7; hour++) afterClosing = reduceState(afterClosing, { type: 'wait', minutes: 60 });
  expect(afterClosing.locationId).toBe(id);
  expect(getNovelTravelQuote(afterClosing, id).alreadyThere).toBe(true);
  expect(reduceState(afterClosing, { type: 'novel_travel', locationId: 'bus-stop' }).locationId).toBe('bus-stop');
});

it('uses the chosen mode arrival time and leaves a rejected trip completely unspent', () => {
  const equipped = (state: WorldState) => {
    state.inventory.push({ itemId: BICYCLE_ITEM_ID, quantity: 1 });
    return reduceState(state, { type: 'equip_item', itemId: BICYCLE_ITEM_ID, slot: 'permanent-2' });
  };
  const modes = [[undefined, getNovelTravelQuote], ['walk', getNovelWalkQuote],
    ['bike', getNovelBikeQuote], ['tram', getNovelTramQuote]] as const;
  for (const [mode, quote] of modes) {
    const inTime = equipped(at(17)), tooLate = equipped(at(22, 59));
    const saved = JSON.stringify(tooLate);
    const action = { type: 'novel_travel', locationId: id, ...(mode ? { mode } : {}) } as const;
    const preview = quote(inTime, id);
    expect(preview.blockedReason, mode).toBeNull();
    const end = reduceState(inTime, action);
    expect(end.locationId, mode).toBe(id);
    expect(end.clock.hour * 60 + end.clock.minute - 17 * 60, mode).toBe(preview.minutes);
    expect(quote(tooLate, id).blockedReason, mode).toContain('小吃街不开放');
    expect(() => reduceState(tooLate, action), mode).toThrow('小吃街不开放');
    expect(JSON.stringify(tooLate), mode).toBe(saved);
  }
  const opensEnRoute = at(15, 59);
  expect(getNovelTravelQuote(opensEnRoute, id).blockedReason).toBeNull();
});

it('does not submit closed map routes or save a rejected narrative turn', async () => {
  const start = at(2), snapshot = JSON.stringify(start), interact = vi.fn(async () => true);
  expect(await submitMapTrip(model(start), { interact } as unknown as ShellActions, id)).toBe(false);
  expect(interact).not.toHaveBeenCalled();
  const input = '去小吃街。';
  const reply: GeneratedStory = { text: '你到了小吃街。', phoneMessages: [], worldActions: [
    { type: 'rest', kind: 'wait', minutes: 10 }, { type: 'travel', locationId: id },
  ] };
  expect(() => commitStoryTurn(start, input, reply, { userId: 'market-user', assistantId: 'market-reply' })).toThrow('小吃街不开放');
  expect(JSON.stringify(start)).toBe(snapshot);
});

it('updates the open highlight from the clock without adding hours to the map card', async () => {
  const m = reactive(model(at(2))), el = document.createElement('div');
  const app = createApp(FlatMap, { model: m, actions: {} as ShellActions, tokyoOnly: true });
  app.mount(el);
  try {
    const input = el.querySelector<HTMLInputElement>('.fm-tools input')!;
    input.value = '小吃街'; input.dispatchEvent(new Event('input')); await nextTick();
    el.querySelector<HTMLButtonElement>(`[data-place="${id}"]`)!.click();
    await nextTick();
    expect(el.querySelector('.fm-detail h3')?.textContent).toBe('小吃街');
    expect(el.querySelector('.fm-mark[data-timed-highlight]')).toBeNull();
    expect(el.querySelector<HTMLButtonElement>('.fm-detail .fm-go')?.disabled).toBe(true);
    m.state.clock = at(17).clock;
    await nextTick();
    expect(el.querySelector(`.fm-mark[data-pin="${id}"][data-timed-highlight="true"]`)).toBeTruthy();
    expect(el.querySelector('.fm-detail [data-place-hours]')).toBeNull();
    expect(el.querySelector<HTMLButtonElement>('.fm-detail .fm-go')?.disabled).toBe(false);
    m.state.clock = at(23).clock;
    await nextTick();
    expect(el.querySelector('.fm-mark[data-timed-highlight]')).toBeNull();
  } finally { app.unmount(); }
});
