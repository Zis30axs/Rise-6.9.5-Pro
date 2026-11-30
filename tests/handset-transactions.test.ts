import {describe,expect,it} from 'vitest';
import {createInitialState,reduceState,parseState,acknowledgePhoneRead} from '../src/runtime/model';
import {enableProtagonists,personState,gameMinute} from '../src/runtime/protagonist-world';
import {WATANARE_GROUP_ID,WATANARE_GROUP_NAME,WATANARE_QUINTET_IDS} from '../src/runtime/npc-cast';
import {groupUnread} from '../src/runtime/npc-phone';
import {createWorldPhoneApi} from '../src/frontend/world-phone';
import {phoneThreads,threadBubbles} from '../src/frontend/phone/inbox';
import type {WorldState} from '../src/frontend/types';

// Synthetic saved membership with the encounter, quotation and accepted invitation.
// The send, read receipt, switch, payment and reload below use the ordinary game transactions.
function joinedAfter(s:WorldState,owner:'soyo'|'emma',index:number){
  const social=s.protagonists!.npcPhone!,at=gameMinute(s),npcId='watanare-mai',quote='要来我们的群聊吗？',turnId=`invite-${owner}`,requestId=turnId+':contact:0';
  social.meetings.push({id:'meet-'+owner,owner,npcId,name:'王冢真唯',portraitId:'deepseek',summary:'曾经当面邀请入群。',at,locationId:'sports'});
  social.evidence.push({id:turnId+':said:0',owner,npcId,turnId,at,speaker:'npc',text:quote});
  social.requests.push({id:requestId,owner,npcId,kind:'group',evidenceId:turnId,quote,status:'accepted',at});
  social.groups.push({id:WATANARE_GROUP_ID,owner,name:WATANARE_GROUP_NAME,memberIds:[...WATANARE_QUINTET_IDS],requestId,joinedAt:at,joinedAfter:index});
}
describe('handset committed transactions',()=>{
  it('keeps one group history and independent read badges, excluding before-join history and the sender',()=>{
    let s=reduceState(enableProtagonists(createInitialState()),{type:'switch_protagonist',target:'renako'});
    const send=(id:string)=>{s=reduceState(s,{type:'phone_app',requestId:id,owner:'renako',command:{type:'send_group_message',groupId:WATANARE_GROUP_ID,text:id}});};
    send('before-join');joinedAfter(s,'soyo',1);joinedAfter(s,'emma',1);s=parseState(s);send('after-join');
    const id='npc:after-join';expect(groupUnread(s)).toEqual([]);
    s=reduceState(s,{type:'switch_protagonist',target:'soyo'});expect(groupUnread(s).map(r=>r.id)).toEqual([id]);
    const thread=phoneThreads(s).find(t=>t.id==='group:'+WATANARE_GROUP_ID)!;expect(threadBubbles(s,thread).map(b=>b.id)).toEqual([id]);
    s=parseState(acknowledgePhoneRead(s,[id]));expect(groupUnread(s)).toEqual([]);
    s=reduceState(s,{type:'switch_protagonist',target:'emma'});expect(groupUnread(s).map(r=>r.id)).toEqual([id]);expect(personState(s,'emma').phone.some(m=>m.id===id)).toBe(false);
    const shared=s.protagonists!.npcPhone!.messages.filter(m=>m.id===id);expect(shared).toHaveLength(1);
    delete shared[0].unreadFor;expect(groupUnread(parseState(s))).toEqual([]);
  });
  it('posts a confirmed transfer once and never publishes an unsuccessful debit',async()=>{
    let s=enableProtagonists(createInitialState()),fail=true;
    const api=createWorldPhoneApi({session:'wallet',current:()=>true,busy:()=>false,state:()=>s,commit(action){const next=reduceState(s,action);if(fail)throw Error('保存失败');return s=next;}});
    const first=api.read(),req={binding:first.binding,revision:first.revision,owner:first.owner,requestId:'approved-transfer',command:{type:'transfer' as const,from:'gpt' as const,to:'claude' as const,cents:100}};
    await expect(api.act(req)).rejects.toThrow('保存失败');expect(api.read().cards).toEqual(first.cards);
    fail=false;const paid=await api.act(req);expect(paid.cards.gpt).toBe(first.cards.gpt-100);expect(paid.cards.claude).toBe(first.cards.claude+100);
    const replay=await api.act(req);expect(replay.cards).toEqual(paid.cards);expect(replay.ledger).toEqual(paid.ledger);
    paid.cards.gpt=0;expect(api.read().cards.gpt).toBe(first.cards.gpt-100);
  });
});
