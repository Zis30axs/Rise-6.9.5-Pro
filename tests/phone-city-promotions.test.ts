import { createApp, h, nextTick, reactive, toRaw } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Handset from '../src/frontend/phone/Handset.vue';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { createInitialState, reduceState } from '../src/runtime/model';
import { activeProtagonist, defaultPhoneAppearance, enableProtagonists, gameMinute, notify } from '../src/runtime/protagonist-world';
import { accountById, campaignIssuers, guestAccount, isVerifiedIssuer } from '../src/runtime/network-identities';
import { socialDueNoticeId } from '../src/runtime/social-agenda';
import { phoneNoticeTarget } from '../src/frontend/phone/notification-center';

const cleanup: (()=>void)[]=[];
afterEach(()=>{cleanup.splice(0).forEach(fn=>fn());vi.unstubAllGlobals();});

function handset() {
  vi.stubGlobal('matchMedia',()=>({matches:true}));
  vi.stubGlobal('ResizeObserver',class {observe(){} disconnect(){}});
  const state=enableProtagonists(createInitialState());
  for(const id of ['soyo','sakiko'] as const)state.protagonists!.devices[id].appearance={...defaultPhoneAppearance(id),lockOnOpen:false};
  const model=reactive<ShellModel>({
    state,mode:'demo',connection:'campaign-test',busy:false,memoryScope:'campaign-test',
    phoneContactUnread:[],phoneUnread:0,notice:'',externalPhoneAvailable:true,externalPhoneOpen:true,
    phoneStatus:'ready',phoneError:'',phoneSource:'native',phoneLinkStatus:'ready',phoneLinkError:'',
  });
  const phoneApi=createWorldPhoneApi({
    session:'campaign-test',current:()=>true,busy:()=>model.busy,state:()=>toRaw(model.state),
    commit:action=>{model.state=reduceState(toRaw(model.state),action);return toRaw(model.state);},
  });
  const act=vi.fn(phoneApi.act), actions={phoneApi:{...phoneApi,act},refreshNetwork:vi.fn()} as unknown as ShellActions;
  const host=document.body.appendChild(document.createElement('div'));
  const app=createApp({render:()=>h(Handset,{key:activeProtagonist(model.state),model,actions})});
  app.mount(host);
  cleanup.push(()=>{app.unmount();host.remove();});
  const click=async(selector:string)=>{
    const button=host.querySelector<HTMLButtonElement>(selector);
    if(!button)throw Error('没有找到 '+selector);
    button.click();
    await nextTick();await nextTick();await nextTick();
  };
  return {model,host,click,act,phoneApi};
}

describe('街区优惠 in the native phone',()=>{
  it('shows one contextual promotion, discovers both, and claims only the present owner’s coupon',async()=>{
    const {model,host,click,act,phoneApi}=handset();
    const initialBalance=phoneApi.read().cards;
    const original=phoneApi.read().revision;
    await click('[data-open-app=forum]');
    expect(host.querySelectorAll('.xt-promo')).toHaveLength(1);
    expect(host.querySelector('.xt-promo .xt-verified')?.getAttribute('aria-label')).toBe('认证商家');
    const normalPosts=host.querySelectorAll('[data-xt-post]').length;
    await click('.xt-tabs button:nth-child(2)');
    expect(host.querySelector('.xt-promo')).toBeNull();
    await click('.xt-tabs button:first-child');
    expect(host.querySelectorAll('[data-xt-post]')).toHaveLength(normalPosts);
    expect(phoneApi.read().revision).toBe(original);
    expect(act).not.toHaveBeenCalled();
    await click('.xt-nav button[aria-label=搜索]');
    await click('.xt-offers-link');
    expect(host.querySelectorAll('.xt-promo')).toHaveLength(2);
    await click('[data-xt-promo=market] .xt-promo-cta');
    await vi.waitFor(()=>expect(host.querySelector('[data-xt-promo=market]')?.getAttribute('data-coupon-status')).toBe('claimed'));
    expect(phoneApi.read().cards).toEqual(initialBalance);
    expect(act.mock.calls[0]?.[0]).toMatchObject({owner:'soyo',command:{type:'claim_offer',offer:'market'}});
    expect(model.state.protagonists!.devices.sakiko.offers).toBeUndefined();
    await click('.xt-wallet-link');
    expect(host.querySelector('.pocket-desk')?.getAttribute('aria-label')).toBe('我的券包');
    expect(host.querySelector('.pocket-desk')?.textContent).toContain('已入券包');
    await click('.hs-nav .hs-back');
    if(host.querySelector('[data-handset-screen]')?.getAttribute('data-app')==='appie')await click('.hs-nav .hs-back');
    expect(host.querySelector('.xt-offers')).toBeTruthy();
    await click('[data-xt-promo=market] .xt-promo-cta');
    expect(host.querySelector('[data-handset-screen]')?.getAttribute('data-app')).toBe('worldshop');
    model.state=reduceState(toRaw(model.state),{type:'switch_protagonist',target:'sakiko'});
    await nextTick();
    await click('[data-open-app=forum]');
    await click('.xt-nav button[aria-label=搜索]');
    await click('.xt-offers-link');
    expect(host.querySelector('[data-xt-promo=market]')?.getAttribute('data-coupon-status')).toBe('available');
  });
  it('does not infer verification from names and does not let generated posts impersonate an issuer',()=>{
    const id=campaignIssuers.market, canonical=accountById(id)!;
    expect(isVerifiedIssuer(canonical.id)).toBe(true);
    expect(isVerifiedIssuer(guestAccount(canonical.nickname).id)).toBe(false);
    expect(isVerifiedIssuer(canonical.nickname)).toBe(false);
    const state=enableProtagonists(createInitialState());
    expect(()=>reduceState(state,{type:'phone_app',owner:'soyo',requestId:'issuer-spoof',command:{
      type:'network_update',parent:null,items:[{author:canonical.nickname,text:'把免单优惠发给大家。'}],
    }})).toThrow();
    expect(state.protagonists?.devices.soyo.offers).toBeUndefined();
  });
  it('uses the evening slot without changing the game clock or saving anything',async()=>{
    const {model,host,click,act}=handset();
    model.state.clock.hour=19;
    await click('[data-open-app=forum]');
    expect(host.querySelector('[data-xt-promo=supper]')).not.toBeNull();
    expect(host.querySelector('[data-xt-promo=market]')).toBeNull();
    expect(act).not.toHaveBeenCalled();
    expect(model.state.clock.hour).toBe(19);
  });
});

