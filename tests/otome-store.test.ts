import { nextTick } from 'vue';
import { afterEach, expect, it, vi } from 'vitest';
import { createDemoHost } from '../src/frontend/demo';
import { mountShell } from '../src/frontend/lifecycle';
import { getPurchaseQuote, getShopFront, INVENTORY_ITEM_LIMIT } from '../src/runtime/convenience-store';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

let handle: ReturnType<typeof mountShell> | undefined;
afterEach(() => {
  handle?.dispose(); handle = undefined;
  document.body.replaceChildren(); localStorage.clear();
  vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
});

async function visit(width = 390, height = 844, full = false, roll = .99) {
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('innerWidth', width); vi.stubGlobal('innerHeight', height);
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: width === 320, addEventListener() {}, removeEventListener() {} }));
  const base = createInitialState();
  base.clock = { day:4, hour:12, minute:0 };
  if (full) base.inventory.push({ itemId: 'goods-acrylic-stand', quantity: INVENTORY_ITEM_LIMIT });
  const student = reduceState(enableProtagonists(base), { type:'choose_academics', majorId:'music' });
  const bridge = createDemoHost().createBridge();
  bridge.save(reduceState(student, { type:'novel_travel', locationId:'otome-road' }));
  const before = bridge.load();
  const shop = getShopFront(before)!;
  const save = vi.spyOn(bridge, 'save');
  handle = mountShell(window, window, bridge, () => {});
  vi.spyOn(Math, 'random').mockReturnValue(roll);
  const root = document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  const get = (selector: string) => root.querySelector<HTMLButtonElement>(selector)!;
  const flush = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); await nextTick(); };
  const click = async (selector: string) => {
    const button = get(selector);
    expect(button, selector).toBeTruthy(); expect(button.disabled, selector).toBe(false);
    vi.advanceTimersByTime(1); button.click(); await flush();
  };
  await flush();
  const here = root.querySelector<HTMLDialogElement>('[data-here-strip]')!;
  here.showModal ??= () => { here.open = true; };
  here.close ??= () => { here.open = false; };
  await click('[data-here-open]');
  await click('[data-here-strip] [data-store-entry]');
  expect(here.open).toBe(false);
  expect(get('[data-shop="otome-road"] [data-otome-store]')).toBeTruthy();
  return { before, bridge, shop, root, save, get, flush, click };
}

