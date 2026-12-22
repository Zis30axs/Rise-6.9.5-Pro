import { createApp, nextTick } from 'vue';
import { afterEach, expect, it, vi } from 'vitest';
import { mountShell } from '../src/frontend/lifecycle';
import TransitArrival from '../src/frontend/TransitArrival.vue';
import { illustratedJourney } from '../src/frontend/travel-art/route';
import * as travelCast from '../src/frontend/travel-art/residents';
import { planMeeting, sightingStops } from '../src/frontend/travel-art/encounters';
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
function live(event = false, initial = start(), reduced = false) {
  setup(reduced);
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

// Keep the passive tap target stable as the pool grows. Only pin the draw.
// The actual encounter still has to find Rana at the park at both times.
function withRanaOnTheRoad() {
  vi.spyOn(travelCast, 'travelResidents').mockReturnValue({ road: 'bang-rana', destination: 'poppin-tae' });
}

it('pauses on a resident despite fast playback; cancelling never commits the trip', async () => {
  withRanaOnTheRoad();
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

/** jsdom does not lay out inline SVG; exercise the real DOM and lifecycle with measured boxes. */
function arrangeTravelArt(width: number, height: number, figureRect: (slot: string) => DOMRect) {
  const measure = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.matches('.travel-illustration')) return new DOMRect(20, 34, width, height);
    const slot = this.parentElement?.closest('[data-spot]')?.getAttribute('data-spot');
    if (this.tagName === 'image' && slot) return figureRect(slot);
    return measure.call(this);
  });
}

it.each([[390, 844, false], [1440, 900, true]] as const)('lets you tap a visible passive resident before the hint (%i × %i fixture)', async (width, height, accept) => {
  withRanaOnTheRoad();
  const trip = { ...walk, locationId: 'edogawa-music' };
  let onScreen = false;
  arrangeTravelArt(width, height, slot => slot === 'road' && onScreen
    ? new DOMRect(24, 34 + height / 2, 40, 85) : new DOMRect(-100, 110, 22, 80));
  const { model, actions, root, save, initial } = live();
  const direct = reduceState(initial, trip);
  const result = actions.interact!(trip);
  await nextTick();
  expect(root.querySelector('[data-passerby]')).not.toBeNull();
  expect(root.querySelector('[data-travel-meet]')).toBeNull();
  actions.inspectTraveler!('bang-rana', 'destination');
  expect(model.interaction?.phase).toBe('progress');

  onScreen = true;
  vi.advanceTimersByTime(4350);
  await nextTick();
  const target = root.querySelector<HTMLButtonElement>('[data-travel-meet="bang-rana"]')!;
  expect(target).not.toBeNull();
  expect(target.hasAttribute('data-prompt')).toBe(false);
  expect(target.getAttribute('aria-label')).toBe('看看乐奈');
  expect(target.style.getPropertyValue('--hit-w')).toBe('44px');
  expect(target.style.getPropertyValue('--hit-y')).toBe(height / 2 + 'px');
  expect(model.interaction?.travelProgress).toBeLessThan(50);
  expect(model.interaction?.spotlight).toBeUndefined();
  target.focus();
  expect(root.activeElement).toBe(target);

  const position = model.interaction?.travelProgress;
  target.click();
  target.click();
  await nextTick();
  expect(model.interaction?.phase).toBe('sighting');
  expect(model.interaction?.meeting).toMatchObject({ id: 'bang-rana', slot: 'road', call: undefined });
  expect(root.querySelector('[data-meeting-question]')?.textContent).toBe('乐奈酱，怎么又一个人跑出来了？');
  await nextTick();
  expect(root.activeElement?.matches('[data-interaction-reject]')).toBe(true);
  vi.advanceTimersByTime(5000);
  expect(model.interaction?.travelProgress).toBe(position);
  expect(save).not.toHaveBeenCalled();

  const person = model.interaction!.meeting!;
  const scene = model.interaction!.journey!.scene!;
  const expected = accept ? planMeeting(initial, direct, scene, person).faced : direct;
  root.querySelector<HTMLButtonElement>(accept ? '[data-travel-accept]' : '[data-interaction-reject]')!.click();
  await nextTick();
  expect(root.querySelector('[data-travel-meet]')).toBeNull();
  vi.advanceTimersByTime(22_000);
  expect(await result).toBe(!accept); // A detour didn't arrive at the original destination.
  expect(save).toHaveBeenCalledTimes(1);
  expect(model.state.clock).toEqual(expected.clock);
  expect(model.state.player.balance).toBe(expected.player.balance);
  expect(model.state.scene?.encounterId).toEqual(expected.scene?.encounterId);
});

