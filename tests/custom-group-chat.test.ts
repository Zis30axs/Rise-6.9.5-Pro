import {describe,expect,it} from 'vitest';
import {applyStoryActions,createInitialState,createNewGameState,parseState,reduceState} from '../src/runtime/model';
import {enableProtagonists} from '../src/runtime/protagonist-world';
import {AVE_MUJICA_GROUP_ID,WATANARE_GROUP_ID} from '../src/runtime/npc-cast';
import {npcPhoneView,ownPhoneGroups} from '../src/runtime/npc-phone';
import {validateStoryActions} from '../src/runtime/story-actions';
import {phoneThreads} from '../src/frontend/phone/inbox';
import type {WorldState} from '../src/frontend/types';

type Op='create'|'rename'|'add'|'remove'|'leave';
let seq=0;
const manage=(s:WorldState,owner:'soyo'|'renako',op:Op,groupId:string|null,name:string|null,memberIds:string[])=>
  reduceState(s,{type:'phone_app',requestId:`group-${++seq}`,owner,command:{type:'group_manage',op,groupId,name,memberIds}});
const send=(s:WorldState,owner:'soyo'|'renako',groupId:string,text:string)=>
  reduceState(s,{type:'phone_app',requestId:`send-${++seq}`,owner,command:{type:'send_group_message',groupId,text}});
const soyoGroups=(s:WorldState)=>npcPhoneView(s,'soyo').groups;

it('祥子开局可直接在 Ave Mujica 群发言，主动退群后读档不会重新加入', () => {
  const initial = parseState(createNewGameState());
  expect(phoneThreads(initial).some(t => t.id === 'group:' + AVE_MUJICA_GROUP_ID)).toBe(false);
  const sakiko = reduceState(initial, { type: 'switch_protagonist', target: 'sakiko' });
  expect(npcPhoneView(sakiko, 'sakiko').groups.find(g => g.id === AVE_MUJICA_GROUP_ID)).toMatchObject({ memberCount: 5, custom: false });
  const thread = phoneThreads(sakiko).find(t => t.id === 'group:' + AVE_MUJICA_GROUP_ID)!;
  const sent = reduceState(sakiko, { type: 'phone_app', owner: 'sakiko', requestId: 'opening-band-message', command: thread.send!('大家下周什么时候方便合练？') });
  expect(npcPhoneView(sent, 'sakiko').messages.at(-1)).toMatchObject({ targetId: AVE_MUJICA_GROUP_ID, direction: 'outgoing' });
  const left = reduceState(sent, { type: 'phone_app', owner: 'sakiko', requestId: 'leave-opening-band', command: {
    type: 'group_manage', op: 'leave', groupId: AVE_MUJICA_GROUP_ID, name: null, memberIds: [],
  } });
  expect(phoneThreads(parseState(left)).some(t => t.id === thread.id)).toBe(false);
});

describe('玩家自建群聊',()=>{
  it('建群、改名、拉人、移出、退群都走手机结算，存档能重新读取',()=>{
    let s=manage(enableProtagonists(createInitialState()),'soyo','create',null,'周末练习',['bang-tomori','bang-anon']);
    const [made]=soyoGroups(s);
    expect(made).toMatchObject({id:'mine-soyo-1',name:'周末练习',custom:true,memberCount:3});
    expect(phoneThreads(s).some(t=>t.id==='group:mine-soyo-1')).toBe(true);
    s=parseState(s);

    s=send(s,'soyo','mine-soyo-1','明天几点？');
    const sent=s.protagonists!.npcPhone!.messages.at(-1)!;
    expect(sent.responsePlan!.every(p=>['bang-tomori','bang-anon'].includes(p.id))).toBe(true);
    expect(sent.unreadFor).toEqual([]);

    s=manage(s,'soyo','rename','mine-soyo-1','排练群',[]);
    s=manage(s,'soyo','add','mine-soyo-1',null,['bang-rana']);
    s=manage(s,'soyo','remove','mine-soyo-1',null,['bang-anon']);
    s=parseState(s);
    expect(soyoGroups(s)[0]).toMatchObject({name:'排练群'});
    expect(soyoGroups(s)[0]!.members.map(m=>m.id)).toEqual(['bang-tomori','bang-rana']);
    // A removed member who was still due to answer stays silent.
    const plan=s.protagonists!.npcPhone!.messages.find(m=>m.id===sent.id)!.responsePlan!;
    expect(plan.find(p=>p.id==='bang-anon')?.status ?? 'silent').toBe('silent');

    s=manage(s,'soyo','leave','mine-soyo-1',null,[]);
    s=parseState(s);
    expect(soyoGroups(s)).toEqual([]);
    expect(()=>send(s,'soyo','mine-soyo-1','还在吗')).toThrow();
    // Numbers are not reused, so old history keeps pointing at the old group.
    s=manage(s,'soyo','create',null,'新群',['bang-tomori','bang-taki']);
    expect(soyoGroups(s).map(g=>g.id)).toEqual(['mine-soyo-2']);
  });

  it('拒绝不合规的建群和对固定群的改动',()=>{
    const s=enableProtagonists(createInitialState());
    expect(()=>manage(s,'soyo','create',null,'单人',['bang-tomori'])).toThrow();
    expect(manage(s,'soyo','create',null,'有主角',['bang-tomori','protagonist-sakiko']).protagonists!.npcPhone!.groups.at(-1)!.memberIds).toContain('protagonist-sakiko');
    expect(()=>manage(s,'soyo','create',null,'陌生人',['bang-tomori','majo-hiro'])).toThrow();
    let r=reduceState(s,{type:'switch_protagonist',target:'renako'});
    expect(()=>manage(r,'renako','rename',WATANARE_GROUP_ID,'改名',[])).toThrow();
    expect(()=>manage(r,'renako','add',WATANARE_GROUP_ID,null,['watanare-haruna'])).toThrow();
  });

  it('玲奈子能退出自带的芦谷五人组，读档后仍是退出状态',()=>{
    let s=reduceState(enableProtagonists(createInitialState()),{type:'switch_protagonist',target:'renako'});
    expect(npcPhoneView(s,'renako').groups.some(g=>g.id===WATANARE_GROUP_ID)).toBe(true);
    s=parseState(manage(s,'renako','leave',WATANARE_GROUP_ID,null,[]));
    expect(npcPhoneView(s,'renako').groups.some(g=>g.id===WATANARE_GROUP_ID)).toBe(false);
    expect(()=>send(s,'renako',WATANARE_GROUP_ID,'在吗')).toThrow();
  });

  it('自然语言建群和群发与手机按钮同一套结算，重放不重复建群',()=>{
    const s=enableProtagonists(createInitialState());
    const actions=validateStoryActions([{type:'group_chat',op:'create',groupId:null,name:'乐队后勤',memberIds:['bang-tomori','bang-taki']}],s);
    const once=applyStoryActions(s,actions,'turn-a');
    const twice=applyStoryActions(once,actions,'turn-a');
    expect(ownPhoneGroups(twice).map(g=>g.id)).toEqual(['mine-soyo-1']);
    const sms=validateStoryActions([{type:'send_sms',targetId:'mine-soyo-1',text:'大家辛苦了'}],twice);
    const after=parseState(applyStoryActions(twice,sms,'turn-b'));
    expect(after.protagonists!.npcPhone!.messages.some(m=>m.channel==='group'&&m.targetId==='mine-soyo-1'&&m.text==='大家辛苦了')).toBe(true);
  });
});
