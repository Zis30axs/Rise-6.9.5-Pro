import { createApp, h, nextTick, reactive, toRaw, type ComponentPublicInstance } from 'vue';
import { expect, it } from 'vitest';
import Mailbox from '../src/frontend/phone/Mailbox.vue';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createInitialState, reduceState } from '../src/runtime/model';
import { activeProtagonist, enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';

it('searches receipts, reads a real transfer, and returns to the inbox without touching notifications', async () => {
  const state = enableProtagonists(createInitialState()), minute = gameMinute(state);
  const model = reactive({ state, busy: false, memoryScope: 'mail-fixture' });
  model.state = reduceState(toRaw(model.state), {
    type: 'phone_app', owner: 'soyo', requestId: 'transfer-fixture',
    command: { type: 'send_transfer', to: 'sakiko', from: 'gpt', cents: 2000 },
  });
  const notices = model.state.protagonists!.devices.soyo.notifications;
  notices.push({ id: 'book-reading:example', text: '读完雨中祈晴了。', at: minute, read: false });
  const actions = { phoneApi: { act: async ({ owner, requestId, command }) => {
    expect(owner).toBe(activeProtagonist(model.state));
    const next = reduceState(toRaw(model.state), { type: 'phone_app', owner, requestId, command });
    model.state = next;
    return {} as Awaited<ReturnType<NonNullable<ShellActions['phoneApi']>['act']>>;
  } } } satisfies { phoneApi: Pick<NonNullable<ShellActions['phoneApi']>, 'act'> };
  const el = document.body.appendChild(document.createElement('div'));
  const app = createApp({ render: () => h(Mailbox, { model: model as ShellModel, actions: actions as ShellActions }) });
  try {
    const root = app.mount(el);
    const input = el.querySelector<HTMLInputElement>('input')!;
    expect(el.textContent).toContain('转账回执');
    expect(el.textContent).not.toContain('雨中祈晴');
    input.value = '股息'; input.dispatchEvent(new Event('input')); await nextTick();
    expect(el.textContent).toContain('没有找到相关邮件');
    input.value = 'Appie'; input.dispatchEvent(new Event('input')); await nextTick();
    el.querySelector<HTMLButtonElement>('.mail-row')!.click(); await nextTick(); await nextTick();
    expect(el.querySelector('.mail-receipt')?.textContent).toContain('¥20.00');
    const current = model.state.protagonists!.devices.soyo.notifications;
    expect(current.find(row => row.id==='transfer:transfer-fixture')?.read).toBe(true);
    expect(current.find(row => row.id==='book-reading:example')?.read).toBe(false);
    expect((root.$.subTree.component?.exposed as (ComponentPublicInstance & { back(): boolean }) | undefined)?.back()).toBe(true);
    await nextTick();
    expect(el.querySelector('.mail-row')?.getAttribute('data-mail-read')).toBe('true');
  } finally {
    app.unmount();
    el.remove();
  }
});
