import type { StoreItem } from '../runtime/convenience-store';
import { chooseDessertEffect, isDessertItem, isDessertService, type DessertEffect } from './dessert-effect';

export type ConsumableEffect = DessertEffect | 'tea' | 'meal';

// Use catalog identities rather than action copy or nutrition deltas. A shift can include food,
// while tea might have no calories. Neither case should be guessed from the receipt text.
const teaServices = new Set(['drink-tea', 'matcha-latte', 'margo-peach-oolong', 'market-barley-tea', 'market-ginger-tea']);
const teaItems = new Set(['cafe-matcha-latte', 'cafe-special-rose', 'fengjin-herbal-tea', 'hiro-poured-tea']);
const teaRoomActivities = new Set(['soyo-brew-tea', 'soyo-mother-chat', 'amaori-tea-rest', 'ouzuka-salon-tea', 'teahouse-tea']);
const mealServices = new Set([
  'uni-set-meal', 'eat-meal', 'eat-noodles', 'eat-mall-meal', 'diner-hamburg', 'bookcafe-sandwich',
  'beijing-qianmen-noodles', 'moscow-pelmeni', 'london-paddington-pasty', 'london-paddington-beans',
  'fresno-burger-king-whopper', 'monterey-clam-chowder',
]);

export function consumableEffectForService(id: string, random?: () => number): ConsumableEffect | undefined {
  if (isDessertService(id)) return chooseDessertEffect(random);
  if (teaServices.has(id)) return 'tea';
  if (mealServices.has(id)) return 'meal';
}

export function consumableEffectForItem(item: Pick<StoreItem, 'id' | 'category'>, random?: () => number): ConsumableEffect | undefined {
  if (isDessertItem(item.id)) return chooseDessertEffect(random);
  const takeaway = item.id.startsWith('takeaway-') ? item.id.slice('takeaway-'.length) : '';
  if (item.category === 'drink' && (teaItems.has(item.id) || teaServices.has(takeaway))) return 'tea';
  if (item.category === 'meal') return 'meal';
}

export function consumableEffectForRoomActivity(id: string, random?: () => number): ConsumableEffect | undefined {
  if (id === 'teahouse-snack') return chooseDessertEffect(random);
  if (teaRoomActivities.has(id)) return 'tea';
}
