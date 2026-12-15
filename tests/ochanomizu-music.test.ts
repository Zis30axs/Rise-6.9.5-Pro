import { afterEach, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createDemoHost } from '../src/frontend/demo';
import { mountShell } from '../src/frontend/lifecycle';
import { getPurchaseQuote, getShopFront, getUseItemQuote, INVENTORY_ITEM_LIMIT } from '../src/runtime/convenience-store';
import { getLocationServiceQuote } from '../src/runtime/location-services';
import { createInitialState, reduceState } from '../src/runtime/model';
import { ESP_ULTRATONE_ITEM_ID, STARTER_GUITAR_ITEM_ID } from '../src/runtime/online-shop';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';

let handle: ReturnType<typeof mountShell> | undefined;
afterEach(() => {
  handle?.dispose(); handle = undefined;
  vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  localStorage.clear(); document.body.replaceChildren();
});

async function openShop({ rich = false, full = false, music = true, qualified = false, late = false, event = false } = {}) {
  vi.useFakeTimers();
  vi.spyOn(document,'hidden','get').mockReturnValue(false);
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const initial = createInitialState();
  initial.clock = { day: 4, hour: 12, minute: 0 };
  if (rich) initial.player.balance = 4_000_000;
  if (full) initial.inventory.push({ itemId: STARTER_GUITAR_ITEM_ID, quantity: INVENTORY_ITEM_LIMIT });
  let state = reduceState(enableProtagonists(initial), { type: 'choose_academics', majorId: music ? 'music' : 'law' });
  if (qualified) {
    const subject = state.academics!.subjects.find(row => row.subjectId === 'music-theory')!;
    subject.points = 120;
    state.academics!.lastGain = { subjectId: subject.subjectId, minutes:120, points:120, totalPoints:120, at:'第 3 天 15:30',
      outcome:null, channel:null, interactionId:null, energyConsumed:null, moraleChange:null, stressChange:null };
  }
  state = reduceState(state, { type: 'novel_travel', locationId: 'ochanomizu-music' });
  if (late) {
    for (let t = 19 * 60 + 11 - state.clock.hour * 60 - state.clock.minute; t > 0; t -= 120)
      state = reduceState(state, { type: 'wait', minutes: Math.min(t, 120) });
  }
  const bridge = createDemoHost().createBridge();
  bridge.save(state);
  const before = bridge.load();
  const save = vi.spyOn(bridge,'save');
  handle = mountShell(window, window, bridge, () => {});
  vi.spyOn(Math,'random').mockReturnValue(event ? .01 : .99);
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
  await click('[data-here-strip] [data-store-entry]');
  expect(get('[data-shop="ochanomizu-music"] [data-ocha-store]')).toBeTruthy();
  return { root, get, flush, click, save, before, bridge };
}

