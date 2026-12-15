import { afterEach, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createDemoHost } from '../src/frontend/demo';
import { mountShell } from '../src/frontend/lifecycle';
import { protagonistPhotos } from '../src/frontend/protagonist-photos';
import { getPurchaseQuote, getShopFront, INVENTORY_ITEM_LIMIT } from '../src/runtime/convenience-store';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

let app: ReturnType<typeof mountShell> | undefined;
afterEach(() => {
  app?.dispose();
  app = undefined;
  document.body.replaceChildren();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function visit({ width = 390, height = 844, full = false, event = false, custom = false, avatar = '' } = {}) {
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('innerHeight', height);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: width === 320, addEventListener() {}, removeEventListener() {} }));
  const start = createInitialState();
  start.clock = { day: 4, hour: 12, minute: 0 };
  if (full) start.inventory.push({ itemId: 'goods-handmade-clip', quantity: INVENTORY_ITEM_LIMIT });
  const world = enableProtagonists(start);
  const player = custom
    ? reduceState(world, { type: 'add_custom_protagonist', profile: { name: '林岬', description: '喜欢拍照。', avatar } })
    : world;
  const student = reduceState(player, { type: 'choose_academics', majorId: 'music' });
  const bridge = createDemoHost().createBridge();
  bridge.save(reduceState(student, { type: 'novel_travel', locationId: 'harajuku-pop-up' }));
  const before = bridge.load();
  const save = vi.spyOn(bridge, 'save');
  app = mountShell(window, window, bridge, () => {});
  vi.spyOn(Math, 'random').mockReturnValue(event ? .01 : .99);
  const root = document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  const button = (selector: string) => {
    const found = root.querySelector<HTMLButtonElement>(selector);
    expect(found, selector).toBeTruthy();
    return found!;
  };
  const flush = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); await nextTick(); };
  const click = async (selector: string) => {
    const el = button(selector);
    expect(el.disabled, selector).toBe(false);
    vi.advanceTimersByTime(1);
    el.click();
    await flush();
  };
  await flush();
  const sheet = root.querySelector<HTMLDialogElement>('[data-here-strip]')!;
  sheet.showModal ??= () => { sheet.open = true; };
  sheet.close ??= () => { sheet.open = false; };
  await click('[data-here-open]');
  expect(sheet.open).toBe(true);
  await click('[data-here-strip] [data-store-entry]');
  expect(sheet.open).toBe(false);
  expect(root.querySelector('[data-shop="harajuku-pop-up"] [data-harajuku-store]')).toBeTruthy();
  return { root, bridge, save, before, button, click, flush };
}

