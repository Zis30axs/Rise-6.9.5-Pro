import { createApp, nextTick } from 'vue';
import { expect, it, vi } from 'vitest';
import { createInitialState, getNovelTravelQuote, reduceState, parseState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { gameMinute } from '../src/runtime/game-calendar';
import { mapTransfer, submitMapTransfer } from '../src/frontend/map-transfer';
import { mapTrip } from '../src/frontend/map-travel';
import FlatMap from '../src/frontend/flat-map/FlatMap.vue';
import type { ShellActions, ShellModel, WorldAction } from '../src/frontend/types';

const move = (locationId: string) => ({ type: 'novel_travel' as const, locationId });
function fixture() {
  const start = createInitialState();
  start.clock = { day: 1, hour: 9, minute: 0 };
  start.player.balance = 350000;
  const state = reduceState(enableProtagonists(start), { type: 'choose_academics', majorId: 'music' });
  const model = { state, busy: false, notice: '' } as ShellModel;
  const interact = vi.fn(async (action: WorldAction) => {
    model.state = parseState(reduceState(model.state, action));
    return true;
  });
  return { model, interact, actions: { interact } as unknown as ShellActions };
}

it.each([
  ['takao-summit', 'takao-mountain'], ['takao-teahouse', 'takao-mountain'],
  ['asukayama', 'asukayama-park'], ['tsukinomori-gate', 'city-park'], ['haneda-airport', 'bus-stop'],
])('quotes and takes real legs to %s via %s, with a legal return', async (target, entrance) => {
  const { model, actions, interact } = fixture();
  const start = model.state;
  const snapshot = JSON.stringify(start);
  expect(getNovelTravelQuote(start, target).blockedReason).toBeTruthy();
  const plan = mapTransfer(model, target);
  expect(plan).toMatchObject({ ids: [entrance, target], blocked: '' });
  expect(JSON.stringify(start)).toBe(snapshot);
  expect(interact).not.toHaveBeenCalled();
  const direct = reduceState(reduceState(start, move(entrance)), move(target));
  expect(plan?.minutes).toBe(gameMinute(direct) - gameMinute(start));
  expect(plan?.fare).toBe(start.player.balance - direct.player.balance);
  expect(plan?.energy).toBeCloseTo(start.player.energy - direct.player.energy, 2);
  expect(await submitMapTransfer(model, actions, target)).toBe(true);
  expect(interact.mock.calls).toEqual([[move(entrance)], [move(target)]]);
  expect(model.state.locationId).toBe(target);
  expect(model.state.player).toEqual(direct.player);
  expect(model.state.clock).toEqual(direct.clock);
  expect(mapTransfer(model, start.locationId)).toMatchObject({ ids: [entrance, start.locationId], blocked: '' });
});

it('uses actual scheduled services, excludes exhibitions and leaves a direct ride alone', async () => {
  const { model, actions } = fixture();
  expect(mapTransfer(model, 'googleplex')).toBeUndefined();
  expect(mapTransfer(model, 'bus-stop')).toBeUndefined();
  expect(mapTransfer(model, 'hotel-sfo-room')).toBeUndefined();
  expect(mapTransfer(model, 'california-redding')).toMatchObject({
    ids: ['bus-stop', 'haneda-airport', 'sfo-airport', 'california-sacramento', 'california-redding'],
    blocked: '',
  });
  expect(await submitMapTransfer(model, actions, 'california-redding')).toBe(true);
  expect(model.state.locationId).toBe('california-redding');
  expect(mapTransfer(model, 'sfo-airport')).toMatchObject({ ids: ['california-sacramento', 'sfo-airport'] });
});

it('preflights later costs before the first leg and stops on cancellation', async () => {
  const { model, actions, interact } = fixture();
  const poor = { ...model, state: createInitialState() };
  poor.state.player.balance = 1300;
  expect(mapTransfer(poor, 'sfo-airport')?.blocked).toContain('余额不足');
  expect(await submitMapTransfer(poor, actions, 'sfo-airport')).toBe(false);
  expect(interact).not.toHaveBeenCalled();
  interact.mockResolvedValueOnce(false);
  expect(await submitMapTransfer(model, actions, 'takao-summit')).toBe(false);
  expect(interact.mock.calls).toEqual([[move('takao-mountain')]]);
});

it('links two exclusive paths, and displays an existing two-bus transfer without submitting twice', async () => {
  const { model } = fixture();
  model.state = reduceState(model.state, move('takao-mountain'));
  expect(mapTrip(model, 'highland').via).toEqual(['高田校园接驳站']);
  expect(mapTransfer(model, 'highland')).toBeUndefined();
  model.state = reduceState(model.state, move('takao-summit'));
  expect(mapTransfer(model, 'asukayama')).toMatchObject({
    ids: ['takao-mountain', 'asukayama-park', 'asukayama'], blocked: '',
  });
});

it('offers one transfer button on the destination card and submits only once on a double click', async () => {
  const { model, actions, interact } = fixture();
  const target = document.createElement('div');
  const app = createApp(FlatMap, { model, actions, tokyoOnly: true });
  try {
    app.mount(target);
    await nextTick();
    const input = target.querySelector<HTMLInputElement>('.fm-tools input')!;
    input.value = 'takao-summit';
    input.dispatchEvent(new Event('input'));
    await nextTick();
    target.querySelector<HTMLButtonElement>('[data-place="takao-summit"]')!.click();
    await nextTick();
    const go = target.querySelector<HTMLButtonElement>('[data-quick-transfer]')!;
    expect(go.textContent).toContain('快捷转程');
    expect(go.disabled).toBe(false);
    expect(target.querySelector('[data-transfer-via]')?.textContent).toContain('高尾山');
    expect(target.querySelector('[data-transfer-quote]')?.textContent).toContain('全程约');
    go.click(); go.click();
    await vi.waitFor(() => expect(model.state.locationId).toBe('takao-summit'));
    expect(interact.mock.calls).toEqual([[move('takao-mountain')], [move('takao-summit')]]);
  } finally { app.unmount(); }
});
