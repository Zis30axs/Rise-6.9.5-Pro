import { createApp, h, nextTick, reactive, toRaw } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import Handset from '../src/frontend/phone/Handset.vue';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createNewGameState, parseState, reduceState } from '../src/runtime/model';
import { defaultPhoneAppearance, gameMinute } from '../src/runtime/protagonist-world';

describe('same-city event through the native handset', () => {
  it('adds a private calendar ticket, checks physical venue, and attends once through the scheduled end with a receipt', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    const initial = createNewGameState();
    initial.protagonists!.devices.soyo.appearance = { ...defaultPhoneAppearance('soyo'), lockOnOpen: false };
    const model = reactive<ShellModel>({
      state: initial, mode: 'demo', connection: 'event-phone', memoryScope: 'event-phone', busy: false,
      phoneContactUnread: [], phoneUnread: 0, notice: '', externalPhoneAvailable: true, externalPhoneOpen: true,
      phoneStatus: 'ready', phoneError: '', phoneSource: 'native', phoneLinkStatus: 'ready', phoneLinkError: '',
    });
    const api = createWorldPhoneApi({
      session: 'event-phone', current: () => true, busy: () => model.busy, state: () => toRaw(model.state),
      commit: action => {
        model.state = reduceState(toRaw(model.state), action);
        return toRaw(model.state);
      },
    });
    const act = vi.fn(api.act);
    const actions = { phoneApi: { ...api, act }, closePhone() {} } as unknown as ShellActions;
    const host = document.body.appendChild(document.createElement('div'));
    const app = createApp({ render: () => h(Handset, { model, actions }) });
    app.mount(host);
    const query = <T extends HTMLElement = HTMLElement>(sel: string) => {
      const node = host.querySelector<T>(sel);
      if (!node) throw new Error('Missing phone UI: ' + sel);
      return node;
    };
    const click = async (sel: string) => {
      query(sel).click();
      await nextTick(); await nextTick(); await nextTick();
    };
    const gig = '[data-event=ring-open-stage]';
    try {
      await click('[data-open-app=cityevents]');
      await click(gig + ' .events-summary');
      expect(query(gig + ' .events-detail').textContent).toContain('到商店街的 RiNG 前台');
      await click(gig + ' .events-main');
      expect(query('.hs-confirm').textContent).toContain('放课后试音夜');
      expect(act).not.toHaveBeenCalled();
      await click('.hs-confirm .hs-primary');
      expect(act.mock.calls[0]?.[0].command.type).toBe('event_reserve');
      expect(api.read().calendar.find(e => e.title === '放课后试音夜')).toMatchObject({ locationId: 'ring-studio', duration: 60 });
      model.state = parseState(JSON.parse(JSON.stringify(toRaw(model.state))));
      const event = api.read().cityEvents.find(e => e.eventId === 'ring-open-stage' && e.status === 'reserved')!;
      model.state = reduceState(toRaw(model.state), {type:'debug_update', locationId:'ring-desk',
        clock:{day:Math.floor(event.start/1440)+1,hour:18,minute:30}});
      await nextTick();
      expect(query<HTMLButtonElement>(gig + ' .events-main').disabled).toBe(true);
      const preflight = api.read();
      await expect(api.act({binding:preflight.binding,owner:preflight.owner,revision:preflight.revision,requestId:'event-remote-attempt',
        command:{type:'event_check_in',eventId:'ring-open-stage',start:event.start}})).rejects.toThrow('现场');
      model.state = reduceState(toRaw(model.state), {type:'debug_update', locationId:'ring-studio'});
      await nextTick();
      expect(query<HTMLButtonElement>(gig + ' .events-main').disabled).toBe(false);
      await click(gig + ' .events-main');
      expect(query('.hs-confirm').textContent).toContain('19:30 散场');
      await click('.hs-confirm .hs-primary');
      expect(act.mock.calls.at(-1)?.[0].command.type).toBe('event_check_in');
      expect(gameMinute(model.state)).toBe(event.end);
      const after = api.read();
      expect(after.cityEvents.find(e => e.id === event.id)?.status).toBe('attended');
      expect(after.calendar.some(e => e.id === event.id)).toBe(false);
      expect(after.notifications.find(n => n.id.startsWith(event.id) && n.text.includes('已签到'))).toBeTruthy();
      expect(model.state.journal.some(j => j.text.includes('放课后试音夜'))).toBe(true);
      const morale = model.state.player.morale;
      const replay = act.mock.calls.at(-1)![0];
      await api.act(replay);
      await api.act({ ...replay, revision: api.read().revision, requestId:'second-tap-other-id' });
      expect(gameMinute(model.state)).toBe(event.end);
      expect(model.state.player.morale).toBe(morale);
      await click('.hs-homebar button');
      await click('[data-open-app=mail]');
      expect(host.textContent).toContain('已签到');
    } finally {
      app.unmount();
      host.remove();
      vi.unstubAllGlobals();
    }
  });
});
