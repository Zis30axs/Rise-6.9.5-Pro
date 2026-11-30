import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

for(const viewport of [{width:1440,height:900},{width:1280,height:800},{width:390,height:844},{width:320,height:568}]) {
  test(`packaged phone band eligibility and wallet artwork ${viewport.width}x${viewport.height}`,async({page})=>{
    test.setTimeout(150_000);
    await page.setViewportSize(viewport);
    await page.emulateMedia({reducedMotion:'reduce'});
    const errors:string[]=[],walletImages=new Set<string>();
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/api/**',route=>route.abort());
    await page.route('https://**',route=>route.abort());
    await page.route('**/scripts/personas.js',route=>route.fulfill({contentType:'text/javascript',body:'export let user_avatar = "";'}));
    await page.route('**/scripts/extensions/regex/engine.js',route=>route.fulfill({contentType:'text/javascript',body:'export const regex_placement = {}; export const getRegexedString = value => value;'}));
    await page.goto('/tests/e2e/band-entry.html');
    // A fresh browser context cannot start a Lite IIFE until the matching local ZIP is installed.
    const install=page.locator('#unread-city-lite-import');await expect(install).toBeVisible({timeout:60_000});
    await page.locator('input[type=file][accept=".zip,application/zip"]').setInputFiles('dist/unread-city-lite-assets.zip');
    await expect(install).toContainText('已安装',{timeout:90_000});await page.reload();
    await expect(page.locator('.uc-shell')).toBeVisible({timeout:60_000});
    mkdirSync('outputs/native-band-entry-qa',{recursive:true});
    for(const owner of ['soyo','sakiko','emma','renako']) {
      if(owner!=='soyo') await page.locator('[data-protagonist-select]').selectOption(owner);
      await expect(page.locator('.uc-shell')).toHaveAttribute('data-current-protagonist',owner);
      await page.locator('.phone-launcher').click();
      const phone=page.locator('[data-handset-screen]');
      await phone.getByRole('button',{name:'解锁',exact:true}).click();
      await phone.locator('[data-open-app="worldmessages"]').click();
      const expected=owner==='soyo'||owner==='sakiko'?1:0;
      await expect(phone.getByRole('button',{name:'我的乐队',exact:true})).toHaveCount(expected);
      await expect(phone.locator('[data-thread]').first()).toBeVisible();
      await page.screenshot({path:`outputs/native-band-entry-qa/${viewport.width}x${viewport.height}-${owner}.png`});
      await phone.locator('[data-thread]').first().click();
      await expect(phone.getByRole('log')).toBeVisible();
      await expect(phone.getByRole('button',{name:'我的乐队',exact:true})).toHaveCount(expected);
      await expect(phone.getByRole('button',{name:'发送',exact:true})).toBeVisible();
      if(expected){
        await phone.getByRole('button',{name:'我的乐队',exact:true}).click();
        await expect(phone).toContainText('队长：'+(owner==='soyo'?'千早爱音':'丰川祥子'));
        const member=phone.locator('details').filter({hasText:owner==='soyo'?'长崎素世 · 贝斯':'丰川祥子 · 键盘'});
        await member.locator('summary').click();await expect(member.getByText(/演奏能力：/)).toBeVisible();
        await expect(phone.getByRole('button',{name:'发送邀请链接'})).toBeDisabled();
        await expect(phone.getByRole('heading',{name:'邀请记录'})).toBeVisible();
        await expect(phone).not.toContainText(/world_actions|不调用模型|不触发正文|band_invite/);
        await phone.getByRole('button',{name:'返回',exact:true}).click();await expect(phone.getByRole('log')).toBeVisible();
      }
      await expect(phone).not.toContainText(/world_actions|不调用模型|不触发正文/);
      await phone.getByRole('button',{name:'回到手机桌面'}).click();await phone.locator('[data-open-app="appie"]').click();
      const cards=phone.locator(`.hs-bank[data-card-owner="${owner}"]`);await expect(cards).toHaveCount(3);
      const balances=await page.evaluate(owner=>(window as any).bandEntryFixture.read().protagonists.accounts.people[owner].cards,owner);
      for(const [i,key] of ['gpt','claude','gemini'].entries()){
        await expect(cards.nth(i).locator('strong')).toHaveText('¥'+(balances[key]/100).toFixed(2));
        const src=await cards.nth(i).evaluate(async el=>{
          const url=/url\("([^"]+)"\)/.exec(el.ownerDocument.defaultView!.getComputedStyle(el).backgroundImage)?.[1];
          if(!url||!(url.startsWith('data:image/')||url.startsWith('blob:'+location.origin+'/')))throw Error('Missing offline wallet artwork');
          const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth)throw Error('Empty wallet artwork');return url;
        });walletImages.add(src);
      }
      await page.locator('[aria-label="关闭手机窗口"]').click();
    }
    expect(walletImages.size).toBe(12);
    expect(await page.evaluate(()=>(window as any).bandEntryFixture.modelCalls())).toBe(0);
    expect(errors).toEqual([]);
  });
}
