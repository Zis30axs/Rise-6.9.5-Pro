import { describe, expect, it } from 'vitest';
import { phoneNoticeRows, phoneNoticeSource, phoneNoticeUnread } from '../src/frontend/phone/notification-center';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { activeProtagonist, enableProtagonists, gameMinute, notifyNewPersonalSpirits, type PhoneCommand } from '../src/runtime/protagonist-world';
import type { WorldState } from '../src/frontend/types';

const base = () => enableProtagonists(createInitialState());
const command = (state: WorldState, requestId: string, phone: PhoneCommand) =>
  reduceState(state, { type: 'phone_app', owner: activeProtagonist(state), requestId, command: phone });

describe('handset notification center', () => {
  it('displays real calendar and payment notices from the owning device', () => {
    const state = base(), start = gameMinute(state) + 2;
    const scheduled = command(state, 'calendar-save', {
      type: 'calendar_save', id: 'club', title: '社团会议', locationId: 'home', start, duration: 10,
    });
    const paid = command(scheduled, 'payment', { type: 'send_transfer', to: 'sakiko', cents: 200, from: 'gpt' });
    const settled = reduceState(paid, { type: 'wait', minutes: 2 });
    const soyo = settled.protagonists!.devices.soyo.notifications;
    const sakiko = settled.protagonists!.devices.sakiko.notifications;
    expect(phoneNoticeRows(soyo).map(n => n.id)).toEqual(['calendar:club:' + start]);
    expect(phoneNoticeRows(soyo, 'mail').map(n => n.id)).toEqual(['transfer:payment']);
    expect(phoneNoticeRows(sakiko)).toEqual([]);
    expect(phoneNoticeRows(sakiko, 'mail').map(n => n.id)).toEqual(['transfer:payment:in']);
    expect(phoneNoticeUnread(soyo)).toBe(1);
    expect(phoneNoticeUnread(soyo, 'mail')).toBe(1);
    expect(phoneNoticeSource(soyo[0]!.id).label).toBe('Appie Pay');
    expect(phoneNoticeSource('book-reading:copy').label).toBe('阅读');
  });

  it('notifies only the owner of a newly acquired personal spirit and never on refresh', () => {
    const before = base(), after = structuredClone(before), at = gameMinute(before);
    after.protagonists!.strategy!.people.sakiko.spirits.push({ id: 'fragile_resolve', grantedAt: at, expiresAt: null });
    notifyNewPersonalSpirits(before, after);
    expect(phoneNoticeRows(after.protagonists!.devices.sakiko.notifications)).toEqual([
      expect.objectContaining({ id: 'spirit:fragile_resolve:' + at, text: expect.stringContaining('动摇的决心'), read: false }),
    ]);
    expect(phoneNoticeSource('spirit:fragile_resolve:0').label).toBe('民族精神');
    expect(phoneNoticeRows(after.protagonists!.devices.soyo.notifications)).toEqual([]);
    notifyNewPersonalSpirits(before, after);
    const saved = parseState(JSON.parse(JSON.stringify(after)));
    notifyNewPersonalSpirits(after, saved);
    expect(phoneNoticeRows(saved.protagonists!.devices.sakiko.notifications)).toHaveLength(1);
  });

  it('keeps SMS receipts separate and safely acknowledges one or all retained notifications', () => {
    const state = base(), minute = gameMinute(state);
    const texted = command(state, 'sms', { type: 'send_message', to: 'sakiko', text: '等会儿见。' });
    let switched = reduceState(texted, { type: 'switch_protagonist', target: 'sakiko' });
    switched.protagonists!.devices.sakiko.notifications.push(
      { id: 'access:notice', text: '这部手机有新的操作记录。', at: minute - 1, read: false },
      { id: 'order:test:arrived', text: '外卖已送达。', at: minute, read: false },
      { id: 'stock-div:test', text: '股息到账。', at: minute + 1, read: false },
    );
    const first = command(switched, 'read-one', { type: 'read_notifications', inbox: 'mail', id: 'order:test:arrived' });
    const notices = first.protagonists!.devices.sakiko.notifications;
    expect(phoneNoticeRows(notices, 'mail').map(n => [n.id, n.read])).toEqual([
      ['stock-div:test', false], ['order:test:arrived', true],
    ]);
    expect(phoneNoticeRows(notices).map(n => [n.id, n.read])).toEqual([['access:notice', false]]);
    const readAlerts = command(first, 'read-all-alerts', { type: 'read_notifications' });
    expect(phoneNoticeUnread(readAlerts.protagonists!.devices.sakiko.notifications)).toBe(0);
    expect(phoneNoticeUnread(readAlerts.protagonists!.devices.sakiko.notifications, 'mail')).toBe(1);
    const all = parseState(command(readAlerts, 'read-all-mail', { type: 'read_notifications', inbox: 'mail' }));
    expect(phoneNoticeRows(all.protagonists!.devices.sakiko.notifications, 'mail')).toHaveLength(2);
    expect(phoneNoticeUnread(all.protagonists!.devices.sakiko.notifications, 'mail')).toBe(0);
    expect(all.phone.find(message => message.id === 'dual:sms')?.read).toBe(false);
    expect(all.protagonists!.devices.soyo.notifications).toEqual(state.protagonists!.devices.soyo.notifications);
    expect(all.protagonists!.operations).toEqual(first.protagonists!.operations);
    expect(() => reduceState(all, { type: 'phone_app', owner: 'soyo', requestId: 'other-device', command: { type: 'read_notifications' } }))
      .toThrow('请使用当前主角自己的手机');
  });
});
