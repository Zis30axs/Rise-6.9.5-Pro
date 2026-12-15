import { afterEach, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createDemoHost } from '../src/frontend/demo';
import { mountShell } from '../src/frontend/lifecycle';
import { getPurchaseQuote, INVENTORY_ITEM_LIMIT } from '../src/runtime/convenience-store';
import { EDOGAWA, SOYO_BASS, TAE, musicShelf, partLabel, shopHours, slots } from '../src/runtime/edogawa';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

// jsdom has no Canvas/WebGL. Only the renderer is replaced; the bench, drafts and quote stay native.
vi.mock('../src/frontend/instruments/bench-viewport', () => ({
  createBenchViewport: () => ({ setBuild() {}, setSelected() {}, setFocus() {}, dispose() {} }),
}));

let handle: ReturnType<typeof mountShell> | undefined;
afterEach(() => {
  handle?.dispose();
  handle = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.body.replaceChildren();
});

async function visit({ full = false, rich = false, closed = false, fitted = false } = {}) {
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const initial = createInitialState();
  initial.clock = { day: 4, hour: 12, minute: 0 };
  if (rich) initial.player.balance = 4_000_000;
  if (full) initial.inventory.push({ itemId: musicShelf[0].id, quantity: INVENTORY_ITEM_LIMIT });
  if (fitted) initial.soyoBass = { build: '4336', condition: 1 };
  const student = reduceState(enableProtagonists(initial), { type: 'choose_academics', majorId: 'music' });
  let state = reduceState(student, { type: 'novel_travel', locationId: EDOGAWA });
  if (closed) {
    for (let remaining = shopHours.closes - state.clock.hour * 60 - state.clock.minute; remaining > 0; remaining -= 120) {
      state = reduceState(state, { type: 'wait', minutes: Math.min(remaining, 120) });
    }
  }
  const bridge = createDemoHost().createBridge();
  bridge.save(state);
  const before = bridge.load();
  const save = vi.spyOn(bridge, 'save');
  handle = mountShell(window, window, bridge, () => {});
  vi.spyOn(Math, 'random').mockReturnValue(.99);
  const root = document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  const get = (selector: string) => root.querySelector<HTMLButtonElement>(selector)!;
  const flush = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); await nextTick(); };
  const click = async (selector: string) => {
    const button = get(selector);
    expect(button, selector).toBeTruthy();
    expect(button.disabled, selector).toBe(false);
    vi.advanceTimersByTime(1);
    button.click();
    await flush();
  };
  await flush();
  const dialog = root.querySelector<HTMLDialogElement>('[data-here-strip]')!;
  dialog.showModal ??= () => { dialog.open = true; };
  dialog.close ??= () => { dialog.open = false; };
  await click('[data-here-open]');
  if (!closed) {
    await click('[data-here-strip] [data-store-entry]');
    expect(get('[data-shop="edogawa-music"] [data-edogawa-store]')).toBeTruthy();
  }
  return { root, get, flush, click, before, save, bridge };
}

