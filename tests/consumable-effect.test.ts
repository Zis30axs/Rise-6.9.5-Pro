import { expect, it } from 'vitest';
import { consumableEffectForItem, consumableEffectForRoomActivity, consumableEffectForService } from '../src/frontend/consumable-effect';
import { completeLocationService, packageLocationService } from '../src/frontend/location-service-action';
import { createInitialState, reduceState } from '../src/runtime/model';
import type { ShellActions, ShellModel, WorldAction } from '../src/frontend/types';

it('uses one effect, with dessert variants ahead of tea and meal categories', () => {
  expect(consumableEffectForService('takao-teahouse', () => .49)).toBe('cat');
  expect(consumableEffectForService('london-covent-cream-tea', () => .5)).toBe('spring');
  expect(consumableEffectForService('market-barley-tea')).toBe('tea');
  expect(consumableEffectForService('uni-set-meal')).toBe('meal');
  expect(consumableEffectForService('drink-coffee')).toBeUndefined();
  expect(consumableEffectForService('market-takoyaki')).toBeUndefined();
  expect(consumableEffectForService('otsuka-diner-floor-shift')).toBeUndefined();

  expect(consumableEffectForItem({ id: 'dish-milk-pudding-normal', category: 'meal' }, () => .8)).toBe('spring');
  expect(consumableEffectForItem({ id: 'takeaway-drink-tea', category: 'drink' })).toBe('tea');
  expect(consumableEffectForItem({ id: 'cafe-special-rose', category: 'drink' })).toBe('tea');
  expect(consumableEffectForItem({ id: 'meal-standard', category: 'meal' })).toBe('meal');
  expect(consumableEffectForItem({ id: 'drink-basic', category: 'drink' })).toBeUndefined();
  expect(consumableEffectForRoomActivity('soyo-brew-tea')).toBe('tea');
  expect(consumableEffectForRoomActivity('teahouse-snack', () => .2)).toBe('cat');
  expect(consumableEffectForRoomActivity('soyo-sofa-rest')).toBeUndefined();
});

it('adds the effect to a settled tea receipt but not packing or a failed save', async () => {
  const start = createInitialState();
  const model = { state: { ...start, locationId: 'cafe', clock: { ...start.clock, hour: 12 } }, busy: false } as ShellModel;
  const actions = {
    interact: async (action: WorldAction) => { model.state = reduceState(model.state, action); return true; },
  } as ShellActions;
  expect((await completeLocationService(model, actions, 'drink-tea'))?.consumableEffect).toBe('tea');
  expect(await packageLocationService(model, actions, 'drink-tea')).toBeTruthy();
  expect(await completeLocationService(model, { ...actions, interact: async () => false }, 'drink-tea')).toBeNull();
});
