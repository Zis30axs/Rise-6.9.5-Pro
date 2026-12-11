import { describe, expect, it } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import InventoryPanel from '../src/frontend/InventoryPanel.vue';
import { enableProtagonists, personState } from '../src/runtime/protagonist-world';
import InstrumentBench from '../src/frontend/instruments/InstrumentBench.vue';
import {
  EDOGAWA,
  SOYO_BASS,
  TAE,
  benchInstruments,
  musicShelf,
  setupKey,
  toneStats,
  workshopQuote,
  type WorkshopDraft,
} from '../src/runtime/edogawa';
import { applyStoryActions, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { getStoreItem } from '../src/runtime/convenience-store';
import { residentPresence } from '../src/runtime/npc-cast';
import { worldSceneRoster } from '../src/runtime/world-presence';
import type { ShellActions, ShellModel, WorldState } from '../src/frontend/types';

function visit() {
  const state = createInitialState();
  state.player.balance = 900000;
  state.clock = { day: 1, hour: 15, minute: 0 };
  return reduceState(state, { type: 'novel_travel', locationId: EDOGAWA, mode: 'walk' });
}
function order(state: WorldState, target: string, build: string, care = false) {
  const instrument = benchInstruments(state, 'soyo').find((row) => row.id === target)!;
  const draft: WorkshopDraft = { type: 'instrument_work', target, before: setupKey(instrument), build, care };
  return { ...draft, price: workshopQuote(state, 'soyo', draft).total };
}
describe('江户川乐器店', () => {
  it('reaches the actual counter from the map, with an on-duty clerk and a priced cornet', () => {
    const state = visit();
    expect(state.interior?.roomId).toBe(EDOGAWA);
    expect(worldSceneRoster(state).some((row) => row.person.id === TAE && row.canTalk)).toBe(true);
    expect(musicShelf.find((row) => row.id === 'edogawa-cornet')?.price).toBe(630000);
    expect(parseState(state).locationId).toBe(EDOGAWA);
  });
  it.each([
    [10, 29, false],
    [10, 30, true],
    [11, 30, true],
    [14, 59, true],
    [19, 29, true],
    [19, 30, false],
  ] as const)('keeps Tae at the counter during shop hours (%i:%i)', (hour, minute, working) => {
    const at = visit();
    at.clock = { ...at.clock, hour, minute };
    const schedule = residentPresence(TAE, at.clock);
    expect(schedule?.available).toBe(working);
    expect(schedule?.locationId === EDOGAWA).toBe(working);
    expect(worldSceneRoster(at).filter(row => row.person.id === TAE && row.canTalk)).toHaveLength(working ? 1 : 0);
  });
  it('shows the saved bass and the shop controls in player-facing language', async () => {
    const model = { state: visit(), busy: false, notice: '' } as ShellModel;
    model.state.soyoBass = { build: '6000', condition: 2 };
    const markup = await renderToString(createSSRApp(InstrumentBench, { model, actions: {} as ShellActions }));
    const bench = document.createElement('div');
    bench.innerHTML = markup;
    expect(bench.querySelector('.stage-title h2')?.textContent).toBe('ESP GB Soyo');
    expect(bench.querySelector('.option[aria-pressed="true"]')?.textContent).toContain('厚声双线圈');
    expect(bench.querySelector('.checkout')?.textContent).toContain('查看报价');
    expect(bench.textContent).not.toMatch(/COD|GUNSMITH|LOADOUT|改枪台|工作台协议|\d+\s*\/\s*\d+/i);
  });
  it('previews tone tradeoffs and charges for the approved installation exactly once', () => {
    const at = visit();
    const work = order(at, SOYO_BASS, '4000', true);
    expect(work.price).toBe(14200 + 1800 + 2200 + 1300);
    expect(toneStats('4000', 3).clarity).toBeGreaterThan(toneStats('0000', 2).clarity);
    expect(toneStats('4000', 3).warmth).toBeLessThan(toneStats('0000', 2).warmth);
    expect(() => reduceState(at, { ...work, price: 1 })).toThrow(/报价/);
    const done = applyStoryActions(at, [work]);
    expect(done.player.balance).toBe(at.player.balance - work.price);
    expect(parseState(done).soyoBass).toEqual({ build: '4000', condition: 3 });
    expect(() => reduceState(done, work)).toThrow();
    expect(() => reduceState({ ...at, clock: { ...at.clock, hour: 19, minute: 29 } }, work)).toThrow(
      /营业时间/,
    );
  });
  it('keeps one playable signature bass through practice, care, refits and reloads', async () => {
    const at = visit();
    const stocked = reduceState(at, { type: 'buy_item', itemId: 'edogawa-bass', quantity: 1 });
    const fitted = reduceState(stocked, order(stocked, SOYO_BASS, '6000', true));
    const played = applyStoryActions(fitted, [{ type: 'use', itemId: SOYO_BASS }]);
    const again = parseState(JSON.parse(JSON.stringify(reduceState(played, { type: 'use_item', itemId: SOYO_BASS }))));
    expect(again.inventory).toEqual(stocked.inventory);
    expect(again.soyoBass).toEqual({ build: '6000', condition: 1 });
    expect(again.livehouseVisit!.skill.soyo).toBeGreaterThan(played.livehouseVisit!.skill.soyo!);
    expect(benchInstruments(again, 'soyo').find(row => row.id === SOYO_BASS)).toMatchObject(again.soyoBass!);
    expect(musicShelf.some(item => item.id === SOYO_BASS)).toBe(false);
    expect(() => reduceState(again, { type: 'gift_item', itemId: SOYO_BASS, quantity: 1,
      npcId: TAE, affinityDelta: 0, reason: '送给多惠。' })).toThrow(/素世/);
    const html = await renderToString(createSSRApp(InventoryPanel, { model: { state: again } as ShellModel, actions: {} as ShellActions }));
    const panel = document.createElement('div');
    panel.innerHTML = html;
    const card = panel.querySelector('[data-inventory-product="soyo-gb"]')!;
    expect(card.querySelector('[data-bass-setup]')?.textContent).toMatch(/已磨合.*厚声双线圈/);
    expect(card.querySelector('[data-inventory-quantity]')?.textContent).toContain('1 把');
    expect(card.querySelector('button')?.textContent).toBe('练习指法');
  });
  it('restores an older fitted bass only to Soyo while she is inactive', () => {
    const old = reduceState(enableProtagonists(createInitialState()), { type: 'switch_protagonist', target: 'sakiko' });
    old.soyoBass = { build: '4000', condition: 1 };
    const bag = personState(old, 'soyo');
    bag.inventory = bag.inventory.filter(row => row.itemId !== SOYO_BASS);
    const restored = parseState(JSON.parse(JSON.stringify(old)));
    expect(benchInstruments(restored, 'sakiko').some(row => row.id === SOYO_BASS)).toBe(false);
    const soyo = reduceState(restored, { type: 'switch_protagonist', target: 'soyo' });
    expect(soyo.inventory.filter(row => row.itemId === SOYO_BASS)).toEqual([{ itemId: SOYO_BASS, quantity: 1 }]);
    expect(benchInstruments(soyo, 'soyo')[0]).toMatchObject({ id: SOYO_BASS, build: '4000', condition: 1 });
    expect(benchInstruments({ inventory: [], soyoBass: old.soyoBass }, 'soyo')).toEqual([]);
  });
  it('replaces only one instrument in a stack and keeps the configuration in its gift item ID', () => {
    const state = reduceState(visit(), { type: 'buy_item', itemId: 'edogawa-bass', quantity: 2 });
    const work = order(state, 'edogawa-bass', '0006');
    const done = parseState(reduceState(state, work));
    expect(done.inventory.find((row) => row.itemId === 'edogawa-bass')?.quantity).toBe(1);
    const modified = done.inventory.find((row) => row.itemId.startsWith('fitted-'))!;
    expect(getStoreItem(modified.itemId)?.description).toContain('不锈钢圆卷弦');
    expect(done.soyoBass).toBeUndefined();
  });
  it('hands the fitted instrument to Tae in person and preserves its configuration through a save', () => {
    const met = applyStoryActions(visit(), [
      { type: 'exchange_contact', npcId: TAE, consentQuote: '好啊，交换号码吧。' },
    ]);
    const bought = reduceState(met, { type: 'buy_item', itemId: 'edogawa-bass', quantity: 1 });
    const fitted = reduceState(bought, order(bought, 'edogawa-bass', '0006'));
    const itemId = fitted.inventory.find((row) => row.itemId.startsWith('fitted-'))!.itemId;
    const gifted = parseState(
      reduceState(fitted, {
        type: 'gift_item',
        itemId,
        quantity: 1,
        npcId: TAE,
        affinityDelta: 0,
        reason: '把选好的贝斯亲手交给多惠。',
      }),
    );
    expect(gifted.npcWorld?.bags[TAE]).toContainEqual({ itemId, quantity: 1 });
    expect(gifted.inventory.some((row) => row.itemId === itemId)).toBe(false);
  });
});
