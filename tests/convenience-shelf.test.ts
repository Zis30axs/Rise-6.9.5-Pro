import { describe, expect, it } from 'vitest';
import { applyStoryActions, commitStoryTurn, createInitialState, reduceState } from '../src/runtime/model';
import { parseGeneratedStory } from '../src/runtime/story-protocol';
import { getTakeawayQuote } from '../src/runtime/location-services';
import { R27ET1_ITEM_ID } from '../src/runtime/convenience-store';

function atShelf() {
  const state = createInitialState();
  state.locationId = 'convenience';
  return state;
}

describe('便利店货架价与带走', () => {
  it.each(['buy_item', 'pack_item'] as const)('%s 余额刚好时按盒扣款、按袋入包，不使用', type => {
    const state = atShelf();
    state.player.balance = 960;
    state.inventory.push({ itemId: 'medicine-cold', quantity: 1 });
    const next = reduceState(state, { type, itemId: 'medicine-cold', quantity: 2 });
    expect(next.player).toEqual({ ...state.player, balance: 0 });
    expect(next.clock).toEqual(state.clock);
    expect(next.inventory.filter(row => row.itemId === 'medicine-cold')).toEqual([{ itemId: 'medicine-cold', quantity: 7 }]);
    expect(next.journal.at(-1)?.text).toContain('支付 960 日元');
    expect(next.journal.at(-1)?.text).not.toContain('打包费');
  });

  it.each(['buy', 'pack'])('小说 %s 带走货架食材，重放同一回合不再扣款或入包', type => {
    const state = atShelf();
    const input = '买两包鸡蛋带走。';
    const reply = parseGeneratedStory('<story>我把鸡蛋放进背包。</story><phone_messages>[]</phone_messages>' +
      '<world_actions>' + JSON.stringify([{ type, itemId: 'ingredient-egg', quantity: 2 }]) + '</world_actions>', state);
    const ids = { userId: 'u-eggs', assistantId: 'a-eggs' };
    const next = commitStoryTurn(state, input, reply, ids);
    const replay = commitStoryTurn(next, input, reply, ids);
    for (const saved of [next, replay]) {
      expect(saved.player).toEqual({ ...state.player, balance: state.player.balance - 288 });
      expect(saved.inventory.find(row => row.itemId === 'ingredient-egg')?.quantity).toBe(12);
      expect(saved.clock).toEqual(state.clock);
    }
  });

  it('旧带走入口仍检查地点、数量、余额、库存上限，不能用于其他店的商品', () => {
    const state = atShelf();
    const pack = { type: 'pack_item', itemId: 'meal-basic', quantity: 1 } as const;
    expect(() => reduceState(createInitialState(), pack)).toThrow(/便利店/);
    expect(() => reduceState(state, { ...pack, quantity: 21 })).toThrow(/数量/);
    expect(() => reduceState({ ...state, player: { ...state.player, balance: 159 } }, pack)).toThrow(/余额/);
    expect(() => reduceState({ ...state, inventory: [{ itemId: pack.itemId, quantity: 999 }] }, pack)).toThrow(/999/);
    for (const itemId of [R27ET1_ITEM_ID, 'cafe-latte', 'takeaway-drink-tea']) {
      expect(() => reduceState(state, { ...pack, itemId })).toThrow(/货架/);
      expect(() => applyStoryActions(state, [{ type: 'pack', itemId, quantity: 1 }])).toThrow(/商品/);
    }
  });

  it('现制餐饮外带仍另收每份 40 日元，稍后才食用', () => {
    const state = createInitialState();
    state.locationId = 'cafe'; state.clock.hour = 12;
    const quote = getTakeawayQuote(state, 'drink-coffee', 2);
    expect(quote).toMatchObject({ blockedReason: null, totalPrice: 720, packagingFee: 80 });
    const next = applyStoryActions(state, [{ type: 'takeaway', serviceId: 'drink-coffee', quantity: 2 }]);
    expect(next.player).toEqual({ ...state.player, balance: state.player.balance - 720 });
    expect(next.inventory.find(row => row.itemId === 'takeaway-drink-coffee')?.quantity).toBe(2);
    expect(next.clock).toEqual(state.clock);
  });
});
