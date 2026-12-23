import { createApp, nextTick, reactive } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import FlatMap from '../src/frontend/flat-map/FlatMap.vue';
import InventoryPanel from '../src/frontend/InventoryPanel.vue';
import { mapBike, submitMapTrip } from '../src/frontend/map-travel';
import type { ShellActions, ShellModel, WorldState } from '../src/frontend/types';
import { bicycleEquipped } from '../src/runtime/equipment';
import { createInitialState, getNovelBikeQuote, getNovelWalkQuote, isWalkableTrip, parseState, reduceState } from '../src/runtime/model';
import { BICYCLE_ITEM_ID } from '../src/runtime/online-shop';
import { ONLINE_SHOP_ID, phoneOrderItem, shopArrivalMinute, shopListings } from '../src/runtime/phone-commerce';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';
import { protagonistHomeRooms } from '../src/runtime/natural-interactions';
import { validateStoryActions } from '../src/runtime/story-actions';

function holdingBike() {
  const s = createInitialState();
  s.inventory.push({ itemId: BICYCLE_ITEM_ID, quantity: 1 });
  return s;
}
const equip = (s: WorldState) => reduceState(s, { type: 'equip_item', itemId: BICYCLE_ITEM_ID, slot: 'permanent-2' });
const model = (state: WorldState) => ({ state, busy: false, notice: '' } as ShellModel);
const bikeTo = (locationId: string) => ({ type: 'novel_travel', mode: 'bike', locationId } as const);

