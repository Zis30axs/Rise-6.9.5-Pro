import { expect, test } from '@playwright/test';
import type { WorldState } from '../../src/frontend/types';

for (const size of [
  { width: 320, height: 568 }, { width: 390, height: 844 },
  { width: 1280, height: 800 }, { width: 1440, height: 900 },
]) {
  test('水族馆 · 展窗与票根 ' + size.width, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/tests/e2e/aquarium.html?bio&points');
    const snapshot = () => page.evaluate(() => {
      const { player, clock, locationId, interior } = (window as unknown as { readAquariumState(): WorldState }).readAquariumState();
      return { balance: player.balance, clock, locationId, interior };
    });
    await page.locator('[data-here-open]').click();
    const hall = page.locator('[data-window="location"] [data-aquarium]');
    const glass = hall.locator('[data-aquarium-glass]');
    const before = await snapshot();
    expect(before.locationId).toBe('aquarium');
    await expect(hall.locator('.aq-pause')).toBeHidden();
    await expect(hall.locator('.aq-glide')).toHaveCSS('animation-name', 'none');
    for (const scene of ['lagoon', 'jelly', 'sky', 'bench', 'cafe', 'guide']) {
      await hall.locator('[data-aquarium-tab="' + scene + '"]').click();
      await expect(hall).toHaveAttribute('data-exhibit', scene);
      await expect(glass).toHaveAttribute('aria-pressed', 'false');
      await expect.poll(() => hall.evaluate(el => {
        const button = el.querySelector('[data-aquarium-action]')!.getBoundingClientRect();
        const floor = el.parentElement!.getBoundingClientRect();
        return el.scrollWidth <= el.clientWidth + 1 && button.bottom <= floor.bottom + 1 &&
          button.left >= 0 && button.right <= innerWidth && button.height >= 44;
      })).toBe(true);
      await glass.click();
      await expect(glass).toHaveAttribute('aria-pressed', 'true');
    }
    expect(await snapshot()).toEqual(before);
  });
}
