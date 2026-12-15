import { nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDemoHost } from '../src/frontend/demo';
import { mountShell } from '../src/frontend/lifecycle';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { getPurchaseQuote, getShopFront, INVENTORY_ITEM_LIMIT } from '../src/runtime/convenience-store';

let shell: ReturnType<typeof mountShell> | undefined;
afterEach(() => {
  shell?.dispose();
  shell = undefined;
  document.body.replaceChildren();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const cartridge = 'goods-retro-cartridge';
const pad = 'goods-game-controller';
const toy = 'goods-capsule-toy';
async function atShop({ locationId = 'akihabara-games', event = false, full = false, late = false } = {}) {
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const start = createInitialState();
  start.clock = { day: 4, hour: late ? 21 : 12, minute: 0 };
  if (full) start.inventory.push({ itemId: cartridge, quantity: INVENTORY_ITEM_LIMIT });
  const student = reduceState(enableProtagonists(start), { type: 'choose_academics', majorId: 'music' });
  const host = createDemoHost();
  const bridge = host.createBridge();
  bridge.save(reduceState(student, { type: 'novel_travel', locationId }));
  const before = bridge.load();
  const save = vi.spyOn(bridge, 'save');
  const generate = vi.spyOn(bridge, 'generate');
  shell = mountShell(window, window, bridge, () => {});
  vi.spyOn(Math, 'random').mockReturnValue(event ? .01 : .99);
  const root = document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  const el = (selector: string) => root.querySelector<HTMLButtonElement>(selector)!;
  const flush = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); await nextTick(); };
  const click = async (selector: string) => {
    const button = el(selector);
    expect(button, selector).toBeTruthy();
    expect(button.disabled, selector).toBe(false);
    vi.advanceTimersByTime(1);
    button.click();
    await flush();
  };
  await flush();
  const sheet = root.querySelector<HTMLDialogElement>('[data-here-strip]')!;
  sheet.showModal ??= () => { sheet.open = true; };
  sheet.close ??= () => { sheet.open = false; };
  await click('[data-here-open]');
  if (!late) {
    await click('[data-here-strip] [data-store-entry]');
    expect(sheet.open).toBe(false);
    expect(el('[data-convenience-store]')?.dataset.shop).toBe(locationId);
  }
  return { root, el, flush, click, before, bridge, save, generate, host };
}