it('allows a station encounter only once the vehicle has finished, not while approaching', async () => {
  arrangeTravelArt(390, 844, () => new DOMRect(268, 450, 100, 138));
  const { model, actions, root, click, save } = live();
  const result = actions.interact!({ ...walk, mode: 'tram' });
  await nextTick();
  expect(root.querySelector('[data-spot="destination"] image')).not.toBeNull();
  expect(root.querySelector('[data-travel-meet]')).toBeNull();
  vi.advanceTimersByTime(2900);
  await nextTick();
  expect(root.querySelector('[data-shot="cabin"]')).not.toBeNull();
  expect(root.querySelector('[data-travel-meet]')).toBeNull();
  vi.advanceTimersByTime(1970);
  await nextTick();
  expect(model.interaction?.travelProgress).toBeLessThan(92);
  const resident = model.interaction!.journey!.scene!.residents!.destination!;
  expect(root.querySelector('[data-travel-meet="' + resident + '"]')).toBeNull();
  actions.inspectTraveler!(resident, 'destination');
  expect(model.interaction?.phase).toBe('progress');
  vi.advanceTimersByTime(750);
  await nextTick();
  expect(model.interaction?.travelProgress).toBe(100);
  expect(root.querySelector('[data-travel-meet="' + resident + '"]')).not.toBeNull();
  click('[data-skip-travel]');
  await nextTick();
  expect(root.querySelector('[data-travel-meet]')).toBeNull();
  actions.inspectTraveler!(resident, 'destination');
  vi.advanceTimersByTime(100);
  expect(await result).toBe(true);
  expect(save).toHaveBeenCalledTimes(1);
  expect(model.state.scene?.encounterId).toBeFalsy();
});


it('still opens one autonomous greeting, but does not auto-accept it', async () => {
  const origin = start();
  const route = ['edogawa-music', 'commercial', 'bookshop', 'circle', 'ring-entrance', 'city-park'];
  const auto = route.flatMap(locationId => {
    const trip = { ...walk, locationId };
    const end = reduceState(origin, trip);
    const scene = illustratedJourney('soyo', origin, end, trip)?.scene;
    const stop = sightingStops(scene).find(({ person }) => person.call);
    return stop ? [{ trip, stop }] : [];
  })[0];
  expect(auto).toBeDefined();
  const { actions, model, root, save } = live(false, origin);
  const result = actions.interact!(auto.trip);
  actions.setTravelSpeed!(4);
  vi.advanceTimersByTime(8700);
  await nextTick();
  expect(model.interaction?.phase).toBe('sighting');
  expect(model.interaction?.meeting?.id).toBe(auto.stop.person.id);
  expect(model.interaction?.meeting?.call).toBe(auto.stop.person.call);
  expect(root.querySelector('[data-travel-accept]')?.textContent).toContain('去找');
  expect(save).not.toHaveBeenCalled();
  actions.answerTraveler!(false);
  vi.advanceTimersByTime(28000);
  expect(await result).toBe(true);
  expect(save).toHaveBeenCalledTimes(1);
  expect(model.state.scene?.encounterId).toBeFalsy();
});

it('requires full arrival before a reduced-motion station encounter despite the static arrival art', async () => {
  arrangeTravelArt(320, 568, () => new DOMRect(258, 314, 88, 128));
  const { actions, model, root, click, save } = live(false, start(), true);
  const result = actions.interact!({ ...walk, mode: 'tram' });
  await nextTick();
  const id = model.interaction!.journey!.scene!.residents!.destination!;
  expect(root.querySelector('[data-shot="destination"]')).not.toBeNull();
  expect(root.querySelector('[data-travel-meet]')).toBeNull();
  actions.inspectTraveler!(id, 'destination');
  expect(model.interaction?.phase).toBe('progress');
  vi.advanceTimersByTime(1250);
  await nextTick();
  expect(model.interaction?.travelProgress).toBe(100);
  click('[data-travel-meet="' + id + '"]');
  await nextTick();
  expect(model.interaction?.phase).toBe('sighting');
  expect(root.querySelector('[data-interaction-reject]')?.textContent).toContain('先走一步');
  expect(root.querySelector('[data-shot="destination"]')).not.toBeNull();
  expect(root.querySelector('.travel-call')?.textContent).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  actions.cancelInteraction!();
  expect(await result).toBe(false);
});
