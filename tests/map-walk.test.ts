import { expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import { createInitialState, getNovelTravelQuote, getNovelWalkQuote, isWalkableTrip, reduceState, STREET_WALK_ENERGY } from '../src/runtime/model';
import { tokyoStreetWalkMinutes } from '../src/runtime/tokyo-mobility';
import { validateStoryActions } from '../src/runtime/story-actions';
import { mapTrip, mapWalk, submitMapTrip } from '../src/frontend/map-travel';
import type { ShellActions, ShellModel, WorldState } from '../src/frontend/types';
import FlatMap from '../src/frontend/flat-map/FlatMap.vue';

const minuteOf = (s: WorldState) => s.clock.day * 1440 + s.clock.hour * 60 + s.clock.minute;
const model = (state = createInitialState()) => ({ state, busy: false, notice: '' } as ShellModel);

it('walks to an Ikebukuro stop for free using the street distance', () => {
  const start = createInitialState();
  const ride = getNovelTravelQuote(start, 'commercial');
  expect(ride.fare).toBeGreaterThan(0);
  const walk = getNovelWalkQuote(start, 'commercial');
  expect(walk).toMatchObject({ blockedReason: null, fare: 0, rides: [] });
  expect(walk.minutes).toBe(tokyoStreetWalkMinutes(start.locationId, 'commercial'));
  expect(walk.baseEnergyCost * walk.baseEnergyMultiplier).toBeCloseTo(walk.minutes * STREET_WALK_ENERGY, 2);

  const arrived = reduceState(start, { type: 'novel_travel', locationId: 'commercial', mode: 'walk' });
  expect(arrived.locationId).toBe('commercial');
  expect(start.player.energy-arrived.player.energy).toBeCloseTo(walk.energyCost,2);
  expect(arrived.player.balance).toBe(start.player.balance);
  expect(minuteOf(arrived) - minuteOf(start)).toBe(walk.minutes);
  expect(arrived.transit).toEqual(start.transit);
  expect(arrived.journal.some(entry => entry.text.startsWith('步行前往'))).toBe(true);

  const byRide = reduceState(start, { type: 'novel_travel', locationId: 'commercial' });
  expect(start.player.balance - byRide.player.balance).toBe(ride.fare);
});

it('walks into an indoor destination through its building entrance', () => {
  const start = createInitialState();
  const walk = getNovelWalkQuote(start, 'library');
  expect(walk.blockedReason).toBeNull();
  const arrived = reduceState(start, { type: 'novel_travel', locationId: 'library', mode: 'walk' });
  expect(arrived.locationId).toBe('library');
  expect(arrived.player.balance).toBe(start.player.balance);
});

it('offers no walk to Takao or to other cities', () => {
  const start = createInitialState(), m = model(start);
  for (const id of ['takao-mountain', 'takao-summit', 'paris-eiffel', 'cdg-airport', 'apple-park', 'beijing-forbidden-city']) {
    expect(isWalkableTrip(start.locationId, id)).toBe(false);
    expect(mapWalk(m, id)).toBeUndefined();
    expect(() => reduceState(start, { type: 'novel_travel', locationId: id, mode: 'walk' })).toThrow();
  }
  expect(mapWalk(m, 'commercial')).toMatchObject({ blocked: '', fare: 0 });
  // Routes that already cost nothing keep only the ordinary button.
  expect(getNovelTravelQuote(start, 'library').fare).toBe(0);
  expect(mapWalk(m, 'library')).toBeUndefined();
});

it('refuses to set out on foot without enough energy', async () => {
  const start = createInitialState();
  const needed = getNovelWalkQuote(start, 'commercial').energyCost;
  const tired = { ...start, player: { ...start.player, energy: Math.max(0, Math.floor((needed - 0.01) * 100) / 100) } };
  expect(getNovelWalkQuote(tired, 'commercial').blockedReason).toBe('精力不足');
  expect(() => reduceState(tired, { type: 'novel_travel', locationId: 'commercial', mode: 'walk' })).toThrow('精力不足');
  const m = model(tired), interact = vi.fn(async () => true);
  expect(mapWalk(m, 'commercial')?.blocked).toBe('精力不足');
  expect(await submitMapTrip(m, { interact } as unknown as ShellActions, 'commercial', 'walk')).toBe(false);
  expect(interact).not.toHaveBeenCalled();
});

it('sends the walk through the same interaction path as the ride button', async () => {
  const m = model(), interact = vi.fn(async () => true), actions = { interact } as unknown as ShellActions;
  expect(mapTrip(m, 'commercial').blocked).toBe('');
  expect(await submitMapTrip(m, actions, 'commercial', 'walk')).toBe(true);
  expect(interact.mock.calls).toEqual([[{ type: 'novel_travel', locationId: 'commercial', mode: 'walk' }]]);
});

it('lets the story ask for the same walk and rejects unsupported travel modes', () => {
  const start = createInitialState();
  const walk = { type: 'travel', locationId: 'commercial', mode: 'walk' };
  expect(validateStoryActions([walk], start)).toEqual([walk]);
  const taxi = { type:'travel', locationId:'commercial', mode:'taxi' };
  expect(validateStoryActions([taxi],start)).toEqual([taxi]);
  expect(() => validateStoryActions([{ ...taxi, mode:'plane' }], start)).toThrow();
  expect(validateStoryActions([{ type: 'travel', locationId: 'commercial' }], start)).toEqual([{ type: 'travel', locationId: 'commercial' }]);
});

it('shows 步行前往 beside 前往此地, greyed out with a reason when energy is short', async () => {
  const start = createInitialState();
  const needed = getNovelWalkQuote(start, 'commercial').energyCost;
  for (const [energy, disabled] of [[start.player.energy, false], [Math.max(0, needed - 0.01), true]] as const) {
    const m = model({ ...start, player: { ...start.player, energy } });
    const el = document.createElement('div');
    const app = createApp(FlatMap, { model: m, actions: {} as ShellActions, tokyoOnly: true });
    try {
      app.mount(el); await nextTick();
      const input = el.querySelector<HTMLInputElement>('.fm-tools input')!;
      input.value = 'commercial'; input.dispatchEvent(new Event('input')); await nextTick();
      el.querySelector<HTMLButtonElement>('[data-place="commercial"]')!.click(); await nextTick();
      const buttons = [...el.querySelectorAll<HTMLButtonElement>('.fm-detail-cta .fm-go')];
      expect(buttons.map(b => b.textContent?.trim()).sort()).toEqual(['前往此地', '步行前往','搭轻轨'].sort());
      const minutes = [...el.querySelectorAll('.fm-detail-cta .fm-mode-line strong')].map(n => parseInt(n.textContent!,10));
      expect(minutes).toEqual([...minutes].sort((a,b)=>a-b));
      const walkButton = el.querySelector<HTMLButtonElement>('[data-walk]')!;
      expect(walkButton.disabled).toBe(disabled);
      expect(walkButton.parentElement?.getAttribute('title')).toBe(disabled ? '精力不足' : null);
      expect(el.querySelector('[data-walk-quote]')?.textContent).toContain(disabled ? '精力不足' : '不花钱');
    } finally { app.unmount(); }
  }
});
