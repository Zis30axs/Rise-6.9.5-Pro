import { createApp, nextTick, reactive, toRaw } from 'vue';
import { expect, it, vi } from 'vitest';
import Handset from '../src/frontend/phone/Handset.vue';
import { movement } from '../src/frontend/travel-art/receipts';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createNewGameState, getNovelTaxiQuote, parseState, reduceState, tokyoTaxiDestinations, tokyoTaxiPickup } from '../src/runtime/model';
import { gameMinute } from '../src/runtime/protagonist-world';
import { hereResidentialDoor } from '../src/runtime/residential-doors';
import { validateStoryActions } from '../src/runtime/story-actions';
import { quoteTokyoTaxi } from '../src/runtime/tokyo-taxi';

const startingPoint = () => createNewGameState();
const destination = 'soyo-house';
const toTaxi = (locationId = destination, taxiQuoteId?: string) => ({ type:'novel_travel' as const, locationId, mode:'taxi' as const, taxiQuoteId });

it('quotes a graph-based taxi route, saves once and lands at the exact residential door', () => {
  const start = startingPoint(), before = JSON.stringify(start);
  const q = getNovelTaxiQuote(start, destination);
  expect(q.blockedReason).toBeNull();
  expect(q.trip?.points.length).toBeGreaterThan(2);
  expect(JSON.stringify(start)).toBe(before);
  const action = toTaxi(destination, q.quoteId!);
  const end = reduceState(start, action);
  expect(end.interior).toBeNull();
  expect(hereResidentialDoor(end)?.id).toBe(destination);
  expect(gameMinute(end) - gameMinute(start)).toBe(q.trip!.minutes);
  expect(start.player.balance - end.player.balance).toBe(q.trip!.fare);
  expect(end.protagonists?.accounts.ledger.at(-1)).toMatchObject({ note:'出租车车费', actor:'soyo', deltaCents:-q.trip!.fare * 100 });
  expect(parseState(end).journal.find(entry => entry.taxi)?.taxi).toMatchObject({ fare:q.trip!.fare, minutes:q.trip!.minutes, to:q.to?.name });
  expect(movement(start, end, action).journey).toMatchObject({kind:'taxi',scene:{mode:'taxi'}});
  expect(() => reduceState(end, action)).toThrow();
});

it('recalculates rush-hour and overnight rates and rejects stale price, unaffordable rides and foot-only crossings', () => {
  const start = startingPoint(), q = getNovelTaxiQuote(start, destination);
  const offPeak = { ...start, clock:{...start.clock, hour:16} };
  const later = reduceState(start, {type:'wait',minutes:1});
  const night = { ...start, clock:{...start.clock, hour:22} };
  expect(q.trip!.minutes).toBeGreaterThan(quoteTokyoTaxi(offPeak,q.from!.id,destination)!.minutes);
  expect(quoteTokyoTaxi(night,q.from!.id,destination)?.fare).toBeGreaterThan(q.trip!.fare);
  expect(() => reduceState(later, toTaxi(destination, q.quoteId!))).toThrow('报价已变化');
  expect(tokyoTaxiDestinations().some(p => p.id === 'takao-summit' || p.id === 'tsukinomori-gate' || p.id.startsWith('paris-'))).toBe(false);
  for (const id of ['takao-summit','takao-teahouse','tsukinomori-gate','asukayama','paris-eiffel']) {
    expect(()=>reduceState(start,toTaxi(id))).toThrow();
  }
  const summit = { ...start, locationId:'takao-summit' };
  expect(tokyoTaxiPickup(summit)).toBeNull();
  const broke = startingPoint();
  broke.player.balance = 0;
  broke.protagonists!.accounts.people.soyo.cards.gpt = 0;
  const before = JSON.stringify(broke);
  expect(() => reduceState(broke, toTaxi())).toThrow('余额不足');
  expect(JSON.stringify(broke)).toBe(before);
  expect(validateStoryActions([{type:'travel',locationId:destination,mode:'taxi'}], start)).toEqual([{type:'travel',locationId:destination,mode:'taxi'}]);
});

it('opens the installed taxi app through the handset, only charges on confirmation and shows the ride record', async () => {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const model = reactive({ state: startingPoint(), busy: false, notice:'', memoryScope:'taxi-test', phoneUnread:0 } as ShellModel);
  const interact = vi.fn(async (action: Parameters<typeof reduceState>[1]) => {
    model.state = reduceState(toRaw(model.state), action); return true;
  });
  const app = createApp(Handset, { model, actions:{ interact } as unknown as ShellActions });
  const click = async (selector: string) => { const button = el.querySelector<HTMLButtonElement>(selector); expect(button,selector).toBeTruthy(); button!.click(); await nextTick(); };
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  try {
    app.mount(el);
    await click('.hs-unlock');
    await click('[data-open-app="worldtaxi"]');
    const search = el.querySelector<HTMLInputElement>('input[aria-label="搜索下车点"]')!;
    search.value = '长崎家'; search.dispatchEvent(new Event('input')); await nextTick();
    await click('.taxi-destinations button');
    expect(el.querySelector('.taxi-map')).toBeTruthy();
    expect(interact).not.toHaveBeenCalled();
    await click('.taxi-quote .taxi-primary');
    await click('.taxi-sheet .taxi-secondary');
    expect(interact).not.toHaveBeenCalled();
    await click('.taxi-quote .taxi-primary');
    await click('.taxi-sheet .taxi-primary');
    await nextTick();
    expect(interact).toHaveBeenCalledTimes(1);
    expect(hereResidentialDoor(model.state)?.id).toBe(destination);
    await vi.waitFor(() => expect(el.querySelector('.taxi-arrived')?.textContent ?? '').toContain('长崎家门口'));
  } finally { app.unmount(); el.remove(); vi.unstubAllGlobals(); }
});
