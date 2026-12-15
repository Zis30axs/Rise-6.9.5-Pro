import { describe, expect, it } from 'vitest';
import { quickLocationServices } from '../src/frontend/hotel-desk';
import { createInitialState } from '../src/runtime/model';
import { getCounterServices, getLocationServiceQuote, getLocationServices, getTakeawayQuote, isCounterService } from '../src/runtime/location-services';

describe('茶寮翠泉的堂食点单', () => {
  it('芭菲只能从菜单点单，不提供不存在的外带', () => {
    const state = { ...createInitialState(), locationId: 'matcha-shop', clock: { day: 1, hour: 12, minute: 0 } };
    const quick = getLocationServices(state).find(row => row.id === 'matcha-parfait');
    expect(isCounterService('matcha-parfait')).toBe(true);
    expect(quickLocationServices(state).find(row => row.id === 'matcha-parfait')).toBeUndefined();
    expect(getCounterServices(state).find(row => row.id === 'matcha-parfait')).toBe(quick);
    expect(getLocationServiceQuote(state, 'matcha-parfait')).toMatchObject({ price: 1480, minutes: 25, blockedReason: null });
    expect(getTakeawayQuote(state, 'matcha-parfait').item).toBeNull();
    expect(getCounterServices({ ...state, locationId: 'cafe' }).some(row => row.id === 'matcha-parfait')).toBe(false);
  });
});
