import { expect, test } from '@playwright/test';

const order = ['story', 'saves', 'map', 'phone', 'talents', 'inventory', 'me'];

for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1280, 800]] as const) {
  test(`world navigation keeps the story theme across panels at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/tests/e2e/autonomous-sms-fixture.html?fresh=1', { waitUntil: 'domcontentloaded' });
    const dock = page.getByRole('navigation', { name: '世界导航' });
    await expect(dock).toBeVisible({ timeout: 90_000 });
    const item = (id: string) => dock.locator(`[data-nav-item="${id}"]`);
    const layout = () => dock.evaluate(nav => {
      const rect = nav.getBoundingClientRect();
      const buttons = Array.from(nav.querySelectorAll('[data-nav-item]'), button => {
        const box = button.getBoundingClientRect();
        return { id: button.getAttribute('data-nav-item'), x: box.x, y: box.y, width: box.width, height: box.height };
      });
      return { width: rect.width, bottom: rect.bottom, height: rect.height, background: getComputedStyle(nav).backgroundImage, buttons };
    });

    const story = await layout();
    expect(story.width).toBe(width);
    expect(story.bottom).toBe(height);
    expect(story.background).toContain('linear-gradient');
    expect(story.buttons.map(button => button.id)).toEqual(order);
    for (const button of story.buttons) {
      expect(button.y).toBe(story.buttons[0].y);
      expect(Math.abs(button.width - story.buttons[0].width)).toBeLessThan(1);
      expect(button.width).toBeGreaterThanOrEqual(44);
    }

    async function checkDock(id: string) {
      await expect(item(id)).toHaveAttribute('aria-pressed', 'true');
      await expect(dock.locator('[aria-pressed="true"]')).toHaveCount(1);
      await expect(item('phone')).toHaveCSS('background-image', 'none');
      expect(await item(id).evaluate(button => getComputedStyle(button, '::after').height)).toBe('3px');
      expect(await layout()).toEqual(story);
    }

    await checkDock('story');
    await page.getByRole('button', { name: '全文回看', exact: true }).click();
    await checkDock('story');
    for (const id of ['map', 'phone', 'talents', 'inventory', 'me', 'story']) {
      await item(id).click();
      await checkDock(id);
    }
  });
}
