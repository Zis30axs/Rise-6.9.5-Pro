import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, reactive, nextTick } from 'vue';
import TalentTree from '../src/frontend/TalentTree.vue';
import TalentTreeNative from '../src/frontend/TalentTreeNative.vue';
import { talentTree } from '../src/runtime/talent-catalog';
import { icons } from '../src/frontend/talent-icons';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { useNativeTalentTree } from '../src/frontend/talent-tree-host';
import { createNewGameState, reduceState } from '../src/runtime/model';

describe('天赋树 WebView 安全路径', () => {
  const top = {};
  const host = (userAgent: string, maxTouchPoints = 0, coarse = false) => ({
    self: top, top, navigator: { userAgent, maxTouchPoints },
    matchMedia: () => ({ matches: coarse }),
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('即使套壳伪装成桌面浏览器，也不启动嵌套图表', () => {
    expect(useNativeTalentTree({ ...host('Desktop Chrome'), self: {} })).toBe(true);
    expect(useNativeTalentTree(host('Mozilla iPhone'))).toBe(true);
    expect(useNativeTalentTree(host('Mozilla Macintosh', 5))).toBe(true);
    expect(useNativeTalentTree(host('TauriTavern'))).toBe(true);
    expect(useNativeTalentTree(host('Desktop Chrome', 2, true))).toBe(true);
    expect(useNativeTalentTree(host('Desktop Chrome'))).toBe(false);
  });
  it('无画布路径用同一 reducer 存点，校验前置并允许退出和退点', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    let state = reduceState(createNewGameState(), { type: 'choose_academics', majorId: 'mathematics' });
    const model = reactive({ mode: 'tavern' as const, state, busy: false, notice: '' });
    const close = vi.fn();
    const dispatch = vi.fn<ShellActions['dispatch']>(action => {
      state = reduceState(state, action);
      model.state = state;
    });
    const el = document.createElement('div'); document.body.append(el);
    const app = createApp({ render: () => h(TalentTree, { model: model as ShellModel, actions: { dispatch } as unknown as ShellActions, onClose: close }) });
    const click = async (selector: string) => { el.querySelector<HTMLButtonElement>(selector)!.click(); await nextTick(); };
    app.mount(el);
    try {
      expect(el.querySelector('[data-talent-native]')).toBeTruthy();
      expect(el.querySelector('iframe,canvas')).toBeNull();
      await click('[data-talent-node="mathematics.project"]');
      expect(el.querySelector('[data-talent-learn]')).toBeNull();
      expect(el.querySelectorAll('.tn-links .tn-route')).toHaveLength(2);
      expect(el.querySelector('.tn-path')?.textContent).toContain('还需 4 点');
      await click('.tn-actions button');
      expect(el.querySelector('.tn-card h3')?.textContent).toBe('数学思维');
      expect(dispatch).not.toHaveBeenCalled();
      await click('[data-talent-learn]');
      expect(state.talents?.unlocked).toEqual(['mathematics.base']);
      await click('[data-talent-node="mathematics.project"]');
      expect(el.querySelector('.tn-path')?.textContent).toContain('还需 3 点');
      expect(el.querySelector('.tn-actions')?.textContent).toContain('数形结合');
      await click('[data-talent-node="mathematics.base"]');
      await click('.tn-actions button');
      await click('.tn-confirm .tn-primary');
      expect(state.talents?.unlocked).toEqual([]);
      await click('button[aria-label="关闭天赋树"]');
      expect(close).toHaveBeenCalledOnce();
    } finally { app.unmount(); el.remove(); }
  });
  it('连续切换分支只保留一张星图，按需读取社交行动和摘录', async () => {
    vi.useFakeTimers();
    const readSuggestions = vi.fn(() => ({}));
    const readBooks = vi.fn(() => []);
    const view = {
      field: 'mathematics', name: '素世', label: '数学专业', points: 2, earned: 8,
      nodes: talentTree('mathematics').map(n => ({ ...n, lit: ['listen', 'subtext', 'rhythm', 'read', 'excerpt'].includes(n.key) })),
      obtained: [], awards: [], hidden: [], offers: [], research: 0, aero: false,
      get suggestions() { return readSuggestions(); },
      get books() { return readBooks(); },
    };
    const el = document.createElement('div');
    const app = createApp(TalentTreeNative, { view, busy: false, feedback: '' });
    const frame = vi.fn();
    vi.stubGlobal('requestAnimationFrame', frame);
    const timers = vi.getTimerCount();
    app.mount(el);
    try {
      const sky = el.querySelector('.tn-sky');
      expect(sky).toBeTruthy();
      const tabs = el.querySelectorAll<HTMLButtonElement>('.tn-branches button');
      for (let i = 0; i < 50; i++) {
        tabs[i % tabs.length].click();
        await nextTick();
        expect(el.querySelector('.tn-sky')).toBe(sky);
        expect(el.querySelectorAll('.tn-star')).toHaveLength(5);
        expect(el.querySelectorAll('.tn-links path')).toHaveLength(4);
      }
      expect(el.querySelector('canvas,iframe,animate,animateTransform')).toBeNull();
      expect(readSuggestions).not.toHaveBeenCalled();
      expect(readBooks).not.toHaveBeenCalled();
      tabs[1].click(); await nextTick();
      el.querySelector<HTMLButtonElement>('[data-talent-node="subtext"]')!.click(); await nextTick();
      expect(readSuggestions).toHaveBeenCalledOnce();
      tabs[3].click(); await nextTick();
      el.querySelector<HTMLButtonElement>('[data-talent-node="excerpt"]')!.click(); await nextTick();
      expect(readBooks).toHaveBeenCalled();
      expect(frame).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(timers);
    } finally { app.unmount(); }
  });
  it('桌面图表不回执时，自动转入可用界面', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const state = reduceState(createNewGameState(), { type: 'choose_academics', majorId: 'mathematics' });
    const el = document.createElement('div');
    const app = createApp(TalentTree, { model: { state, busy: false } as ShellModel, actions: {} as ShellActions });
    app.mount(el);
    try {
      expect(el.querySelector('iframe')?.srcdoc).toContain(icons.plane);
      await vi.advanceTimersByTimeAsync(2600);
      await nextTick();
      expect(el.querySelector('[data-talent-native]')).toBeTruthy();
      expect(el.querySelector('iframe')).toBeNull();
    } finally { app.unmount(); }
  });
});