it('shows the exact wall, auditions without a world action and buys the chosen model once', async () => {
  const { root, get, flush, click, save, before, bridge } = await openShop({ rich: true });
  const guitars = [...root.querySelectorAll<HTMLElement>('.ocha-wall [data-product-id]')];
  expect(guitars.map(el => el.dataset.productId)).toEqual(getShopFront(before)!.items.map(item => item.id));
  expect(get('[data-ocha-store]').textContent).not.toMatch(/LLM|模型|world_actions|打包费/);
  for (const art of root.querySelectorAll('.ocha-guitar'))
    for (const [, id] of art.outerHTML.matchAll(/(?:url\(#|href="#)([\w-]+)/g))
      expect(art.querySelector('[id="'+id+'"]'), id).toBeTruthy();
  await click('[data-product-id="'+STARTER_GUITAR_ITEM_ID+'"]');
  expect(get('[data-closeup="true"]')).toBeTruthy();
  await click('[data-ocha-chord]');
  await flush(350);
  expect(get('[data-ocha-pitch]').textContent).toBe('Em');
  await click('[data-product-id="'+ESP_ULTRATONE_ITEM_ID+'"]');
  expect(get('[data-closeup="true"]')).toBeNull();
  await click('[data-ocha-string="4"]');
  expect(get('[data-ocha-pitch]').textContent).toBe('B3');
  await click('[data-ocha-mode="buy"]');
  await click('[data-store-quantity="3"]');
  const quote = getPurchaseQuote(before,ESP_ULTRATONE_ITEM_ID,3);
  expect(get('[data-ocha-buy]').textContent).toContain('¥1,254,000');
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
  const buy = get('[data-ocha-buy]');
  buy.click(); buy.click();
  await flush(1700);
  expect(get('[data-purchase-receipt]')?.textContent).toContain('已放入背包');
  expect(get('[data-product-owned]').textContent).toContain('3 把');
  const after = bridge.load();
  expect(after.inventory.find(row => row.itemId === ESP_ULTRATONE_ITEM_ID)?.quantity).toBe(quote.owned + quote.unitsAdded);
  expect(after.player.balance).toBe(before.player.balance - quote.totalPrice);
  expect(after.clock).toEqual(before.clock);
  expect(save).toHaveBeenCalledTimes(1);
  get('.ocha-bag summary').click();
  await flush();
  expect(get('[data-inventory-product="'+ ESP_ULTRATONE_ITEM_ID +'"]')).toBeTruthy();
  const practice = getUseItemQuote(after, ESP_ULTRATONE_ITEM_ID);
  await click('[data-inventory-product="'+ ESP_ULTRATONE_ITEM_ID +'"] [aria-label="使用ESP Ultratone"]');
  await flush(1700);
  const used = bridge.load();
  expect(gameMinute(used)-gameMinute(after)).toBe(practice.minutes);
  expect(used.inventory).toEqual(after.inventory);
  expect(used.player.balance).toBe(after.player.balance);
  expect(save).toHaveBeenCalledTimes(2);
});

it.each(['ochanomizu-try-instrument','ochanomizu-restring','major-job-music-demo'])('settles %s at the real quote and duration', async id => {
  const { get, flush, click, save, before, bridge } = await openShop({ qualified:true });
  const quote = getLocationServiceQuote(before, id);
  expect(quote.blockedReason).toBeNull();
  await click('[data-ocha-mode="'+id+'"]');
  expect(save).not.toHaveBeenCalled();
  await click('[data-ocha-store] [data-use-location-service="'+id+'"]');
  await flush(1700);
  expect(get('[data-location-service-receipt]')?.textContent).toContain(quote.service!.label+'完成');
  const after = bridge.load();
  expect(gameMinute(after)-gameMinute(before)).toBe(quote.minutes);
  expect(after.player.balance).toBe(quote.playerAfter.balance);
  expect(after.inventory).toEqual(before.inventory);
  expect(save).toHaveBeenCalledTimes(1);
});

it('keeps capacity, wallet and theory requirements, and cancels without a receipt', async () => {
  const { get, click, flush, before, bridge, save } = await openShop({ full: true, event: true });
  await click('[data-ocha-mode="major-job-music-demo"]');
  expect(get('[data-ocha-blocked]').textContent).toContain('基础乐理');
  expect(get('.ocha-action').disabled).toBe(true);
  await click('[data-ocha-mode="buy"]');
  expect(get('[data-ocha-blocked]').textContent).toContain(String(INVENTORY_ITEM_LIMIT));
  expect(get('.ocha-action').disabled).toBe(true);
  await click('[data-product-id="'+ESP_ULTRATONE_ITEM_ID+'"]');
  expect(get('[data-ocha-blocked]').textContent).toContain('余额不足');
  expect(get('.ocha-action').disabled).toBe(true);
  await click('[data-ocha-mode="ochanomizu-restring"]');
  await click('.ocha-action');
  await flush(1600);
  expect(get('[data-interaction-reject]')).toBeTruthy();
  handle!.actions.cancelInteraction!();
  await flush(300);
  expect(get('[data-location-service-receipt]')).toBeNull();
  expect(get('.ocha-action').disabled).toBe(false);
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
});

it('filters jobs by major and blocks services that would overrun closing', async () => {
  const { get, click, save } = await openShop({ music:false, late:true });
  expect(get('[data-ocha-mode="major-job-music-demo"]')).toBeNull();
  for (const id of ['ochanomizu-try-instrument', 'ochanomizu-restring']) {
    await click('[data-ocha-mode="'+id+'"]');
    expect(get('[data-ocha-blocked]').textContent).toContain('打烊只剩 19 分钟');
    expect(get('.ocha-action').disabled).toBe(true);
  }
  expect(save).not.toHaveBeenCalled();
});

it('tracks each crossed string and releases the local amp when leaving the audition desk', async () => {
  const { get, click, save, bridge, before, flush } = await openShop();
  const notes: number[] = [];
  const close = vi.fn(async () => {});
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} };
  class Node {
    connect(destination: Node) { return destination; }
    disconnect() {}
    start() {}
    stop() {}
    setPeriodicWave() {}
    frequency = param;
    gain = param;
  }
  vi.stubGlobal('AudioContext', class {
    state = 'running'; currentTime = 0; close = close;
    createPeriodicWave() {}
    createGain() { return new Node(); }
    createBiquadFilter() { return new Node(); }
    createOscillator() {
      const n = new Node();
      n.frequency = { ...param, exponentialRampToValueAtTime: (...args: number[]) => { notes.push(args[0]); } };
      return n;
    }
  });
  const deck = get('.ocha-board');
  vi.spyOn(deck, 'getBoundingClientRect').mockReturnValue(new DOMRect(10,20,240,82));
  const finger = async (type: string, clientX: number) => {
    deck.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { button:0, isPrimary:true, pointerId:1, clientX }));
    await flush();
  };
  await finger('pointerdown',22);
  await finger('pointermove',248);
  await finger('pointerup',248);
  await finger('pointermove',19);
  expect(notes.map(Math.round)).toEqual([82,110,147,196,247,330]);
  expect(get('[data-ocha-pitch]').textContent).toBe('E4');
  expect(get('.ocha-audio-note')).toBeNull();
  await click('[data-ocha-mode="buy"]');
  expect(close).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
  expect(bridge.load()).toEqual(before);
});
