import { expect, test } from '@playwright/test';

for (const [width, height] of [[1440, 900], [1280, 800], [390, 844], [320, 568]]) {
  test(`unrestricted credential directory at ${width}x${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/tests/e2e/identity-avatars.html');
    const trigger = page.getByRole('button', { name: /^选人/ });
    const search = page.getByRole('searchbox', { name: '搜索人物' });
    async function select(name: string) {
      await trigger.click();
      await expect(search).toBeFocused();
      await search.fill(name);
      await page.getByRole('navigation', { name: '切换人物' }).getByRole('button', { name, exact: true }).click();
      await expect(trigger).toBeFocused();
    }
    await trigger.click();
    await expect(page.locator('[data-credential-person]')).toHaveCount(8);
    await search.fill('没有这个名字');
    await expect(page.locator('[data-credential-person]')).toHaveCount(0);
    await search.press('Escape');
    await expect(trigger).toBeFocused();
    await select('户山香澄');
    await expect(page.locator('.sc-field-grade dd')).toHaveText('大三');
    await page.locator('[data-cred-tab="pass"]').click();
    await expect(page.locator('[data-livehouse-pass]')).toContainText('Poppin');
    await select('户山明日香');
    await expect(page.locator('[data-livehouse-pass]')).toContainText('没有出演通行证');
    await page.locator('[data-cred-tab="student"]').click();
    await expect(page.locator('.sc-field-grade dd')).toHaveText('大二');
    await select('甘织遥奈');
    await expect(page.locator('[data-student-card]')).toContainText('月之森女子学园');
    await expect(page.locator('.sc-field-grade dd')).toContainText('高一');
    await select('花园多惠');
    await trigger.click();
    await search.fill('户山');
    await expect(page.locator('[data-credential-person]')).toHaveCount(2);
    const panel = page.locator('.cred-directory');
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath('credential-directory.png') });
    await search.press('Escape');
    await page.locator('[data-cred-tab="civil"]').click();
    await expect(trigger).toHaveAccessibleName('选人，当前：花园多惠');
    await select('户山香澄');
    await expect(page.locator('[data-civil-unissued]')).toBeVisible();
    await select('若叶睦');
    await expect(page.locator('[data-civil-inspect]')).toBeVisible();
    await page.locator('[data-cred-tab="student"]').click();
    await expect(trigger).toHaveAccessibleName('选人，当前：若叶睦');
    expect(errors).toEqual([]);
  });

  test(`mother birth date at ${width}x${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/tests/e2e/identity-avatars.html');
    const roster = page.getByRole('navigation', { name: '切换人物' });
    await page.locator('[data-cred-tab="civil"]').click();
    await page.getByRole('button', { name: /^选人/ }).click();
    await page.getByRole('searchbox', { name: '搜索人物' }).fill('长崎夫人');
    await roster.getByRole('button', { name: '长崎夫人', exact: true }).click();
    const birthLabel = page.locator('.jp-birth-text');
    await expect(birthLabel).toHaveText('1982年9月15日生（昭和57年）');
    await birthLabel.scrollIntoViewIfNeeded();
    await expect(birthLabel).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('mother-birth-date.png'), fullPage: true });
    await page.getByRole('button', { name: /^选人/ }).click();
    await page.getByRole('searchbox', { name: '搜索人物' }).fill('长崎素世');
    await roster.getByRole('button', { name: '长崎素世', exact: true }).click();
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
      await page.getByRole('button', { name: /^选人/ }).click();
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

for (const [width, height] of [[320, 568], [390, 844], [1280, 800]]) {
  test(`dossier portraits stay inside their frames at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/tests/e2e/identity-avatars.html?panel=relations');
    const atlas = page.getByRole('region', { name: '蓝晒星谱' });
    await atlas.getByRole('button', { name: 'CRYCHIC', exact: true }).click();
    await atlas.getByRole('button', { name: '若叶睦', exact: true }).click();
    const frame = atlas.locator('.atlas-person .atlas-avatar');
    await expect(frame).toHaveAttribute('data-map-avatar-kind', 'headshot');
    const assertFits = async (selector: string, size: number) => {
      const slot = page.locator(selector);
      const dimensions = await slot.evaluate(async el => {
        const media = el.querySelector('img, svg')!;
        if (media instanceof HTMLImageElement) await media.decode();
        const f = el.getBoundingClientRect(), m = media.getBoundingClientRect();
        return {
          w: f.width, h: f.height,
          fits: m.width > 0 && m.height > 0 && m.left >= f.left - 1 && m.top >= f.top - 1
            && m.right <= f.right + 1 && m.bottom <= f.bottom + 1,
        };
      });
      expect(dimensions).toEqual({ w: size, h: size, fits: true });
    };
    await assertFits('.atlas-person .atlas-avatar', 40);
    await atlas.getByRole('button', { name: /查看人物档案/ }).click();
    const dossier = page.locator('.rel-profile');
    await expect(dossier).toHaveJSProperty('open', true);
    await expect(dossier.locator('summary')).toContainText('若叶睦');
    await assertFits('.rel-profile .person-profile-photo', 84);
    await frame.locator('img').dispatchEvent('error');
    await expect(frame).toHaveAttribute('data-map-avatar-kind', 'sprite');
    await assertFits('.atlas-person .atlas-avatar', 40);
    await frame.locator('img').dispatchEvent('error');
    await expect(frame.locator('.cms-avatar-initials')).toHaveText('叶睦');
    expect(await frame.evaluate(el => {
      const box = el.getBoundingClientRect(), name = el.nextElementSibling!.getBoundingClientRect();
      return box.left >= 0 && box.right <= Math.min(name.left, innerWidth);
    })).toBe(true);
  });
}