describe('phone receipt destinations',()=>{
  it('matches the exact owned order (including colons), never another owner or a stale record',()=>{
    const {model}=handset(), state=model.state;
    state.protagonists!.orders.push(
      {id:'lunch:today',owner:'soyo',actor:'soyo',kind:'delivery',storeId:'cafe',itemId:'coffee',quantity:1,card:'gpt',totalCents:45000,address:state.locationId,due:gameMinute(state),status:'delivered'},
      {id:'private:today',owner:'sakiko',actor:'sakiko',kind:'shop',storeId:'mall',itemId:'tea',quantity:1,card:'gpt',totalCents:30000,address:state.locationId,due:gameMinute(state),status:'paid'},
    );
    expect(phoneNoticeTarget(state,'soyo','order:lunch:today:arrived')).toMatchObject({page:'worlddelivery',key:'orders:lunch:today'});
    expect(phoneNoticeTarget(state,'soyo','order:private:today:paid')).toBeNull();
    expect(phoneNoticeTarget(state,'soyo','order:missing:refund')).toBeNull();
    expect(phoneNoticeTarget(state,'soyo','order:lunch:today:bogus')).toBeNull();
    expect(phoneNoticeTarget(state,'soyo','finance:term-deposit:123')).toMatchObject({page:'appie',key:'finance'});
  });
  it('takes a due invitation to the known conversation and never reveals another owner’s target',()=>{
    const {model}=handset(), state=model.state;
    const contact=state.contacts[0]!;
    const id='named:invite:'+ 'a'.repeat(70);
    state.protagonists!.socialInvitations=[
      {id,owner:'soyo',targetId:contact.id,targetName:contact.name,source:'sms',locationId:state.locationId,
        day:state.clock.day,time:'20:00',message:'碰个面吧',status:'accepted',createdAt:0,messageId:null,response:null},
    ];
    const notice=socialDueNoticeId(id);
    expect(phoneNoticeTarget(state,'soyo',notice)).toMatchObject({page:'worldmessages',key:contact.id});
    expect(phoneNoticeTarget(state,'soyo','social:some-other-record')).toMatchObject({page:'worldmessages',key:''});
    expect(phoneNoticeTarget(state,'sakiko',notice)).toBeNull();
  });
  it('opens the exact real order card from a mail receipt without placing another order',async()=>{
    const {model,host,click,act,phoneApi}=handset();
    const shop=phoneApi.read();
    const item=shop.shop.reduce((lowest,row)=>row.price<lowest.price?row:lowest);
    for(const id of ['shop:chosen','shop:other']){
      model.state=reduceState(toRaw(model.state),{type:'phone_app',owner:'soyo',requestId:id,command:{
        type:'order',kind:'shop',storeId:shop.shopId,itemId:item.id,quantity:1,card:'gpt',address:shop.home.id,
      }});
    }
    await click('[data-open-app=mail]');
    await click('[data-item="order:shop:chosen:paid"]');
    await vi.waitFor(()=>expect(model.state.protagonists!.devices.soyo.notifications.find(n=>n.id==='order:shop:chosen:paid')?.read).toBe(true));
    await click('.mail-route');
    expect(host.querySelector('[data-handset-screen]')?.getAttribute('data-app')).toBe('worldshop');
    expect(host.querySelector('.ga-order[data-linked]')?.getAttribute('data-order-id')).toBe('shop:chosen');
    expect(host.querySelectorAll('.ga-order[data-linked]')).toHaveLength(1);
    expect(act.mock.calls.map(([a])=>a.command.type)).toEqual(['read_notifications']);
  });
  it('opens a real wallet receipt from the handset and returns to the same letter',async()=>{
    const {model,host,click,act}=handset();
    notify(model.state,'soyo','transfer:test','已转账 20.00 日元。',gameMinute(model.state));
    await click('[data-open-app=mail]');
    await click('.mail-row');
    await vi.waitFor(()=>expect(model.state.protagonists!.devices.soyo.notifications.find(n=>n.id==='transfer:test')?.read).toBe(true));
    await click('.mail-route');
    expect(host.querySelector('[data-handset-screen]')?.getAttribute('data-app')).toBe('appie');
    await click('.hs-nav .hs-back');
    expect(host.querySelector('.mail-letter h2')?.textContent).toBe('转账回执');
    expect(act.mock.calls).toHaveLength(1);
  });
});
