import { createApp, h, nextTick, reactive, toRaw } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Handset from '../src/frontend/phone/Handset.vue';
import { postTextParts } from '../src/frontend/phone/network-discovery';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createNewGameState, reduceState } from '../src/runtime/model';
import { activeProtagonist, defaultPhoneAppearance, gameMinute, notify } from '../src/runtime/protagonist-world';

const clean: (() => void)[] = [];
afterEach(() => { clean.splice(0).forEach(f => f()); vi.unstubAllGlobals(); });

function mount() {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const state = createNewGameState();
  state.protagonists!.devices.soyo.appearance = { ...defaultPhoneAppearance('soyo'), lockOnOpen: false };
  const model = reactive<ShellModel>({
    state, mode:'demo', connection:'app-interiors', busy:false, memoryScope:'app-interiors',
    phoneContactUnread:[], phoneUnread:0, notice:'', externalPhoneAvailable:true, externalPhoneOpen:true,
    phoneStatus:'ready', phoneError:'', phoneSource:'native', phoneLinkStatus:'ready', phoneLinkError:'',
  });
  const phoneApi = createWorldPhoneApi({
    session:'app-interiors', current:() => true, busy:() => model.busy, state:() => toRaw(model.state),
    commit: action => {
      model.state = reduceState(toRaw(model.state), action);
      return toRaw(model.state);
    },
  });
  const spy = vi.fn(phoneApi.act);
  const quit = vi.fn();
  const actions = { phoneApi: { ...phoneApi, act: spy }, closePhone: quit } as unknown as ShellActions;
  const host = document.body.appendChild(document.createElement('div'));
  const app = createApp({render:() => h(Handset, { key:activeProtagonist(model.state), model, actions })});
  app.mount(host);
  clean.push(() => { app.unmount(); host.remove(); });
  const click = async(selector: string) => {
    const button = host.querySelector<HTMLButtonElement>(selector);
    if (!button) throw Error('未找到按钮：' + selector);
    button.click();
    await nextTick(); await nextTick(); await nextTick();
  };

  const open = async(name:string) => { await nextTick(); await click('[data-open-app='+name+']'); };
  const type = async(selector:string, value:string) => {
    const input = host.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    await nextTick();
  };
  return { model, click, open, type, spy, host, quit };
}

