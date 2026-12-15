import { nextTick } from 'vue';
import { afterEach, expect, it, vi } from 'vitest';
import { createDemoHost } from '../src/frontend/demo';
import { mountShell } from '../src/frontend/lifecycle';
import { getAcademicStudyQuote } from '../src/runtime/academics';
import { getPurchaseQuote, getShopFront, INVENTORY_ITEM_LIMIT } from '../src/runtime/convenience-store';
import { bookReadingProgress, MYGO_RAIN_BOOK_ID } from '../src/runtime/book-reading';
import { getLocationServiceQuote } from '../src/runtime/location-services';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';

let handle: ReturnType<typeof mountShell> | undefined;
afterEach(() => {
  handle?.dispose(); handle = undefined;
  vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
  localStorage.clear(); document.body.replaceChildren();
});

// Use the shell's real demo bridge: dispatch saves equipment immediately; interact rejects it.
async function visit({ full = false, late = false, event = false, qualified = false, novice = false, poor = false } = {}) {
  vi.useFakeTimers();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const initial = createInitialState();
  initial.clock = { day: 4, hour: 12, minute: 0 };
  if (poor) initial.player.balance = 100;
  if (full) initial.inventory.push({ itemId: MYGO_RAIN_BOOK_ID, quantity: INVENTORY_ITEM_LIMIT });
  const student = reduceState(enableProtagonists(initial), { type:'choose_academics', majorId:qualified || novice ? 'chinese-literature' : 'music' });
  if (qualified) {
    const academic = student.academics!;
    const subject = academic.subjects.find(row => row.subjectId === 'literature-classical')!;
    subject.points = 120;
    academic.lastGain = { subjectId:subject.subjectId, minutes:120, points:120, totalPoints:120, at:'第 3 天 15:30',
      outcome:null, channel:null, interactionId:null, energyConsumed:null, moraleChange:null, stressChange:null };
  }
  let state = reduceState(student, { type:'novel_travel', locationId:'jinbocho-books' });
  if (late) {
    for (let m = 18 * 60 + 45 - state.clock.hour * 60 - state.clock.minute; m > 0; m -= 120)
      state = reduceState(state, { type:'wait', minutes:Math.min(120,m) });
  }
  const bridge = createDemoHost().createBridge();
  bridge.save(state);
  const before = bridge.load();
  const save = vi.spyOn(bridge, 'save');
  handle = mountShell(window, window, bridge, () => {});
  vi.spyOn(Math, 'random').mockReturnValue(event ? .01 : .99);
  const root = document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  const get = (s: string) => root.querySelector<HTMLButtonElement>(s)!;
  const flush = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); await nextTick(); };
  const click = async (s: string, ms = 0) => {
    const button = get(s);
    expect(button, s).toBeTruthy();
    expect(button.disabled, s).toBe(false);
    vi.advanceTimersByTime(1); button.click();
    await flush(ms);
  };
  await flush();
  const dialog = root.querySelector<HTMLDialogElement>('[data-here-strip]')!;
  dialog.showModal ??= () => { dialog.open = true; };
  dialog.close ??= () => { dialog.open = false; };
  await click('[data-here-open]');
  expect(get('[data-here-strip] [data-book-reading-entry]')).toBeTruthy();
  await click('[data-here-strip] [data-store-entry]');
  expect(get('[data-shop="jinbocho-books"] [data-jinbocho]')).toBeTruthy();
  return { root, before, bridge, save, get, flush, click };
}

