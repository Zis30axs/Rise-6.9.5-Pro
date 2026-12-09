import { afterEach, expect, it, vi } from 'vitest';
import { createApp, nextTick, reactive, toRaw, type App as VueApp } from 'vue';
import App from '../src/frontend/App.vue';
import WardrobePanel from '../src/frontend/WardrobePanel.vue';
import type { ShellActions, ShellModel, WorldAction } from '../src/frontend/types';
import { MYGO_RAIN_BOOK_ID } from '../src/runtime/book-reading';
import type { Live2dPackStatus } from '../src/runtime/live2d-pack';
import { createInitialState, reduceState } from '../src/runtime/model';
import { addCustomProtagonist, enableProtagonists } from '../src/runtime/protagonist-world';

let app: VueApp | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.replaceChildren();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function modelFor(state = createInitialState()) {
  return reactive({ state, busy: false, mode: 'demo', notice: '', phoneContactUnread: [], memoryScope: 'wardrobe-ui' } as unknown as ShellModel);
}

function makeRoot() {
  const root = document.createElement('div');
  document.body.append(root);
  return root;
}

async function click(root: HTMLElement, selector: string) {
  const target = root.querySelector<HTMLButtonElement>(selector);
  expect(target, selector).not.toBeNull();
  expect(target?.disabled, selector).toBe(false);
  target!.click();
  await nextTick();
  await nextTick();
}

it('opens a book and its equipment actions without expanding or scrolling the dock or the personal panel', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const state = createInitialState();
  state.inventory.push({ itemId: MYGO_RAIN_BOOK_ID, quantity: 1 });
  const model = modelFor(state);
  const dispatch = vi.fn((action: WorldAction) => { model.state = reduceState(toRaw(model.state), action); });
  const root = makeRoot();
  app = createApp(App, { model, actions: { dispatch } as unknown as ShellActions });
  app.mount(root);

  const backpack = '.tool-dock-shortcuts [data-inventory-entry]';
  await click(root, backpack);
  const body = root.querySelector<HTMLElement>('[data-me-panel] .pn-body')!;
  expect(body.firstElementChild?.matches('[data-inventory-panel]')).toBe(true);
  expect(root.querySelector(backpack)?.getAttribute('aria-pressed')).toBe('true');
  const book = '[data-inventory-product="' + MYGO_RAIN_BOOK_ID + '"]';
  expect(root.querySelector(book + ' [data-book-reading]')?.textContent).toContain('0/4h');
  await click(root, book + ' [data-equip-slot="permanent-1"]');
  expect(dispatch).toHaveBeenCalledWith({ type: 'equip_item', itemId: MYGO_RAIN_BOOK_ID, slot: 'permanent-1' });
  expect(root.querySelector(book + ' [data-book-reading]')?.textContent).toContain('阅读中');

  await click(root, '[data-me-tab="assets"]');
  expect(root.querySelector('[data-idcard-entry]')).not.toBeNull();
  body.scrollTop = 160;
  await click(root, backpack);
  expect(body.scrollTop).toBe(0);
  await click(root, '.tool-dock [data-nav-item="me"]');
  expect(root.querySelector('[data-me-tab="body"]')?.getAttribute('aria-selected')).toBe('true');
});

it('uses the live pack, keeps saved details, and does not offer somebody else’s clothes', async () => {
  const models: Live2dPackStatus['models'] = [
    { id: 'school', person: 'soyo', label: '冬季制服', description: '深色外套与长裙', tags: ['school', 'warm'], definitionSha: null, bundledSoyo: false },
    { id: 'casual', person: 'soyo', label: '周末针织套装', description: '白色针织衫与长裙', tags: ['casual'], definitionSha: null, bundledSoyo: false },
    { id: 'sakiko', person: 'sakiko', label: '祥子的演出服', description: '深色礼服', tags: ['performance'], definitionSha: null, bundledSoyo: false },
  ];
  let status: Live2dPackStatus = { installed: true, enabled: true, generation: 1, pack: 'wardrobe-ui', models };
  let packChanged: (() => void) | undefined;
  vi.stubGlobal('__UC_LIVE2D__', {
    status: () => status,
    subscribe: (listener: () => void) => { packChanged = listener; return () => { packChanged = undefined; }; },
  });
  const state = createInitialState();
  state.wardrobe = { soyo: { outfitId: 'school', category: 'school', details: { accessories: '银色发夹' } } };
  const model = modelFor(state);
  const dispatch = vi.fn((action: WorldAction) => { model.state = reduceState(toRaw(model.state), action); });
  const root = makeRoot();
  app = createApp(WardrobePanel, { model, actions: { dispatch } as unknown as ShellActions });
  app.mount(root);

  const current = () => root.querySelector('[data-wardrobe-current]')?.textContent;
  expect(current()).toContain('冬季制服');
  expect(current()).toContain('银色发夹');
  expect(root.querySelectorAll('[data-wardrobe-outfit]')).toHaveLength(2);
  await click(root, '[data-wardrobe-filter="casual"]');
  expect(root.querySelectorAll('[data-wardrobe-outfit]')).toHaveLength(1);
  await click(root, '[data-wardrobe-outfit="casual"] button');
  expect(dispatch).toHaveBeenCalledExactlyOnceWith({ type: 'wardrobe_choose', outfitId: 'casual' });
  expect(current()).toContain('周末针织套装');
  expect(current()).toContain('银色发夹');

  status = { ...status, enabled: false, generation: 2 };
  packChanged?.();
  await nextTick();
  expect(root.querySelectorAll('[data-wardrobe-outfit]')).toHaveLength(0);
  expect(root.querySelector('[data-wardrobe-empty]')?.textContent).toContain('启用');
  expect(current()).toContain('周末针织套装');

  model.state = addCustomProtagonist(enableProtagonists(toRaw(model.state)), { name: '夕凪', description: '' });
  await nextTick();
  expect(root.textContent).toContain('夕凪');
  expect(current()).toContain('暂无衣着记录');
  expect(current()).not.toContain('银色发夹');
  expect(root.querySelectorAll('[data-wardrobe-outfit]')).toHaveLength(0);
});
