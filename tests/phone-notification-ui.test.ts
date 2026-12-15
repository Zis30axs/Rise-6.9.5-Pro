import { createApp, h, nextTick, reactive, toRaw } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Handset from '../src/frontend/phone/Handset.vue';
import { phoneCalendarNoticeId, phoneNoticeUnread } from '../src/frontend/phone/notification-center';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createNewGameState, reduceState } from '../src/runtime/model';
import { activeProtagonist, defaultPhoneAppearance, gameMinute, notify } from '../src/runtime/protagonist-world';

const clean: (() => void)[] = [];
afterEach(() => { clean.splice(0).forEach(f => f()); vi.unstubAllGlobals(); });

function mount(locked = false) {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const state = createNewGameState();
  state.protagonists!.devices.soyo.appearance = { ...defaultPhoneAppearance('soyo'), lockOnOpen: locked };
  const model = reactive<ShellModel>({
    state, mode:'demo', connection:'notify-test', busy:false, memoryScope:'notify-test',
    phoneContactUnread:[], phoneUnread:3, notice:'', externalPhoneAvailable:true, externalPhoneOpen:true,
    phoneStatus:'ready', phoneError:'', phoneSource:'native', phoneLinkStatus:'ready', phoneLinkError:'',
  });
  let fail = false;
  const phoneApi = createWorldPhoneApi({
    session:'notify-test', current:() => true, busy:() => model.busy, state:() => toRaw(model.state),
    commit: action => {
      if (fail) throw new Error('保存失败');
      model.state = reduceState(toRaw(model.state), action);
      return toRaw(model.state);
    },
  });
  const spy = vi.fn(phoneApi.act);
  const actions = { phoneApi: { ...phoneApi, act: spy } } as unknown as ShellActions;
  const host = document.body.appendChild(document.createElement('div'));
  const app = createApp({render:() => h(Handset, { key:activeProtagonist(model.state), model, actions })});
  app.mount(host);
  clean.push(() => { app.unmount(); host.remove(); });
  const click = async(selector: string) => {
    const button = host.querySelector<HTMLButtonElement>(selector);
    if (!button) throw Error('未找到按钮：' + selector);
    button.click();
    await nextTick(); await nextTick(); await nextTick();
  };
  const open = async() => { await nextTick(); await click(locked ? '.hs-lock-bell' : '[data-open-app=notifications]'); };
  return { model, click, open, spy, host, refuse: (value: boolean) => { fail = value; } };
}