it('previews every actual book without saving and buys three copies once through the real shop', async () => {
  const { root, before, bridge, save, get, flush, click } = await visit();
  const shop = getShopFront(before)!;
  expect([...root.querySelectorAll<HTMLElement>('[data-jinbocho] [data-product-id]')].map(el => el.dataset.productId))
    .toEqual(shop.items.map(item => item.id));
  const covers = new Set<string>();
  for (const item of shop.items) {
    await click('[data-product-id="' + item.id + '"]');
    expect(get('[data-cover-id="' + item.id + '"] h2').getAttribute('aria-label')).toBe(item.name);
    expect(get('.jb-info').textContent).toContain(item.description);
    covers.add(get('.jb-front svg').innerHTML);
    await click('.jb-jacket');
    expect(get('.jb-jacket').getAttribute('aria-pressed')).toBe('true');
    await click('.jb-jacket');
  }
  expect(covers.size).toBe(shop.items.length);
  await click('[data-product-id="book-night-train"]');
  await click('[data-store-quantity="3"]');
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
  const quote = getPurchaseQuote(before, 'book-night-train', 3);
  expect(get('[data-jb-buy]').getAttribute('aria-label')).toContain('3本，共' + quote.totalPrice);
  get('[data-jb-buy]').click(); get('[data-jb-buy]').click();
  await flush(1650);
  expect(save).toHaveBeenCalledTimes(1);
  expect(get('[data-purchase-receipt]').textContent).toContain('已放入背包');
  const after = bridge.load();
  expect(after.player.balance).toBe(before.player.balance - quote.totalPrice);
  expect(after.inventory.find(row => row.itemId === 'book-night-train')?.quantity).toBe(3);
  expect(after.clock).toEqual(before.clock);
  expect(get('[data-jinbocho]').textContent).not.toMatch(/LLM|模型|world_actions|后续事件|打包费|kcal/);
});

it('equips and removes a book in the native backpack, including save failures, with no time charge', async () => {
  const { before, bridge, save, get, click } = await visit();
  await click('[data-jb-buy]', 1500);
  await click('[data-book-tab="bag"]');
  const row = '[data-inventory-product="' + MYGO_RAIN_BOOK_ID + '"] ';
  await click(row + '[data-equip-slot="permanent-2"]');
  expect(bridge.load().inventory.find(r => r.itemId === MYGO_RAIN_BOOK_ID)?.equipped).toBe('permanent-2');
  expect(get(row + '[data-book-reading]').textContent).toContain('阅读中');
  expect(get('[data-use-receipt]').textContent).toContain('常驻道具二');
  save.mockImplementationOnce(() => { throw Error('背包保存失败'); });
  await click(row + '[data-unequip-item]');
  expect(bridge.load().inventory.find(r => r.itemId === MYGO_RAIN_BOOK_ID)?.equipped).toBe('permanent-2');
  expect(get('[data-use-receipt]')).toBeNull();
  await click(row + '[data-unequip-item]');
  expect(bridge.load().inventory.find(r => r.itemId === MYGO_RAIN_BOOK_ID)?.equipped).toBeUndefined();
  expect(get('[data-use-receipt]').textContent).toContain('已收起');
  expect(bridge.load().clock).toEqual(before.clock);
});

it('uses the real quiet reading desk while the equipped manga progresses, and pause retains the partial hour', async () => {
  const { before, bridge, get, click, flush } = await visit();
  expect(get('.jb-reward').textContent).toContain('雨后天晴');
  await click('[data-jb-buy]', 1550);
  await click('[data-jb-equip]');
  const bought = bridge.load();
  expect(bookReadingProgress(bought, MYGO_RAIN_BOOK_ID)?.equipped).toBe(true);
  expect(bought.clock).toEqual(before.clock);
  await click('[data-book-tab="desk"]');
  const selector = get('[data-study-subject]');
  expect(selector.value).toBe('music-theory');
  expect(rootOptions(selector)).toBe(27);
  selector.value = 'math-calculus'; selector.dispatchEvent(new Event('change')); await flush();
  expect(get('[data-cross-outcomes]').textContent).toContain('困惑');
  selector.value = 'music-theory'; selector.dispatchEvent(new Event('change')); await flush();
  const quote = getAcademicStudyQuote(bought, { subjectId:'music-theory', optionId:'study-short' });
  expect(bridge.load()).toEqual(bought);
  await click('[data-jb-read]', 1600);
  const after = bridge.load();
  const gain = after.academics!.lastGain!;
  expect(gain).toMatchObject({ channel:'bookshop', subjectId:'music-theory' });
  expect(gain.minutes).toBeGreaterThanOrEqual(quote.minMinutes);
  expect(gain.minutes).toBeLessThanOrEqual(quote.maxMinutes);
  expect(gameMinute(after) - gameMinute(bought)).toBe(gain.minutes);
  expect(after.bookReading?.[MYGO_RAIN_BOOK_ID]?.minutes).toBe(gain.minutes);
  expect(get('[data-jb-study-receipt]').textContent).toContain('+' + gain.points);
  await click('[data-book-tab="shop"]');
  expect(get('[data-book-reading]').textContent).toContain(gain.minutes + '分');
  await click('[data-jb-equip]');
  expect(bookReadingProgress(bridge.load(), MYGO_RAIN_BOOK_ID)?.equipped).toBe(false);
  expect(bridge.load().bookReading).toEqual(after.bookReading);
});
function rootOptions(el: Element) { return el.querySelectorAll('option').length; }

