import { expect, it, vi } from 'vitest';
import { createApp, nextTick, reactive, toRaw } from 'vue';
import App from '../src/frontend/App.vue';
import type { ShellActions, ShellModel, WorldAction } from '../src/frontend/types';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

it('先展示练琴插画和台词，返回不耗时，继续只完成一次练习', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const student = reduceState(enableProtagonists(createInitialState()), { type: 'choose_academics', majorId: 'music' });
  const state = reduceState(student, { type: 'novel_travel', locationId: 'soyo-house' });
  const model = reactive({ state, busy: false, notice: '', mode: 'demo', phoneContactUnread: [] } as unknown as ShellModel);
  const dispatch = vi.fn((action: WorldAction) => { model.state = reduceState(toRaw(model.state), action); });
  const root = document.body.appendChild(document.createElement('div'));
  const app = createApp(App, { model, actions: { dispatch } as unknown as ShellActions });
  try {
    app.mount(root);
    const dialog = root.querySelector<HTMLDialogElement>('.soyo-bass-practice')!;
    dialog.showModal = () => { dialog.open = true; };
    dialog.close = () => { dialog.open = false; };
    const practice = root.querySelector<HTMLButtonElement>('[data-place-activity="soyo-bass-practice"]')!;
    const minute = () => model.state.clock.day * 1440 + model.state.clock.hour * 60 + model.state.clock.minute;
    const before = minute();
    practice.click(); await nextTick();
    const firstLine = dialog.querySelector('p')!.textContent;
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('img')?.getAttribute('src')).toBeTruthy();
    expect(firstLine).toBeTruthy();
    expect(root.querySelector('[data-room-activity-receipt]')).toBeNull();
    dialog.querySelector<HTMLButtonElement>('.soyo-bass-back')!.click(); await nextTick();
    expect(minute()).toBe(before);
    practice.click(); await nextTick();
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('p')!.textContent).not.toBe(firstLine);
    const confirm = dialog.querySelector<HTMLButtonElement>('.soyo-bass-next')!;
    confirm.click(); confirm.click();
    await vi.waitFor(() => expect(root.querySelector('[data-room-activity-receipt]')?.textContent).toContain('35 分钟'));
    expect(dialog.open).toBe(false);
    expect(minute() - before).toBe(35);
    expect(dispatch.mock.calls.filter(([a]) => a.type === 'interior_interact')).toHaveLength(1);
  } finally {
    app.unmount(); root.remove(); vi.unstubAllGlobals();
  }
});