describe('notification tray inside the live phone', () => {
  it('keeps the empty view read-only, and progressively reveals a new receipt', async() => {
    const { model, host, open, click, spy } = mount();
    await open();
    expect(host.textContent).toContain('暂无通知');
    expect(host.querySelector('.nc-check')).toBeNull();
    await click('.nc-landscape');
    expect(host.querySelector('.nc-plane-flight')).toBeTruthy();
    notify(model.state,'soyo','talent:points:5','天赋点 +1',gameMinute(model.state));
    await nextTick();
    expect(host.textContent).toContain('天赋点 +1');
    expect(host.textContent).not.toMatch(/LLM|world_actions|模型|工程协议|read_notifications/);
    expect(spy).not.toHaveBeenCalled();
  });
  it('acknowledges only real notices, does not consume mail/SMS and recovers from a failed save', async() => {
    const { model, host, open, spy, click, refuse } = mount(true);
    const now = gameMinute(model.state);
    notify(model.state, 'soyo','book-reading:test','读完《测试》了。',now);
    notify(model.state, 'soyo','spirit:test','新的民族精神',now-1);
    notify(model.state, 'soyo','order:test','邮件回执',now);
    notify(model.state, 'soyo','message:test','短信镜像',now);
    notify(model.state, 'sakiko','access:test','另一台设备上的记录',now);
    await open();
    expect(host.querySelectorAll('.nc-row')).toHaveLength(2);
    expect(host.textContent).not.toMatch(/邮件回执|短信镜像|另一台设备/);
    expect(spy).not.toHaveBeenCalled();
    await click('.nc-tabs button:last-child');
    model.busy = true;
    await nextTick();
    expect(host.querySelector<HTMLButtonElement>('.nc-check')?.disabled).toBe(true);
    model.busy = false; await nextTick();
    refuse(true);
    await click('.nc-check');
    expect(host.querySelector('[role=alert]')?.textContent).toContain('保存失败');
    expect(host.querySelectorAll('.nc-row')).toHaveLength(2);
    refuse(false);
    await click('.nc-check');
    expect(host.querySelectorAll('.nc-row')).toHaveLength(1);
    expect(host.textContent).not.toContain('读完《测试》了。');
    await click('.nc-read-all');
    expect(host.textContent).toContain('都读完了');
    expect(phoneNoticeUnread(model.state.protagonists!.devices.soyo.notifications,'mail')).toBe(1);
    expect(phoneNoticeUnread(model.state.protagonists!.devices.sakiko.notifications)).toBe(1);
    expect(model.phoneUnread).toBe(3);
    await click('.nc-empty .nc-link');
    expect(host.querySelectorAll('.nc-row[data-read=true]')).toHaveLength(2);
    expect(spy.mock.calls.map(([arg]) => arg.command)).toEqual([
      { type:'read_notifications', id:'book-reading:test' },
      { type:'read_notifications', id:'book-reading:test' },
      { type:'read_notifications' },
    ]);
  });
  it('recognizes horizontal swipes even when a child releases implicit touch capture', async() => {
    const { model, host, open, spy } = mount();
    notify(model.state, 'soyo', 'spirit:swipe', '晨间练习', gameMinute(model.state));
    await open();
    const row = host.querySelector<HTMLElement>('.nc-row')!;
    const child = row.querySelector('p')!;
    let captured = false;
    row.hasPointerCapture = () => captured;
    row.setPointerCapture = () => { captured = true; };
    const pointer = (target: HTMLElement, type: string, x: number, y = 4) => {
      target.dispatchEvent(Object.assign(new Event(type, {bubbles:true}), {
        pointerId:1, button:0, isPrimary:true, clientX:x, clientY:y,
      }));
    };
    for (const [x, y, release] of [
      [145, 4, 'pointerup'], [97, 110, 'pointerup'], [97, 6, 'pointercancel'],
    ] as const) {
      pointer(child, 'pointerdown', 180);
      pointer(child, 'pointermove', 156);
      pointer(row, 'pointermove', x, y);
      pointer(row, release, x, y);
      captured = false;
    }
    expect(spy).not.toHaveBeenCalled();
    pointer(child, 'pointerdown', 180);
    pointer(child, 'pointermove', 155);
    expect(captured).toBe(true);
    // Mobile browsers transfer capture from the paragraph to its parent row.
    pointer(child, 'lostpointercapture', 155);
    pointer(row, 'pointermove', 90);
    await nextTick();
    expect(host.querySelector('.nc-swipe-label')?.textContent).toBe('松开已读');
    pointer(row, 'pointerup', 88);
    await nextTick(); await nextTick(); await nextTick();
    expect(spy.mock.calls.map(([arg]) => arg.command)).toEqual([{type:'read_notifications', id:'spirit:swipe'}]);
    expect(host.querySelector('.nc-row[data-read=true]')).toBeTruthy();
  });
  it('selects the exact month and appointment on a calendar link, and retires stale links', async() => {
    const { model, host, open, click, spy } = mount();
    const e = { id:'live:club', title:'排练', start:gameMinute(model.state), duration:60, locationId:'home', reminded:true };
    model.state.protagonists!.devices.soyo.calendar.push(e);
    notify(model.state, 'soyo', phoneCalendarNoticeId(e), '日程提醒：排练', e.start);
    model.state.clock.day += 7;
    await open();
    await click('.nc-open');
    expect(host.querySelector('[aria-label="2025-08-28"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('[data-calendar-linked]')?.textContent).toContain('排练');
    await click('.hs-back');
    expect(host.querySelector('.nc-row[data-read=false]')).toBeTruthy();
    model.state.protagonists!.devices.soyo.calendar[0]!.start += 60;
    await nextTick();
    expect(host.querySelector('.nc-open')).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });
});
