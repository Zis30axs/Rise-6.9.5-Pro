import { describe, it, expect, vi, afterEach } from 'vitest';
vi.mock('../src/frontend/App.vue',()=>({default:{template:'<div>受控界面</div>'}}));
import { mountShell } from '../src/frontend/lifecycle';
import { createTavernBridge } from '../src/runtime/bridge';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { parseBandReply } from '../src/runtime/livehouse';
import { RejectedReplyError } from '../src/runtime/rejected-reply';
import type { Bridge, GeneratedStory } from '../src/frontend/types';
function pendingInvitation() {
  let s=enableProtagonists(createInitialState());const room=getCampusInterior('livehouse')!;
  s.locationId='livehouse';s.scene={x:room.entrance.x,z:room.entrance.z,yaw:0,areaId:room.parentLocationId,seed:'test-band-life',encounterId:null};
  s.interior={roomId:'livehouse',x:3.2,z:-1.2,yaw:0,activityId:null,lastRest:null,lastStudy:null};
  s=reduceState(s,{type:'interior_interact',interactionId:'livehouse-create-band',registration:{id:'band-one',name:'夜读',founderRole:'bass'}});
  s.contacts.push({id:'taki',name:'椎名立希',tag:'已认识',summary:'鼓手',affinity:0,status:'好友',portraitId:'deepseek',sourcePersonId:null,isMain:true});
  return reduceState(s,{type:'phone_app',requestId:'invite-one',owner:'soyo',command:{type:'band_invite',bandId:'band-one',contactId:'taki',role:'drums'}});
}
const handles: {dispose(reason?:string):void}[]=[];
afterEach(()=>{for(const h of handles.splice(0))h.dispose();vi.restoreAllMocks();vi.useRealTimers();document.body.innerHTML='';});
const GOOD='<band_reply>{"messageId":"npc:invite-one","decision":"accept","text":"我来打鼓。"}</band_reply>';
const BAD='好啊，我来打鼓！';
function tavern(state:ReturnType<typeof pendingInvitation>,generate:()=>Promise<unknown>) {
  const fake={parent:{SillyTavern:{getContext:()=>({characterId:0,characters:[{avatar:'band.png'}],chatId:'one',mainApi:'openai'})}},getVariables:()=>({unread_city:state}),replaceVariables:()=>{},eventOn:()=>{},eventRemoveListener:()=>{},stopGenerationById:()=>{},tavern_events:{CHAT_CHANGED:'chat_changed'},generate};
  return createTavernBridge(fake as unknown as Window)!;
}

describe('refused model replies can be corrected by the player',()=>{
  it('keeps the raw text of a reply the parser refuses and re-checks an edit with the same parser',async()=>{
    const state=pendingInvitation();const bridge=tavern(state,async()=>BAD);
    const error=await bridge.generate('回复这条乐队邀请',state,{kind:'band_invitation_reply',messageId:'npc:invite-one'}).catch(e=>e);
    expect(error).toBeInstanceOf(RejectedReplyError);expect(error.raw).toBe(BAD);expect(error.message).toMatch(/标签/);
    expect(()=>error.reparse('<band_reply>{"messageId":"npc:other","decision":"accept","text":"好"}</band_reply>')).toThrow(/ID/);
    expect(error.reparse(GOOD).bandDecision).toBe('accept');bridge.dispose();
  });
  it('lets the player write the reply when the provider returns nothing usable',async()=>{
    const state=pendingInvitation();const bridge=tavern(state,async()=>{throw Error('接口超时');});
    const error=await bridge.generate('回复这条乐队邀请',state,{kind:'band_invitation_reply',messageId:'npc:invite-one'}).catch(e=>e);
    expect(error).toBeInstanceOf(RejectedReplyError);expect(error.raw).toBe('');expect(error.message).toBe('接口超时');
    expect(error.reparse(GOOD).text).toBe('我来打鼓。');bridge.dispose();
  });
  it('opens the editor, keeps it open on a still-invalid edit, and settles a valid edit like a normal reply',async()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:false});vi.useFakeTimers();
    let saved=pendingInvitation();
    const reparse=(text:string):GeneratedStory=>parseBandReply(text,'npc:invite-one');
    const generate=vi.fn<Bridge['generate']>(async()=>{throw new RejectedReplyError('邀请回复标签无效',BAD,reparse);});
    const save=vi.fn<Bridge['save']>(s=>{saved=parseState(s);});
    const bridge:Bridge={kind:'demo',label:'受控本地测试',session:()=>'one',load:()=>parseState(saved),save,onSessionChange:()=>()=>{},generate,cancel:()=>{},dispose:()=>{}};
    const h=mountShell(window,window,bridge,()=>{});handles.push(h);
    const pending=h.actions.phoneApi!.retryReply('npc:invite-one');
    await vi.waitFor(()=>expect(h.model.rejectedReply?.text).toBe(BAD));
    expect(h.model.rejectedReply!.reason).toMatch(/标签/);expect(saved.livehouse!.invitations[0]!.status).toBe('pending');
    expect(await h.actions.submitRejectedReply!('<band_reply>{"messageId":"npc:invite-one","decision":"maybe","text":"好"}</band_reply>')).toBe(false);
    expect(h.model.rejectedReply!.reason).toMatch(/决定/);expect(save).not.toHaveBeenCalled();
    expect(await h.actions.submitRejectedReply!(GOOD)).toBe(true);await pending;
    expect(h.model.rejectedReply).toBeNull();expect(saved.livehouse!.invitations[0]!.status).toBe('accepted');
    expect(generate).toHaveBeenCalledTimes(1);
  });
  it('writes nothing when the player gives up',async()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:false});vi.useFakeTimers();
    const saved=pendingInvitation();
    const generate=vi.fn<Bridge['generate']>(async()=>{throw new RejectedReplyError('邀请回复标签无效',BAD,text=>parseBandReply(text,'npc:invite-one'));});
    const save=vi.fn<Bridge['save']>();
    const bridge:Bridge={kind:'demo',label:'受控本地测试',session:()=>'one',load:()=>parseState(saved),save,onSessionChange:()=>()=>{},generate,cancel:()=>{},dispose:()=>{}};
    const h=mountShell(window,window,bridge,()=>{});handles.push(h);
    const pending=h.actions.phoneApi!.retryReply('npc:invite-one');
    await vi.waitFor(()=>expect(h.model.rejectedReply).toBeTruthy());
    h.actions.dismissRejectedReply!();
    await expect(pending).rejects.toThrow(/标签/);expect(save).not.toHaveBeenCalled();expect(h.model.rejectedReply).toBeNull();
  });
});
