import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { getCampusInterior } from '../../src/runtime/campus-interiors';
import { personState } from '../../src/runtime/protagonist-world';
import { mountSwitchHost, switchState, viewports, counts, readState, failSave, resolveGeneration, changeChat, noOverflow } from './switch-map-fixture';
import { enableSandbox } from './sandbox-pack';

// This suite exercises the optional 3D sandbox. Without its pack the map stays 2D.
test.beforeEach(({ page }) => enableSandbox(page));

const out = 'outputs/switch-map-qa';
const overlay = (page: Page) => page.locator('[data-protagonist-switch]');
const shell = (page: Page) => page.locator('.uc-shell');
test.beforeEach(() => { mkdirSync(out, { recursive: true }); test.setTimeout(150_000); });

for (const viewport of viewports) {
  const size = `${viewport.width}x${viewport.height}`;
  test(`${size} progressive novel switch and five district sandtables`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const { helper, errors } = await mountSwitchHost(page);
    const before = await readState(helper), baseline = await counts(helper);
    await shell(page).evaluate(element => {
      let started = 0;
      const observer = new MutationObserver(() => {
        const active = element.querySelector('[data-protagonist-switch]');
        if (active && !started) started = performance.now();
        if (!active && started) { element.setAttribute('data-fixture-switch-elapsed', String(performance.now() - started)); observer.disconnect(); }
      });
      observer.observe(element, { childList: true, subtree: true });
    });
    await page.locator('[data-protagonist-select]').selectOption('emma');
    await expect(overlay(page)).toHaveAttribute('data-switch-phase', 'ascent');
    await expect(page.locator('[data-protagonist-select]')).toBeDisabled();
    await expect(overlay(page)).toHaveAttribute('data-switch-progress', /0\.[3-8]/);
    await page.screenshot({ path: `${out}/${size}-ascent.png` });
    await expect(overlay(page)).toHaveAttribute('data-switch-phase', 'traverse');
    expect((await readState(helper)).unread_city.protagonists!.accounts.active).toBe('soyo');
    expect((await counts(helper)).switchSaves).toBe(baseline.switchSaves);
    await page.screenshot({ path: `${out}/${size}-traverse.png` });
    await expect(overlay(page)).toHaveAttribute('data-switch-phase', 'descent');
    await expect(shell(page)).toHaveAttribute('data-current-protagonist', 'emma');
    await page.screenshot({ path: `${out}/${size}-descent.png` });
    await expect(overlay(page)).toHaveCount(0);
    const elapsed = Number(await shell(page).getAttribute('data-fixture-switch-elapsed'));
    expect(elapsed).toBeGreaterThanOrEqual(3900);
    expect(elapsed).toBeLessThan(9000);
    expect((await counts(helper)).switchSaves).toBe(baseline.switchSaves + 1);
    const after = await readState(helper);
    expect(after.unread_city.clock).toEqual(before.unread_city.clock);
    expect(personState(after.unread_city, 'soyo').player).toEqual(before.unread_city.player);
    await expect(page.locator('[data-majo-portrait="majo-emma"]')).toHaveCount(1);
    await noOverflow(page);
    await page.screenshot({ path: `${out}/${size}-arrived.png` });

    await page.locator('.tool-dock button').filter({ hasText: '地图' }).click();
    const map = page.locator('.world-map[data-map-layer]');
    const viewportMap = page.locator('[data-world-map-viewport]');
    await expect(map).toHaveAttribute('data-map-layer', 'city');
    await expect(page.locator('.wm-layers button')).toHaveText(['城市', '所在区域', '世界']);
    await page.screenshot({ path: `${out}/${size}-city.png` });
    const mapSaves = (await counts(helper)).saves;
    for (const id of ['campus', 'home', 'commercial', 'downtown', 'city-park']) {
      const tokyo = page.locator('.world-map[data-map-layer] .tokyo-sandbox-scene');
      const canvas = await tokyo.locator('canvas').elementHandle();
      const before = await tokyo.getAttribute('data-tokyo-camera');
      await page.locator(`[data-map-plane="city"] [data-map-target="city:${id}"]`).click();
      await expect(map).toHaveAttribute('data-map-layer', 'district');
      await expect(map).toHaveAttribute('data-map-district', id);
      await expect(viewportMap).toHaveAttribute('data-map-depth', '0.000');
      await expect(tokyo).toHaveAttribute('data-tokyo-camera-flight', 'idle');
      expect(await tokyo.getAttribute('data-tokyo-camera')).not.toBe(before);
      expect(await tokyo.locator('canvas').evaluate((node, original) => node === original, canvas)).toBe(true);
      await expect(page.locator('[data-map-back]')).toBeVisible();
      if (id !== 'campus') await expect(page.locator('[data-destination="library"]')).toHaveCount(0);
      await noOverflow(page);
      await page.screenshot({ path: `${out}/${size}-${id}.png` });
      const last = page.locator('.wm-destination').last();
      await last.scrollIntoViewIfNeeded(); await expect(last).toBeVisible();
      await page.locator('[data-map-back]').click();
      await expect(map).toHaveAttribute('data-map-layer', 'city');
      await expect(tokyo).toHaveAttribute('data-tokyo-camera-flight', 'idle');
      await expect(tokyo).toHaveAttribute('data-tokyo-camera', before!);
    }
    expect((await counts(helper)).saves).toBe(mapSaves);

    // A district visit must return to the user's city camera, including pan.
    await page.getByRole('button', { name: '放大地图', exact: true }).click();
    await page.getByRole('button', { name: '向右旋转地图' }).click();
    const box = (await viewportMap.boundingBox())!;
    const beforeCamera = await page.locator('.world-map[data-map-layer] .tokyo-sandbox-scene').getAttribute('data-tokyo-camera');
    await page.mouse.move(box.x + box.width * .45, box.y + box.height * .75);
    await page.mouse.down(); await page.mouse.move(box.x + box.width * .45 + 18, box.y + box.height * .75 - 15, { steps: 4 }); await page.mouse.up();
    const camera = await page.locator('.world-map[data-map-layer] .tokyo-sandbox-scene').getAttribute('data-tokyo-camera');
    expect(camera).not.toBe(beforeCamera);
    const scale = await viewportMap.getAttribute('data-map-scale');
    await page.locator('.wm-district-list button').filter({ hasText: '杂司谷' }).click();
    await expect(viewportMap).toHaveAttribute('data-map-depth', '0.000');
    await page.getByRole('button', { name: '向左旋转地图' }).click();
    await page.getByRole('button', { name: '缩小地图', exact: true }).click();
    await page.locator('[data-map-back]').click();
    await expect(page.locator('.world-map[data-map-layer] .tokyo-sandbox-scene'))
      .toHaveAttribute('data-tokyo-camera-flight', 'idle');
    await expect(viewportMap).toHaveAttribute('data-map-bearing', '30.000');
    await expect(viewportMap).toHaveAttribute('data-map-scale', scale!);
    await expect(page.locator('.world-map[data-map-layer] .tokyo-sandbox-scene')).toHaveAttribute('data-tokyo-camera', camera!);
    await page.locator('.wm-layers button').filter({ hasText: '所在区域' }).click();
    await expect(map).toHaveAttribute('data-map-layer', 'province');
    await page.locator('.wm-layers button').filter({ hasText: '世界' }).click();
    await expect(map).toHaveAttribute('data-map-layer', 'world');
    await page.locator('.wm-layers button').filter({ hasText: '城市' }).click();
    await expect(map).toHaveAttribute('data-map-layer', 'city');
    expect(errors).toEqual([]);
    writeFileSync(`${out}/${size}.json`, JSON.stringify({ viewport, elapsed, switchSaves: 1, districtIds: ['campus', 'home', 'commercial', 'downtown', 'city-park'], cameraRestored: true, overflow: false, errors }, null, 2));
  });
}

