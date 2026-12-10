import { describe, expect, it } from 'vitest';
import { getCounterServices, getLocationServiceQuote, getTakeawayQuote, isCounterService } from '../src/runtime/location-services';
import { marketSnacks } from '../src/runtime/market-snacks';
import { marketStreet } from '../src/runtime/market-street';
import { createInitialState, reduceState } from '../src/runtime/model';

const atMarket = () => ({ ...createInitialState(), locationId: marketStreet.id, clock: { day: 1, hour: 18, minute: 0 } });

describe('小吃街摊位', () => {
  it('把三个类别放进同一份地点菜单，份量不超过正餐', () => {
    const state = atMarket();
    const meal = getLocationServiceQuote({ ...state, locationId: 'commercial' }, 'eat-noodles').service!;
    const dishes = getCounterServices(state);
    expect(dishes.map(dish => dish.id)).toEqual(marketSnacks.map(dish => dish.id));
    expect(new Set(marketSnacks.map(dish => dish.kind))).toEqual(new Set(['咸食', '甜点', '饮品']));
    expect(new Set(dishes.map(dish => dish.id)).size).toBe(15);
    for (const dish of dishes) {
      expect(isCounterService(dish.id)).toBe(true);
      expect(dish.effects.satiety).toBeLessThan(meal.effects.satiety / 2);
      expect(dish.effects.foodEnergy).toBeLessThan(meal.effects.foodEnergy / 2);
      expect(dish.effects.energy).toBeLessThan(meal.effects.energy / 2);
      expect(getTakeawayQuote(state, dish.id).item).toBeNull();
    }
  });

  it('沿用原有点单结算和闭店检查，不允许在别处或打烊前做不完时点单', () => {
    const state = atMarket();
    const serviceId = 'market-takoyaki';
    const quote = getLocationServiceQuote(state, serviceId);
    expect(quote).toMatchObject({ price: 320, minutes: 8, blockedReason: null });
    const paid = reduceState(state, { type: 'location_service', serviceId });
    expect(paid.player.balance).toBe(state.player.balance - quote.price);
    expect(paid.clock).toEqual({ day: 1, hour: 18, minute: 8 });
    expect(paid.inventory).toEqual(state.inventory);
    const nearClose = { ...state, clock: { day: 1, hour: 22, minute: 58 } };
    expect(getLocationServiceQuote(nearClose, serviceId).blockedReason).toContain('打烊');
    expect(getLocationServiceQuote({ ...state, locationId: 'cafe' }, serviceId).blockedReason).toContain('当前地点不提供');
  });
});