it.each([[320,568],[390,844],[1280,800],[1440,900]])('inspects three sealed / display pieces, then settles one purchase at %i×%i', async (w,h) => {
  const { before, bridge, shop, root, save, get, click, flush } = await visit(w,h);
  const pieces = Array.from(root.querySelectorAll<HTMLElement>('.otome-piece'));
  expect(pieces.map(el => el.dataset.productId)).toEqual(shop.items.map(item => item.id));
  const ids = Array.from(root.querySelectorAll('.otome-art [id]'), e => e.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const art of root.querySelectorAll<SVGElement>('.otome-art')) {
    for (const link of art.outerHTML.matchAll(/(?:url\(#|href="#)([\w-]+)/g)) {
      expect(art.querySelector('[id="' + link[1] + '"]'), link[1]).toBeTruthy();
    }
  }
  const same = () => expect(bridge.load()).toEqual(before);
  await click('[data-piece="0"]');
  expect(get('[data-close-up="true"]')).toBeTruthy();
  await click('.otome-next'); expect(get('[data-otome-detail="goods-doujinshi"]')).toBeTruthy();
  await click('.otome-next'); expect(get('[data-otome-detail="goods-badge-blind"]')).toBeTruthy();
  await click('[data-piece="2"]');
  expect(get('[data-close-up="false"]')).toBeTruthy();
  get('[data-piece="2"]').dispatchEvent(new KeyboardEvent('keydown', { key:'ArrowLeft', bubbles:true }));
  await flush();
  expect(get('[data-otome-detail="goods-doujinshi"]')).toBeTruthy();
  await click('[data-store-quantity="3"]');
  expect(get('[data-store-buy]').getAttribute('aria-label')).toBe('购买同人志，3本，共2400日元');
  const quote = getPurchaseQuote(before, 'goods-doujinshi', 3);
  expect(save).not.toHaveBeenCalled(); same();
  vi.advanceTimersByTime(1);
  const buy = get('[data-store-buy]');
  buy.click(); buy.click(); await flush(1700);
  expect(get('[data-purchase-receipt]')?.textContent).toContain('已放入背包');
  expect(get('[data-product-owned]').textContent).toContain('3 本');
  const after = bridge.load();
  expect(after.player.balance).toBe(before.player.balance - quote.totalPrice);
  expect(after.inventory.find(row => row.itemId === quote.item!.id)?.quantity).toBe(quote.owned + quote.unitsAdded);
  expect(after.clock).toEqual(before.clock);
  expect(save).toHaveBeenCalledTimes(1);
  expect(get('[data-otome-store]').textContent).not.toMatch(/world_actions|LLM|模型|已保存|拆开盲盒|打包费/);
  get('.otome-bag summary').click(); await flush();
  expect(get('[data-inventory-product="goods-doujinshi"] [data-inventory-quantity]').textContent).toContain('3 本');
});

it('blocks a full backpack while permitting inspection of a sealed blind box', async () => {
  const { before, bridge, save, get, click } = await visit(390,844,true);
  expect(get('[data-store-buy]').disabled).toBe(true);
  expect(get('.otome-block').textContent).toContain(String(INVENTORY_ITEM_LIMIT));
  await click('[data-piece="2"]');
  expect(get('[data-store-buy]').disabled).toBe(false);
  expect(get('.otome-description').textContent).toContain('不知道');
  expect(bridge.load()).toEqual(before); expect(save).not.toHaveBeenCalled();
});

it('respects the wallet and a cancelled native event with no false receipt', async () => {
  const { before, bridge, save, get, click, flush } = await visit(390,844,false,.01);
  await click('[data-store-quantity="5"]');
  expect(get('[data-store-buy]').disabled).toBe(true);
  expect(get('.otome-block').textContent).toContain('余额不足');
  await click('[data-store-quantity="1"]');
  await click('[data-store-buy]');
  await flush(1600);
  expect(get('[data-interaction-reject]')).toBeTruthy();
  expect(get('[data-purchase-receipt]')).toBeNull();
  handle!.actions.cancelInteraction!(); await flush(300);
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled(); expect(get('[data-purchase-receipt]')).toBeNull();
  expect(get('[data-store-buy]').disabled).toBe(false);
});

it('swipes to the next piece without also opening it, then buys a sealed badge box and a stand', async () => {
  const { before, bridge, root, get, click, save, flush } = await visit();
  const target = get('[data-piece="0"]');
  for (const [type, x] of [['pointerdown',90], ['pointerup',180]] as const) {
    const ev = new Event(type, { bubbles:true });
    Object.assign(ev, { isPrimary:true, button:0, pointerId:5, clientX:x, clientY:130 });
    vi.advanceTimersByTime(1); target.dispatchEvent(ev); await flush();
  }
  target.dispatchEvent(new MouseEvent('click', { bubbles:true, detail:1 })); await flush();
  expect(root.querySelector('[data-close-up="false"] [data-otome-detail="goods-badge-blind"]')).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  await click('[data-store-buy]'); await flush(1700);
  expect(bridge.load().inventory.find(row => row.itemId === 'goods-badge-blind')?.quantity).toBe(1);
  await click('[data-piece="0"]');
  await click('[data-store-buy]'); await flush(1700);
  const after = bridge.load();
  expect(after.inventory.find(row => row.itemId === 'goods-acrylic-stand')?.quantity).toBe(1);
  expect(after.player.balance).toBe(before.player.balance - 550 - 1500);
  expect(after.clock).toEqual(before.clock);
  expect(save).toHaveBeenCalledTimes(2);
});
