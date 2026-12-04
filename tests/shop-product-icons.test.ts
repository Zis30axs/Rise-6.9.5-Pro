import { describe, expect, it } from 'vitest';
import { shopProductIcon } from '../src/frontend/phone/shop-product-icons';
import { onlineShopGoods } from '../src/runtime/online-shop';

describe('phone shop product icons', () => {
  it('maps the 17 catalog items to distinct offline SVGs', () => {
    const urls = onlineShopGoods.map(item => shopProductIcon(item.id)).filter(Boolean);
    expect(urls).toHaveLength(17);
    expect(new Set(urls).size).toBe(17);
    for (const url of urls) expect(url).toMatch(/^data:image\/svg\+xml[,;]/);
    expect(shopProductIcon('online-earphones')).not.toBe(shopProductIcon('online-handheld'));
  });

  it('leaves items without their own SVG available for the category icon fallback', () => {
    expect(onlineShopGoods.some(item => item.id === 'online-wool-scarf')).toBe(true);
    expect(shopProductIcon('online-wool-scarf')).toBeUndefined();
  });
});
