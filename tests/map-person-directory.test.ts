import { describe, expect, it } from 'vitest';
import { busyHouseholdResidents, mapPersonDirectory, mapPersonMatches, mapPersonResults } from '../src/frontend/map-person-directory';
import { createInitialState, reduceState } from '../src/runtime/model';
import { residentPresence } from '../src/runtime/npc-cast';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { getInteriorPeople, getInteriorPeopleForValidation } from '../src/runtime/scene-context';

const haruna = 'watanare-haruna';
const miyoko = 'watanare-miyoko';
const nyamu = 'bang-nyamu';
const home = 'amaori-family-home';
const time = (hour: number, minute = 0) => ({day: 2, hour, minute});

function state() { return enableProtagonists(createInitialState()); }

describe('map person directory', () => {
  it('keeps all named residents searchable without guessing a location', () => {
    const rows = mapPersonDirectory(state(), [], () => undefined);
    expect(rows.find(row => mapPersonMatches(row, ' 喵 梦 '))).toMatchObject({id:nyamu});
    expect(rows.find(row => row.id === nyamu)?.locationId).toBeUndefined();
    expect(rows.some(row => row.id === haruna)).toBe(true);
    expect(rows.some(row => row.id === 'watanare-renako')).toBe(false);
  });

  it('preserves an existing map position without duplicating the name', () => {
    const person = getInteriorPeopleForValidation(home).find(row => row.id === haruna)!;
    const rows = mapPersonDirectory(state(), [{person,locationId:home,placeId:'home',atCurrentPlace:true,kind:'person',canTalk:true,distance:1}], id=>id==='home'?'杂司谷':undefined);
    expect(rows.filter(row => row.id===haruna)).toEqual([expect.objectContaining({locationId:'home',place:'杂司谷'})]);
  });

  it('limits the default list to ten nearby or known people but searches all registered names and aliases', () => {
    const s = state();
    const person = getInteriorPeopleForValidation(home).find(row => row.id === haruna)!;
    const radar = [{person,locationId:home,placeId:home,atCurrentPlace:true,kind:'person' as const,canTalk:true,distance:1}];
    const rows = mapPersonDirectory(s, radar, () => '家');
    const featured = mapPersonResults(s, radar, rows, '  ');
    expect(featured[0]?.id).toBe(haruna);
    expect(featured.length).toBeLessThanOrEqual(10);
    const crowded = [{...radar[0]}, ...rows.filter(row => row.id !== haruna).slice(0, 15)
      .map((row, index) => ({...radar[0], distance:index+2, person:{ ...person, id:row.id }}))];
    expect(mapPersonResults(s, crowded, rows, '')).toHaveLength(10);
    expect(featured.some(row => row.id === 'oc-sukhoi')).toBe(false);
    expect(mapPersonResults(s, radar, rows, ' 苏 霍 伊 ')[0]).toMatchObject({id:'oc-sukhoi', name:'苏霍伊'});
    expect(mapPersonResults(s, radar, rows, 'Sukhoi')[0]?.id).toBe('oc-sukhoi');
  });

  it('keeps family on the household card while busy, without changing who is really in the room', () => {
    const s = state();
    for (const townClock of [time(7, 55), time(10), time(17)]) {
      const present = getInteriorPeople(home, [], townClock).map(p=>p.id);
      expect(present).not.toContain(haruna);
      expect(present).not.toContain(miyoko);
      const busy = busyHouseholdResidents(s, home, new Set(present));
      expect(busy.map(row=>row.id)).toEqual(expect.arrayContaining([haruna,miyoko]));
      expect(busy.every(row => row.busy && row.where==='繁忙中')).toBe(true);
    }
    const presentAfter = getInteriorPeople(home, [], {day:3,hour:12,minute:0}).map(p=>p.id);
    expect(presentAfter).toEqual(expect.arrayContaining([haruna,miyoko]));
    expect(busyHouseholdResidents(s, home, new Set(presentAfter)).find(row=>row.id===haruna)).toBeUndefined();
    expect(busyHouseholdResidents(s, 'sports', new Set())).toEqual([]);
  });

  it('does not give Nyamu a generic morning shift, and leaves her afternoon outing intact', () => {
    expect(residentPresence(nyamu,time(10))).toMatchObject({locationId:'residential-nyamu',available:true});
    expect(getInteriorPeople('residential-nyamu', [], time(10)).some(row=>row.id===nyamu)).toBe(true);
    expect(residentPresence(nyamu,time(17))).toMatchObject({locationId:'grand-commercial',available:true});
    expect(residentPresence(nyamu,time(2))?.available).toBe(false);
  });
});

it('renders busy residents in the real 2D map and offers no fake locate action', async () => {
  const {createApp,nextTick} = await import('vue');
  const {default:FlatMap} = await import('../src/frontend/flat-map/FlatMap.vue');
  const renako = reduceState(state(), {type:'switch_protagonist',target:'renako'});
  const door = reduceState(renako, {type:'novel_travel',locationId:home});
  const current = reduceState(door, {type:'enter_interior',roomId:home});
  current.clock = time(10);
  const root = document.createElement('div');
  const app = createApp(FlatMap, {model:{state:current,busy:false,notice:''},actions:{},tokyoOnly:true});
  app.mount(root);
  try {
    await nextTick();
    const roster = root.querySelector('[data-here-people]')!;
    for (const name of ['甘织遥奈','甘织美代子']) {
      const row = [...roster.querySelectorAll('li')].find(el=>el.textContent?.includes(name));
      expect(row?.textContent).toContain('繁忙中');
    }
    [...root.querySelectorAll('button')].find(el=>el.textContent==='找人物')!.click();
    await nextTick();
    const input = root.querySelector<HTMLInputElement>('[aria-label="搜索人物姓名"]')!;
    expect(root.querySelectorAll('.map-person-results li').length).toBeLessThanOrEqual(10);
    expect(root.querySelector('.map-person-search')?.textContent).not.toContain('苏霍伊');
    input.value = '喵梦';
    input.dispatchEvent(new Event('input'));
    await nextTick();
    const row = root.querySelector('.map-person-results li')!;
    expect(row.textContent).toContain('祐天寺若麦');
    expect(row.textContent).toContain('繁忙中');
    expect(row.querySelector('button')).toBeNull();
  } finally {app.unmount();}
});
