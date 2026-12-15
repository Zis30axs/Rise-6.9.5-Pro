import { expect, test } from '@playwright/test';
import type { WorldState } from '../../src/frontend/types';

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
  test(`便利店查看详情与原价购买 ${viewport.width}×${viewport.height}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await page.goto('/tests/e2e/meal-receipts.html?venue=convenience');
    await page.locator('[data-here-open]').click();
    await page.locator('[data-here-strip] [data-store-entry]').click();
    await expect(page.locator('[data-here-strip]')).toBeHidden();
    const shop = page.locator('[data-convenience-store]');
    const rice = shop.locator('[data-product-id="meal-basic"]');
    const icon = rice.getByRole('button', { name: '家常饭团详情' });
    const saved = () => page.evaluate(() => {
      const { player, inventory, clock } = (window as unknown as { readMealState(): WorldState }).readMealState();
      return { player, inventory, clock };
    });
    const before = await saved();
    await expect(icon).toHaveAttribute('aria-expanded', 'false');
    await expect(rice).not.toContainText(/kcal|打包费|背包里有/);
    await icon.focus(); await icon.press('Enter');
    await expect(icon).toHaveAttribute('aria-expanded', 'true');
    await expect(rice).toContainText('350 kcal');
    await expect(rice).toContainText('晨巷');
    expect(await shop.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await shop.getByRole('button', { name: '鸡肉便当详情' }).click();
    await expect(icon).toHaveAttribute('aria-expanded', 'false');
    await shop.getByRole('button', { name: '鸡肉便当详情' }).click();
    await expect(shop.locator('.store-item-details')).toHaveCount(0);
    await shop.locator('[data-store-quantity="3"]').click();
    expect(await saved()).toEqual(before);
    await expect(page.locator('[data-interaction-overlay]')).toHaveCount(0);

    const buy = rice.getByRole('button', { name: '购买家常饭团，3份，共480日元' });
    await expect(buy).toContainText('¥480.00');
    await buy.click();
    // The optional event appears after the interaction animation; decline it without generating.
    const reject = page.locator('[data-interaction-reject]');
    const receipt = shop.locator('[data-purchase-receipt]');
    await expect(reject.or(receipt)).toBeVisible({ timeout: 12_000 });
    if (await reject.isVisible()) await reject.click();
    await expect(receipt).toContainText('已放入背包');
    await expect(receipt).not.toContainText(/已保存|后续事件|打包费|world_actions/);
    await expect(shop.locator('[data-inventory-product="meal-basic"] [data-inventory-quantity]')).toHaveText('3 份');
    const after = await saved();
    expect(after.player.balance).toBe(before.player.balance - 480);
    expect(after.clock).toEqual(before.clock);
  });
}
