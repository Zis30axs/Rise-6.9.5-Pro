import { describe, expect, it } from 'vitest';
import { createApp, reactive, nextTick, toRaw } from 'vue';
import Peek from '../src/frontend/phone/Peek.vue';
import {demoPeekPages} from '../src/frontend/phone/demo-peek';
import {continueNpcPeekPages} from '../src/runtime/npc-peek-pages';
import { peekHistory } from '../src/frontend/phone/phone-history';
import { parsePeekDraft } from '../src/frontend/phone/peek-draft';
import { phoneThreads, threadBubbles } from '../src/frontend/phone/inbox';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

const friend='peek-friend';
const pair=[{speaker:'protagonist',text:'排练几点开始？'},{speaker:'npc',text:'六点半。'}];
const extra=[{speaker:'protagonist',text:'那我带上谱子。'},{speaker:'npc',text:'好呀。'}];
const addContact=s=>s.contacts.push({id:friend,name:'友人',tag:'朋友',summary:'在排练时相识',affinity:20,status:'手机联系',sourcePersonId:null,portraitId:'deepseek',isMain:true});
function fixture(){
  let s=enableProtagonists(createInitialState());addContact(s);
  s=reduceState(s,{type:'phone_app',owner:'soyo',requestId:'private-soyo',command:{type:'send_npc_message',npcId:friend,text:'另一个主角的私信'}});
  s=reduceState(s,{type:'switch_protagonist',target:'emma'});addContact(s);
  s.phone.push({id:'old-incoming',npcId:friend,read:false,at:'第 1 天 00:01',text:'只在原收件箱里的来信'});
  s=reduceState(s,{type:'phone_app',owner:'emma',requestId:'confirmed-dialogue',command:{type:'peek_chat_append',npcId:friend,lines:pair}});
  const model=reactive({state:s,memoryScope:'peek-test',busy:false});
  const api=createWorldPhoneApi({session:model.memoryScope,current:()=>true,busy:()=>false,state:()=>toRaw(model.state),commit(a){const next=reduceState(toRaw(model.state),a);model.state=next;return next;}});
  return {model,api};
}

