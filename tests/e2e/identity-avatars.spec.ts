import { expect, test } from '@playwright/test';

for (const [width, height] of [[1440, 900], [1280, 800], [390, 844], [320, 568]]) {
  test(`mother birth date at ${width}x${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/tests/e2e/identity-avatars.html');
    const roster = page.getByRole('navigation', { name: '切换人物' });
    await roster.getByRole('button', { name: '长崎夫人', exact: true }).click();
    await page.locator('[data-cred-tab="civil"]').click();
    const birthLabel = page.locator('.jp-birth-text');
    await expect(birthLabel).toHaveText('1982年9月15日生（昭和57年）');
    await birthLabel.scrollIntoViewIfNeeded();
    await expect(birthLabel).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('mother-birth-date.png'), fullPage: true });
    await roster.getByRole('button', { name: '长崎素世 当前视角', exact: true }).click();
    await expect(birthLabel).toHaveText('2007年5月27日生（平成19年）');
    await page.goto('/tests/e2e/identity-avatars.html?panel=relations');
    await page.getByRole('button', { name: '搜索或切换人物' }).click();
    await roster.getByRole('button', { name: '长崎夫人', exact: true }).click();
    const dossier = page.locator('[data-omniscient-dossier]');
    expect(await dossier.evaluate(el => (el as HTMLDetailsElement).open)).toBe(false);
    await dossier.locator('summary').click();
    const npcTraits = dossier.locator('.idcard-npc-trait-card');
    await expect(npcTraits).toHaveCount(2);
    await expect(dossier).toContainText('法务部般的分寸与体面');
    await expect(dossier).not.toContainText(/LLM|world_actions|MVU|worldbook/i);
    const fitsViewport = await dossier.evaluate(el => el.getBoundingClientRect().right <= window.innerWidth + 1);
    expect(fitsViewport).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('mother-dossier.png'), fullPage: true });
    expect(errors).toEqual([]);
  });

  test(`identity portraits, selection and fallback at ${width}x${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const externalRequests: string[] = [];
    page.on('request', request => {
      if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== '127.0.0.1') externalRequests.push(request.url());
    });
    await page.goto('/tests/e2e/identity-avatars.html?panel=relations');
    await page.getByRole('button', { name: '搜索或切换人物' }).click();
    const roster = page.getByRole('navigation', { name: '切换人物' });
    await roster.getByRole('button', { name: '若叶睦', exact: true }).click();
    await page.getByRole('button', { name: '打开人物关系网 ›', exact: true }).click();
    const sources = new Set<string>();
    for (const id of ['bang-uika', 'bang-umiri', 'bang-nyamu']) {
      const sample = page.locator(`[data-avatar-sample="${id}"] img`);
      const node = page.locator(`[data-mesh-node="${id}"]`);
      const crop = node.locator('img');
      await expect(crop).toBeVisible();
      await expect(crop).toHaveAttribute('src', /^data:image\/svg\+xml;base64,/);
      await crop.evaluate(async (img: HTMLImageElement) => { await img.decode(); });
      expect(await crop.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(256);
      const src = (await crop.getAttribute('src'))!;
      expect(await sample.getAttribute('src')).toBe(src);
      sources.add(src);
      await node.click();
      expect(await page.locator('.idcard-inspector-avatar img').getAttribute('src') === src).toBe(true);
    }
    expect(sources.size).toBe(3);
    await page.getByRole('button', { name: /^全网 [0-9]+$/ }).click();
    await expect(page.locator('[data-mesh-node="poppin-tae"]')).toHaveCount(1);
    await page.getByRole('button', { name: '关系图设置' }).click();
    await page.getByRole('button', { name: '切换为列表' }).click();
    await page.locator('.rel-list').getByRole('button', { name: /花园多惠/ }).click();
    await page.getByRole('button', { name: '以花园多惠为中心 ›', exact: true }).click();
    await expect(page.locator('.rel-caption strong')).toHaveText('花园多惠');
    await page.locator('.rel-list').getByRole('button', { name: /千早爱音/ }).click();
    await expect(page.locator('.rel-inspector')).toContainText('在琴行相识');
    await expect(page.locator('.rel-score')).toHaveCount(0);
    await page.getByRole('button', { name: '搜索或切换人物' }).click();
    await roster.getByRole('button', { name: '若叶睦', exact: true }).click();
    await page.getByRole('button', { name: '关系图设置' }).click();
    await page.getByRole('button', { name: '切换为关系图' }).click();
    await page.getByRole('button', { name: '关系图设置' }).click();
    await page.getByRole('button', { name: '中心直连' }).click();
    await page.locator('.avatar-samples').screenshot({ path: testInfo.outputPath('crops.png') });
    await page.locator('.idcard-mesh-svg').screenshot({ path: testInfo.outputPath('mesh.png') });
    await page.screenshot({ path: testInfo.outputPath('page.png'), fullPage: true });
    const node = page.locator('[data-mesh-node="bang-uika"]');
    await node.locator('img').dispatchEvent('error');
    await expect(node.locator('[data-map-avatar-kind="sprite"]')).toBeVisible();
    await node.locator('img').evaluate(async (img: HTMLImageElement) => { await img.decode(); });
    await node.locator('img').dispatchEvent('error');
    await expect(node.locator('.cms-avatar-initials')).toHaveText('初华');
    await expect(node.locator('img')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
    expect(externalRequests).toEqual([]);
  });
}

for (const width of [390, 1440]) {
  test(`student cards show four distinct portrait photos at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/tests/e2e/identity-avatars.html');
    const photos = new Set<string>();
    for (const name of ['长崎素世', '丰川祥子', '樱羽艾玛', '甘织玲奈子']) {
      await page.getByRole('button', { name: '切换视角', exact: true }).click();
      await page.getByRole('navigation', { name: '切换人物' }).getByRole('button', { name }).click();
      const photo = page.locator('[data-student-card] .cred-photo .idcard-avatar img');
      await expect(photo).toBeVisible();
      const result = await photo.evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        return { src: img.src, width: img.naturalWidth, height: img.naturalHeight };
      });
      expect([result.width, result.height]).toEqual([360, 480]);
      photos.add(result.src);
    }
    expect(photos.size).toBe(4);
  });

  test(`cyanotype atlas retains selected acquaintance across formations at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/tests/e2e/identity-avatars.html?panel=relations');
    const atlas = page.getByRole('region', { name: '蓝晒星谱' });
    await atlas.getByRole('button', { name: 'CRYCHIC', exact: true }).click();
    const mutsumi = atlas.getByRole('button', { name: '若叶睦', exact: true });
    await mutsumi.click();
    await expect(mutsumi).toHaveAttribute('aria-pressed', 'true');
    await atlas.getByRole('button', { name: 'Ave Mujica ›', exact: true }).click();
    await expect(atlas.getByRole('button', { name: 'Ave Mujica', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(mutsumi).toHaveAttribute('aria-pressed', 'true');
    await expect(atlas.locator('[data-atlas-star="bang-uika"]')).toHaveCount(0);
    await expect(atlas.locator('.atlas-star.unlit').first()).toBeVisible();
    await atlas.locator('.atlas-wheel').press('ArrowRight');
    await expect(atlas.locator('.atlas-wheel')).toHaveAttribute('style', /--rotation: 15deg/);
    await atlas.getByRole('button', { name: /查看人物档案/ }).click();
    await expect(page.locator('details.rel-profile')).toHaveJSProperty('open', true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
