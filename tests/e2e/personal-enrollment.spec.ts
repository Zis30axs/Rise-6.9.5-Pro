import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test('switching to a new student opens the paper desk once at ' + viewport.width, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.locator('.pick[data-actor="soyo"]').click();
    await page.locator('#tape').click();
    await page.getByRole('button', { name: '入学设置' }).click();
    await expect(page.locator('#panelBody [data-do="motion"]')).toBeVisible();
    await expect(page.locator('#panelBody [data-do="ordinary"], [data-academic-setup]')).toHaveCount(0);
    await page.locator('[data-parcel-opening] #close').click();
    await page.locator('[data-major="computer-science"]').click();
    await page.locator('#confirm').click();
    await page.locator('#pocket').click();
    await page.locator('.tb-who').click();
    await page.locator('.who-i').filter({ hasText: '艾玛' }).click();
    const desk = page.locator('[data-enrollment-mode="personal"]');
    await expect(desk.locator('#registrant')).toHaveText('樱羽艾玛');
    await expect(desk.locator('#delivery')).toBeHidden();
    await expect(desk.locator('.pick')).toHaveCount(0);
    await expect(page.locator('[data-academic-setup], [data-protagonist-switch]')).toHaveCount(0);
    await expect(desk.locator('[data-major]')).toHaveCount(9);
    await expect(desk.locator('#confirm')).toBeDisabled();
    await page.getByRole('button', { name: '入学设置' }).click();
    await expect(page.locator('#panelBody [data-do="motion"]')).toBeVisible();
    await expect(page.locator('#panelBody [data-do="ordinary"], [data-academic-setup]')).toHaveCount(0);
    await page.locator('[data-parcel-opening] #close').click();
    await desk.locator('[data-major="law"]').click();
    await desk.locator('#confirm').click();
    await expect(desk.locator('#front')).toHaveAttribute('aria-label', /樱羽艾玛.*法学部/);
    await page.reload();
    await expect(desk.locator('#front')).toHaveAttribute('aria-label', /樱羽艾玛.*法学部/);
    await desk.locator('#pocket').click();
    for (const [name, id] of [['素世', 'soyo'], ['艾玛', 'emma']]) {
      await page.locator('.tb-who').click();
      await page.locator('.who-i').filter({ hasText: name }).click();
      await expect(page.locator('.uc-shell')).toHaveAttribute('data-current-protagonist', id);
      await expect(page.locator('[data-protagonist-switch], [data-parcel-opening], [data-academic-setup]')).toHaveCount(0);
    }
    await page.locator('[data-nav-item="me"]').click();
    const profile = page.locator('[data-window="me"]');
    await profile.locator('[data-me-tab="body"]').click();
    const skills = profile.locator('.me-skills-fold');
    if (await skills.getAttribute('open') === null) await skills.locator('[data-me-skills]').click();
    await expect(profile.locator('[data-academic-progress]')).toBeVisible();
    await expect(profile.getByText('修正专业（旧存档）', { exact: true })).toHaveCount(0);
    await expect(profile.locator('[data-academic-correction]')).toHaveCount(0);
  });
}