describe('launcher to native phone applications', () => {
  it('locates matching older messages, and retains query and draft on return', async() => {
    const {model,open,host,type,click,spy} = mount();
    const npcId = 'protagonist-sakiko';
    model.state.phone.push(
      {id:'here',npcId,text:'去南门见吧',read:false,at:'第 1 天 17:10'},
      {id:'other',npcId,text:'你到哪了',read:true,at:'第 1 天 17:20'},
    );
    model.phoneContactUnread = [{npcId, unread:1}];
    await open('worldmessages');
    await click('.ms-filters button:nth-child(2)');
    expect(host.querySelectorAll('.ms-row')).toHaveLength(1);
    await type('.ms-inbox-tools input','南门');
    expect(host.querySelector('.ms-preview')?.textContent).toContain('南门');
    await click('.ms-row');
    expect(host.querySelector('[data-match]')?.textContent).toContain('去南门见吧');
    expect(host.querySelector('[data-match]')?.textContent).not.toContain('你到哪了');
    await type('.ms-input textarea','很快到');
    await click('.hs-back');
    expect(host.querySelector<HTMLInputElement>('.ms-inbox-tools input')?.value).toBe('南门');
    await type('.ms-inbox-tools input','');
    expect(host.querySelector('.ms-preview')?.textContent).toContain('草稿：很快到');
    expect(spy).not.toHaveBeenCalled();
  });
  it('opens a card and a transfer review without applying a payment',async() => {
    const {host,open,click,type,spy}=mount();
    await open('appie');
    await click('[data-card=claude]');
    expect(host.querySelector('[data-card=claude]')?.getAttribute('aria-pressed')).toBe('true');
    await click('[aria-label="隐藏金额"]');
    expect(host.querySelector('.ga-total strong')?.textContent).toBe('••••');
    await click('[data-card=gpt]');
    await click('.pay-controls button');
    await type('.pay-form input','12.34');
    await click('.pay-form [type=submit]');
    expect(host.querySelector('.pay-approve')).toBeTruthy();
    await click('.hs-back');
    expect(host.querySelector('.pay-approve')).toBeNull();
    expect(host.querySelector('.pay-form')).toBeTruthy();
    await click('.hs-back');
    expect(host.querySelector('.ga-cards')).toBeTruthy();
    expect(spy).not.toHaveBeenCalled();
  });
  it('filters mail without reading it; opening marks just the receipt for this owner',async() => {
    const {model,host,open,click,type,spy}=mount();
    const now=gameMinute(model.state);
    notify(model.state,'soyo','order:mine','预约的蛋糕 128 日元',now);
    notify(model.state,'soyo','allowance:me','本周生活费 4200 日元',now);
    notify(model.state,'sakiko','order:hers','另一位的订单',now);
    await open('mail');
    expect(host.querySelectorAll('.mail-row')).toHaveLength(2);
    await click('.mail-filters button:nth-child(4)');
    await type('.mail-search input','蛋糕');
    expect(host.querySelectorAll('.mail-row')).toHaveLength(1);
    expect(spy).not.toHaveBeenCalled();
    await click('.mail-row');
    expect(host.querySelector('.mail-receipt')?.textContent).toContain('128');
    expect(spy.mock.calls.map(([row])=>[row.owner, row.command])).toEqual([['soyo',{type:'read_notifications',inbox:'mail',id:'order:mine'}]]);
    await click('.hs-back');
    expect(host.querySelector<HTMLInputElement>('.mail-search input')?.value).toBe('蛋糕');
    expect(host.textContent).not.toContain('另一位的订单');
  });
  it('switches calendar modes, jumps to the real day and dismisses the editor cleanly',async() => {
    const {model,host,open,click,spy}=mount();
    model.state.protagonists!.devices.soyo.calendar.push({id:'p',title:'合练',locationId:'home',start:gameMinute(model.state)+1440,duration:35,reminded:false});
    await open('worldcalendar');
    await click('[aria-label="日程列表"]');
    expect(host.querySelector('.cal-agenda')?.textContent).toContain('合练');
    await click('.cal-jump');
    expect(host.querySelector('[aria-label="2025-08-29"]')?.getAttribute('aria-pressed')).toBe('true');
    await click('[aria-label="添加日程"]');
    expect(host.querySelector<HTMLInputElement>('.cal-edit [type=date]')?.value).toBe('2025-08-29');
    await click('.hs-back');
    expect(host.querySelector('.cal-edit')).toBeNull();
    expect(host.querySelector('.ga-days')).toBeTruthy();
    expect(spy).not.toHaveBeenCalled();
  });
  it('restores Xitter search and navigates local photos, stats, comments and activity',async() => {
    const {model,host,open,click,spy}=mount();
    model.state=reduceState(toRaw(model.state),{type:'phone_app',owner:'soyo',requestId:'mine',command:{type:'network_publish',parent:null,text:'演出结束！ #回家#',photo:'livehouse'}});
    await open('forum');
    await click('.xt-tag');
    expect(host.querySelector<HTMLInputElement>('.xt-searchbox input')?.value).toBe('#回家#');
    await click('.xt-photo-btn');
    expect(host.querySelector('.xt-lightbox')).toBeTruthy();
    await click('.xt-lightbox button');
    await click('.xt-actions button[aria-pressed=false]');
    expect(spy.mock.calls[0]?.[0].command).toMatchObject({type:'network_like',liked:true});
    await click('.xt-read');
    expect(host.querySelector('.xt-thread')).toBeTruthy();
    await click('.xt-bar button');
    expect(host.querySelector<HTMLInputElement>('.xt-searchbox input')?.value).toBe('#回家#');
    await click('.xt-nav [aria-label="我的"]');
    await click('.xt-connections button');
    expect(host.querySelector('[data-xt-page=connections]')).toBeTruthy();
    await click('.xt-nav [aria-label="互动"]');
    expect(host.querySelector('.xt-activity')).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(1);
  });
  it('tokenizes only topic segments; normal text comes back unchanged',()=>{
    const original='窗外。\n＃落日＃  #Music#  <img src=x>';
    const parts=postTextParts(original);
    expect(parts.map(t=>t.text).join('')).toBe(original);
    expect(parts.flatMap(t=>t.topic??[])).toEqual(['#落日#','#Music#']);
  });
});

it('在手机上搜索新地点，保存重复日程并单独改期',async()=>{
  const {model,host,open,click,type}=mount();
  await open('worldcalendar');
  await click('[aria-label="添加日程"]');
  await type('[aria-label="新日程"]','看展览');
  await type('.cal-edit [type=date]','2025-09-03');
  await type('.cal-edit [type=search]','北京西站');
  const place=host.querySelector<HTMLSelectElement>('[aria-label="日程地点"]')!;
  expect(place.value).toBe('beijing-beijing-west');
  const repeat=host.querySelectorAll<HTMLSelectElement>('.cal-edit select')[1]!;
  repeat.value='weekly';repeat.dispatchEvent(new Event('change',{bubbles:true}));
  await nextTick();
  await click('.cal-edit [type=submit]');
  await vi.waitFor(()=>expect(model.state.protagonists!.devices.soyo.calendar).toHaveLength(4));
  const event=host.querySelector<HTMLButtonElement>('.ga-event-actions button')!;
  expect(event.textContent).toContain('改期');
  event.click();
  await nextTick();
  await type('.cal-edit [type=time]','20:30');
  await click('.cal-edit [type=submit]');
  await vi.waitFor(()=>expect(model.state.protagonists!.devices.soyo.calendar.filter(e=>e.start%1440===1230)).toHaveLength(1));
  expect(model.state.protagonists!.devices.soyo.calendar).toHaveLength(4);
});