it('blocks a full bag and late study; cancelling an optional event never advances the sale', async () => {
  const { before, bridge, save, get, click, flush } = await visit({ full:true, late:true, event:true });
  expect(get('[data-jb-buy]').disabled).toBe(true);
  expect(get('[data-store-blocked]').textContent).toContain(String(INVENTORY_ITEM_LIMIT));
  await click('[data-book-tab="desk"]');
  expect(get('[data-jb-read]').disabled).toBe(true);
  expect(get('[data-store-blocked]').textContent).toContain('关门');
  await click('[data-book-tab="shop"]');
  await click('[data-product-id="book-paper-wing"]');
  await click('[data-jb-buy]', 1500);
  expect(get('[data-interaction-reject]')).toBeTruthy();
  handle!.actions.cancelInteraction!(); await flush(50);
  expect(get('[data-purchase-receipt]')).toBeNull();
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
});

it('keeps cataloguing off the shelf for an unrelated major even on the right premises', async () => {
  const { before, get } = await visit();
  expect(get('[data-book-tab="job"]')).toBeNull();
  const serviceId = 'major-job-lit-catalog';
  expect(getLocationServiceQuote(before, serviceId).blockedReason).toContain('汉语言');
  expect(() => reduceState(before, { type:'location_service', serviceId })).toThrow(/汉语言/);
});

it('catalogues for the authorised student only and uses the registered shift quote', async () => {
  const { before, bridge, click, get, save } = await visit({ qualified:true });
  const serviceId = 'major-job-lit-catalog';
  const job = getLocationServiceQuote(before, serviceId);
  expect(job.blockedReason).toBeNull();
  await click('[data-book-tab="job"]');
  expect(get('.jb-job-card').textContent).toContain('古代文学');
  expect(save).not.toHaveBeenCalled();
  await click('[data-use-location-service="' + serviceId + '"]', 1550);
  expect(save).toHaveBeenCalledTimes(1);
  const after = bridge.load();
  expect(gameMinute(after) - gameMinute(before)).toBe(job.minutes);
  expect(after.player.balance).toBe(before.player.balance + job.payout);
  expect(after.player.energy).toBe(job.playerAfter.energy);
  expect(get('[data-location-service-receipt]').textContent).toContain(job.service!.label + '完成');
});

it('opens the native bag rather than replacing either occupied permanent slot', async () => {
  const { get, click, bridge } = await visit();
  for (const item of [MYGO_RAIN_BOOK_ID, 'book-night-train', 'book-after-curtain']) {
    await click('[data-product-id="' + item + '"]');
    await click('[data-jb-buy]', 1550);
    if (item !== 'book-after-curtain') await click('[data-jb-equip]');
  }
  const state = bridge.load();
  expect(state.inventory.filter(row => row.equipped).map(row => row.equipped).sort()).toEqual(['permanent-1','permanent-2']);
  expect(get('[data-jb-equip]').textContent).toContain('常驻栏已满');
  await click('[data-jb-equip]');
  expect(get('[data-inventory-product="book-after-curtain"]')).toBeTruthy();
  expect(bridge.load()).toEqual(state);
});

it('requires the original classical literature threshold and links an ineligible student to that subject', async () => {
  const { get, click, bridge, before } = await visit({ novice:true });
  await click('[data-book-tab="job"]');
  expect(get('[data-use-location-service="major-job-lit-catalog"]').disabled).toBe(true);
  expect(get('.jb-job-card').textContent).toContain('0 / 120');
  await click('.jb-job .jb-equip');
  expect(get('[data-study-subject]').value).toBe('literature-classical');
  expect(bridge.load()).toEqual(before);
});

it('honors an insufficient wallet without committing a sale', async () => {
  const { get, click, before, bridge, save } = await visit({ poor:true });
  await click('[data-store-quantity="5"]');
  expect(get('[data-jb-buy]').disabled).toBe(true);
  expect(get('[data-store-blocked]').textContent).toContain('余额不足');
  expect(bridge.load()).toEqual(before);
  expect(save).not.toHaveBeenCalled();
});
