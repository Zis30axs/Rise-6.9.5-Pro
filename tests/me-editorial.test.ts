import { afterEach, expect, it, vi } from 'vitest';
import { createApp, nextTick, reactive, toRaw, type App as VueApp } from 'vue';
import App from '../src/frontend/App.vue';
import soyoSummerProfile from '../assets/profile-portraits/soyo-summer.webp?inline';
import { createNewGameState, reduceState } from '../src/runtime/model';
import type { ShellActions, ShellModel, WorldAction } from '../src/frontend/types';

let app: VueApp | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

async function settle() { await nextTick(); await nextTick(); }
async function setup() {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  let state = createNewGameState();
  state = reduceState(state, { type:'choose_academics', majorId:'mathematics' });
  state = reduceState(state, { type:'switch_protagonist', target:'sakiko' });
  state = reduceState(state, { type:'choose_academics', majorId:'music' });
  state = reduceState(state, { type:'switch_protagonist', target:'soyo' });
  state.player.energy = 63;
  const model = reactive({ state, busy:false, mode:'demo', notice:'', phoneContactUnread:[], memoryScope:'me-editorial-ui' } as unknown as ShellModel);
  const dispatch = vi.fn((action: WorldAction) => { model.state = reduceState(toRaw(model.state), action); });
  const root = document.createElement('div');
  document.body.append(root);
  app = createApp(App, { model, actions:{ dispatch } as unknown as ShellActions });
  app.mount(root);
  const el = (selector:string) => root.querySelector<HTMLElement>(selector);
  async function click(selector:string) { expect(el(selector),selector).not.toBeNull(); el(selector)!.click(); await settle(); }
  await click('[data-nav-item="me"]');
  return {root, model, dispatch, el, click};
}

it('scopes the cover to the actual current protagonist and keeps the dossier open after acquisition of a new viewpoint', async () => {
  const { model, dispatch, el, click } = await setup();
  expect(el('.me-cover-copy h3')?.textContent).toBe('长崎素世');
  expect(el('[data-player-stat="energy"]')?.textContent).toBe('63');
  expect(el('.me-cover-portrait img')?.getAttribute('src')).toBe(soyoSummerProfile);
  await click('[data-me-tab="assets"]');
  await click('[data-me-switch]');
  expect(el('[data-me-switch-to="soyo"]')?.getAttribute('aria-current')).toBe('true');
  expect(el('[data-me-switch-to="custom"]')).toBeNull();
  await click('[data-me-switch-to="sakiko"]');
  expect(dispatch).toHaveBeenLastCalledWith({ type:'switch_protagonist',target:'sakiko' });
  expect(el('[data-me-panel]')?.dataset.meOwner).toBe('sakiko');
  expect(el('[data-me-tab="body"]')?.getAttribute('aria-selected')).toBe('true');
  expect(el('.me-cover-copy h3')?.textContent).toBe('丰川祥子');
  expect(el('.me-cover-portrait img')?.getAttribute('src')).not.toBe(soyoSummerProfile);
  expect(el('[data-player-stat="energy"]')?.textContent).toBe(String(model.state.player.energy));
  expect(el('.me-cover-major')?.textContent).toContain('音乐');
});

it('supports arrow-key navigation and opens the existing diary and auxiliary-model screens without dispatching an action', async () => {
  const { dispatch, el, click } = await setup();
  el('[data-me-tab="body"]')!.dispatchEvent(new KeyboardEvent('keydown', { key:'ArrowRight', bubbles:true }));
  await settle();
  expect(document.activeElement).toBe(el('[data-me-tab="carry"]'));
  expect(el('[data-inventory-panel]')).not.toBeNull();
  await click('[data-me-tab="body"]');
  await click('[data-me-journal]');
  expect(el('[data-note-subtab="journal"]')?.getAttribute('aria-selected')).toBe('true');
  expect(el('[data-status-section="recent"]')).not.toBeNull();
  await click('[data-me-model]');
  expect(el('[data-window="settings"] [data-story-api-mode]')).not.toBeNull();
  expect(document.activeElement).toBe(el('[data-story-api-mode]'));
  expect(dispatch).not.toHaveBeenCalled();
});