test('skip, Escape, reduced motion and save failure release the input lock', async ({ page }) => {
  const { helper, errors } = await mountSwitchHost(page);
  const before = await counts(helper);
  await page.locator('[data-protagonist-select]').selectOption('sakiko');
  await page.locator('[data-switch-skip]').click();
  await expect(overlay(page)).toHaveCount(0);
  await expect(shell(page)).toHaveAttribute('data-current-protagonist', 'sakiko');
  await page.locator('[data-protagonist-select]').selectOption('emma');
  await page.keyboard.press('Escape');
  await expect(overlay(page)).toHaveCount(0);
  await expect(shell(page)).toHaveAttribute('data-current-protagonist', 'emma');
  expect((await counts(helper)).switchSaves).toBe(before.switchSaves + 2);
  await failSave(helper, true);
  await page.locator('[data-protagonist-select]').selectOption('soyo');
  await page.locator('[data-switch-skip]').click();
  await expect(overlay(page)).toHaveCount(0);
  await expect(shell(page)).toHaveAttribute('data-current-protagonist', 'emma');
  await expect(page.locator('.notice')).toContainText('保存失败');
  await expect(page.locator('[data-protagonist-select]')).toBeEnabled();
  await failSave(helper, false);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const started = Date.now();
  await page.locator('[data-protagonist-select]').selectOption('soyo');
  await expect(overlay(page)).toHaveCount(0);
  expect(Date.now() - started).toBeLessThan(1500);
  await expect(shell(page)).toHaveAttribute('data-current-protagonist', 'soyo');
  expect((await counts(helper)).switchSaves).toBe(before.switchSaves + 3);
  expect(errors).toEqual([]);
});

