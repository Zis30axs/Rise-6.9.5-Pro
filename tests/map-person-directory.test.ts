import { describe, expect, it } from 'vitest';
import { householdElsewhere, mapPersonDirectory, mapPersonMatches, mapPersonResults, selectedPublicSchedule } from '../src/frontend/map-person-directory';
import { createInitialState, reduceState } from '../src/runtime/model';
import { residentPresence } from '../src/runtime/npc-cast';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { getInteriorPeople, getInteriorPeopleForValidation } from '../src/runtime/scene-context';
import { worldMapRadarPeople } from '../src/runtime/world-presence';
import { gameDayFromISO, gameMinute } from '../src/runtime/game-calendar';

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

  it('uses actual school activities for the household card, and removes the link on return', () => {
    const s = reduceState(state(), {type:'switch_protagonist',target:'renako'});
    const away = () => householdElsewhere(s, home, worldMapRadarPeople(s), id => id);
    s.clock = time(7,55);
    expect(away().find(row=>row.id===haruna)?.locationId).toBeUndefined();
    s.clock = time(10);
    expect(away()).toEqual([expect.objectContaining({
      id:haruna, locationId:'tsukinomori-gym', place:'月之森女子学园 · 体育馆', activity:expect.stringContaining('羽毛球'),
    })]);
    expect(getInteriorPeople(home, [], s.clock).map(row=>row.id)).toContain(miyoko);
    expect(getInteriorPeople(home, [], s.clock).map(row=>row.id)).not.toContain(haruna);
    s.clock = time(11,30);
    expect(away()).toEqual([]);
    s.clock = time(17);
    expect(away()).toEqual([expect.objectContaining({id:miyoko,locationId:'convenience'})]);
    expect(householdElsewhere(s, 'sports', [], id=>id)).toEqual([]);
  });

  it('offers a public club lead without tracking strangers at home or putting them on remote radar', () => {
    const s = state();
    s.contacts = s.contacts.filter(c => c.id!==haruna && c.sourcePersonId!==haruna);
    s.clock = time(10);
    const radar = worldMapRadarPeople(s);
    expect(radar.some(r=>r.person.id===haruna)).toBe(false);
    const rows = mapPersonDirectory(s,radar,id=>id);
    expect(mapPersonResults(s,radar,rows,'遥奈')[0]).toMatchObject({id:haruna,locationId:'tsukinomori-gym'});
    expect(mapPersonResults(s,radar,rows,'').some(r=>r.id===haruna)).toBe(false);
    expect(selectedPublicSchedule(s,haruna,radar,id=>id)?.activity).toContain('羽毛球');
    const now = gameMinute(s);
    s.protagonists!.otherSideNpc = { [haruna]:{at:now,until:now+30,locationId:home,status:'提前回家'} };
    expect(selectedPublicSchedule(s,haruna,radar,id=>id)).toBeUndefined();
    s.clock=time(13);
    expect(mapPersonDirectory(s,worldMapRadarPeople(s),id=>id).find(r=>r.id===haruna)?.locationId).toBeUndefined();
  });

  it('keeps a known story character visible only until their stored presence expires', () => {
    const s = state();
    s.clock = time(10);
    const id = 'npc-club-visitor';
    const definition = {name:'林夏',identity:'社团访客',description:'在看球赛。'};
    const presence = {x:0,z:1,locationId:'tsukinomori-gym',until:gameMinute(s)+10};
    s.npcWorld = {npcs:[{npcId:id,definition,presence}],bags:{},items:[]};
    const locate = () => worldMapRadarPeople(s).find(r=>r.person.id===id);
    expect(locate()).toBeUndefined();
    s.contacts.push({id,sourcePersonId:id,name:definition.name,tag:'同学',summary:'社团访客',
      status:'已互加好友',affinity:0,portraitId:'deepseek',isMain:false});
    expect(locate()).toMatchObject({locationId:presence.locationId,atCurrentPlace:false,canTalk:false});
    s.clock.minute = 10;
    expect(locate()).toBeUndefined();
  });

  it('does not hide a resident without a shift every morning', () => {
    for (const [id, room] of [[miyoko,home],['watanare-seira','onigawara-laundry-home'],
      ['watanare-hiroki','sena-family-home'],['bang-rana','residential-rana'],['majo-yuki','emma-yuki-home']]) {
      expect(getInteriorPeople(room,[],time(10)).map(p=>p.id)).toContain(id);
      expect(residentPresence(id,time(3))?.available).toBe(false);
    }
    expect(residentPresence('majo-sherry',time(10))?.locationId).toBe('legal-office');
    expect(residentPresence('bang-rana',{...time(10),day:gameDayFromISO('2025-09-01')})?.locationId).toBe('hanasakigawa-court');
  });

  it('does not give Nyamu a generic morning shift, and leaves her afternoon outing intact', () => {
    expect(residentPresence(nyamu,time(10))).toMatchObject({locationId:'residential-nyamu',available:true});
    expect(getInteriorPeople('residential-nyamu', [], time(10)).some(row=>row.id===nyamu)).toBe(true);
    expect(residentPresence(nyamu,time(17))).toMatchObject({locationId:'grand-commercial',available:true});
    expect(residentPresence(nyamu,time(2))?.available).toBe(false);
  });
});

it('links the household card to the gym and offers no fake locate action for a private address', async () => {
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
    expect(roster.querySelector('ul')?.textContent).toContain('甘织美代子');
    expect(roster.querySelector('ul')?.textContent).not.toContain('甘织遥奈');
    const gym = roster.querySelector<HTMLButtonElement>('.fm-household button')!;
    expect(gym.textContent).toContain('甘织遥奈');
    expect(gym.textContent).toContain('羽毛球');
    gym.click();
    await nextTick();
    expect(root.querySelector('[data-here-people] li')?.textContent).toContain('甘织遥奈');
    expect(current.interior?.roomId).toBe(home);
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
    expect(row.textContent).toContain('暂无位置消息');
    expect(row.querySelector('button')).toBeNull();
  } finally {app.unmount();}
});
