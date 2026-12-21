import { expect, test } from '@playwright/test';
import { counts, mountSwitchHost, noOverflow, switchState, viewports } from './switch-map-fixture';

for (const viewport of [...viewports, { width: 568, height: 320 }]) {
  test(`story letter and speaking character at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    const state = switchState();
    state.story = [{ id: 'opening', role: 'assistant', text: [
      '丰川祥子|平静|已经**放学**了。',
      '祐天寺若麦|开心|走吧。',
      '花园多惠|平静|今天也来试琴吗？',
      '纯田真奈|开心|排练辛苦了！',
      '夜色落在窗边。',
    ].join('\n') }];
    const { helper, errors } = await mountSwitchHost(page, { state });
    const requestCount = (await counts(helper)).generations;
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const reader = page.locator('[data-novel-dialogue]');
    const input = page.locator('#uc-action-input');
    await expect(reader).toHaveAttribute('data-speaker', '丰川祥子');
    await expect(page.locator('[data-speaker-cover]')).toHaveCount(0);
    const settings = page.getByRole('dialog', { name: '阅读设置' });
    const words = reader.locator('.novel-speech .story-words');
    await expect(words).toHaveCSS('color', 'rgb(48, 79, 186)');
    await expect(words.locator('strong')).toHaveText('放学');
    await button('阅读设置').click();
    await expect(settings).not.toContainText(/undefined|NaN|调试|测试用|祐天寺若麦/);
    await expect(button('混合')).toHaveAttribute('aria-pressed', 'true');
    const sample = settings.locator('.rs-note .rs-narration');
    await expect(sample).toHaveCSS('font-family', /UC-serif/);
    await expect(words).toHaveCSS('font-family', /UC-screen/);
    await button('文学').click();
    await expect(words).toHaveCSS('font-family', /UC-serif/);
    await button('青春').click();
    await expect(sample).toHaveCSS('font-family', /UC-screen/);
    await button('标准').click();
    await expect(words).toHaveCSS('font-family', /system-ui/);
    await button('自定义').click();
    await settings.getByLabel('旁白字体').selectOption('pen');
    await expect(sample).toHaveCSS('font-family', /UC-pen/);
    await button('半粗').click();
    await expect(words).toHaveCSS('font-weight', '600');
    await settings.getByRole('slider', { name: '字间距' }).press('ArrowRight');
    await settings.getByRole('slider', { name: '行间距' }).press('ArrowRight');
    await expect(settings.locator('output')).toHaveText(['5%', '1.75 倍']);
    if (viewport.height > 460) {
      await expect(sample).toBeInViewport({ ratio: 1 });
      await expect(button('完成')).toBeInViewport({ ratio: 1 });
    }
    await button('信纸与配色').click();
    await settings.getByRole('switch').click();
    await settings.getByRole('slider').press('ArrowRight');
    await expect(settings.locator('output')).toHaveText('3%');
    await settings.getByRole('combobox').selectOption({ label: '丰川祥子' });
    await expect(settings).toContainText('默认色 · #304FBA');
    await expect(settings.locator('.rs-note .rs-dialogue')).toHaveCSS('color', 'rgb(48, 79, 186)');
    await button('青松').click();
    await button('完成').click();
    await expect(words).toHaveText('已经**放学**了。');
    await expect(words).toHaveCSS('color', 'rgb(8, 112, 95)');
    await expect(reader).toHaveAttribute('data-segment', '0');
    await button('阅读设置').click();
    await expect(button('自定义')).toHaveAttribute('aria-pressed', 'true');
    await button('信纸与配色').click();
    await settings.getByRole('combobox').selectOption({ label: '丰川祥子' });
    await button('恢复默认色').click();
    await expect(words).toHaveCSS('color', 'rgb(48, 79, 186)');
    await expect(settings.locator('output')).toHaveText('3%');
    await button('恢复默认').click();
    await button('完成').click();
    await expect(words.locator('strong')).toHaveText('放学');
    await input.fill('等我一下');
    await button('隐藏界面').click();
    await expect(reader).toBeHidden();
    await button('恢复界面').click();
    await expect(input).toHaveValue('等我一下');
    await expect(reader).toHaveAttribute('data-segment', '0');
    await noOverflow(page);
    for (const [name, key] of [
      ['丰川祥子', 'sakiko'], ['祐天寺若麦', 'nyamu'], ['花园多惠', 'poppin-tae'], ['纯田真奈', 'sumimi-mana'],
    ]) {
      const trigger = button(`查看${name}的人物详情`);
      await trigger.locator('.novel-speaker').click();
      const cover = page.locator(`[data-speaker-cover="${key}"]`);
      await expect(cover).toBeVisible();
      await expect.poll(() => cover.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await button('关闭人物详情').click();
      await expect(trigger).toBeFocused();
      await expect(cover).toHaveCount(0);
      if (key !== 'sumimi-mana') await button('下一句剧情').click();
    }
    const auto = button('自动阅读');
    await auto.click();
    await expect(auto).toHaveAttribute('aria-pressed', 'true');
    await expect(reader).toHaveAttribute('data-segment', '4', { timeout: 8000 });
    await expect(auto).toHaveAttribute('aria-pressed', 'false');
    await expect(auto).toBeDisabled();
    await expect(reader.locator('.novel-speaker-avatar')).toHaveCount(0);
    await expect(input).toHaveValue('等我一下');
    expect((await counts(helper)).generations).toBe(requestCount);
    expect(errors).toEqual([]);
  });
}
