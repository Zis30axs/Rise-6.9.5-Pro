import {expect,test} from '@playwright/test';
import type {WorldState} from '../../src/frontend/types';
for(const [width,height] of [[320,568],[390,844],[1280,800]]) test('潮见湾 · '+width,async({page})=>{
  test.setTimeout(90000); await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{const random=Math.random; Math.random=()=>.85+.14*random();});
  await page.goto('/tests/e2e/shiomi.html'); const state=()=>page.evaluate(()=>{const s=(window as unknown as {readShiomi:()=>WorldState}).readShiomi();return {balance:s.player.balance,minute:s.clock.hour*60+s.clock.minute,at:s.locationId}});
  const menu=page.locator('[data-here-strip]');
  const before=await state();
  await page.locator('[data-here-open]').click();
  await expect(menu).toBeVisible();
  await expect(page.locator('[data-beach-hotspot]')).toHaveCount(0);
  await expect(menu.locator('[data-quick-service^="shiomi-"]')).toHaveCount(3);
  await menu.getByRole('button',{name:'关闭此处互动'}).click();
  expect(await state()).toEqual(before);
  for(const [id,cost,minutes] of [['volley',300,30],['shells',300,50],['chair',300,65]] as const) {
    await page.locator('[data-here-open]').click();
    await menu.locator('[data-quick-service="shiomi-'+id+'"]').click();
    await expect.poll(state).toEqual({...before,balance:before.balance-cost,minute:before.minute+minutes});
    await expect(menu).not.toBeVisible();
  }
});

test('从原生地图搭车到湾岸，再从故事页点开沙滩',async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{const random=Math.random;Math.random=()=>.85+.14*random();});
  await page.goto('/tests/e2e/shiomi.html?start');await page.getByRole('button',{name:'打开地图查看地点'}).click();
  const map=page.locator('.fm');await map.getByRole('searchbox').fill('潮见湾');
  await map.locator('[data-place="shiomi-beach"]').click();
  await expect(map.locator('.fm-detail h3')).toContainText('潮见湾沙滩');
  await map.locator('[data-mode="direct"] .fm-go').click();
  const skip=page.locator('[data-skip-travel]');
  if(await skip.isVisible({timeout:1500}))await skip.click();
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {readShiomi:()=>WorldState}).readShiomi().locationId),{timeout:45000}).toBe('shiomi-beach');
  await page.locator('[data-here-open]').click();await expect(page.locator('[data-here-strip] [data-quick-service="shiomi-volley"]')).toBeVisible();
});
