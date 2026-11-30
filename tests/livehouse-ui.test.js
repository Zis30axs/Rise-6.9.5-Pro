import { afterEach, describe, it, expect } from 'vitest';
import { createApp, reactive, nextTick, toRaw } from 'vue';
import { readFileSync } from 'node:fs';
import LivehousePanel from '../src/frontend/LivehousePanel.vue';
import Messages from '../src/frontend/phone/Messages.vue';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { createWorldPhoneApi } from '../src/frontend/world-phone';

function model() {return reactive({state:enableProtagonists(createInitialState()),busy:false,notice:''});}
function mount(mode='register',options={}) {
  const target=document.createElement('div');document.body.append(target);
  const m=model(),calls=[],closes=[];
  const actions={dispatch:()=>{},interact:async action=>{calls.push(action);return options.success!==false;}};
  const app=createApp(LivehousePanel,{model:m,actions,mode,onClose:()=>closes.push(true)});app.mount(target);
  const fill=async(selector,value)=>{const input=target.querySelector(selector);input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));await nextTick();};
  return {target,m,calls,closes,fill,cleanup(){app.unmount();target.remove();}};
}
describe('Live House explicit player forms',()=>{
  it('starts without invented names, roles or members; cancel is free',async()=>{
    const x=mount();await nextTick();
    expect(readFileSync('src/frontend/shell.css','utf8')).toContain("@import './livehouse.css'");
    expect(x.target.querySelector('[data-band-name]').value).toBe('');
    expect(x.target.querySelector('[data-founder-role]').value).toBe('');
    x.target.querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await nextTick();
    expect(x.calls).toHaveLength(0);expect(x.target.textContent).toContain('请填写乐队名');
    [...x.target.querySelectorAll('button')].find(b=>b.textContent==='取消').click();expect(x.closes).toHaveLength(1);expect(x.calls).toHaveLength(0);x.cleanup();
  });
  it('uses player input exactly, keeps the request ID after a save failure and closes only after success',async()=>{
    const x=mount('register',{success:false});
    await x.fill('[data-band-name]','玩家起的名字');await x.fill('[data-founder-role]','bass');
    x.target.querySelector('[data-confirm-founder]').click();await nextTick();
    for(let n=0;n<2;n++) {x.target.querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,0));}
    expect(x.calls).toHaveLength(2);expect(x.calls[0]).toEqual(x.calls[1]);expect(x.calls[0].registration.name).toBe('玩家起的名字');expect(x.closes).toHaveLength(0);x.cleanup();
  });
  it('books an explicitly selected band, game day, time and duration',async()=>{
    const x=mount('book');x.m.state.livehouse={version:1,bands:[{id:'band-a',name:'玩家乐队',founder:'soyo',createdAt:0,members:[{personId:'protagonist-soyo',name:'素世',role:'bass',joinedAt:0}]}],profiles:[],invitations:[],bookings:[]};await nextTick();
    expect(x.target.querySelector('[data-booking-time]').value).toBe('');
    await x.fill('[data-booking-band]','band-a');await x.fill('[data-booking-title]','夜场');await x.fill('[data-booking-day]','8');await x.fill('[data-booking-time]','19:30');await x.fill('[data-booking-duration]','90');
    x.target.querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,0));
    expect(x.calls[0].booking).toMatchObject({bandId:'band-a',title:'夜场',start:7*1440+19*60+30,duration:90});expect(x.closes).toHaveLength(1);x.cleanup();
  });
});

// Mount the production Messages component with a synthetic chat and the real phone transaction.
// Only the upstream reply is a spy; opening the roster must never call it.
const disposers = [];
afterEach(() => { for (const dispose of disposers.splice(0)) dispose(); });
function inbox(owner='soyo', major=null, prepare=()=>{}, target='') {
  let saved=reduceState(enableProtagonists(createInitialState()),{type:'switch_protagonist',target:owner});
  if(major)saved=reduceState(saved,{type:'choose_academics',majorId:major});
  prepare(saved);
  const m=reactive({state:saved,memoryScope:'band-test',busy:false,phoneContactUnread:[]});
  const replies=[],writes=[];
  const phoneApi=createWorldPhoneApi({session:m.memoryScope,current:()=>true,busy:()=>false,state:()=>toRaw(m.state),
    commit(action){const next=reduceState(toRaw(m.state),action);writes.push(action);m.state=next;return next;},
    async requestReply(id){replies.push(id);},
  });
  const root=document.createElement('div');document.body.append(root);
  const app=createApp(Messages,{model:m,actions:{phoneApi},target,editor:false});app.mount(root);
  disposers.push(()=>{app.unmount();root.remove();});
  const button=label=>[...root.querySelectorAll('button')].find(b=>b.textContent.trim()===label);
  const click=async el=>{expect(el).toBeTruthy();el.click();await new Promise(r=>setTimeout(r,0));await nextTick();};
  return {m,root,replies,writes,button,click};
}
function guest(state){state.contacts.push({id:'guest-drummer',name:'友人',tag:'朋友',summary:'见过面',affinity:20,status:'手机联系',sourcePersonId:null,portraitId:'deepseek',isMain:true});}

