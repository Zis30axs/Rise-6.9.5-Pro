import { marketSnackKinds } from '../runtime/market-snacks';

export type DessertEffect = 'cat' | 'spring';

const dessertServices = new Set([
  'eat-dessert', 'matcha-warabi', 'matcha-parfait', 'aquarium-soda', 'takao-teahouse',
  'margo-caramel-pudding', 'margo-basque-cheesecake', 'margo-butter-scone', 'london-covent-cream-tea',
]);
const dessertItems = new Set([
  'snack-standard', 'cookie-box', 'chocolate-box', 'ring-saved-dessert', 'rana-matcha-scoop',
  'dish-milk-pudding-perfect', 'dish-milk-pudding-normal', 'dish-milk-pudding-fail',
]);

export function isDessertService(id: string): boolean {
  return dessertServices.has(id) || marketSnackKinds.get(id) === '甜点';
}

export function isDessertItem(id: string): boolean {
  return dessertItems.has(id) || (id.startsWith('takeaway-') && isDessertService(id.slice('takeaway-'.length)));
}

/** Purely presentational. Call once per successful serving, not when rendering a receipt. */
export function chooseDessertEffect(random: () => number = Math.random): DessertEffect {
  return random() < 0.5 ? 'cat' : 'spring';
}
