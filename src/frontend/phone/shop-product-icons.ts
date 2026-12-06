import { getStoreProductImage } from '../store-product-images';

const icons = import.meta.glob<string>('../../../assets/shop-product-icons/online-*.svg', {
  eager: true, query: '?inline', import: 'default',
});
const photos = import.meta.glob<string>('../../../assets/shop-products/online-*.webp', {
  eager: true, query: '?inline', import: 'default',
});

export function shopProductIcon(id: string): string | undefined {
  return icons[`../../../assets/shop-product-icons/${id}.svg`] ?? getStoreProductImage(id) ?? undefined;
}

export function shopProductPhoto(id: string): string | undefined {
  return photos[`../../../assets/shop-products/${id}.webp`];
}

// For goods without dedicated artwork, use a familiar symbol only where it
// depicts the actual product. Other goods can use the existing category icon.
const symbols: Readonly<Record<string, string>> = {
  'online-wool-scarf': '🧣',
  'online-sneakers': '👟',
  'online-socks': '🧦',
  'online-hand-cream': '🧴',
  'online-power-bank': '🔋',
  'online-manga': '📖',
  'online-planner': '📔',
  'online-fountain-pen': '🖋️',
  'online-bouquet': '💐',
  'online-teddy-bear': '🧸',
  'online-cookie-box': '🍪',
  'online-chocolate-box': '🍫',
  'online-tea-gift': '🍵',
  'goods-game-controller': '🎮',
  'goods-doujinshi': '📖',
  'stationery-r27et1': '✏️',
  'ingredient-egg': '🥚',
  'ingredient-rice': '🍚',
  'ingredient-vegetable': '🥬',
  'ingredient-meat': '🥩',
  'ingredient-onion': '🧅',
  'ingredient-bread': '🍞',
  'ingredient-salmon': '🐟',
  'ingredient-potato': '🥔',
  'ingredient-cheese': '🧀',
  'ingredient-butter': '🧈',
  'ingredient-milk': '🥛',
  'ingredient-mushroom': '🍄',
};

export function shopProductSymbol(id: string): string | undefined {
  return Object.hasOwn(symbols, id) ? symbols[id] : undefined;
}
