import { expect,test } from '@playwright/test';
import type { WorldState } from '../../src/frontend/types';
import { servingPortions } from '../../src/runtime/dining';

for (const size of [{width:320,height:568},{width:390,height:844},{width:1280,height:800}]) {
  test(`收起餐桌、切换地图和重新载入仍保留同一餐单 ${size.width}×${size.height}`,async({page})=>{
    test.setTimeout(150_000);
    await page.setViewportSize(size);
    // Exercise the inline, clickable event choice on every checkout, rather than rarely by chance.
    await page.addInitScript(()=>{ Math.random=()=>0.01; });
    await page.goto('/tests/e2e/meal-receipts.html?persist=1');
    const state=()=>page.evaluate(()=>(window as unknown as {readMealState():WorldState}).readMealState());
    const enter=async()=>{
      await page.locator('[data-here-open]').click();
      await page.locator('[data-here-strip] [data-place-counter]').click();
    };
    await enter(); await page.locator('[data-counter-open]').click();
    await page.locator('[data-counter-select="eat-meal"]').click();
    await page.locator('[data-counter-dine="eat-meal"]').click();await page.locator('[data-table-confirm]').click();
    const before=await state(), eat=page.locator('[data-table-eat]'), plate=page.locator('[data-serving-id="eat-meal"]');
    const bite=async()=>{ await expect(eat).toHaveAttribute('aria-disabled','false');await eat.click(); };
    await bite();await page.locator('[data-table-cancel]').click();
    await expect(plate).toHaveCount(0);
    await page.locator('[data-nav-item="map"]').click();
    await page.keyboard.press('Escape');await enter();
    await expect(plate).toHaveAttribute('data-eaten-portions','1');
    await bite();
    expect((await state()).tableMeals?.[0]).toMatchObject({owner:'soyo',id:'eat-meal',eaten:2});
    await page.reload();await enter();await expect(plate).toHaveAttribute('data-eaten-portions','2');
    expect((await state()).player).toEqual(before.player);
    const count=servingPortions('eat-meal');
    for(let i=2;i<count-1;i++)await bite();
    // Dismiss immediately after the final tap, even before the bill animation ends.
    await expect(eat).toHaveAttribute('aria-disabled','false');
    await eat.evaluate(button=>{
      const root=button.getRootNode() as ShadowRoot;
      (button as HTMLButtonElement).click();
      (root.querySelector('[data-table-cancel]') as HTMLButtonElement).click();
    });
    await page.reload();await enter();
    await expect(plate).toHaveAttribute('data-eaten-portions',String(count));
    expect((await state()).player.balance).toBe(before.player.balance);
    await page.addLocatorHandler(page.locator('[data-interaction-phase="choice"] [data-interaction-reject]'),el=>el.click());
    await page.locator('[data-table-pay]').evaluate(b=>{(b as HTMLButtonElement).click();(b as HTMLButtonElement).click();});
    await expect(page.locator('[data-counter-receipt]')).toContainText('吃简餐');
    const paid=await state();
    expect(paid.tableMeals).toBeUndefined();
    expect(paid.player.balance).toBe(before.player.balance-360);
    const minutes=(s:WorldState)=>s.clock.day*1440+s.clock.hour*60+s.clock.minute;
    expect(minutes(paid)-minutes(before)).toBe(20);
    await page.reload();await enter();await expect(page.locator('[data-counter-open]')).toBeVisible();
    expect((await state()).player.balance).toBe(paid.player.balance);
  });
}
