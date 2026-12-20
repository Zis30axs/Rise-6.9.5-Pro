import { expect, test } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const viewports = [
  { width: 1440, height: 900 }, { width: 1280, height: 800 },
  { width: 390, height: 844 }, { width: 320, height: 568 },
];
const host = readFileSync('index.html', 'utf8').replace(
  '<script type="module" src="/src/frontend/main.ts"></script>',
  '<script src="/dist/immersive-shell-lite.js"></script>',
);
if (host.includes('/src/frontend/main.ts') || !host.includes('src="/dist/immersive-shell-lite.js"')) {
  throw new Error('The regression host must load the packaged IIFE without external component CSS.');
}
const output = 'outputs/strategy-panels-qa';

for (const viewport of viewports) {
  for (const panelName of ['天赋', '阵营', '身心'] as const) {
    test(`${panelName} packaged styles ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('http://127.0.0.1:5178/', route => route.fulfill({ contentType: 'text/html', body: host }));
      await page.route('http://127.0.0.1:5178/unread-city-lite-assets.zip', route => route.continue({ url: 'http://127.0.0.1:5178/dist/unread-city-lite-assets.zip' }));
      await page.route('**/api/**', route => route.abort());
      await page.route('https://**', route => route.abort());
      await page.goto('/');
      const chooser = page.waitForEvent('filechooser');
      await page.locator('#unread-city-lite-import').click();
      await (await chooser).setFiles('dist/unread-city-lite-assets.zip');
      await expect(page.locator('#unread-city-lite-import')).toHaveText('✅ 已安装，请刷新页面', { timeout: 60_000 });
      await page.reload();
      await page.locator('[data-actor="soyo"]').click();
      await page.locator('#tape').click();
      await page.locator('[data-major="computer-science"]').click();
      await page.locator('#confirm').click();
      await page.locator('#pocket').click();
      if (panelName === '天赋') {
        await page.locator('[data-nav-item="talents"]').click();
        const tree = page.locator('[data-talent-native]');
        const points = tree.locator('.tn-wallet b');
        const root = tree.locator('[data-talent-node="computer-science.base"]');
        await expect(tree).toBeVisible();
        const dock = page.getByRole('navigation', { name: '世界导航' });
        const story = dock.locator('[data-nav-item="story"]');
        await expect(dock.locator('[data-nav-item]')).toHaveCount(6);
        await expect(dock.locator('[data-nav-item="talents"]')).toHaveAttribute('aria-pressed', 'true');
        const bar = await dock.boundingBox();
        const panel = await tree.boundingBox();
        expect(panel!.y + panel!.height).toBeLessThanOrEqual(bar!.y + 1);
        expect(bar!.y + bar!.height).toBeCloseTo(viewport.height, 0);
        await story.click({ trial: true });
        await expect(page.locator('iframe[title="天赋树"]')).toHaveCount(0);
        await expect(tree.locator('iframe, canvas')).toHaveCount(0);
        await expect(tree.locator('.tn-sky')).toBeVisible();
        await expect(tree.locator('.tn-branches button')).toHaveCount(5);
        await expect(tree.locator('.tn-star')).toHaveCount(5);
        await expect(tree.locator('.tn-links path')).toHaveCount(4);
        await expect(points).toHaveText('4');
        await expect(tree.locator('.tn-heading h3')).toHaveText('计算思维');
        await tree.locator('[data-talent-learn]').click();
        await expect(points).toHaveText('3');
        await expect(root).toHaveAttribute('data-status', 'lit');
        await expect(tree).not.toContainText(/国策|world_actions|LLM/);
        expect(await tree.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
        mkdirSync(output, { recursive: true });
        await page.screenshot({ path: output + '/talents-' + viewport.width + '.png' });
        await tree.getByRole('button', { name: '关闭天赋树' }).click();
        await expect(tree).toHaveCount(0);
        await page.locator('[data-nav-item="me"]').click();
        await page.locator('[data-me-talents]').click();
        await expect(points).toHaveText('3');
        await expect(root).toHaveAttribute('data-status', 'lit');
        await tree.getByRole('button', { name: '退回天赋点' }).click();
        await tree.getByRole('button', { name: '确认退回' }).click();
        await expect(points).toHaveText('4');
        await expect(root).toHaveAttribute('data-status', 'ready');
        await story.click();
        await expect(tree).toHaveCount(0);
        await expect(story).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('[data-reading-layer]')).toBeVisible();
        expect(errors).toEqual([]);
        return;
      }
      await page.locator('[data-nav-item="me"]').click();
      if (panelName === '阵营') await page.locator('[data-me-tab="rel"]').click();
      const id = panelName === '阵营' ? 'society-panel' : 'me-panel';
      const panel = panelName === '阵营' ? page.getByTestId(id) : page.locator('.me-page-body');
      await expect(panel).toBeVisible();
      const styles = await panel.evaluate(el => {
        const root = el.getRootNode() as ShadowRoot;
        const css = [...root.querySelectorAll('style')].map(style => style.textContent).join('\n');
        const computed = getComputedStyle(el);
        return {
          shadow: root instanceof ShadowRoot,
          display: computed.display, background: computed.backgroundImage,
          border: computed.borderTopWidth,
          embeddedPanelStyle: css.includes(`.${el.classList[1]}`),
          externalStylesheets: document.querySelectorAll('link[rel="stylesheet"]').length,
        };
      });
      mkdirSync(output, { recursive: true });
      const filename = `${output}/${id}-${viewport.width}x${viewport.height}`;
      writeFileSync(`${filename}.json`, JSON.stringify(styles, null, 2));
      await page.screenshot({ path: `${filename}.png` });
      expect(styles).toMatchObject({ shadow: true, externalStylesheets: 0 });
      if (panelName === '阵营') expect(styles.background).toContain('linear-gradient');
      await expect(panel).not.toContainText(/LLM|world_actions|不额外请求模型|本地 AI|写入本地|本地组织管理/);

      if (panelName === '阵营') {
        const tabs = panel.getByRole('navigation', { name: '组织管理分类' });
        expect(await tabs.evaluate(el => getComputedStyle(el).display)).toBe('grid');
        for (const label of ['社交圈', '广域联合体', '竞争决议', '阵营与顾问']) {
          const button = tabs.getByRole('button', { name: new RegExp(label) });
          await button.click();
          await expect(button).toHaveAttribute('aria-current', 'page');
          if (label === '社交圈') {
            await panel.getByPlaceholder('为新的社交圈取名').fill('放学后的同伴');
            await panel.getByRole('button', { name: '建立社交圈', exact: true }).click();
            await expect(panel.locator('.society-card')).toContainText('放学后的同伴');
          }
          expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
          await page.screenshot({ path: `${filename}-${label}.png` });
        }
      } else {
        await expect(panel.locator('[data-me-talents]')).toContainText('4 点可用');
        await expect(panel).not.toContainText('国策');
      }
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      expect(await page.locator('.uc-shell').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      expect(errors).toEqual([]);
    });
  }
}
