import { expect, test, type Page } from '@playwright/test';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

// Every response comes from autonomous-sms-fixture.html; no external model or legacy phone.
// The system browser is selected explicitly for cloud execution.
test.use({ launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined), args: ['--no-sandbox'] } });
const out = 'outputs/native-autonomous-sms';
async function capture(page: Page, path: string) {
  const cdp=await page.context().newCDPSession(page);
  const result=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  writeFileSync(path,Buffer.from(result.data,'base64'));
  await cdp.detach();
}

const viewports = [{width:1440,height:900},{width:1280,height:800},{width:390,height:844},{width:320,height:568}];
test('four viewports: unsolicited delivery, reload and manual replies', async ({page}) => {
  const viewport=viewports[0];
  test.setTimeout(240000); mkdirSync(out,{recursive:true});
  await page.setViewportSize(viewport);
  await page.emulateMedia({reducedMotion:'reduce'});
  const errors:string[] = [], blocked:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(!['127.0.0.1','localhost'].includes(url.hostname)&&!['data:','blob:'].includes(url.protocol)) {blocked.push(url.origin);await route.abort('blockedbyclient');return;}
    if(url.pathname==='/scripts/personas.js') {await route.fulfill({contentType:'text/javascript',body:'export let user_avatar = "";'});return;}
    if(url.pathname==='/scripts/extensions/regex/engine.js') {await route.fulfill({contentType:'text/javascript',body:'export const regex_placement = {}; export const getRegexedString = value => value;'});return;}
    await route.continue();
  });
  await page.goto('/tests/e2e/autonomous-sms-fixture.html?fresh=1', {waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-unread-city-root]')).toBeVisible({timeout:60000});
  await expect.poll(()=>page.evaluate(()=>(window as any).fixtureSms?.read().rawCalls)).toBe(1);
  await expect(page.locator('[data-phone-unread]')).toHaveAttribute('data-phone-unread','1',{timeout:60000});
  const initial=await page.evaluate(()=>(window as any).fixtureSms.read());
  const id=initial.state.phone[0].id;
  expect(initial.state.phone).toHaveLength(1);
  for(const size of viewports){await page.setViewportSize(size);await expect(page.locator('[data-phone-unread]')).toBeVisible();await capture(page,`${out}/${size.width}x${size.height}-unread.png`);}
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-phone-unread]')).toHaveAttribute('data-phone-unread','1',{timeout:60000});
  await page.waitForTimeout(1500);
  const reloaded=await page.evaluate(()=>(window as any).fixtureSms.read());
  expect(reloaded.rawCalls).toBe(1);expect(reloaded.state.phone.filter((m:any)=>m.id===id)).toHaveLength(1);
  await page.getByRole('button',{name:'手机',exact:true}).click();
  const phone=page.locator('[data-handset-screen]');
  await expect(phone).toBeVisible();
  await page.evaluate(async()=>{const f=(window as any).fixtureSms;await f.handle.actions.openPhoneContact(f.read().state.phone[0].npcId);});
  expect(await page.evaluate(()=>(window as any).fixtureSms.read().state.phone[0].read)).toBe(false);
  await phone.getByRole('button',{name:'解锁',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>(window as any).fixtureSms.read().state.phone[0].read)).toBe(true);
  await expect(phone).toContainText('街角的面包店刚烤好了司康');
  for(const size of viewports){await page.setViewportSize(size);await expect(phone).toContainText('街角的面包店刚烤好了司康');await capture(page,`${out}/${size.width}x${size.height}-conversation.png`);}
  // Exercise the real composer: sending persists a bubble and leaves reply generation manual.
  await phone.locator('textarea').fill('我忙完再联系你。');
  await phone.getByRole('button',{name:'发送',exact:true}).click();
  await expect(phone).toContainText('我忙完再联系你。');
  const apiResult=await page.evaluate(()=>(window as any).fixtureSms.read());
  expect(apiResult.manualCalls).toBe(0);
  await expect(phone.getByRole('button',{name:'让对方回复',exact:true})).toBeEnabled();
  await phone.getByRole('button',{name:'让对方回复',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>(window as any).fixtureSms.read().manualCalls)).toBe(1);
  await expect(phone).toContainText('好呀，等你忙完再说。');
  await expect.poll(()=>page.evaluate(()=>(window as any).fixtureSms.read().state.phone.filter((m:any)=>!m.read).length)).toBe(0);
  for(const size of viewports){
    await page.setViewportSize(size);
    await expect(phone).toContainText('好呀，等你忙完再说。');
    await capture(page,`${out}/${size.width}x${size.height}-manual-reply.png`);
    const overflow=await page.locator('.uc-shell').evaluate(el=>({shell:el.scrollWidth-el.clientWidth,document:document.documentElement.scrollWidth-innerWidth}));
    expect(overflow.shell).toBeLessThanOrEqual(1);expect(overflow.document).toBeLessThanOrEqual(1);expect(errors).toEqual([]);
    writeFileSync(`${out}/${size.width}x${size.height}.json`,JSON.stringify({viewport:size,automaticRawCalls:1,reloadNoDuplicate:true,manualReplyCalls:1,overflow,errors,blockedExternalOrigins:[...new Set(blocked)],verification:'controlled local source runtime; no real model or mobile hardware'},null,2));
  }
});

