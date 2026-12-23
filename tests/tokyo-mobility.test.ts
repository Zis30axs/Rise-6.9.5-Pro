import { createApp, nextTick } from 'vue';
import { expect, it, vi } from 'vitest';
import FlatMap from '../src/frontend/flat-map/FlatMap.vue';
import { mapTram, submitMapTrip } from '../src/frontend/map-travel';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createInitialState, getNovelTravelQuote, getNovelTramQuote, getNovelWalkQuote, isBikeableTrip, parseState, reduceState } from '../src/runtime/model';
import { gameMinute } from '../src/runtime/protagonist-world';
import { validateStoryActions } from '../src/runtime/story-actions';
import { TOKYO_TRAM_TRANSFER_MINUTES, TOKYO_TRAM_WAIT_MINUTES, planTokyoTram, tokyoRailGeometry, tokyoWalkGeometry, tokyoWalkRestriction } from '../src/runtime/tokyo-mobility';

const make = (locationId = 'gate') => locationId === 'gate' ? createInitialState() : reduceState(createInitialState(), {type:'novel_travel',locationId});
const model = (state = make()) => ({ state, busy: false, notice: '' } as ShellModel);
const move = (locationId:string,mode?:'tram'|'walk'|'bike') => ({type:'novel_travel' as const,locationId,...(mode?{mode}:{})});

it('quotes four light-rail lines and eight walk overlays, but charges ¥150 only once across two transfers', () => {
  expect(tokyoRailGeometry).toHaveLength(4);
  expect(tokyoWalkGeometry).toHaveLength(8);
  const start = reduceState(make(), move('home'));
  const raw=planTokyoTram('home','takao-mountain')!, before=JSON.stringify(start);
  const q=getNovelTramQuote(start,'takao-mountain');
  expect(raw.transfers).toBe(2);
  expect(q).toMatchObject({blockedReason:null, fare:150, minutes:raw.minutes, mobility:{mode:'tram',transfers:2,walkingMinutes:raw.walkMinutes}});
  expect(q.rides.reduce((s,r)=>s+r.fare,0)).toBe(150);
  expect(q.minutes).toBe(q.rides.reduce((s,r)=>s+r.minutes,0)+TOKYO_TRAM_WAIT_MINUTES+raw.transfers*TOKYO_TRAM_TRANSFER_MINUTES+raw.walkMinutes);
  expect(q.energyCost).toBeGreaterThan(0);
  expect(JSON.stringify(start)).toBe(before);
  const end=reduceState(start,move('takao-mountain','tram'));
  expect(end.locationId).toBe('takao-mountain');
  expect(start.player.balance-end.player.balance).toBe(150);
  expect(gameMinute(end)-gameMinute(start)).toBe(q.minutes);
  expect(start.player.energy-end.player.energy).toBeCloseTo(q.energyCost,2);
});

it('prices the Nagasaki door and foyer at the same address in both directions', () => {
  const door = reduceState(make(), move('soyo-house'));
  const foyer = reduceState(door, {type:'enter_interior',roomId:'soyo-house'});
  const station = reduceState(door, move('bus-stop'));
  for (const [start, to] of [[door,'bus-stop'], [foyer,'bus-stop'], [station,'soyo-house']] as const) {
    expect(getNovelTravelQuote(start,to)).toMatchObject({blockedReason:null, minutes:27});
    expect(getNovelWalkQuote(start,to)).toMatchObject({blockedReason:null, minutes:35});
    const rail = getNovelTramQuote(start,to);
    expect(rail).toMatchObject({blockedReason:null, minutes:23, mobility:{walkingMinutes:13}});
    expect(gameMinute(reduceState(start, move(to,'tram'))) - gameMinute(start)).toBe(rail.minutes);
  }
  const legacy = structuredClone(station);
  legacy.transit.lastRide!.minutes = 22;
  expect(parseState(legacy).transit.lastRide).toEqual(legacy.transit.lastRide);
});