describe('folding bicycle', () => {
  it('sells the bicycle for home delivery, without auto-equipping it', () => {
    const product = phoneOrderItem('shop', BICYCLE_ITEM_ID, ONLINE_SHOP_ID)!;
    expect(product).toMatchObject({ price: 14800, equipmentKind: 'permanent' });
    expect(shopListings().find(row => row.item.id === BICYCLE_ITEM_ID)?.aisle).toBe('sports');
    const initial = createInitialState();
    initial.player.balance = 50_000;
    const state = parseState(enableProtagonists(initial));
    const home = protagonistHomeRooms.soyo;
    const placed = reduceState(state, { type: 'phone_app', owner: 'soyo', requestId: 'bike-order',
      command: { type: 'order', kind: 'shop', storeId: ONLINE_SHOP_ID, itemId: BICYCLE_ITEM_ID, card: 'gpt', quantity: 1, address: home } });
    const due = shopArrivalMinute(gameMinute(state));
    let waited = placed;
    while (gameMinute(waited) < due) waited = reduceState(waited, { type: 'wait', minutes: Math.min(120, due - gameMinute(waited)) });
    const atHome = reduceState(reduceState(waited, { type: 'novel_travel', locationId: home }), { type: 'enter_interior', roomId: home });
    const received = reduceState(atHome, { type: 'phone_app', owner: 'soyo', requestId: 'bike-receipt',
      command: { type: 'receive_order', id: 'bike-order' } });
    expect(received.inventory).toContainEqual({ itemId: BICYCLE_ITEM_ID, quantity: 1 });
    expect(bicycleEquipped(received)).toBe(false);
  });

  it('uses the active inventory and charges the same cost as the preview', () => {
    const loose = holdingBike();
    expect(() => reduceState(loose, bikeTo('commercial'))).toThrow('请先在背包装备自行车');
    expect(() => reduceState(loose, { type: 'use_item', itemId: BICYCLE_ITEM_ID })).toThrow();
    expect(() => reduceState(loose, { type: 'equip_item', itemId: BICYCLE_ITEM_ID, slot: 'special' })).toThrow();
    const ready = parseState(JSON.parse(JSON.stringify(equip(loose))));
    const walk = getNovelWalkQuote(ready, 'commercial'), cycle = getNovelBikeQuote(ready, 'commercial');
    expect(cycle).toMatchObject({ blockedReason: null, fare: 0, rides: [] });
    expect(cycle.energyCost).toBeGreaterThan(0);
    expect(cycle.energyCost).toBeCloseTo(walk.energyCost / 2, 1);
    expect(cycle.minutes).toBeLessThan(walk.minutes);
    const result = reduceState(ready, bikeTo('commercial'));
    expect(result.locationId).toBe('commercial');
    expect(gameMinute(result) - gameMinute(ready)).toBe(cycle.minutes);
    expect(ready.player.energy - result.player.energy).toBeCloseTo(cycle.energyCost);
    expect(result.player.balance).toBe(ready.player.balance);
    expect(result.transit).toEqual(ready.transit);
    expect(bicycleEquipped(result)).toBe(true);
    expect(mapBike(model(reduceState(result, { type: 'unequip_item', itemId: BICYCLE_ITEM_ID })), 'city-park')).toBeUndefined();
  });

  it('keeps one protagonist’s bicycle from enabling riding for another', () => {
    const ready = equip(enableProtagonists(holdingBike()));
    const switched = reduceState(ready, { type: 'switch_protagonist', target: 'sakiko' });
    expect(bicycleEquipped(switched)).toBe(false);
    expect(() => reduceState(switched, bikeTo('commercial'))).toThrow('请先在背包装备自行车');
    expect(bicycleEquipped(reduceState(switched, { type: 'switch_protagonist', target: 'soyo' }))).toBe(true);
  });

  it('extends the range to the Takao foothill, not the summit, airports or other cities', async () => {
    const s = equip(holdingBike()), m = model(s);
    expect(isWalkableTrip(s.locationId, 'takao-mountain')).toBe(false);
    expect(mapBike(m, 'takao-mountain')).toMatchObject({ blocked: '', fare: 0 });
    expect(reduceState(s, bikeTo('takao-mountain')).locationId).toBe('takao-mountain');
    for (const id of ['takao-summit', 'haneda-airport', 'apple-park', 'beijing-forbidden-city']) {
      expect(mapBike(m, id)).toBeUndefined();
      expect(() => reduceState(s, bikeTo(id))).toThrow();
    }
    const interact = vi.fn(async () => true);
    const tired = model({ ...s, player: { ...s.player, energy: 0 } });
    expect(mapBike(tired, 'commercial')?.blocked).toBe('精力不足');
    expect(await submitMapTrip(tired, { interact } as unknown as ShellActions, 'commercial', 'bike')).toBe(false);
    expect(interact).not.toHaveBeenCalled();
    const action = { type: 'travel', locationId: 'commercial', mode: 'bike' };
    expect(validateStoryActions([action], s)).toEqual([action]);
  });

  it('switches the map button on only after equipping in the backpack', async () => {
    const m = reactive(model(holdingBike())), dispatch = vi.fn((a: Parameters<ShellActions['dispatch']>[0]) => {
      m.state = reduceState(m.state, a);
    });
    const actions = { dispatch } as unknown as ShellActions;
    const bag = document.createElement('div'), map = document.createElement('div');
    const inventory = createApp(InventoryPanel, { model: m, actions });
    const flatMap = createApp(FlatMap, { model: m, actions, tokyoOnly: true });
    try {
      inventory.mount(bag); flatMap.mount(map); await nextTick();
      const input = map.querySelector<HTMLInputElement>('.fm-tools input')!;
      input.value = 'commercial'; input.dispatchEvent(new Event('input')); await nextTick();
      map.querySelector<HTMLButtonElement>('[data-place="commercial"]')!.click(); await nextTick();
      expect(map.querySelector('[data-bike]')).toBeNull();
      bag.querySelector<HTMLButtonElement>(`[data-inventory-product="${BICYCLE_ITEM_ID}"] [data-equip-slot="permanent-2"]`)!.click();
      await nextTick();
      expect(map.querySelector('[data-bike-quote]')?.textContent).toContain('不花钱');
      map.querySelector<HTMLButtonElement>('[data-bike]')!.click();
      await nextTick();
      expect(dispatch).toHaveBeenLastCalledWith(bikeTo('commercial'));
    } finally { inventory.unmount(); flatMap.unmount(); }
  });
});
