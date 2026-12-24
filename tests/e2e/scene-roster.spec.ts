import { expect, test, type Page } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { mountSwitchHost } from './phone-peek-host';
import { selectDockAction } from './tool-dock-helpers';

const output = 'outputs/scene-roster';
const release = 'dist';
const bundle = readFileSync(`${release}/immersive-shell-lite.js`, 'utf8');
const viewports = [{ width: 1440, height: 900 }, { width: 1280, height: 800 },
  { width: 390, height: 844 }, { width: 320, height: 568 }];

async function fixture(page: Page) {
  await page.route(url => url.pathname === '/' && url.hostname === '127.0.0.1', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>',
  }));
  await page.goto('/');
  return page.evaluate(async () => {
    const modelPath = '/src/runtime/model.ts', worldPath = '/src/runtime/protagonist-world.ts';
    const { createInitialState } = await import(modelPath);
    const { enableProtagonists, personState } = await import(worldPath);
    const state = enableProtagonists(createInitialState());
    state.academics = { majorId: 'computer-science', subjects: [
      { subjectId: 'cs-programming', points: 0 }, { subjectId: 'cs-algorithms', points: 0 },
      { subjectId: 'cs-networks', points: 0 },
    ], lastGain: null };
    state.locationId = 'sports'; state.interior = null;
    state.scene = { x: 39, z: -11, yaw: 0, areaId: 'sports', seed: 'roster', encounterId: null };
    state.story = [{ id: 'roster-fixture', role: 'assistant', text: '风吹过运动场，你停下脚步。' }];
    const sakiko = personState(state, 'sakiko');
    sakiko.locationId = 'sports'; sakiko.interior = null;
    sakiko.scene = { ...state.scene, x: 64 };
    return state;
  });
}

for (const viewport of viewports) test(`shared scene roster and labels ${viewport.width}x${viewport.height}`, async ({ page }) => {
  mkdirSync(output, { recursive: true });
  await page.setViewportSize(viewport);
  const { helper, errors } = await mountSwitchHost(page, {
    state: await fixture(page), bundle, installZip: `${release}/unread-city-lite-assets.zip`,
  });
  await selectDockAction(page, '地点');
  const present = page.locator('[data-visible-person="protagonist-sakiko"]');
  await expect(present).toContainText('同在此地');
  await expect(present.locator('[data-talk-person]')).toBeEnabled();
  const ids = await page.locator('[data-visible-person]').evaluateAll(rows => rows.map(row => (row as HTMLElement).dataset.visiblePerson));
  await present.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${output}/people-${viewport.width}.png` });
  await selectDockAction(page, '地图');
  const map = page.locator('.fm');
  async function choose(id:string) {
    await map.getByRole('searchbox', {name:'搜索当前地图地点'}).fill(id);
    await map.locator(`[data-place="${id}"]`).click();
  }
  await choose('sports');
  const people = map.locator('[data-here-people]');
  const sakiko = people.locator('li').filter({hasText:'丰川祥子'});
  await expect(sakiko).toBeVisible();
  const first = await people.locator('li').evaluateAll(rows => {
    const boxes=rows.map(row=>row.getBoundingClientRect());
    return {count:boxes.length, collisions:boxes.flatMap((box,i)=>boxes.slice(i+1).filter(other=>
      Math.min(box.right,other.right)-Math.max(box.left,other.left)>1 &&
      Math.min(box.bottom,other.bottom)-Math.max(box.top,other.top)>1))};
  });
  expect(first.count).toBeGreaterThan(2);
  expect(first.collisions).toEqual([]);
  await page.screenshot({ path: `${output}/map-${viewport.width}.png` });
  await map.getByRole('button', { name: '放大地图', exact: true }).click();
  await map.getByRole('button', { name: '缩小地图', exact: true }).click();
  await expect(map.locator('canvas')).toHaveCount(0);
  await expect(map).not.toContainText(/演示定位|场景存档|LLM/);
  expect(await page.locator('.uc-shell').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
  expect(await helper.evaluate(() => (window as any).fixtureCounts().generations)).toBe(0);
  await choose('soyo-house');
  await expect(map.locator('[data-here-people] li').filter({hasText:'丰川祥子'})).toHaveCount(0);
  await map.getByRole('button',{name:'关闭地图',exact:true}).click();
  await helper.evaluate(() => {
    (window as any).rosterRequests = [];
    (window as any).generate = async (config: unknown) => {
      (window as any).rosterRequests.push(config);
      return '<story>你望向运动场，没有走近或出声。</story><phone_messages>[]</phone_messages>';
    };
  });
  await page.keyboard.press('Escape');
  await page.locator('textarea').fill('看看运动场上有哪些人。');
  await page.locator('button[type="submit"]').click();
  await expect.poll(() => helper.evaluate(() => (window as any).rosterRequests.length)).toBe(1);
  const request = await helper.evaluate(() => (window as any).rosterRequests[0]);
  const summary = JSON.parse(request.user_input.split('\n').find((line: string) => line.startsWith('{')));
  expect(summary.scene.nearbyPeople.map((person: { id: string }) => person.id)).toEqual(ids);
  expect(summary.scene.nearbyPeople.find((person: { id: string }) => person.id === 'protagonist-sakiko'))
    .toMatchObject({ canTalk: true });
  expect(request.injects[0].content).toContain('随机路人只作补充');
  const kinds = summary.scene.nearbyPeople.map((person: { kind: string }) => person.kind);
  expect(kinds.slice(kinds.indexOf('passerby'))).not.toContain('person');
  expect(errors).toEqual([]);
  writeFileSync(`${output}/browser-${viewport.width}.json`, JSON.stringify({ viewport, ids, geometry: first,
    modelCalls: 'one controlled reply; no upstream request', zeroGenerationWhileBrowsing: true,
    sameOrderedRosterInRequest: true, sameLocationConversationEnabled: true, errors }, null, 2));
});