function controls(root){return async name=>{
  const b=[...root.querySelectorAll('button')].find(el=>(el.getAttribute('aria-label')??el.textContent.trim())===name);
  expect(b,`找不到按钮 ${name}`).toBeDefined();expect(b.disabled).toBe(false);b.click();await new Promise(r=>setTimeout(r,0));await nextTick();
};}
describe('native peek and Messages read the same saved conversation',()=>{
  it('keeps a same-minute reply after its outgoing message and merges inbox-only story mail once',()=>{
    const {model,api}=fixture(),v=api.read(),s=toRaw(model.state);
    const thread=phoneThreads(s).find(t=>t.contactId===friend);
    const rows=threadBubbles(s,thread),shown=peekHistory(v,friend);
    expect(rows.map(m=>m.id)).toEqual(shown.map(m=>m.id));
    expect(rows.map(m=>m.text)).toEqual(['只在原收件箱里的来信',...pair.map(l=>l.text)]);
    expect(rows[1].at).toBe(rows[2].at);expect(shown.map(m=>m.speaker)).toEqual(['友人','樱羽艾玛','友人']);
    const mirror=v.messages.find(m=>m.id===rows[2].id);mirror.text='被替换的副本';
    expect(peekHistory(v,friend)).toEqual(shown);expect(peekHistory(v,'not-a-contact')).toEqual([]);
    expect(JSON.stringify(shown)).not.toContain('另一个主角的私信');
  });
  it('stores NPC pages per viewer, never as a purchase, sent message or second playable phone',async()=>{
    const {model,api}=fixture(), before=api.read(),pages=demoPeekPages(friend);
    const request={binding:before.binding,revision:before.revision,owner:'emma',requestId:'new-pages',command:{type:'peek_pages_save',npcId:friend,pages}};
    expect(api.peek().people[0].id).toBe(friend);expect(api.peek().pages).toEqual([]);
    await api.act(request);await api.act(request);
    const after=api.read();expect(after.revision).toBe(before.revision+1);expect(after.npcPhone.messages).toEqual(before.npcPhone.messages);
    for(const key of ['cards','orders','ledger','messages','audit'])expect(after[key]).toEqual(before[key]);
    model.state=parseState(JSON.parse(JSON.stringify(model.state)));
    expect(api.peek().pages).toEqual([{owner:'emma',npcId:friend,pages}]);
    for(const invalid of [{npcId:'majo-emma'}, {npcId:'stranger'}, {pages:{...pages,photos:['https://invalid/'] }}, {pages:{...pages,chats:[{peer:'素世',lines:[{from:'peer',text:'不能冒充主角'}]}]}}]){
      await expect(api.act({...request,revision:after.revision,requestId:'invalid-pages',command:{...request.command,...invalid}})).rejects.toThrow();
    }
    expect(api.read().revision).toBe(after.revision);
    model.state=reduceState(toRaw(model.state),{type:'switch_protagonist',target:'soyo'});expect(api.peek().pages).toEqual([]);
    await expect(api.act(request)).rejects.toThrow();
  });
  it('opens the last saved NPC phone without generating again; its cart is not an order',async()=>{
    const {model,api}=fixture(),root=document.createElement('div'),pages=demoPeekPages(friend);let calls=0;
    const props={model,actions:{phoneApi:api,draftPeekPages:async()=>{calls++;return pages;}}};let app=createApp(Peek,props);
    const click=controls(root);
    try{app.mount(root);const before=api.read();expect(root.querySelector('[data-peek-page]').dataset.peekPage).toBe('lock');
      await click('看看新记录');await click('解锁');expect(root.querySelectorAll('[data-peek-app]')).toHaveLength(12);
      await click('备忘录');await click(pages.notes[0]);expect(root.querySelector('.pd-note').textContent).toBe(pages.notes[0]);
      await click('返回上一层');expect(root.querySelector('.pd-note')).toBeNull();await click('返回上一层');
      await click('购物');expect(root.textContent).toContain(pages.cart[0]);expect(api.read().orders).toEqual(before.orders);
      app.unmount();app=createApp(Peek,props);app.mount(root);await click('解锁');await click('消息');await click(pages.chats[0].peer);
      expect(root.querySelector('[role=log]').textContent).toContain(pages.chats[0].lines[0].text);await click('返回这部手机的桌面');
      await click('相册');root.querySelector('.pd-photos button').click();await nextTick();expect(root.querySelector('figure img')?.getAttribute('alt')).toBeTruthy();expect(calls).toBe(1);
      expect(api.read().messages).toEqual(before.messages);expect(root.textContent).not.toMatch(/LLM|world_actions|peek_pages_save/);
    }finally{app.unmount();}
  });
  it('continues private pages without duplicating the old thread tail; starting fresh does not merge it',()=>{
    const a={from:'owner',text:'几点开门？'},b={from:'peer',text:'九点。'},c={from:'owner',text:'谢谢。'};
    const old={chats:[{peer:'店员',lines:[a,b]}],notes:['旧便签'],searches:[],photos:['park-day'],cart:['笔']};
    const fresh={chats:[{peer:'店员',lines:[b,c]}],notes:['新便签'],searches:[],photos:[],cart:['笔']};
    const kept=continueNpcPeekPages(fresh,old);expect(kept.chats[0].lines).toEqual([a,b,c]);expect(kept.notes).toEqual(['新便签','旧便签']);expect(kept.cart).toEqual(['笔']);
    expect(continueNpcPeekPages(fresh)).toEqual(fresh);expect(old.chats[0].lines).toEqual([a,b]);
  });
  it('does not save a late page after switching NPCs, or generate on passive browsing',async()=>{
    const {model,api}=fixture(),root=document.createElement('div');let resolve,calls=0;
    const app=createApp(Peek,{model,actions:{phoneApi:api,draftPeekPages:()=>{calls++;return new Promise(r=>resolve=r);}}});
    const click=controls(root);
    try{app.mount(root);const revision=api.read().revision;
      await click('解锁');await click('日历');await click('下个月');await click('返回上一层');await click('时钟');await click('显示 12 小时制');await click('返回上一层');
      expect(calls).toBe(0);expect(root.querySelector('select')).toBeNull();
      await click('看看新记录');expect(calls).toBe(1);await click('换一部');resolve(demoPeekPages(friend));await new Promise(r=>setTimeout(r,0));
      expect(root.querySelector('[data-peek-npc]').dataset.peekNpc).not.toBe(friend);expect(api.peek().pages).toEqual([]);expect(api.read().revision).toBe(revision);
      expect(root.textContent).not.toMatch(/LLM|world_actions|peek_pages_save|选择联系人/);
    }finally{app.unmount();}
  });
  it('ignores a copied tail only from this conversation; repeated words outside that tail remain valid',()=>{
    const {api}=fixture(),history=peekHistory(api.read(),friend);
    expect(parsePeekDraft(JSON.stringify([...pair,...extra]),history)).toEqual(extra);
    expect(()=>parsePeekDraft(JSON.stringify(pair),history)).toThrow('已经在手机里');
    expect(parsePeekDraft(JSON.stringify(pair),[...history,{outgoing:false,text:'还有一件事。'}])).toEqual(pair);
    for(const invalid of [[pair[0]], [pair[1],pair[0]], [...pair,...pair,...pair,...pair], [pair[0],{speaker:'stranger',text:'好'}], [pair[0],{speaker:'npc',text:'好'.repeat(181)}]])expect(()=>parsePeekDraft(JSON.stringify(invalid))).toThrow();
  });
  it('shows an NPC draft without appending SMS until confirmation; declining leaves both views alone',async()=>{
    const {model,api}=fixture(),root=document.createElement('div');document.body.append(root);
    const app=createApp(Peek,{model,actions:{phoneApi:api,draftPeekChat:async id=>{expect(id).toBe(friend);return extra;}}});
    try{
      app.mount(root);const before=api.read(),history=peekHistory(before,friend);
      expect(root.querySelector('[data-peek-npc]').dataset.peekNpc).toBe(friend);
      expect(root.querySelector('select')).toBeNull();const click=controls(root);
      await click('解锁');await click('消息');await click('樱羽艾玛');expect(root.querySelector('[role=log]').textContent).toContain('只在原收件箱里的来信');
      await click('续写双方短信');expect(root.textContent).toContain('待发送的对话');expect(peekHistory(api.read(),friend)).toEqual(history);
      await click('放弃');expect(api.read().revision).toBe(before.revision);
      await click('续写双方短信');await click('确认发送这段对话');
      const now=api.read();expect(now.revision).toBe(before.revision+1);expect(peekHistory(now,friend).slice(-2).map(m=>m.text)).toEqual(extra.map(m=>m.text));
      expect(root.textContent).not.toContain('另一个主角的私信');expect(root.textContent).not.toMatch(/peek_chat_append|world_actions/);
    }finally{app.unmount();root.remove();}
  });
});
