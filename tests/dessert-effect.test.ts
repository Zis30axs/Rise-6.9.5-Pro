import { expect, it } from 'vitest';
import { chooseDessertEffect, isDessertItem, isDessertService } from '../src/frontend/dessert-effect';

it('only tags desserts, including takeaway and market sweets', () => {
  for (const id of ['matcha-parfait', 'market-shaved-ice', 'margo-caramel-pudding', 'london-covent-cream-tea'])
    expect(isDessertService(id), id).toBe(true);
  for (const id of ['drink-coffee', 'market-takoyaki', 'market-barley-tea', 'eat-meal'])
    expect(isDessertService(id), id).toBe(false);
  for (const id of ['takeaway-matcha-warabi', 'takeaway-margo-basque-cheesecake', 'dish-milk-pudding-normal', 'rana-matcha-scoop'])
    expect(isDessertItem(id), id).toBe(true);
  for (const id of ['takeaway-drink-tea', 'snack-premium', 'mutsumi-cucumber', 'medicine-cold'])
    expect(isDessertItem(id), id).toBe(false);
});

it('chooses each variant for one half of the random range', () => {
  expect(chooseDessertEffect(() => 0.49)).toBe('cat');
  expect(chooseDessertEffect(() => 0.50)).toBe('spring');
});
