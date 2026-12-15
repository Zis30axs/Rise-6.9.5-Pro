import { afterEach, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createDemoHost } from '../src/frontend/demo';
import { mountShell } from '../src/frontend/lifecycle';
import { getLocationServiceQuote, getLocationServices } from '../src/runtime/location-services';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';
import { instrumentSkill } from '../src/runtime/livehouse-visit';

let shell: ReturnType<typeof mountShell> | undefined;
afterEach(() => {
  shell?.dispose();
  shell = undefined;
  vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  localStorage.clear(); document.body.replaceChildren();
});

async function arrive(location = 'ring-desk', options: { poor?: boolean; noPartners?: boolean; late?: boolean; event?: boolean } = {}) {
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const initial = createInitialState();
  initial.clock = { day: 4, hour: 16, minute: 0 };
  initial.player.balance = options.poor ? 1000 : 20000;
  initial.player.energy = 100;
  if (options.noPartners) for (const c of initial.contacts) c.affinity = 0;
  let state = reduceState(enableProtagonists(initial), { type: 'choose_academics', majorId: 'law' });
  state = reduceState(state, { type: 'novel_travel', locationId: location });
  if (options.late) {
    for (let t = 21 * 60 + 10 - state.clock.hour * 60 - state.clock.minute; t > 0; t -= 120)
      state = reduceState(state, { type: 'wait', minutes: Math.min(t, 120) });
  }
  const bridge = createDemoHost().createBridge();
  bridge.save(state);
  const before = bridge.load();
  const save = vi.spyOn(bridge, 'save');
  shell = mountShell(window, window, bridge, () => {});
  vi.spyOn(Math, 'random').mockReturnValue(options.event ? .01 : .99);
  const root = document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  const get = (s: string) => root.querySelector<HTMLButtonElement>(s)!;
  const flush = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); await nextTick(); };
  const click = async (s: string) => {
    const button = get(s);
    expect(button, s).toBeTruthy();
    expect(button.disabled, s).toBe(false);
    vi.advanceTimersByTime(1);
    button.click();
    await flush();
  };
  await flush();
  const dialog = root.querySelector<HTMLDialogElement>('[data-here-strip]')!;
  dialog.showModal ??= () => { dialog.open = true; };
  dialog.close ??= () => { dialog.open = false; };
  await click('[data-here-open]');
  return { root, get, click, before, bridge, save, flush, dialog };
}

