import { createApp, nextTick } from 'vue';
import { afterEach, expect, it, vi } from 'vitest';
import { mountShell } from '../src/frontend/lifecycle';
import TransitArrival from '../src/frontend/TransitArrival.vue';
import { illustratedJourney } from '../src/frontend/travel-art/route';
import { ARRIVAL_HOLD_MS, travelShots } from '../src/frontend/travel-art/shots';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import type { Bridge } from '../src/frontend/types';

vi.mock('../src/frontend/App.vue', () => import('../src/frontend/InteractionOverlay.vue'));

const walk = { type: 'novel_travel', locationId: 'commercial', mode: 'walk' } as const;
const start = () => reduceState(createInitialState(), { type: 'novel_travel', locationId: 'bus-stop' });
const disposers: (() => void)[] = [];
afterEach(() => {
  disposers.splice(0).forEach(dispose => dispose());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function setup(reduced = false) {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
}
function live(event = false) {
  setup();
  const initial = start();
  const save = vi.fn<Bridge['save']>();
  const bridge: Bridge = {
    kind: 'demo', label: '出行', session: () => 'trip', load: () => parseState(initial), save,
    onSessionChange: () => () => {}, generate: vi.fn(), cancel() {}, dispose() {},
  };
  const { model, actions, dispose } = mountShell(window, window, bridge, () => {});
  disposers.push(dispose);
  vi.spyOn(Math, 'random').mockReturnValue(event ? .01 : .99);
  const root = document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  const click = (selector: string) => root.querySelector<HTMLButtonElement>(selector)!.click();
  return { initial, actions, model, save, root, click };
}

it('runs the entire story reel without resetting on speed changes, holds the last frame and finishes once', async () => {
  setup();
  const before = start();
  const journey = illustratedJourney('soyo', before, reduceState(before, walk), walk)!;
  const target = document.createElement('div'), finished = vi.fn();
  const app = createApp(TransitArrival, { journey, onFinished: finished });
  app.mount(target);
  disposers.push(() => app.unmount());
  const svg = target.querySelector<SVGSVGElement>('.travel-illustration')!;
  const seek = svg.setCurrentTime = vi.fn();
  const speed = target.querySelector<HTMLButtonElement>('[data-travel-speed]')!;
  const tick = async (ms: number) => { vi.advanceTimersByTime(ms); await nextTick(); };
  expect(speed.textContent).toBe('1×');
  expect(svg.dataset.shot).toBe('departure');
  expect(svg.querySelector('animateTransform[dur="18.6s"]')?.getAttribute('fill')).toBe('freeze');
  await tick(4020);
  expect(svg.dataset.shot).toBe('moving');
  expect(seek).toHaveBeenLastCalledWith(expect.closeTo(4, 1));
  speed.click(); await tick(2000);
  expect(seek).toHaveBeenLastCalledWith(expect.closeTo(8, 1));
  speed.click(); await tick(2000);
  expect(seek).toHaveBeenLastCalledWith(expect.closeTo(16, 1));
  speed.click(); await tick(2700);
  expect(svg.dataset.shot).toBe('destination');
  expect(seek).toHaveBeenLastCalledWith(travelShots('walk').duration);
  expect(finished).not.toHaveBeenCalled();
  await tick(ARRIVAL_HOLD_MS + 50);
  target.querySelector<HTMLButtonElement>('[data-skip-travel]')!.click();
  expect(finished).toHaveBeenCalledTimes(1);
  expect(target.querySelector('[data-travel-meet]')).toBeNull();
});

it('reduced motion shows a static arrival; skipping a replay removes its pending completion', async () => {
  setup(true);
  const before = start();
  const journey = illustratedJourney('soyo', before, reduceState(before, walk), walk)!;
  const target = document.createElement('div'), finished = vi.fn();
  const app = createApp(TransitArrival, { journey, onFinished: finished });
  app.mount(target);
  await nextTick();
  expect(target.querySelector('[data-shot]')?.getAttribute('data-shot')).toBe('destination');
  target.querySelector<HTMLButtonElement>('[data-skip-travel]')!.click();
  app.unmount();
  vi.advanceTimersByTime(25_000);
  expect(finished).toHaveBeenCalledTimes(1);
});

it('keeps the normal fare and clock after fast playback, and does not commit at the old timeout', async () => {
  const { actions, initial, model, save, click } = live();
  const action = { ...walk, mode: 'tram' } as const;
  const direct = reduceState(initial, action);
  const result = actions.interact!(action);
  await nextTick();
  vi.advanceTimersByTime(3160);
  expect(save).not.toHaveBeenCalled();
  click('[data-travel-speed]');
  await nextTick();
  expect(model.interaction?.travelSpeed).toBe(2);
  vi.advanceTimersByTime(2000);
  expect(model.interaction?.spotlight?.slot).toBe('destination');
  expect(model.interaction?.travelProgress).toBe(100);
  expect(model.interaction?.phase).toBe('progress');
  expect(model.interaction?.meeting).toBeUndefined();
  vi.advanceTimersByTime(2200);
  expect(model.interaction).toBeNull();
  expect(await result).toBe(true);
  expect(save).toHaveBeenCalledTimes(1);
  expect(model.state.clock).toEqual(direct.clock);
  expect(model.state.player.balance).toBe(direct.player.balance);
  expect(model.transitArrivals?.length ?? 0).toBe(0);
});

it('skips only the animation and leaves the arrival decision to the player', async () => {
  const { actions, model, save, click } = live(true);
  const result = actions.interact!(walk);
  await nextTick();
  click('[data-skip-travel]');
  vi.advanceTimersByTime(50);
  expect(model.interaction?.phase).toBe('choice');
  expect(save).not.toHaveBeenCalled();
  await actions.resolveInteraction!(false);
  expect(await result).toBe(true);
  vi.advanceTimersByTime(500);
  expect(save).toHaveBeenCalledTimes(1);
});

it('pauses on a resident despite fast playback; cancelling never commits the trip', async () => {
  const { actions, model, save } = live();
  const result = actions.interact!({ ...walk, locationId: 'edogawa-music' });
  actions.setTravelSpeed!(4);
  const resident = model.interaction!.journey!.scene!.residents!.road!;
  expect(resident).toBe('bang-rana');
  vi.advanceTimersByTime(3900);
  expect(model.interaction?.spotlight?.id).toBe(resident);
  expect(model.interaction?.travelProgress).toBe(50);
  actions.inspectTraveler!(resident);
  actions.skipTravel!();
  vi.advanceTimersByTime(5000);
  expect(model.interaction?.phase).toBe('sighting');
  expect(save).not.toHaveBeenCalled();
  actions.cancelInteraction!();
  vi.advanceTimersByTime(20_000);
  expect(await result).toBe(false);
  expect(save).not.toHaveBeenCalled();
});
