import { expect, test } from '@playwright/test';
import type { WorldState } from '../../src/frontend/types';

const fixtures = [
  ['akihabara-games', '[data-akihabara-store]'],
  ['otome-road', '[data-otome-store]'],
  ['harajuku-pop-up', '[data-harajuku-store]'],
  ['jinbocho-books', '[data-jinbocho]'],
  ['ochanomizu-music', '[data-ocha-store]'],
  ['edogawa-music', '[data-edogawa-store]'],
] as const;

for (const [venue, target] of fixtures) {
  test('街铺原生路由、移动窗口与背包 · ' + venue, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/tests/e2e/street-store.html?venue=' + venue);
    await page.locator('[data-here-open]').click();
    await page.locator('[data-here-strip] [data-store-entry]').click();
    await expect(page.locator('[data-here-strip]')).toBeHidden();
    const shop = page.locator('[data-convenience-store]');
    const room = shop.locator(target);
    await expect(shop).toHaveAttribute('data-shop', venue);
    await expect(room).toBeVisible();
    const snapshot = () => page.evaluate(() => {
      const { inventory, player, clock, locationId } = (window as unknown as { readStoreState(): WorldState }).readStoreState();
      return { inventory, balance: player.balance, clock, locationId };
    });
    const before = await snapshot();
    expect(before.locationId).toBe(venue);
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 },
      { width: 1280, height: 800 }, { width: 320, height: 568 }]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => room.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        return el.clientWidth > 0 && el.clientHeight > 0 && el.scrollWidth <= el.clientWidth + 1 &&
          bounds.left >= -1 && bounds.right <= innerWidth + 1 && bounds.bottom <= innerHeight + 1;
      })).toBe(true);
    }
    if (venue === 'otome-road') {
      const stand = room.locator('[data-product-id="goods-acrylic-stand"]');
      await stand.click();
      await expect(room.locator('.otome-shop')).toHaveAttribute('data-close-up', 'true');
      await room.getByRole('button', { name: '下一件', exact: true }).click();
      await expect(room.locator('[data-otome-detail]')).not.toHaveAttribute('data-otome-detail', 'goods-acrylic-stand');
    }
    if (venue !== 'akihabara-games') {
      expect(await snapshot()).toEqual(before);
      return;
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await room.locator('[data-aki-box]').click();
    await expect(room.locator('[data-aki-box]')).toHaveAttribute('aria-expanded', 'true');
    await room.locator('[data-product-id="goods-game-controller"]').click();
    await room.locator('[data-aki-pad="color"]').press('Enter');
    await expect(room.locator('[data-aki-pad-result]')).toHaveText('按下了X键');
    await room.locator('[data-product-id="goods-capsule-toy"]').click();
    await room.locator('[data-aki-sample]').click();
    await expect(room.locator('.aki-shake')).toHaveCSS('animation-name', 'none');
    await room.locator('[data-store-quantity="3"]').click();
    expect(await snapshot()).toEqual(before);
    await room.locator('[data-aki-buy]').click();
    const reject = page.locator('[data-interaction-reject]');
    const receipt = room.locator('[data-purchase-receipt]');
    await expect(reject.or(receipt)).toBeVisible({ timeout: 12_000 });
    if (await reject.isVisible()) await reject.click();
    await expect(receipt).toContainText('已放入背包');
    await expect(room.locator('.aki-dispense')).toHaveCount(3);
    await room.getByRole('button', { name: '背包', exact: true }).click();
    await expect(room.locator('[data-inventory-product="goods-capsule-toy"] [data-inventory-quantity]')).toHaveText('3 个');
    const after = await snapshot();
    expect(after.clock).toEqual(before.clock);
    expect(after.balance).toBe(before.balance - 900);
  });
}