describe('native Messages band entry',()=>{
  it.each([['soyo','MyGO!!!!!','千早爱音'],['sakiko','Ave Mujica','丰川祥子']])('shows the established roster for %s',async(owner,name,leader)=>{
    const x=inbox(owner);await x.click(x.button('我的乐队'));
    expect(x.root.textContent).toContain(name);expect(x.root.textContent).toContain('队长：'+leader);
    const members=x.root.querySelectorAll('details');expect(members).toHaveLength(5);
    const b=x.m.state.livehouse.bands.find(b=>b.name===name),member=b.members[0],profile=x.m.state.livehouse.profiles.find(p=>p.personId===member.personId);
    expect(members[0].textContent).toContain('贝斯 '+profile.skills.bass);
    expect(x.root.textContent).not.toMatch(/固定能力|随机能力|world_actions|模型|存档/);
    expect(x.writes).toEqual([]);expect(x.replies).toEqual([]);
  });
  it.each([['soyo','computer-science',true],['sakiko','computer-science',true],['emma',null,false],['renako',null,false],['emma','computer-science',false],['renako','computer-science',false],['emma','music',true],['renako','music',true]])('uses the same eligibility in the list and conversation: %s / %s',async(owner,major,allowed)=>{
    const x=inbox(owner,major);expect(!!x.button('我的乐队')).toBe(allowed);
    await x.click(x.root.querySelector('[data-thread]'));expect(!!x.button('我的乐队')).toBe(allowed);expect(x.replies).toEqual([]);
  });
  it('preserves the form on a world update; only an explicit request calls for an invitation reply',async()=>{
    const x=inbox('soyo',null,guest);await x.click(x.button('我的乐队'));
    const fields=[...x.root.querySelectorAll('select')],values=['established-mygo','guest-drummer','drums'];
    expect(x.button('发送邀请链接').disabled).toBe(true);
    for(const [i,field] of fields.entries()){field.value=values[i];field.dispatchEvent(new Event('change',{bubbles:true}));}
    const details=x.root.querySelector('details');details.open=true;fields[2].focus();x.root.scrollTop=180;
    x.m.state=reduceState(toRaw(x.m.state),{type:'wait',minutes:5});await nextTick();
    expect(x.root.querySelector('details').open).toBe(true);expect(x.root.scrollTop).toBe(180);expect(document.activeElement).toBe(fields[2]);
    expect(fields.map(el=>el.value)).toEqual(values);
    await x.click(x.button('发送邀请链接'));expect(x.writes).toHaveLength(1);expect(x.writes[0].command).toEqual({type:'band_invite',bandId:values[0],contactId:values[1],role:values[2]});
    const [saved]=x.m.state.livehouse.invitations;expect(saved.status).toBe('pending');expect(x.root.textContent).toContain('鼓 · 等待回复');expect(x.replies).toEqual([]);
    await x.click(x.button('让对方回复邀请'));expect(x.replies).toEqual([saved.messageId]);
    const another=inbox();await another.click(another.button('我的乐队'));expect([...another.root.querySelectorAll('select')].map(el=>el.value)).toEqual(['','','']);expect(another.root.querySelector('details').open).toBe(false);
  });
  it('shows saved names as text, and never retries a cancelled invitation from the old bubble or roster',async()=>{
    const prepared=state=>{
      guest(state);const next=reduceState(state,{type:'phone_app',owner:'soyo',requestId:'old-invite',command:{type:'band_invite',bandId:'established-mygo',contactId:'guest-drummer',role:'drums'}});
      // A cancelled invitation leaves its original SMS in the save.
      next.livehouse.invitations[0].status='cancelled';next.livehouse.invitations[0].name='<em>旧称</em>';Object.assign(state,next);
    };
    const x=inbox('soyo',null,prepared,'guest-drummer');expect(x.root.textContent).toContain('邀请你以鼓加入');expect(x.button('让对方回复').disabled).toBe(true);
    await x.click(x.button('我的乐队'));expect(x.root.textContent).toContain('邀请已失效');expect(x.root.textContent).toContain('<em>旧称</em>');expect(x.root.querySelector('em')).toBeNull();expect(x.button('让对方回复邀请')).toBeUndefined();expect(x.replies).toEqual([]);
  });
});
