import { enrollStudent } from './enrollment-helpers';
import { expect, test } from '@playwright/test';
import { selectDockAction } from './tool-dock-helpers';

for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 568 }]) {
  test(`2D switch moves the camera before changing protagonist at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(() => localStorage.setItem('unread-city.map.view.v1', '2d'));
    await page.goto('/');
    await enrollStudent(page);
    const shell = page.locator('.uc-shell');
    await shell.evaluate(el => {
      const centers = new Set<string>();
      const observer = new MutationObserver(() => {
        const overlay = el.querySelector('[data-protagonist-switch]');
        if (!overlay && centers.size) { observer.disconnect(); return; }
        if (!overlay?.matches('[data-switch-phase="traverse"][data-switch-committed="false"]')) return;
        const box = overlay.querySelector<SVGSVGElement>('.switch-flat-map svg')?.viewBox.baseVal;
        if (box) centers.add(`${box.x + box.width / 2},${box.y + box.height / 2}`);
        el.setAttribute('data-test-traverse-centers', String(centers.size));
      });
      observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['viewBox', 'data-switch-phase'] });
    });
    await page.getByRole('button', { name: '查看或切换当前主角' }).click();
    await page.locator('.who-list button').filter({ hasText: '艾玛' }).click();
    await expect(shell).toHaveAttribute('data-current-protagonist', 'emma', { timeout: 10000 });
    await expect(page.locator('[data-protagonist-switch]')).toHaveCount(0);
    expect(Number(await shell.getAttribute('data-test-traverse-centers'))).toBeGreaterThan(2);
  });
}

for (const width of [320, 390, 1440]) {
  test(`flat map region menu and theme control at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await page.goto('/');
    await enrollStudent(page);
    await selectDockAction(page, '地图');

    const map = page.locator('.fm');
    await map.locator('.fm-fold-trigger').click();
    await map.locator('.fm-region-opt').filter({ hasText: '伦敦' }).click();
    await map.getByRole('searchbox').fill('卡尔福德学校');
    await map.locator('[data-place="london-anon-school"]').click();
    await expect(map.locator('.fm-detail')).toContainText('仅供浏览');
    await expect(map.locator('.fm-go')).toHaveCount(0);
    await expect(map.locator('[data-atlas-layers] [data-atlas-layer="block"]').first()).toBeAttached();
    await expect(map.locator('.fm-mark[data-pin="london-anon-school"] image')).toBeInViewport();

    // A long region name used to wrap the header and push the drawer offscreen.
    await map.locator('.fm-fold-trigger').click();
    const drawer = map.locator('.fm-region-drawer');
    const box = await drawer.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    await map.locator('.fm-region-opt').filter({ hasText: '巴黎' }).click();

    const river = map.locator('[data-atlas-layer="water"] path').first();
    const nightFill = await river.getAttribute('fill');
    await map.getByRole('button', { name: '切换日夜主题' }).click();
    await expect(river).toHaveAttribute('fill', /^#/);
    expect(await river.getAttribute('fill')).not.toBe(nightFill);
    await expect(map).toHaveAttribute('data-fm-theme', 'day');
    await expect(map.locator('canvas')).toHaveCount(0);

    const currentPlace = await page.locator('.tb-loc').innerText();
    await map.getByRole('button', { name: '回家', exact: true }).click();
    await expect(map).toHaveAttribute('data-flat-region', 'tokyo');
    await expect(map.locator('[data-atlas-layers]')).toHaveCount(0);
    await expect(map.locator('.fm-mark.is-chosen')).toHaveAttribute('data-pin', 'soyo-house');
    await expect(map.locator('.fm-detail h3')).toHaveText('长崎家高层公寓');
    const panel = map.locator('.fm-side');
    const modes = panel.getByRole('group', { name: '出行方式' });
    await expect(modes.locator('[data-mode="direct"] .fm-go')).toHaveText('前往门口');
    await expect(modes.locator('[data-walk-quote]')).toContainText('不花钱');
    await expect(modes.locator('[data-tram-quote] [data-tram]')).toHaveText('搭轻轨');
    await expect(panel).not.toContainText(/【演示路况】|undefined|NaN/);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    for (const row of await modes.locator('.fm-option').all()) {
      await expect(row.locator('.fm-estimate')).toContainText('分钟');
      await expect(row.locator('.fm-go')).toBeInViewport({ ratio: 0.99 });
    }
    if (width <= 390) {
      const grip = panel.locator('.fm-sheet-grip');
      const before = (await grip.boundingBox())!;
      const x = before.x + before.width / 2, y = before.y + before.height / 2;
      const start = (await panel.boundingBox())!.height;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + 96, { steps: 5 });
      await page.mouse.up();
      // Neither the synthetic click after pointerup nor another render may undo the drag.
      await expect(grip).toHaveAttribute('aria-expanded', 'false');
      await map.getByRole('button', { name: '切换日夜主题' }).click();
      expect(Math.abs((await panel.boundingBox())!.height - (start - 96))).toBeLessThan(2);
      await grip.click();
      await expect(grip).toHaveAttribute('aria-expanded', 'true');
      expect((await panel.boundingBox())!.height).toBeGreaterThan(start - 96);
    }
    await panel.getByRole('button', { name: '看轻轨路线' }).click();
    await expect(modes).toHaveClass(/is-rail/);
    await panel.locator('[data-route-origin]').click();
    await expect(panel.locator('[data-atlas-preview]')).toBeVisible();
    await expect(panel.locator('.fm-go')).toHaveCount(0);
    await panel.locator('[data-route-origin-reset]').click();
    await expect(modes.locator('[data-tram]')).toBeVisible();
    await expect(page.locator('.tb-loc')).toHaveText(currentPlace, { useInnerText: true });
  });
}