describe('秋叶原电器街 · 中古游戏店', () => {
  it('lets a player open the carton, try the pad and shake the sealed sample without buying', async () => {
    const { root, el, click, before, bridge, save, generate } = await atShop();
    const shop = getShopFront(before)!;
    expect(el('[data-akihabara-store]')).toBeTruthy();
    expect(Array.from(root.querySelectorAll<HTMLElement>('[data-product-id]'), e => e.dataset.productId))
      .toEqual(shop.items.map(product => product.id));
    expect(el('.aki-sign').textContent).toContain('10:00–21:00');
    expect(el('[data-aki-box]').getAttribute('aria-expanded')).toBe('false');
    await click('[data-aki-box]');
    expect(el('.aki-unboxed')).toBeTruthy();
    await click('.aki-hint');
    expect(el('.aki-unboxed')).toBeNull();
    await click('.aki-cycle.aki-right');
    await click('[data-aki-pad="color"]');
    expect(el('[data-aki-pad-result]').textContent).toContain('X键');
    await click('[data-aki-pad="direction"]');
    expect(el('[data-aki-pad-result]').textContent).toContain('右键');
    await click('[data-product-id="goods-capsule-toy"]');
    await click('[data-aki-sample]');
    expect(el('.aki-rattle')).toBeTruthy();
    expect(el('.aki-dispense')).toBeNull();
    expect(el('[data-purchase-receipt]')).toBeNull();
    const ids = Array.from(root.querySelectorAll('.aki-arcade [id]'), e => e.id);
    expect(new Set(ids).size).toEqual(ids.length);
    for (const use of root.querySelectorAll('.aki-arcade use')) expect(ids).toContain(use.getAttribute('href')!.slice(1));
    expect(el('[data-akihabara-store]').textContent).not.toMatch(/world_actions|LLM|已保存|额外抽奖|打包费/);
    expect(bridge.load()).toEqual(before);
    expect(save).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
  });

  it.each([[cartridge, 1], [pad, 1], [toy, 5]] as const)('settles exactly one native sale for %s × %i', async (id, count) => {
    const { root, el, click, before, bridge, save, flush, host } = await atShop();
    const offer = getPurchaseQuote(before, id, count);
    await click('[data-product-id="' + id + '"]');
    await click('[data-store-quantity="' + count + '"]');
    const buy = el('[data-aki-buy]');
    expect(buy.getAttribute('aria-label')).toContain('共' + offer.totalPrice + '日元');
    buy.click();
    buy.click();
    expect(el('[data-purchase-receipt]')).toBeNull();
    expect(el('.aki-dispense')).toBeNull();
    await flush(1700);
    const saved = bridge.load();
    expect(saved.player.balance).toEqual(before.player.balance - offer.totalPrice);
    expect(saved.inventory.find(row => row.itemId === id)?.quantity).toBe(offer.owned + offer.unitsAdded);
    expect(saved.clock).toEqual(before.clock);
    expect(host.createBridge().load()).toEqual(saved);
    expect(save).toHaveBeenCalledTimes(1);
    expect(root.querySelectorAll('.aki-dispense')).toHaveLength(id === toy ? count : 0);
    expect(el('[data-purchase-receipt]').textContent).toContain('已放入背包');
    await click('.aki-bag-toggle');
    expect(el('[data-inventory-product="' + id + '"] [data-inventory-quantity]').textContent).toContain(String(count));
    await click('.aki-bag-toggle');
    expect(el('[data-aki-preview]').dataset.akiPreview).toBe(id);
    expect(el('.aki-dispense')).toBeNull();
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('keeps a cancelled sale out of inventory, receipts and the machine chute', async () => {
    const { el, before, bridge, save, click, flush } = await atShop({ event: true });
    await click('[data-store-quantity="3"]');
    expect(el('[data-aki-buy]').disabled).toBe(true);
    expect(el('.aki-blocked').textContent).toContain('余额不足');
    await click('[data-product-id="' + toy + '"]');
    expect(el('[data-store-quantity="1"]').getAttribute('aria-pressed')).toBe('true');
    await click('[data-aki-buy]');
    await flush(1600);
    expect(el('[data-interaction-reject]')).toBeTruthy();
    await click('[data-interaction-cancel]');
    await flush(350);
    expect(el('.aki-dispense')).toBeNull();
    expect(el('[data-purchase-receipt]')).toBeNull();
    expect(el('[data-aki-buy]').disabled).toBe(false);
    expect(bridge.load()).toEqual(before);
    expect(save).not.toHaveBeenCalled();
  });

  it('blocks the full slot but still allows another product', async () => {
    const { el, click, save } = await atShop({ full: true });
    expect(el('[data-aki-buy]').disabled).toBe(true);
    expect(el('.aki-blocked').textContent).toContain(String(INVENTORY_ITEM_LIMIT));
    await click('[data-product-id="' + pad + '"]');
    expect(el('[data-aki-buy]').disabled).toBe(false);
    expect(save).not.toHaveBeenCalled();
  });

  it('stays closed outside current hours', async () => {
    const { el, save } = await atShop({ late: true });
    expect(el('[data-here-strip] [data-store-entry]').disabled).toBe(true);
    expect(el('[data-akihabara-store]')).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });

  it.each(['convenience', 'bookshop', 'residential-supermarket'])('leaves the classic %s shelf alone', async locationId => {
    const { el, save } = await atShop({ locationId });
    expect(el('.specialty-store')).toBeNull();
    expect(el('.convenience-store .store-products')).toBeTruthy();
    expect(save).not.toHaveBeenCalled();
  });
});