it('keeps a free station approach free of effort and does not charge on a blocked commute', async () => {
  const m=model(make('bus-stop'));
  const interact=vi.fn(async()=>true), actions={interact} as unknown as ShellActions;
  expect(mapTram(m,'commercial')).toMatchObject({fare:150,blocked:''});
  expect(await submitMapTrip(m,actions,'commercial','tram')).toBe(true);
  expect(interact).toHaveBeenCalledWith(move('commercial','tram'));
  expect(mapTram(m,'paris-eiffel')).toBeUndefined();
  expect(validateStoryActions([{type:'travel',locationId:'commercial',mode:'tram'}],m.state)).toEqual([{type:'travel',locationId:'commercial',mode:'tram'}]);
  const broke=make('bus-stop');broke.player.balance=149;
  const before=JSON.stringify(broke);
  expect(() => reduceState(broke,move('commercial','tram'))).toThrow('余额不足');
  expect(JSON.stringify(broke)).toBe(before);
});

it('enforces walk-only access for specific trails without prohibiting riding on ordinary streets', () => {
  for(const [door,trail] of [['takao-mountain','takao-summit'],['asukayama-park','asukayama'],['city-park','tsukinomori-gate']]){
    const start=make();
    expect(getNovelTravelQuote(start,trail).blockedReason).toMatch(/请先前往/);
    expect(getNovelTramQuote(start,trail).blockedReason).toMatch(/请先前往/);
    expect(isBikeableTrip(door,trail)).toBe(false);
    const gate=make(door);
    const q=getNovelWalkQuote(gate,trail);
    expect(q).toMatchObject({fare:0,blockedReason:null,mobility:{mode:'trail'}});
    expect(q.minutes).toBeGreaterThan(0);
    const arrived=reduceState(gate,move(trail,'walk'));
    expect(arrived.locationId).toBe(trail);
    expect(getNovelTravelQuote(arrived,'gate').blockedReason).toMatch(/请先步行返回/);
    const onReturn=reduceState(arrived,move(door));
    expect(onReturn.locationId).toBe(door);
    expect(onReturn.player.balance).toBe(gate.player.balance);
  }
  expect(tokyoWalkRestriction('library','gate')).toBeNull();
  expect(isBikeableTrip('gate','commercial')).toBe(true);
});

it('does not let the indoor exit button skip the hike down from the summit',()=>{
  const summit=reduceState(make('takao-mountain'),move('takao-summit','walk'));
  const returned=reduceState(summit,{type:'leave_interior'});
  expect(returned.locationId).toBe('takao-mountain');
  expect(gameMinute(returned)-gameMinute(summit)).toBeGreaterThan(0);
});

it('offers both optional line layers independently in the map controls',async()=>{
  const root=document.createElement('div');
  const app=createApp(FlatMap,{model:model(),actions:{} as ShellActions,tokyoOnly:true});
  try{
    app.mount(root);
    const button=(s:string)=>[...root.querySelectorAll('button')].find(b=>b.textContent?.trim()===s)!;
    expect(root.querySelectorAll('[data-tram-line]')).toHaveLength(0);
    expect(root.querySelectorAll('[data-tram-base-line]')).toHaveLength(4);
    expect(root.querySelectorAll('[data-tram-base-stop]')).toHaveLength(13);
    button('线路').click();await nextTick();
    button('轻轨详情').click();await nextTick();
    expect(root.querySelectorAll('[data-tram-line]')).toHaveLength(4);
    expect(root.querySelector('[data-tram-basemap]')).toBeNull();
    expect(root.querySelectorAll('[data-walk-line]')).toHaveLength(0);
    button('步行线').click();await nextTick();
    expect(root.querySelectorAll('[data-walk-line]')).toHaveLength(8);
    button('轻轨详情').click();await nextTick();
    expect(root.querySelectorAll('[data-tram-base-line]')).toHaveLength(4);
    expect(root.querySelectorAll('[data-walk-line]')).toHaveLength(8);
  } finally { app.unmount(); }
});
