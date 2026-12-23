import { nextTick } from 'vue';
import { afterEach, expect, it, vi } from 'vitest';
import { createDemoHost } from '../src/frontend/demo';
import { mountShell } from '../src/frontend/lifecycle';
import { servingPortions } from '../src/frontend/dining-art';
import { gameMinute } from '../src/runtime/protagonist-world';
import { getLocationServiceQuote } from '../src/runtime/location-services';
import { aquariumState } from './aquarium-state';

let shell: ReturnType<typeof mountShell> | undefined;
afterEach(() => {
  shell?.dispose();
  shell = undefined;
  vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  localStorage.clear(); document.body.replaceChildren();
});

const action = '[data-aquarium-action]';
const receipt = '[data-aquarium-receipt]';
const tab = (scene: string) => '[data-aquarium-tab="' + scene + '"]';
async function enter(query = '', event = false) {
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const bridge = createDemoHost().createBridge();
  bridge.save(aquariumState(query));
  const before = bridge.load();
  expect(before.locationId).toBe('aquarium');
  const save = vi.spyOn(bridge, 'save');
  shell = mountShell(window, window, bridge, () => {});
  vi.spyOn(Math, 'random').mockReturnValue(event ? .01 : .99);
  const root = document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  const get = (selector: string) => root.querySelector<HTMLButtonElement>(selector)!;
  const flush = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); await nextTick(); };
  const click = async (selector: string) => {
    const target = get(selector);
    expect(target, selector).toBeTruthy();
    expect(target.disabled, selector).toBe(false);
    vi.advanceTimersByTime(1);
    target.click();
    await flush();
  };
  await flush();
  await click('[data-here-open]');
  expect(get('[data-window="location"] [data-aquarium]')).toBeTruthy();
  return { root, get, click, flush, bridge, before, save };
}