test('old generation is cancelled at ascent and its late reply cannot save', async ({ page }) => {
  const { helper, errors } = await mountSwitchHost(page);
  const before = await counts(helper);
  await page.locator('textarea').fill('看看周围。');
  await page.locator('button[type="submit"]').click();
  await expect.poll(async () => (await counts(helper)).generations).toBe(1);
  await page.locator('[data-protagonist-select]').selectOption('emma');
  await expect(overlay(page)).toHaveAttribute('data-switch-phase', 'ascent');
  expect((await counts(helper)).cancellations).toBeGreaterThan(before.cancellations);
  await resolveGeneration(helper);
  await page.locator('[data-switch-skip]').click();
  await expect(overlay(page)).toHaveCount(0);
  expect((await counts(helper)).switchSaves).toBe(before.switchSaves + 1);
  expect(JSON.stringify(await readState(helper))).not.toContain('迟到旧回复');
  expect(errors).toEqual([]);
});

test('hiding the page during ascent preserves the selected protagonist switch', async ({ page }) => {
  const { helper, errors } = await mountSwitchHost(page);
  const before = await counts(helper);
  await page.locator('[data-protagonist-select]').selectOption('emma');
  await expect(overlay(page)).toHaveAttribute('data-switch-phase', 'ascent');
  await page.evaluate(async () => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    // A pending animation frame can still fire after the page is hidden.
    await new Promise<void>(done => requestAnimationFrame(() => done()));
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(overlay(page)).toHaveCount(0, { timeout: 12_000 });
  await expect(shell(page)).toHaveAttribute('data-current-protagonist', 'emma');
  await expect(page.locator('[data-protagonist-select]')).toBeEnabled();
  expect((await counts(helper)).switchSaves).toBe(before.switchSaves + 1);
  expect(errors).toEqual([]);
});

for (const cancel of ['exit', 'chat'] as const) {
  test(`${cancel} during ascent cancels without saving and permits reentry`, async ({ page }) => {
    const { helper, errors } = await mountSwitchHost(page);
    const before = await counts(helper);
    await page.locator('[data-protagonist-select]').selectOption('emma');
    if (cancel === 'exit') await page.getByRole('button', { name: '切换动画中恢复酒馆' }).click();
    else await changeChat(page, helper);
    await expect(overlay(page)).toHaveCount(0);
    expect((await counts(helper)).switchSaves).toBe(before.switchSaves);
    await expect(shell(page)).toHaveCount(0);
    await page.locator('#fixture-reenter').click();
    await expect(page.locator('[data-protagonist-select]')).toBeEnabled();
    await expect(shell(page)).toHaveAttribute('data-current-protagonist', 'soyo');
    expect(errors).toEqual([]);
  });
}

for (const { fallback, viewport } of [
  ...viewports.map(viewport => ({ fallback: false, viewport })),
  { fallback: true, viewport: { width: 390, height: 844 } },
]) {
  const size = `${viewport.width}x${viewport.height}`;
  test(`${fallback ? 'fallback' : 'WebGL'} ${size} outdoor to indoor and back preserves world poses`, async ({ page }) => {
    const state = switchState(), room = getCampusInterior('toyokawa-house')!;
    const target = personState(state, 'sakiko');
    target.locationId = room.id;
    target.scene = { ...target.scene!, x: room.entrance.x, z: room.entrance.z };
    target.interior = { roomId: room.id, ...room.spawn, activityId: null, lastRest: null, lastStudy: null };
    await page.setViewportSize(viewport);
    const { helper, errors } = await mountSwitchHost(page, { state, fallback });
    const before = await readState(helper);
    await page.locator('[data-protagonist-select]').selectOption('sakiko');
    await expect(overlay(page)).toHaveAttribute('data-switch-progress', /0\.[4-8]/);
    await page.screenshot({ path: `${out}/${size}-${fallback ? 'fallback' : 'webgl'}-ascent.png` });
    await expect(overlay(page)).toHaveAttribute('data-switch-phase', 'traverse');
    await page.screenshot({ path: `${out}/${size}-${fallback ? 'fallback' : 'webgl'}-bridge.png` });
    await expect(overlay(page)).toHaveCount(0);
    await expect(shell(page)).toHaveAttribute('data-current-protagonist', 'sakiko');
    expect((await readState(helper)).unread_city.interior).toEqual(target.interior);
    await page.screenshot({ path: `${out}/${size}-${fallback ? 'fallback' : 'webgl'}-indoor.png` });
    await page.locator('[data-protagonist-select]').selectOption('soyo');
    await expect(overlay(page)).toHaveAttribute('data-switch-phase', 'descent');
    await page.screenshot({ path: `${out}/${size}-${fallback ? 'fallback' : 'webgl'}-descent.png` });
    await expect(overlay(page)).toHaveCount(0);
    const after = (await readState(helper)).unread_city;
    expect(after.scene).toEqual(before.unread_city.scene);
    expect(after.clock).toEqual(before.unread_city.clock);
    await noOverflow(page);
    expect(errors).toEqual([]);
  });
}


test.describe('Tokyo map native HiDPI resolution', () => {
  test.use({ deviceScaleFactor: 2 });

  test('preserves full pixel density at default zoom, close-up and district fly-in', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { errors } = await mountSwitchHost(page);
    await page.locator('.tool-dock button').filter({ hasText: '地图' }).click();
    const scene = page.locator('.world-map[data-map-layer] .tokyo-sandbox-scene');
    await expect(scene).toHaveAttribute('data-tokyo-sandbox-status', 'ready');
    const canvas = scene.locator('canvas');
    const resolution = async () => canvas.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const ratio = element.ownerDocument.defaultView?.devicePixelRatio ?? 1;
      return { width: (element as HTMLCanvasElement).width, height: (element as HTMLCanvasElement).height,
        cssWidth: rect.width, cssHeight: rect.height, ratio };
    });
    const normal = await resolution();
    expect(normal.ratio).toBe(2);
    expect(normal.width).toBeGreaterThanOrEqual(Math.floor(normal.cssWidth * normal.ratio));
    expect(normal.height).toBeGreaterThanOrEqual(Math.floor(normal.cssHeight * normal.ratio));

    await page.getByRole('button', { name: '放大地图', exact: true }).click();
    const zoomed = await resolution();
    expect([zoomed.width, zoomed.height]).toEqual([normal.width, normal.height]);

    await scene.locator('[data-map-target="city:campus"]').click();
    await expect(scene).toHaveAttribute('data-tokyo-camera-flight', 'idle');
    const closeUp = await resolution();
    expect([closeUp.width, closeUp.height]).toEqual([normal.width, normal.height]);
    await page.locator('[data-map-back]').click();
    await expect(scene).toHaveAttribute('data-tokyo-camera-flight', 'idle');
    const returned = await resolution();
    expect([returned.width, returned.height]).toEqual([normal.width, normal.height]);
    expect(errors).toEqual([]);
  });
});
