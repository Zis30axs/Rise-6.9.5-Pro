import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { mountSwitchHost } from './phone-peek-host';
import { selectDockAction } from './tool-dock-helpers';

const output = 'outputs/airport-district';
const bundle = readFileSync("dist/immersive-shell-lite.js", 'utf8');
const viewports = [{ width: 1440, height: 900 }, { width: 1280, height: 800 },
  { width: 390, height: 844 }, { width: 320, height: 568 }];

async function fixture(page: Page) {
  await page.route(url => url.pathname === '/' && url.hostname === '127.0.0.1', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>',
  }));
  await page.goto('/');
  return page.evaluate(async () => {
    const path = '/src/runtime/model.ts';
    const { createInitialState, reduceState } = await import(path);
    const start = createInitialState();
    // Keep the existing real-time ambient-flight timer outside this map test.
    start.academics = { majorId: 'computer-science', subjects: [
      { subjectId: 'cs-programming', points: 0 }, { subjectId: 'cs-algorithms', points: 0 },
      { subjectId: 'cs-networks', points: 0 },
    ], lastGain: null };
    start.story = [{ id: 'airport-fixture', role: 'assistant', text: '南门交通站前，机场接驳车正在候客。' }];
    return reduceState(start, { type: 'novel_travel', locationId: 'bus-stop' });
  });
}

async function settleTravel(page: Page) {
  // Use the existing interaction confirmation if the optional event is offered.
  await expect.poll(async () => {
    const decline = page.getByRole('button', { name: '否，正常进行', exact: true });
    if (await decline.isVisible()) await decline.click();
    return page.getByRole('button', { name: '取消本次交互', exact: true }).count();
  }, { timeout: 15_000 }).toBe(0);
}

for (const viewport of viewports) test(`airport district ${viewport.width}x${viewport.height}`, async ({ page }) => {
  mkdirSync(output, { recursive: true });
  await page.setViewportSize(viewport);
  const { helper, errors } = await mountSwitchHost(page, {
    state: await fixture(page), bundle, installZip: "dist/unread-city-lite-assets.zip",
  });
  const saved = () => helper.evaluate(() => (window as any).fixtureRead().unread_city);
  const before = await saved();
  await selectDockAction(page, '地图');
  const map = page.locator('.fm');
  async function choose(id: string) {
    await map.getByRole('searchbox', { name: '搜索当前地图地点' }).fill(id);
    await map.locator(`[data-place="${id}"]`).click();
  }
  await expect(map).toHaveAttribute('data-flat-region', 'tokyo');
  await choose('haneda-airport');
  const terminal = map.locator('[data-mode="direct"]');
  await expect(terminal.locator('.fm-go')).toBeEnabled();
  await expect(terminal).toContainText('50 分钟');
  await expect(terminal).toContainText('1200');
  await expect(map.locator('.fm-mark.is-chosen')).toHaveAttribute('data-pin', 'haneda-airport');
  expect(await saved()).toEqual(before);
  await page.screenshot({ path: `${output}/airport-${viewport.width}.png` });
  await terminal.locator('.fm-go').click();
  await settleTravel(page);
  await expect.poll(async () => (await saved()).locationId).toBe('haneda-airport');
  const arrived = await saved();
  expect(arrived.player.balance).toBe(before.player.balance - 1200);
  expect(arrived.scene).toBeNull();
  const absolute = (clock: { day: number; hour: number; minute: number }) => clock.day * 1440 + clock.hour * 60 + clock.minute;
  expect(absolute(arrived.clock) - absolute(before.clock)).toBe(50);
  await selectDockAction(page, '地图');
  await expect(map).toHaveAttribute('data-flat-region', 'tokyo');
  await expect(map.locator('.fm-mark.is-here')).toHaveAttribute('data-pin', 'haneda-airport');
  await expect(map.locator('[data-departure="sfo-airport"]')).toContainText('600 分钟');
  await expect(map.locator('[data-departure="bus-stop"]')).toBeEnabled();
  await map.getByRole('button', { name: '放大地图' }).click();
  expect(await saved()).toEqual(arrived);
  await expect(map).not.toContainText(/LLM|world_actions|协议|验收/);
  expect(await page.locator('.uc-shell').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  await map.locator('[data-departure="bus-stop"]').click();
  await map.locator('[data-mode="direct"] .fm-go').click();
  await settleTravel(page);
  await expect.poll(async () => (await saved()).locationId).toBe('bus-stop');
  expect((await saved()).player.balance).toBe(before.player.balance - 2400);
  expect(await helper.evaluate(() => (window as any).fixtureCounts().generations)).toBe(0);
  expect(errors).toEqual([]);
});
