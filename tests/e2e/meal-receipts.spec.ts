import { expect, test } from '@playwright/test';
import { servingPortions } from '../../src/frontend/dining-art';
import type { WorldState } from '../../src/frontend/types';

for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`饭菜使用后可关闭提示，地点用餐回执自动收起 ${size.width}×${size.height}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(size);
    await page.goto('/tests/e2e/meal-receipts.html');
    const savedState = () => page.evaluate(() => (window as unknown as { readMealState(): WorldState }).readMealState());
    const dish = 'dish-egg-fried-rice-normal';
    const reject = page.locator('[data-interaction-reject]');
    await page.addLocatorHandler(reject, () => reject.click());

    await page.locator('[data-nav-item="me"]').click();
    await page.locator('[data-me-tab="carry"]').click();
    const servings = page.locator(`[data-inventory-product="${dish}"]`);
    await servings.getByRole('button').click();
    const inventoryReceipt = page.locator('[data-use-receipt]');
    await expect(inventoryReceipt).toContainText('蛋炒饭');
    await inventoryReceipt.getByRole('button', { name: '关闭提示' }).click();
    await expect(inventoryReceipt).toBeHidden();
    expect((await savedState()).inventory.find(row => row.itemId === dish)?.quantity).toBe(1);
    await servings.getByRole('button').click();
    await expect(inventoryReceipt).toContainText('蛋炒饭');
    await expect(inventoryReceipt).toBeHidden({ timeout: 9000 });
    expect((await savedState()).inventory.some(row => row.itemId === dish)).toBe(false);

    await page.locator('[data-me-panel] .pn-close').click();
    // Meals are ordered from the venue counter, reached from the place window's highlighted entry.
    const orderMeal = async () => {
      await page.locator('[data-here-open]').click();
      await page.locator('[data-here-strip] [data-place-counter]').click();
      await page.locator('[data-counter-open]').click();
      await page.locator('[data-counter-select="eat-meal"]').click();
      await page.locator('[data-counter-dine="eat-meal"]').click();
      const before = await savedState();
      await page.locator('[data-table-confirm]').click();
      await expect(page.locator('[data-table-stage="served"]')).toContainText('待结算');
      expect((await savedState()).player.balance).toBe(before.player.balance);
      const eat = page.locator('button.fc-serving');
      for(let i=1;i<=servingPortions('eat-meal');i++){
        await expect(eat).toHaveAttribute('aria-disabled','false');
        await eat.evaluate(element => {
          const button=element as HTMLButtonElement;
          button.click(); button.click();
        });
        await expect(page.locator('.fc-served')).toHaveAttribute('data-eaten-portions',String(i));
        expect((await savedState()).player.balance).toBe(before.player.balance);
      }
      await expect(page.locator('[data-interaction-overlay], [data-consumable-effect="meal"]')).toHaveCount(0);
      await expect(page.locator('[data-counter-receipt]')).toContainText('吃简餐', {timeout: 13000});
      expect((await savedState()).player.balance).toBe(before.player.balance - 360);
    };
    await orderMeal();
    await page.keyboard.press('Escape');
    const chatReceipt = page.locator('[data-reading-layer] [data-local-activity-receipt]');
    await expect(chatReceipt).toBeVisible();
    await chatReceipt.getByRole('button', { name: '关闭提示' }).click();
    await expect(chatReceipt).toBeHidden();

    await orderMeal();
    await page.keyboard.press('Escape');
    await expect(chatReceipt).toBeVisible();
    const saved = (await savedState());
    await expect(chatReceipt).toBeHidden({ timeout: 9000 });
    const after = (await savedState());
    expect(after.player).toEqual(saved.player);
    expect(after.clock).toEqual(saved.clock);
    expect(after.journal).toEqual(saved.journal);
    await expect(page.locator('#uc-action-input')).toBeEditable();
  });
}