test('SMS perspective stays optional and opens above the phone in the same shell', async ({page}) => {
  test.setTimeout(120000);
  await page.setViewportSize({width:390,height:844});
  await page.route('**/scripts/personas.js', route => route.fulfill({contentType:'text/javascript',body:'export let user_avatar = "";'}));
  await page.route('**/scripts/extensions/regex/engine.js', route => route.fulfill({
    contentType:'text/javascript',body:'export const regex_placement = {}; export const getRegexedString = value => value;',
  }));
  await page.goto('/tests/e2e/autonomous-sms-fixture.html?fresh=1', {waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-phone-unread]')).toHaveAttribute('data-phone-unread','1',{timeout:60000});
  await page.getByRole('button',{name:'手机',exact:true}).click();
  const phone = page.locator('[data-handset-screen]');
  await page.evaluate(async () => {
    const f = (window as any).fixtureSms;
    await f.handle.actions.openPhoneContact(f.read().state.phone[0].npcId);
  });
  await phone.getByRole('button',{name:'解锁',exact:true}).click();
  const view = phone.getByRole('button',{name:'查看对方视角',exact:true});
  const reader = page.locator('[data-phone-perspective]');
  for (const [i, content] of ['只有短信', '带坏侧写', '带好侧写'].entries()) {
    await phone.locator('textarea').fill(content);
    await phone.getByRole('button',{name:'发送',exact:true}).click();
    await phone.getByRole('button',{name:'让对方回复',exact:true}).click();
    await expect(phone.getByText('好呀，等你忙完再说。',{exact:true})).toHaveCount(i+1);
    await expect(reader).toHaveCount(0);
    await expect(view).toHaveCount(i === 2 ? 1 : 0);
  }
  await view.click();
  await expect(reader).toContainText('她读完短信，把手机轻轻搁在桌上。');
  const dialogue = reader.locator('[data-novel-dialogue]');
  await expect(page.locator('[data-reading-layer]')).toBeHidden();
  for (const size of viewports) {
    await page.setViewportSize(size);
    await expect(dialogue).toBeVisible();
    await expect(dialogue.locator('.novel-dialogue-text')).toBeVisible();
    await expect(dialogue.getByRole('button',{name:'全文回看'})).toBeInViewport();
    await expect(reader.locator('.phone-perspective-book')).toHaveCSS('pointer-events','auto');
    await expect(dialogue.locator('.novel-dialogue-text')).toContainText('她读完短信，把手机轻轻搁在桌上。');
  }
  await dialogue.getByRole('button',{name:'下一句剧情'}).click();
  await expect(dialogue.locator('.novel-dialogue-text')).toContainText('明天去排练吧。');
  await dialogue.getByRole('button',{name:'上一句剧情'}).click();
  await expect(dialogue.locator('.novel-dialogue-text')).toContainText('她读完短信，把手机轻轻搁在桌上。');
  await expect(reader.locator('[data-perspective-location]')).toBeVisible();
  await expect(reader.locator('.story-turn-open')).toHaveCount(0);
  await reader.getByRole('button',{name:'全文回看'}).click();
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await expect(reader.locator('.rs-dialogue strong')).toHaveText('排练');
    await expect(reader.locator('.rs-dialogue')).toHaveCSS('font-family', /UC-screen/);
    await expect(reader.locator('.rs-narration')).toHaveCSS('font-family', /UC-serif/);
    await expect(reader.locator('.dialogue-paper')).toHaveCSS('background-image', /linear-gradient/);
    await expect(reader.getByRole('button', { name: '返回短信' })).toBeInViewport();
    expect(await reader.locator('.phone-perspective-panel').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(phone.locator('.dialogue-paper')).toHaveCount(0);
  }
  expect(await reader.evaluate(el => ({
    inShell: el.getRootNode() instanceof ShadowRoot,
    fixed: getComputedStyle(el).position,
    coversViewport: el.getBoundingClientRect().width === innerWidth,
  }))).toEqual({inShell:true,fixed:'fixed',coversViewport:true});
  await reader.getByRole('button',{name:'返回短信',exact:true}).click();
  await expect(reader).toHaveCount(0);
  await expect(phone).toBeVisible();
  await expect(view).toBeVisible();
  expect(await page.evaluate(() => (window as any).fixtureSms.read().manualCalls)).toBe(3);
});
