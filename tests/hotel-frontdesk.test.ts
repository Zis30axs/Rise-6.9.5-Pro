import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, reactive, toRaw, type App as VueApp } from 'vue';
import App from '../src/frontend/App.vue';
import { bedRestChoices, hotelEntry } from '../src/frontend/hotel-desk';
import type { ShellActions, ShellModel, WorldAction } from '../src/frontend/types';
import { HOTELS, type Hotel } from '../src/runtime/hotels';
import { activeHotelStay, hotelCheckoutLabel } from '../src/runtime/lodging';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

let app: VueApp | undefined;
afterEach(() => {
  app?.unmount();
  document.body.replaceChildren();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mountStop(hotel: Hotel, balance = 50_000) {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const start = createInitialState();
  start.locationId = hotel.locationId;
  start.player.balance = balance;
  const state = reduceState(enableProtagonists(start), { type: 'choose_academics', majorId: 'music' });
  const model = reactive({ state, busy: false, notice: '', mode: 'demo', phoneContactUnread: [] } as unknown as ShellModel);
  const actions = { dispatch(action: WorldAction) { model.state = reduceState(toRaw(model.state), action); } } as ShellActions;
  const root = document.createElement('div');
  document.body.append(root);
  app = createApp(App, { model, actions });
  app.mount(root);
  const button = (selector: string) => root.querySelector<HTMLButtonElement>(selector);
  const click = async (selector: string) => {
    const el = button(selector);
    expect(el?.disabled, selector).toBe(false);
    el!.click();
    await nextTick(); await nextTick(); await nextTick();
  };
  return { root, model, button, click };
}

describe('旅馆前台与房卡', () => {
  it('正文入口不扣费。付费后才能去客房、浴室，暂时外出可凭卡返回，确认退房后失效', async () => {
    const h = HOTELS[0];
    const { root, model, button, click } = mountStop(h);
    const strip = '[data-here-strip] [data-hotel-entry]';
    const room = '[data-floor-room="' + h.roomId + '"]';
    const bath = '[data-floor-room="' + h.bathroomId + '"]';
    expect(button(strip)?.textContent).toContain('¥' + h.price);
    expect(button('[data-quick-service="london-heathrow-hotel"]')).toBeNull();
    await click(strip);
    expect(model.state.locationId).toBe(h.lobbyId);
    expect(model.state.player.balance).toBe(50_000);
    expect(button('[data-quick-service="' + h.id + '-check-in"]')).toBeNull();
    expect(button(room)?.disabled).toBe(true);
    expect(button(bath)?.disabled).toBe(true);
    expect(button('[data-hotel-check-in]')?.textContent).toContain('¥' + h.price);
    await click('[data-hotel-check-in]');
    const stay = activeHotelStay(model.state, h.id)!;
    expect(root.querySelector('[data-hotel-key]')?.textContent).toContain(stay.roomNumber);
    expect(root.querySelector('[data-hotel-desk]')?.textContent).toContain(hotelCheckoutLabel(stay));
    expect(root.querySelector('[data-hotel-paid]')?.textContent).toContain('¥' + h.price);
    expect(button('[data-hotel-check-in]')).toBeNull();
    expect(model.state.player.balance).toBe(50_000 - h.price);
    expect(button(room)?.disabled).toBe(false);
    await click('[data-hotel-to-room]');
    expect(model.state.locationId).toBe(h.roomId);
    await click('[data-floor-activity="dorm-rest"]');
    expect(root.querySelector('[data-bed-rest-picker]')?.textContent).toContain(h.name);
    expect(root.querySelector('[data-bed-rest-picker]')?.textContent).not.toContain('宿舍');
    const beforeRest = model.state.clock;
    await click('[data-rest-option="dorm-rest-short"]');
    expect(model.state.clock).toEqual(beforeRest);
    await click('[data-bed-rest-confirm]');
    expect(model.state.interior?.lastRest?.minutes).toBe(20);
    await click('[data-bed-rest-awake]');
    await click(strip);
    await click(bath);
    expect(model.state.locationId).toBe(h.bathroomId);
    expect(button('[data-floor-activity="' + h.bathroomId + '-shower"]')?.disabled).toBe(false);
    await click('[data-floor-exit]');
    expect(model.state.locationId).toBe(h.locationId);
    expect(model.state.interior).toBeNull();
    const search = root.querySelector<HTMLInputElement>('input[aria-label="搜索当前地图地点"]')!;
    search.value = '住宿';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    await click('[data-place="' + h.locationId + '"]');
    await click('[data-hotel-at] [data-hotel-entry]');
    expect(model.state.locationId).toBe(h.lobbyId);
    expect(button('[data-hotel-check-in]')).toBeNull();
    expect(model.state.protagonists!.devices.soyo.notifications.filter(n => n.id.startsWith('hotel:'))).toHaveLength(1);
    await click('[data-hotel-check-out]');
    expect(activeHotelStay(model.state)).not.toBeNull();
    await click('[data-hotel-confirm-out]');
    expect(activeHotelStay(model.state)).toBeNull();
    expect(button(room)?.disabled).toBe(true);
    expect(button(bath)?.disabled).toBe(true);
    expect(model.state.player.balance).toBe(50_000 - h.price);
    expect(root.querySelector('[data-hotel-desk]')?.textContent).not.toMatch(/LLM|MVU|world_actions|未保存|占位|测试/);
  });

  it('余额不足仍可问价、离开，不签发房卡', async () => {
    const h = HOTELS[1];
    const { root, model, button, click } = mountStop(h, h.price - 1);
    await click('[data-here-strip] [data-hotel-entry]');
    expect(button('[data-hotel-check-in]')?.disabled).toBe(true);
    expect(root.querySelector('[data-hotel-desk]')?.textContent).toContain('余额不足');
    expect(button('[data-floor-exit]')?.disabled).toBe(false);
    expect(activeHotelStay(model.state)).toBeNull();
  });

  it.each(HOTELS)('$name：按剩余房时截短休息，保留原有宿舍选项', hotel => {
    const start = hotel.id === 'hotel-lune'
      ? reduceState(createInitialState(), { type: 'novel_travel', locationId: 'commercial' })
      : { ...createInitialState(), locationId: hotel.locationId };
    start.player.balance = 50_000;
    expect(hotelEntry(start)?.hotel.id).toBe(hotel.id);
    const lobby = reduceState(start, { type: 'novel_travel', locationId: hotel.lobbyId });
    const paid = reduceState(lobby, { type: 'location_service', serviceId: hotel.id + '-check-in' });
    const guest = reduceState(paid, { type: 'novel_travel', locationId: hotel.roomId });
    const at = activeHotelStay(guest)!.expiresAt - 20;
    const choices = bedRestChoices({ ...guest, clock: { day: Math.floor(at / 1440) + 1, hour: Math.floor(at % 1440 / 60), minute: at % 60 } });
    expect(choices[0]).toMatchObject({ duration: '15–20 分钟', blocked: null });
    expect(choices.slice(1).every(choice => choice.blocked)).toBe(true);
    expect(bedRestChoices(start)[0].duration).toBe('15–30 分钟');
  });
});
