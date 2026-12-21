import {createApp,nextTick,shallowReactive} from 'vue';
import {expect,it,vi} from 'vitest';
import Handset from '../src/frontend/phone/Handset.vue';
import {createWorldPhoneApi} from '../src/frontend/world-phone';
import type {ShellActions,ShellModel} from '../src/frontend/types';
import {createInitialState,parseState,reduceState} from '../src/runtime/model';
import {enableProtagonists,gameMinute,reduceProtagonistAction,settlePhoneTime,type PhoneCommand} from '../src/runtime/protagonist-world';
import {offerWeek} from '../src/runtime/phone-offers';
import {installmentPartsCents} from '../src/runtime/phone-finance';
vi.mock('../src/frontend/phone-spatial',()=>({spatialPhoneLease:(lease:unknown)=>lease}));
const start=()=>{const raw=createInitialState();raw.player.balance=50000;return enableProtagonists(raw);};
const appAct=(s:ReturnType<typeof start>,id:string,command:PhoneCommand)=>reduceState(s,{type:'phone_app',owner:'soyo',requestId:id,command});
const shop={type:'order',kind:'shop',storeId:'online-shop',itemId:'online-instant-camera',quantity:1,card:'gemini',address:'home-soyo'} as const;

it('redeems from the owner wallet, shows a real three-part price, and refunds only money previously collected',async()=>{
 let state=start();
 state=appAct(state,'fund-gemini',{type:'transfer',from:'gpt',to:'gemini',cents:1200000});
 state.protagonists!.devices.soyo.appearance={theme:'light',wallpaper:'signature',layout:'daily',lockOnOpen:false};
 const model=shallowReactive({state,memoryScope:'phone-life',busy:false,phoneUnread:0}) as ShellModel;
 const api=createWorldPhoneApi({session:'phone-life',current:()=>true,busy:()=>false,state:()=>model.state,commit:a=>model.state=reduceState(model.state,a)});
 const host=document.body.appendChild(document.createElement('div')), app=createApp(Handset,{model,actions:{phoneApi:api} as ShellActions});app.mount(host);
 const click=async(sel:string)=>{const el=host.querySelector<HTMLElement>(sel);expect(el,sel).toBeTruthy();el!.click();await nextTick();await nextTick();await nextTick();};
 try{
  const pre=api.read().cards.gemini;
  await click('[data-open-app=appie]');await click('[data-wallet-desk=offers]');await click('.desk-ticket button');await click('.hs-confirm .hs-primary');
  expect(api.read().offers.find(k=>k.id==='market')?.status).toBe('claimed');expect(host.textContent).toContain('已入券包');
  model.state=JSON.parse(JSON.stringify(parseState(model.state)));
  await click('.hs-back');await click('.hs-back');await click('[data-open-app=worldshop]');
  await click('[data-shop-id=online-instant-camera]');const toggles=host.querySelectorAll<HTMLInputElement>('.checkout-extras input');
  expect(toggles).toHaveLength(2);toggles[0]!.click();await nextTick();toggles[1]!.click();await nextTick();
  await click('.shop-detail-checkout button');
  expect(host.querySelector('.hs-confirm')!.textContent).toContain('免手续费');expect(api.read().orders).toHaveLength(0);
  await click('.hs-confirm .hs-primary');
  const o=api.read().orders[0]!;expect(o.payInThree).toBe(true);expect(o.totalCents).toBe(965000);
  expect(api.read().cards.gemini).toBe(pre-installmentPartsCents(o.totalCents)[0]!);
  expect(api.read().offers.find(c=>c.id==='market')?.status).toBe('used');
  model.state=parseState(JSON.parse(JSON.stringify(model.state)));
  await click('.ga-order button');
  expect(api.read().cards.gemini).toBe(pre);expect(api.read().orders[0]!.status).toBe('cancelled');
  expect(api.read().finance.installments[0]!.cancelledAt).not.toBeNull();expect(api.read().offers[0]!.status).toBe('used');
  expect(()=>parseState(model.state)).not.toThrow();
 }finally{app.unmount();host.remove();}
});
it('isolates coupons, rejects wrong merchant/threshold and forged amounts, and rotates only at the next game week',()=>{
 let s=start();s=appAct(s,'claim-d',{type:'claim_offer',offer:'supper'});const p=s.protagonists!;
 expect(p.devices.sakiko.offers).toBeUndefined();
 expect(()=>appAct(s,'bad1',{...shop,address:'soyo-room',offer:'supper'})).toThrow();
 expect(()=>appAct(s,'bad2',{type:'claim_offer',offer:'market',cents:1} as unknown as PhoneCommand)).toThrow();
 expect(()=>reduceProtagonistAction(s,{type:'phone_app',owner:'sakiko',requestId:'foreign',command:{type:'claim_offer',offer:'market'}})).toThrow();
 s=reduceState(s,{type:'debug_update',clock:{day:8,hour:0,minute:0}});s=appAct(s,'claim-next',{type:'claim_offer',offer:'supper'});expect(s.protagonists!.devices.soyo.offers?.week).toBe(offerWeek(gameMinute(s)));
});
it('binds contract receipts to one owner, one original request and the authoritative clock on reload',()=>{
 const initial=start(),paid=appAct(initial,'fixed-123',{type:'finance_deposit',cents:200000});
 const retry=appAct(paid,'fixed-123',{type:'finance_deposit',cents:200000});
 expect(retry.protagonists!.finance!.deposits).toHaveLength(1);
 expect(retry.protagonists!.accounts.people.soyo.cards.gpt).toBe(4800000);
 const due=retry.protagonists!.finance!.deposits[0]!.dueAt;const advanced=reduceState(retry,{type:'debug_update',clock:{day:Math.floor(due/1440)+1,hour:Math.floor(due/60)%24,minute:due%60}});
 const after=parseState(JSON.parse(JSON.stringify(advanced)));
 const ledger=after.protagonists!.accounts.ledger.filter(l=>l.id.startsWith('pfin:'));expect(ledger).toHaveLength(2);
 settlePhoneTime(after);expect(after.protagonists!.accounts.ledger.filter(l=>l.id.startsWith('pfin:'))).toHaveLength(2);
 expect(after.protagonists!.devices.soyo.notifications.filter(n=>n.id.startsWith('finance:'))).toHaveLength(2);
 expect(after.protagonists!.devices.sakiko.notifications.some(n=>n.id.startsWith('finance:'))).toBe(false);
});
