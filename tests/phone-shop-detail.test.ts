import { createApp, nextTick, shallowReactive } from 'vue';
import { expect, it, vi } from 'vitest';
import Handset from '../src/frontend/phone/Handset.vue';
import type { PhoneLease } from '../src/frontend/phone-runtime';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { createInitialState, reduceState } from '../src/runtime/model';
import { shopArrivalMinute } from '../src/runtime/phone-commerce';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';

// The case's 3D gestures are independent of the handset's back navigation.
vi.mock('../src/frontend/phone-spatial', () => ({
  spatialPhoneLease: (lease: PhoneLease) => lease,
}));

it('opens a shopping detail, returns to the same aisle, and charges the confirmed card once', async () => {
  const initial = createInitialState();
  initial.player.balance = 30_000;
  const state = reduceState(enableProtagonists(initial), {
    type: 'phone_app', owner: 'soyo', requestId: 'fund-shopping-card',
    command: { type: 'transfer', from: 'gpt', to: 'claude', cents: 1_000_000 },
  });
  const model = shallowReactive({ state, memoryScope: 'shopping', busy: false, phoneUnread: 0 }) as ShellModel;
  const api = createWorldPhoneApi({
    session: 'shopping', current: () => true, busy: () => model.busy,
    state: () => model.state, commit: action => model.state = reduceState(model.state, action),
  });
  const before = api.read();
  const camera = before.shop.find(item => item.id === 'online-instant-camera')!;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = createApp(Handset, { model, actions: { phoneApi: api } as ShellActions });
  const button = (label: RegExp) => {
    const match = [...host.querySelectorAll('button')].find(item =>
      label.test((item.getAttribute('aria-label') ?? item.textContent ?? '').trim()));
    if (!match) throw new Error(`找不到按钮 ${label}`);
    return match;
  };
  async function click(label: RegExp) {
    button(label).click();
    await nextTick();
  }

  try {
    app.mount(host);
    await click(/解锁/);
    await click(/^购物$/);
    await click(/^数码$/);
    await click(/掌上游戏机/);
    const handheld = host.querySelector('article[aria-label="掌上游戏机"]')!;
    expect(handheld.textContent).toMatch(/反复游玩|重复使用/);
    expect(handheld.textContent).toMatch(/每次用时\s*60 分钟/);
    expect(handheld.textContent).toMatch(/压力\s*[−-]8/);
    expect(handheld.textContent).toMatch(/精神\s*\+8/);
    expect(handheld.textContent).toMatch(/精力\s*[−-]3/);
    host.dispatchEvent(new CustomEvent('handset-back', { cancelable: true }));
    await nextTick();
    await click(/拍立得相机/);

    expect(host.textContent).toContain('商品详情');
    expect(host.textContent).toContain('光盒');
    expect(host.textContent).toContain('数码');
    expect(before.shop.filter(item => !item.description.trim()).map(item => item.id)).toEqual([]);
    expect(host.textContent).toContain(camera.description);
    expect(host.textContent).toMatch(/[¥￥]\s*9,800/);
    expect(host.textContent).toContain(before.home.name);
    expect(host.textContent).toMatch(/明天\s*10:00/);
    expect(host.textContent).toContain('免配送费');
    expect(api.read().orders).toEqual(before.orders);

    host.dispatchEvent(new CustomEvent('handset-back', { cancelable: true }));
    await nextTick();
    expect(button(/^数码$/).getAttribute('aria-pressed')).toBe('true');
    await click(/拍立得相机/);

    const card = host.querySelector<HTMLSelectElement>('select[aria-label="付款卡"]')!;
    expect(card.selectedOptions[0].textContent).toContain('GPT 储蓄卡');
    card.value = 'claude';
    card.dispatchEvent(new Event('change', { bubbles: true }));
    await nextTick();
    await click(/^立即下单$/);
    expect(api.read().orders).toEqual(before.orders);
    const confirm = button(/^确认支付$/);
    confirm.click();
    confirm.click();
    await vi.waitFor(() => expect(api.read().orders).toHaveLength(1));

    const after = api.read();
    expect(after.orders[0]).toMatchObject({
      itemId: camera.id, owner: before.owner, kind: 'shop', storeId: before.shopId,
      card: 'claude', quantity: 1, totalCents: camera.price * 100,
      address: before.home.id, due: shopArrivalMinute(before.now), status: 'paid',
    });
    expect(after.cards).toEqual({ ...before.cards, claude: before.cards.claude - camera.price * 100 });
  } finally {
    app.unmount();
    host.remove();
  }
});

it('applies the listed handheld effects on each use and keeps the console in the inventory', () => {
  const initial = createInitialState();
  const itemId = 'online-handheld';
  initial.inventory.push({ itemId, quantity: 1 });
  let state = enableProtagonists(initial);
  for (let play = 0; play < 2; play++) {
    const before = state;
    state = reduceState(before, { type: 'use_item', itemId });
    expect(gameMinute(state) - gameMinute(before)).toBe(60);
    expect(state.player.energy - before.player.energy).toBe(-3);
    expect(state.player.stress - before.player.stress).toBe(-8);
    expect(state.player.morale - before.player.morale).toBe(8);
    expect(state.inventory.find(item => item.itemId === itemId)?.quantity).toBe(1);
  }
});