it.each(['ring-entrance', 'ring-desk', 'ring-studio'])('mounts only the services actually offered at %s, keeping the original shortcuts', async location => {
  const { root, get, before, bridge, save, click, flush, dialog } = await arrive(location);
  const expected = getLocationServices(before).map(s => s.id);
  for (const id of expected) expect(get('[data-here-strip] [data-quick-service="' + id + '"]')).toBeTruthy();
  await click('[data-here-strip] [data-ring-entry]');
  expect(dialog.open).toBe(false);
  expect(get('[data-window="ring"] [data-ring-stage]').textContent).not.toMatch(/LLM|模型|world_actions|location_service|结算|演出预约|[\u3040-\u30ff]/);
  const listed = new Set<string>();
  const inspect = () => {
    for (const el of root.querySelectorAll<HTMLElement>('[data-ring-option]')) listed.add(el.dataset.ringOption!);
  };
  inspect();
  for (const button of root.querySelectorAll<HTMLElement>('[data-ring-mode]')) {
    await click('[data-ring-mode="' + button.dataset.ringMode + '"]');
    inspect();
  }
  expect([...listed].sort()).toEqual([...expected].sort());
  const svg = get('.rg-art');
  for (const [, id] of svg.outerHTML.matchAll(/(?:url\(#|href="#)([\w-]+)/g))
    expect(svg.querySelector('[id="' + id + '"]'), id).toBeTruthy();
  expect(get('[data-ring-motion]').getAttribute('aria-pressed')).toBe('false');
  await click('[data-ring-motion]');
  expect(get('[data-ring-motion]').getAttribute('aria-pressed')).toBe('true');
  const oldX = get('[data-ring-pool]').getAttribute('cx');
  const light = root.querySelector<HTMLInputElement>('[data-ring-light]')!;
  light.value = '95';
  light.dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
  expect(get('[data-ring-pool]').getAttribute('cx')).not.toBe(oldX);
  expect(save).not.toHaveBeenCalled();
  expect(bridge.load()).toEqual(before);
  await click('.rg-more');
  expect(get('[data-window="location"] [data-place-actions]')).toBeTruthy();
  expect(get('[data-ring-stage]')).toBeNull();
});

it.each([
  ['ring-entrance', 'show', 'ring-watch-1800'],
  ['ring-desk', 'show', 'ring-watch-1930'],
  ['ring-desk', 'studio', 'ring-practice-1h-band'],
  ['ring-studio', 'studio', 'ring-practice-2h'],
  ['ring-desk', 'crew', 'ring-desk-shift'],
])('settles the %s %s order %s once, and only after the saved interaction', async (place, mode, id) => {
  const { get, click, before, bridge, flush, save } = await arrive(place);
  const offer = getLocationServiceQuote(before, id);
  expect(offer.blockedReason).toBeNull();
  await click('[data-ring-entry]');
  if (place === 'ring-desk') await click('[data-ring-mode="' + mode + '"]');
  await click('[data-ring-option="' + id + '"]');
  const submit = get('[data-use-location-service="' + id + '"]');
  if (offer.livehouse?.show) expect(get('.rg-poster').textContent).toContain(offer.livehouse.show.actName);
  expect(get('.rg-pay').textContent).toContain(offer.minutes + ' 分钟');
  expect(get('[data-ring-duty]').textContent).toContain('椎名立希、月岛麻里奈');
  expect(submit.disabled).toBe(false);
  expect(save).not.toHaveBeenCalled();
  submit.click(); submit.click();
  expect(get('[data-location-service-receipt]')).toBeNull();
  await flush(1700);
  const after = bridge.load();
  expect(save).toHaveBeenCalledTimes(1);
  expect(get('[data-location-service-receipt]')?.textContent).toContain(offer.service!.label + '完成');
  expect(gameMinute(after) - gameMinute(before)).toBe(offer.minutes);
  expect(after.player.balance).toBe(offer.playerAfter.balance);
  expect(after.locationId).toBe(place);
  if (mode === 'show') {
    expect(after.livehouseVisit?.watched).toEqual([{ owner: 'soyo', showId: offer.livehouse?.show?.id }]);
    await click('.rg-stub button');
    expect(get('[data-use-location-service]').disabled).toBe(true);
    expect(get('[data-location-service-blocked]').textContent).toMatch(/已经买过/);
  }
  if (mode === 'studio') {
    expect(instrumentSkill(after)).toBe(offer.livehouse?.skillAfter);
    expect(get('[data-location-service-receipt]').textContent).toContain('乐器熟练度 ' + instrumentSkill(after));
    for (const p of offer.livehouse?.commit?.partners ?? []) {
      expect(after.contacts.find(c => c.id === p.contactId)?.affinity).toBe(p.affinityBefore + p.delta);
    }
  }
});

it.each([
  ['show', 'ring-watch-1800', { poor:true }],
  ['studio', 'ring-practice-2h-band', { noPartners:true }],
  ['studio', 'ring-practice-1h', { late:true }],
  ['show', 'ring-watch-1930', { late:true }],
  ['crew', 'ring-desk-shift', { late:true }],
] as const)('uses the exact blocked reason on %s for %s', async (mode, id, conditions) => {
  const { get, before, click, save } = await arrive('ring-desk', conditions);
  const quote = getLocationServiceQuote(before, id);
  expect(quote.blockedReason).toBeTruthy();
  await click('[data-ring-entry]');
  await click('[data-ring-mode="' + mode + '"]');
  await click('[data-ring-option="' + id + '"]');
  expect(get('[data-use-location-service]').disabled).toBe(true);
  expect(get('[data-location-service-blocked]').textContent).toBe(quote.blockedReason);
  expect(save).not.toHaveBeenCalled();
});

it('discards a cancelled performance without debit, skill, or stub', async () => {
  const { get, click, before, bridge, save, flush } = await arrive('ring-desk', { event: true });
  await click('[data-ring-entry]');
  await click('[data-use-location-service="ring-watch-1800"]');
  await flush(1600);
  expect(get('[data-interaction-reject]')).toBeTruthy();
  shell!.actions.cancelInteraction!();
  await flush(350);
  expect(get('[data-location-service-receipt]')).toBeNull();
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
});

it('does not appropriate another live house or the registration screen', async () => {
  const { get, save } = await arrive('livehouse');
  expect(get('[data-ring-entry]')).toBeNull();
  expect(get('[data-quick-service="livehouse-watch-1930"]')).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
});

