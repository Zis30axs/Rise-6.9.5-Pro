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
    const reader = root.querySelector<HTMLElement>('[data-reading-layer]')!;
    const practice = () => reader.querySelector<HTMLButtonElement>('[data-place-activity="soyo-bass-practice"]')!;
    const scene = () => reader.querySelector<HTMLElement>('.soyo-bass-practice')!;
    const minute = () => model.state.clock.day * 1440 + model.state.clock.hour * 60 + model.state.clock.minute;
    const before = minute();
    practice().click(); await nextTick();
    const firstLine = scene().querySelector('p')!.textContent;
    expect(firstLine).toBeTruthy();
    expect(scene().querySelector('img')?.getAttribute('src')).toBeTruthy();
    expect(scene().closest('dialog, [role="dialog"]')).toBeNull();
    expect(reader.querySelector('[data-bass-receipt], [data-room-activity-receipt]')).toBeNull();
    scene().querySelector<HTMLButtonElement>('.soyo-bass-back')!.click(); await nextTick();
    expect(minute()).toBe(before);
    practice().click(); await nextTick();
    expect(scene().querySelector('p')!.textContent).not.toBe(firstLine);
    const secondLine = scene().querySelector('p')!.textContent;
    const confirm = scene().querySelector<HTMLButtonElement>('.soyo-bass-next')!;
    confirm.click(); confirm.click();
    await vi.waitFor(() => expect(scene().querySelector('[data-bass-receipt]')?.textContent).toContain('35 分钟'));
    expect(scene().querySelector('.soyo-coda-voice p')?.textContent).toBe(secondLine);
    expect(scene().querySelector('[data-bass-receipt] h2')?.textContent).toBe('练习结束');
    expect(scene().querySelector('.soyo-coda-metrics dt')).toBeTruthy();
    const details = scene().querySelector<HTMLDetailsElement>('details')!;
    expect(details.open).toBe(true);
    const detailRows = Array.from(details.querySelectorAll('dl > div'), row =>
      [row.querySelector('dt')?.textContent, row.querySelector('dd')?.textContent]);
    expect(detailRows).toContainEqual(['当前精力', String(Number(model.state.player.energy.toFixed(2)))]);
    expect(detailRows).toContainEqual(['结束时间', expect.stringMatching(/\d\d:\d\d$/)]);
    expect(reader.querySelector('[data-room-activity-receipt]')).toBeNull();
    scene().querySelector<HTMLButtonElement>('.soyo-bass-next')!.click(); await nextTick();
    expect(practice()).toBeTruthy();
    expect(reader.querySelector('[data-room-activity-receipt]')).toBeNull();
    expect(minute() - before).toBe(35);
    expect(dispatch.mock.calls.filter(([a]) => a.type === 'interior_interact')).toHaveLength(1);
  } finally {
    app.unmount(); root.remove(); vi.unstubAllGlobals();
  }
});
