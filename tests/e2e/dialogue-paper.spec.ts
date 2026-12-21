import { expect, test } from '@playwright/test';

// Exercise the actual shell controls using the offline SMS fixture; no external model or remote gallery.
test('character thoughts, history and reading preferences share one sheet', async ({ page }, info) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/tests/e2e/autonomous-sms-fixture.html?fresh=1', {waitUntil:'domcontentloaded'});
    await expect(page.locator('[data-novel-dialogue]')).toBeVisible({timeout:90000});
    // Seed the documented reply format before reopening the fixture's own test save.
    await page.evaluate(() => {
      const key = 'unread-city.autonomous-sms.native-browser-fixture.v1';
      const record = JSON.parse(localStorage.getItem(key)!);
      record.state.story = [{id:'paper-theme-test',role:'assistant',text:'丰川祥子|平静|还有**一小节**。',innerThoughts:[{speaker:'丰川祥子',text:'把**最后一个音**弹轻一点。'}]}];
      localStorage.setItem(key, JSON.stringify(record));
      localStorage.setItem('unread-city.reader.appearance.v1',JSON.stringify({voices:{丰川祥子:'#08705f'}, weight:600, transparency:16}));
    });
    await page.reload({ waitUntil:'domcontentloaded' });
    const button = (name:string) => page.getByRole('button',{ name, exact:true });
    const open = button('查看丰川祥子的人物详情');
    await open.click({timeout:90000});
    const thought = page.locator('.novel-speaker-thought .rs-dialogue');
    await expect(thought.locator('strong')).toHaveText('最后一个音');
    await expect(thought).toHaveCSS('color','rgb(8, 112, 95)');
    await expect(thought).toHaveCSS('font-weight','600');
    await button('关闭人物详情').click();
    await button('全文回看').click();
    const card = page.locator('[data-story-id="paper-theme-test"]');
    await card.locator('summary').click();
    const words = card.locator('.rs-dialogue');
    await expect(words).toHaveCSS('color','rgb(8, 112, 95)');
    await expect(words).toHaveCSS('font-family',/UC-screen/);
    await expect(words.locator('strong')).toHaveText('一小节');
    await expect(card).toHaveCSS('background-image', /0\.84/);
    for (const [width, height] of [[320,568],[390,844],[1280,800]] as const) {
      await page.setViewportSize({width,height});
      expect(await card.evaluate(e=>e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
      await expect(words).toBeInViewport();
      if (width === 390) await page.screenshot({ path: info.outputPath('history-mobile.png') });
    }
    await button('阅读设置').click();
    await button('标准').click();
    await button('信纸与配色').click();
    await page.getByRole('switch').click();
    await button('完成').click();
    await expect(words).toHaveCSS('font-family', /system-ui/);
    await expect(words).toHaveText('还有**一小节**。');
    await button('逐句阅读').click();
    await expect(page.locator('.novel-speech .rs-dialogue')).toHaveText('还有**一小节**。');
    await expect(page.locator('.uc-shell')).toHaveClass(/letter-home/);
});
