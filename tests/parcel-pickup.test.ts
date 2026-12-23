import { describe, expect, it } from 'vitest';
import { createDemoHost } from '../src/frontend/demo';
import { pickupOrders, pickupPlace } from '../src/frontend/pickup-orders';
import type { WorldState } from '../src/frontend/types';
import { createNewGameState, parseState, reduceState } from '../src/runtime/model';
import { protagonistHomeRooms } from '../src/runtime/natural-interactions';
import { ONLINE_SHOP_ID, deliveryListings } from '../src/runtime/phone-commerce';
import { gameMinute } from '../src/runtime/game-calendar';

const home = protagonistHomeRooms.soyo;
const walk = (s: WorldState, locationId: string) => reduceState(s, { type: 'novel_travel', locationId });
const waiting = (s: WorldState, minutes: number) => {
  for (let rem = minutes; rem > 0; rem -= 120) s = reduceState(s, { type: 'wait', minutes: Math.min(120, rem) });
  return s;
};
function fresh() {
  return reduceState(createNewGameState(), { type: 'choose_academics', majorId: 'music' });
}
const take = (s: WorldState, id: string, requestId: string, owner: 'soyo' | 'sakiko' = 'soyo') =>
  reduceState(s, { type: 'phone_app', owner, requestId, command: { type: 'receive_order', id } });
function order(s: WorldState, kind: 'shop' | 'delivery', address: string) {
  const meal = deliveryListings().find(row => row.storeId === 'convenience' && row.item.category === 'meal')!.item;
  return reduceState(s, { type: 'phone_app', owner: 'soyo', requestId: kind + '-1', command: {
    type: 'order', kind, storeId: kind === 'shop' ? ONLINE_SHOP_ID : 'convenience',
    itemId: kind === 'shop' ? 'ingredient-egg' : meal.id, card: 'gpt', quantity: kind === 'shop' ? 2 : 1, address,
  } });
}
function deliveryAtHome() {
  const atDoor = walk(fresh(), home);
  return walk(reduceState(atDoor, { type: 'enter_interior', roomId: home }), home);
}

describe('到货现场', () => {
  it('长崎家包裹在玄关出现，只能领一次，不把外卖或同一街区当成同一位置', () => {
    const placed = order(fresh(), 'shop', home);
    const active = waiting(placed, placed.protagonists!.orders[0].due - gameMinute(placed));
    const door = walk(active, home);
    expect(pickupOrders(door)).toEqual([]);
    const foyer = reduceState(door,{type:'enter_interior',roomId:home});
    expect(pickupOrders(foyer).map(row=>row.order.id)).toEqual(['shop-1']);
    const taken = parseState(take(foyer,'shop-1','front'));
    expect(pickupOrders(taken)).toEqual([]);
    expect(take(walk(taken, home),'shop-1','second').inventory).toEqual(taken.inventory);
    const food = waiting(order(deliveryAtHome(),'delivery',home),30);
    expect(pickupOrders(walk(food,'soyo-house-foyer'))).toEqual([]);
  });

  it('依订单送达时间与精确收货地点出现；失效、在途和他人的订单不可领取', () => {
    const placed = order(deliveryAtHome(), 'delivery', home);
    const early = waiting(placed, 29);
    expect(pickupOrders(early)).toEqual([]);
    expect(() => take(early, 'delivery-1', 'early')).toThrow(/配送完成/);
    const active = waiting(early, 1);
    expect(pickupOrders(active).map(row => row.order.id)).toEqual(['delivery-1']);
    expect(pickupPlace(active)).toBe('home');
    expect(active.protagonists!.devices.soyo.notifications).toContainEqual(expect.objectContaining({ id: 'order:delivery-1:arrived' }));
    const otherRoom = walk(active, 'soyo-house-kitchen');
    expect(pickupOrders(otherRoom)).toEqual([]);
    expect(() => take(otherRoom, 'delivery-1', 'away')).toThrow(/收货地点/);
    expect(() => take(active, 'delivery-1', 'other', 'sakiko')).toThrow(/订单所属/);
  });

  it('按实际包装入包一次；通知、余额与时钟一致，重载不再见到该包裹', () => {
    const placed = order(deliveryAtHome(), 'shop', home);
    const due = placed.protagonists!.orders[0].due;
    const delivered = waiting(placed, due - gameMinute(placed));
    const first = take(delivered, 'shop-1', 'first');
    const again = take(parseState(first), 'shop-1', 'again');
    expect(again.clock).toEqual(delivered.clock);
    expect(again.protagonists!.accounts).toEqual(delivered.protagonists!.accounts);
    expect(again.inventory).toContainEqual({ itemId: 'ingredient-egg', quantity: 12 });
    expect(again.protagonists!.devices.soyo.notifications.filter(n => n.id === 'order:shop-1:received')).toHaveLength(1);
    expect(pickupOrders(again)).toEqual([]);
  });

  it('在退回或其他窗口领取后，拒绝陈旧快照再次保存', () => {
    const hot = order(deliveryAtHome(), 'delivery', home);
    const initial = waiting(hot, 30);
    const demo = createDemoHost();
    const first = demo.createBridge(), stale = demo.createBridge();
    first.save(initial);
    const state = first.load(), oldState = stale.load();
    first.save(take(state, 'delivery-1', 'first'), { orderPickup: true });
    expect(() => stale.save(take(oldState, 'delivery-1', 'stale'), { orderPickup: true })).toThrow(/进度已经改变/);
    expect(stale.load().protagonists!.orders[0].status).toBe('received');
  });
});