it('opens the native gallery and browses the six exhibits without writing to the save', async () => {
  const { root, get, click, bridge, save, before } = await enter('bio&points');
  expect(get('[data-here-strip]')).toBeNull();
  expect(get('[data-nearby-people]')).toBeTruthy();
  expect(get('[data-adjacent-place="commercial"]')).toBeTruthy();
  expect(get('[data-location-map]')).toBeTruthy();
  const wall = get('[data-aquarium-glass]');
  for (const id of ['lagoon', 'jelly', 'sky', 'bench', 'cafe', 'guide']) {
    await click(tab(id));
    expect(get('[data-aquarium]').dataset.exhibit).toBe(id);
    expect(wall.getAttribute('aria-pressed')).toBe('false');
    const svg = get('.aq-world');
    const ids = [...svg.querySelectorAll('[id]')].map(node => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, ref] of svg.outerHTML.matchAll(/(?:url\(#|href="#)([\w-]+)/g))
      expect(ids, id + ' / ' + ref).toContain(ref);
    await click('[data-aquarium-glass]');
    expect(wall.getAttribute('aria-pressed')).toBe('true');
  }
  await click('.aq-pause');
  expect(get('[data-aquarium]').dataset.paused).toBe('true');
  expect(root.querySelectorAll('[data-aquarium-tab]')).toHaveLength(6);
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
});

it.each([
  ['lagoon', 'aquarium-visit', -2400, 40],
  ['sky', 'aquarium-penguin', 0, 20],
  ['guide', 'major-job-bio-guide', 3200, 120],
] as const)('commits exactly one action at %s', async (scene, id, amount, minutes) => {
  const { get, click, flush, bridge, save, before } = await enter('bio&points');
  const offer = getLocationServiceQuote(before, id);
  await click(tab(scene));
  expect(get(action).dataset.useLocationService).toBe(id);
  get(action).click(); get(action).click();
  expect(get(receipt)).toBeNull();
  await flush(2000);
  expect(get(receipt)?.textContent).toContain(offer.service!.label);
  const state = bridge.load();
  expect(state.player.balance - before.player.balance).toBe(amount);
  expect(gameMinute(state) - gameMinute(before)).toBe(minutes);
  expect(state.player.stress).toBe(offer.playerAfter.stress);
  expect(save).toHaveBeenCalledTimes(1);
});

it.each([
  ['jelly', 'aquarium-jellyfish-observe', 0, 0, 0],
  ['bench', 'aquarium-bench-rest', 20, 8, -12],
] as const)('approaches and performs the real interior action at %s', async (scene, id, minutes, morale, stress) => {
  const { get, click, flush, before, bridge } = await enter();
  await click(tab(scene));
  expect(get(action).dataset.placeActivity).toBe(id);
  await click(action); await flush(2000);
  const state = bridge.load();
  expect(state.interior?.activityId).toBe(id);
  expect(gameMinute(state) - gameMinute(before)).toBe(minutes);
  expect(state.player.balance).toBe(before.player.balance);
  expect(state.player.morale - before.player.morale).toBe(morale);
  expect(state.player.stress - before.player.stress).toBe(stress);
  expect(get(receipt)).toBeTruthy();
});

it('keeps the existing table flow and defers the ¥680 bill until the last bite', async () => {
  const { get, click, flush, save, before, bridge } = await enter();
  await click(tab('cafe')); await click(action);
  await click('[data-counter-open]'); await flush(600);
  await click('[data-counter-select="aquarium-soda"]');
  await click('[data-counter-dine="aquarium-soda"]');
  await click('[data-table-confirm]');
  for (let i = 0; i < servingPortions('aquarium-soda'); i++) {
    expect(save).toHaveBeenCalledTimes(i);
    const { tableMeals, ...other } = bridge.load();
    expect(other).toEqual(before);
    if (i) expect(tableMeals?.[0]).toMatchObject({ id: 'aquarium-soda', eaten: i });
    await click('[data-table-eat]'); await flush(350);
  }
  await flush(2100);
  expect(get('[data-counter-receipt]')).toBeTruthy();
  const state = bridge.load();
  expect(state.player.balance - before.player.balance).toBe(-680);
  expect(gameMinute(state) - gameMinute(before)).toBe(15);
  expect(state.tableMeals?.length ?? 0).toBe(0);
  expect(save).toHaveBeenCalledTimes(servingPortions('aquarium-soda') + 1);
});

it('handles the wallet, subject and major gates', async () => {
  const { get, click, save } = await enter('poor&bio');
  expect(get(action).disabled).toBe(true);
  expect(get('.aq-blocked').textContent).toContain('余额不足');
  await click(tab('guide'));
  expect(get(action).disabled).toBe(true);
  expect(get('.aq-blocked').textContent).toMatch(/生态学.*120/);
  await click(tab('jelly'));
  expect(get(action).disabled).toBe(false);
  expect(save).not.toHaveBeenCalled();
});

it('lets a 20-minute viewing finish exactly at closing and blocks all actions thereafter', async () => {
  const { get, click, flush, save, bridge } = await enter('hour=19&minute=40');
  expect(get(tab('guide'))).toBeNull();
  expect(get(action).disabled).toBe(true);
  expect(get('.aq-blocked').textContent).toContain('20 分钟');
  await click(tab('sky')); await click(action); await flush(2000);
  expect(bridge.load().clock).toMatchObject({hour:20, minute:0});
  expect(get('[data-aquarium]').dataset.closed).toBe('true');
  for (const scene of ['lagoon', 'sky', 'jelly', 'bench', 'cafe']) {
    await click(tab(scene));
    expect(get(action).disabled).toBe(true);
    expect(get('.aq-blocked').textContent).toContain('闭馆');
  }
  expect(save).toHaveBeenCalledTimes(1);
});

it('does not report a successful visit if a pending interaction is cancelled', async () => {
  const { get, click, flush, save, before, bridge } = await enter('', true);
  await click(action); await flush(1700);
  expect(get('[data-interaction-reject]')).toBeTruthy();
  shell!.actions.cancelInteraction!();
  await flush(350);
  expect(get(receipt)).toBeNull();
  expect(get(action).disabled).toBe(false);
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
});

it('supports swiping the glass and keyboard navigation without buying a ticket, then takes the real exit', async () => {
  const { get, click, flush, before, bridge, save } = await enter();
  const wall = get('[data-aquarium-glass]');
  for (const [type, clientX] of [['pointerdown', 232], ['pointerup', 63]] as const) {
    vi.advanceTimersByTime(1);
    wall.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { button: 0, pointerId: 1, isPrimary: true, clientX, clientY: 102 }));
  }
  wall.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
  await flush();
  expect(get('[data-aquarium]').dataset.exhibit).toBe('jelly');
  expect(wall.getAttribute('aria-pressed')).toBe('false');
  wall.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  await flush();
  expect(get('[data-aquarium]').dataset.exhibit).toBe('lagoon');
  expect(save).not.toHaveBeenCalled();
  await click('[data-adjacent-place="commercial"]');
  await flush(150);
  if (get('[data-skip-travel]')) await click('[data-skip-travel]');
  await flush(1800);
  if (get('[data-interaction-reject]')) await click('[data-interaction-reject]');
  await flush(6000);
  expect(bridge.load().locationId).toBe('commercial');
  expect(bridge.load().player.balance).toBe(before.player.balance);
  expect(get('[data-aquarium]')).toBeNull();
});