it('draws the actual stock and plays each voice locally without advancing the world', async () => {
  const { root, get, flush, click, before, save, bridge } = await visit();
  const stock = [...root.querySelectorAll<HTMLElement>('.ed-shelf [data-product-id]')];
  expect(stock.map(el => el.dataset.productId)).toEqual(musicShelf.map(item => item.id));
  expect(get('.ed-shelf [data-product-id="'+ SOYO_BASS +'"]')).toBeNull();
  for (const art of root.querySelectorAll('.ed-art')) {
    for (const [, id] of art.outerHTML.matchAll(/url\(#([\w-]+)\)/g)) {
      expect(art.querySelector('[id="'+ id +'"]'), id).toBeTruthy();
    }
  }
  const start = vi.fn();
  const close = vi.fn(async () => {});
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  class AudioNode {
    connect() {}
    disconnect() {}
    start = start;
    stop() {}
    gain = param;
    frequency = param;
  }
  vi.stubGlobal('AudioContext', class {
    state = 'running'; currentTime = 0; sampleRate = 8000;
    close = close;
    createGain() { return new AudioNode(); }
    createOscillator() { return new AudioNode(); }
    createBufferSource() { return new AudioNode(); }
    createBiquadFilter() { return new AudioNode(); }
    createBuffer() { return { getChannelData: () => new Float32Array(512) }; }
  });
  for (const item of musicShelf) {
    await click('[data-product-id="'+item.id+'"]');
    expect(get('[data-ed-current]').dataset.edCurrent).toBe(item.id);
    expect(get('.ed-nameplate h2').textContent).toBe(item.name);
    start.mockClear();
    await click('[data-ed-demo]');
    expect(get('[data-ed-demo]').getAttribute('aria-pressed')).toBe('true');
    expect(start.mock.calls.length).toBeGreaterThan(8);
    await flush(310);
    expect(get('.ed-down')).toBeTruthy();
    await click('[data-ed-demo]');
    expect(get('.ed-down')).toBeNull();
    await click('[data-ed-pad="0"]');
    expect(get('.ed-down').dataset.edPad).toBe('0');
    expect(get('[role="alert"].ed-message')).toBeNull();
    await flush(1650);
  }
  expect(close).toHaveBeenCalledTimes(2 * musicShelf.length);
  stock.at(-1)!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await flush();
  expect(get('[data-ed-current]').dataset.edCurrent).toBe(musicShelf[0].id);
  expect(root.activeElement).toBe(stock[0]);
  const keys = [...root.querySelectorAll<HTMLElement>('[data-ed-pad]')];
  keys.forEach((key, i) => vi.spyOn(key, 'getBoundingClientRect').mockReturnValue(new DOMRect(i * 40, 0, 40, 45)));
  const point = (name: string, x: number) => Object.assign(new Event(name, { bubbles: true }),
    { button: 0, isPrimary: true, pointerId: 8, clientX: x, clientY: 20 });
  start.mockClear();
  keys[0].dispatchEvent(point('pointerdown', 10));
  const partials = start.mock.calls.length;
  expect(partials).toBeGreaterThan(0);
  keys[0].dispatchEvent(point('pointermove', 234));
  keys[0].dispatchEvent(point('pointerup', 234));
  keys[0].dispatchEvent(point('pointermove', 40));
  await flush(130);
  expect(start).toHaveBeenCalledTimes(partials * keys.length);
  expect(get('.ed-down').dataset.edPad).toBe('5');
  await click('.ed-count button:last-child');
  const stand = get('.ed-stand');
  stand.dispatchEvent(point('pointerdown', 120));
  stand.dispatchEvent(point('pointermove', 30));
  stand.dispatchEvent(point('pointerup', 30));
  await flush();
  expect(get('[data-ed-current]').dataset.edCurrent).toBe(musicShelf[1].id);
  expect(get('[data-store-quantity]').dataset.storeQuantity).toBe('1');
  expect(get('.ed-down')).toBeNull();
  expect(close).toHaveBeenCalledTimes(2 * musicShelf.length + 1);
  expect(save).not.toHaveBeenCalled();
  expect(bridge.load()).toEqual(before);
});

it('buys the quoted quantity once, preserves fitted parts and opens the real bench', async () => {
  const { get, root, click, before, flush, bridge, save } = await visit({ rich: true, fitted: true });
  const quote = getPurchaseQuote(before, 'edogawa-bass', 2);
  await click('[data-product-id="edogawa-bass"]');
  await click('.ed-count button:last-child');
  expect(get('.ed-purchase').textContent).toContain('¥77,000');
  const buy = get('.ed-purchase');
  buy.click();
  buy.click();
  await flush(1700);
  expect(get('[data-purchase-receipt]')?.textContent).toContain('已放入背包');
  const after = bridge.load();
  expect(after.inventory.find(row => row.itemId === 'edogawa-bass')?.quantity).toBe(quote.owned + quote.unitsAdded);
  expect(after.player.balance).toBe(before.player.balance - quote.totalPrice);
  expect(after.clock).toEqual(before.clock);
  await click('.ed-decks button:last-child');
  expect(get('[data-inventory-product="edogawa-bass"]')).toBeTruthy();
  expect(root.querySelectorAll('.ed-signature img')).toHaveLength(slots.length + 1);
  expect([...root.querySelectorAll('.ed-parts strong')].map(el => el.textContent))
    .toEqual(slots.map((_, i) => partLabel(i, Number(before.soyoBass!.build[i]))));
  await click('[data-ed-workbench]');
  expect(get('.instrument-bench .stage-title h2')?.textContent).toBe('ESP GB Soyo');
  expect(get('.instrument-bench .option[aria-pressed="true"]')?.textContent).toContain('清亮单线圈');
  await click('.instrument-bench .option:last-child');
  expect(get('.instrument-bench .selected-mark')?.textContent).toBe('试装中');
  expect(save).toHaveBeenCalledTimes(1);
  expect(bridge.load()).toEqual(after);
});

it('hands the on-duty clerk to the normal face-to-face composer without inventing lines', async () => {
  const { get, root, click, before, bridge } = await visit();
  await click('[data-store-clerk="' + TAE + '"]');
  expect(get('[data-edogawa-store]')).toBeNull();
  expect(get('[data-current-encounter]')?.dataset.personId).toBe(TAE);
  const input = root.querySelector<HTMLTextAreaElement>('#uc-action-input')!;
  expect(input.value).toBe('');
  expect(input.placeholder).toContain('多惠');
  expect(root.activeElement).toBe(input);
  const after = bridge.load();
  expect(after.scene?.encounterId).toBe(TAE);
  expect(after.clock).toEqual(before.clock);
  expect(after.player.balance).toBe(before.player.balance);
});

it('respects full stacks and wallet limits even if audio is unavailable', async () => {
  const { get, click, save } = await visit({ full: true });
  expect(get('.ed-short').textContent).toContain(String(INVENTORY_ITEM_LIMIT));
  expect(get('.ed-purchase').disabled).toBe(true);
  await click('[data-product-id="edogawa-cornet"]');
  expect(get('.ed-short').textContent).toContain('余额不足');
  expect(get('.ed-purchase').disabled).toBe(true);
  vi.stubGlobal('AudioContext', undefined);
  await click('[data-ed-demo]');
  expect(get('.ed-console [role="alert"]').textContent).toContain('声音');
  expect(get('[data-ed-demo]').getAttribute('aria-pressed')).toBe('false');
  expect(save).not.toHaveBeenCalled();
});

it('keeps a drawn room, fitted labels and the real clerk when the preview omits bitmaps', async () => {
  const { get, click, flush, save } = await visit({ fitted: true });
  const room = get('img.ed-background');
  Object.defineProperty(room, 'naturalWidth', { value: 1 });
  room.dispatchEvent(new Event('load'));
  await flush();
  expect(get('svg.ed-background')).toBeTruthy();
  expect(get('[data-store-clerk]').disabled).toBe(false);
  await click('.ed-decks button:last-child');
  get('.ed-signature img').dispatchEvent(new Event('error'));
  get('.ed-parts img').dispatchEvent(new Event('error'));
  await flush();
  expect(get('.ed-signature')).toBeNull();
  expect(get('.ed-parts img')).toBeNull();
  expect(get('.ed-parts strong').textContent).toBe(partLabel(0,4));
  expect(save).not.toHaveBeenCalled();
});

it('shuts the native storefront and removes the clerk at closing time', async () => {
  const { get, save } = await visit({ closed: true });
  expect(get('[data-here-strip] [data-store-entry]').disabled).toBe(true);
  expect(get('[data-talk-person="' + TAE + '"]')).toBeNull();
  expect(get('[data-edogawa-store]')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});