it.each([[320, 568], [390, 844], [1280, 800]])('inspects all pieces and settles only once through the real shell at %i×%i', async (width, height) => {
  const { root, before, bridge, save, click, button, flush } = await visit({ width, height });
  const shop = getShopFront(before)!;
  expect(Array.from(root.querySelectorAll<HTMLElement>('.hj-rail button'), el => el.dataset.productId)).toEqual(shop.items.map(item => item.id));
  const art = button('.hj-window');
  const ids = Array.from(art.querySelectorAll('[id]'), node => node.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const link of root.querySelector('.hj-paper')!.innerHTML.matchAll(/(?:url\(#|href="#)([\w-]+)/g)) {
    expect(ids).toContain(link[1]);
  }
  for (const [id, face] of [['goods-handmade-clip', 'clip'], ['goods-print-handkerchief', 'cloth'], ['goods-photo-sticker', 'booth']]) {
    await click('[data-product-id="'+id+'"]');
    const stage = '[data-inspect-art="'+face+'"]';
    expect(art.getAttribute('aria-pressed')).toBe('false');
    await click(stage);
    expect(art.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('.hj-object use')?.getAttribute('href')).toContain(face + '-back');
    if (face === 'booth') expect(art.querySelector('image')?.getAttribute('href')).toBe(protagonistPhotos.soyo);
    await click(stage);
  }
  await click('[data-store-quantity="3"]');
  const quote = getPurchaseQuote(before, 'goods-photo-sticker', 3);
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
  const buy = button('[data-harajuku-buy]');
  expect(buy.getAttribute('aria-label')).toBe('购买大头贴，3张，共1500日元');
  vi.advanceTimersByTime(1);
  buy.click(); buy.click();
  await flush(1700);
  expect(root.querySelector('[data-purchase-receipt]')?.textContent).toContain('已放入背包');
  expect(save).toHaveBeenCalledTimes(1);
  const after = bridge.load();
  expect(after.player.balance).toBe(before.player.balance - quote.totalPrice);
  expect(after.clock).toEqual(before.clock);
  expect(after.inventory.find(row => row.itemId === quote.item!.id)?.quantity).toBe(quote.owned + quote.unitsAdded);
  expect(root.querySelector('.hj-print')).toBeTruthy();
  expect(root.querySelector('.hj-paper')?.textContent).not.toMatch(/world_actions|模型|手动触发|打包费|kcal/);
  button('.hj-bag summary').click(); await flush();
  expect(root.querySelector('[data-inventory-product="goods-photo-sticker"] [data-inventory-quantity]')?.textContent).toBe('3 张');
});

it('does not write a purchase on capacity or a cancelled event', async () => {
  const { root, before, bridge, save, click, button, flush } = await visit({ full: true, event: true });
  const buy = button('[data-harajuku-buy]');
  expect(buy.disabled).toBe(true);
  expect(root.querySelector('[data-store-blocked]')?.textContent).toContain(String(INVENTORY_ITEM_LIMIT));
  await click('[data-product-id="goods-print-handkerchief"]');
  expect(buy.disabled).toBe(false);
  await click('[data-harajuku-buy]');
  await flush(1500);
  expect(root.querySelector('[data-interaction-reject]')).toBeTruthy();
  expect(buy.disabled).toBe(true);
  app!.actions.cancelInteraction!(); await flush(300);
  expect(root.querySelector('[data-purchase-receipt]')).toBeNull();
  expect(buy.disabled).toBe(false);
  expect(save).not.toHaveBeenCalled();
  expect(bridge.load()).toEqual(before);
});

it('blocks over-budget quantities and separates a swipe, a tap and keyboard selection', async () => {
  const { before, bridge, save, click, button, flush } = await visit();
  await click('[data-store-quantity="5"]');
  expect(button('[data-harajuku-buy]').disabled).toBe(true);
  expect(button('[data-store-blocked]').textContent).toContain('余额不足');
  const stage = button('.hj-window');
  for (const [type, x] of [['pointerdown', 210], ['pointermove', 145], ['pointerup', 110]] as const) {
    const ev = new Event(type, { bubbles: true });
    Object.assign(ev, { isPrimary: true, button: 0, pointerId: 5, clientX: x, clientY: 130 });
    vi.advanceTimersByTime(1); stage.dispatchEvent(ev); await flush();
  }
  stage.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); await flush();
  expect(stage.dataset.inspectArt).toBe('cloth');
  expect(stage.getAttribute('aria-pressed')).toBe('false');
  expect(stage.querySelector('.hj-held')).toBeNull();
  await click('.hj-window');
  expect(stage.getAttribute('aria-pressed')).toBe('true');
  stage.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); await flush();
  expect(stage.dataset.inspectArt).toBe('clip');
  expect(stage.getAttribute('aria-pressed')).toBe('false');
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
  await click('[data-store-quantity="1"]');
  await click('[data-harajuku-buy]'); await flush(1700);
  await click('[data-product-id="goods-print-handkerchief"]');
  await click('[data-harajuku-buy]'); await flush(1700);
  const after = bridge.load();
  expect(after.player.balance).toBe(before.player.balance - 1800 - 1200);
  expect(after.inventory.find(row => row.itemId === 'goods-handmade-clip')?.quantity).toBe(1);
  expect(after.inventory.find(row => row.itemId === 'goods-print-handkerchief')?.quantity).toBe(1);
  expect(save).toHaveBeenCalledTimes(2);
});

it.each(['', 'User%20Avatars/portrait.png'])('uses the current Persona for the preview, with an initial fallback (%s)', async avatar => {
  const { before, bridge, save, root, click } = await visit({ custom: true, avatar });
  await click('[data-product-id="goods-photo-sticker"]');
  await click('[data-inspect-art="booth"]');
  const photo = root.querySelector('.hj-scene image');
  expect(photo?.getAttribute('href')).toBe(avatar || undefined);
  if (avatar) {
    expect(root.querySelector('.hj-scene')?.textContent).not.toContain('林');
    photo!.dispatchEvent(new Event('error'));
    await nextTick();
    expect(root.querySelector('.hj-scene image')).toBeNull();
  }
  expect(root.querySelector('.hj-scene')?.textContent).toContain('林');
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
});
