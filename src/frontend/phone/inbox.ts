import type { WorldState } from '../types';
import { mergeInbox } from './phone-history';
import { activeProtagonist, otherProtagonists, protagonistName } from '../../runtime/protagonist-world';
import { groupUnread, npcPhoneView } from '../../runtime/npc-phone';
import { inboxMinute } from '../../runtime/game-calendar';
import { groupMessagePreview } from '../../runtime/group-stickers';
import { smsReadReceipt } from '../../runtime/phone-sms';
import { gameMinute, personState } from '../../runtime/protagonist-world';
import { savedPhonePerspectives, type PhonePerspective } from '../../runtime/phone-scene';
import type { PhoneCommand } from '../../runtime/protagonist-world';

export function unreadByContact(phone: WorldState['phone'], groups: readonly { npcId: string }[] = []) {
  const counts = new Map<string, number>();
  for (const m of phone) if (!m.read) counts.set(m.npcId, (counts.get(m.npcId) ?? 0) + 1);
  for (const m of groups) counts.set(m.npcId, (counts.get(m.npcId) ?? 0) + 1);
  return [...counts].map(([npcId, unread]) => ({ npcId, unread }));
}
export interface HandsetThread { id: string; name: string; contactId: string; send?: (text: string) => PhoneCommand }
export interface HandsetBubble { id: string; text: string; outgoing: boolean; speaker: string; at: number; receipt?: string; reply?: boolean; scenes?: PhonePerspective[] }
export function phoneThreads(s: WorldState): HandsetThread[] {
  const me = activeProtagonist(s), social = npcPhoneView(s, me);
  const threads: HandsetThread[] = [
    ...otherProtagonists(me, s).filter(to => s.contacts.some(c => c.id === 'protagonist-'+to)
      || s.protagonists?.conversations?.some(m => (m.from === me && m.to === to) || (m.to === me && m.from === to))).map(to => ({ id:'pro:'+to, contactId:'protagonist-'+to, name:protagonistName(s, to), send:(text:string):PhoneCommand=>({type:'send_message',to,text}) })),
    ...social.contacts.map(c => ({id:'npc:'+c.id, contactId:c.contactId, name:c.name, send:(text:string):PhoneCommand=>({type:'send_npc_message',npcId:c.id,text})})),
    ...social.groups.map(g => ({id:'group:'+g.id, contactId:'group:'+g.id, name:g.name, send:(text:string):PhoneCommand=>({type:'send_group_message',groupId:g.id,text})})),
  ];
  const known = new Set(threads.map(t=>t.contactId));
  for (const c of s.contacts) if (!known.has(c.id)) { threads.push({id:'inbox:'+c.id,contactId:c.id,name:c.name}); known.add(c.id); }
  for (const m of s.phone) if (!known.has(m.npcId)) { threads.push({id:'inbox:'+m.npcId,contactId:m.npcId,name:'历史会话'}); known.add(m.npcId); }
  return threads;
}
export function threadBubbles(s: WorldState, thread: HandsetThread): HandsetBubble[] {
  const me=activeProtagonist(s), now=gameMinute(s), rows=new Map<string, HandsetBubble>();
  const social = npcPhoneView(s, me);
  const all=s.protagonists?.conversations ?? [];
  for(const m of all) if((m.from===me && thread.id==='pro:'+m.to)||(m.to===me && thread.id==='pro:'+m.from)) {
    const answered=all.some(r=>r.replyTo===m.id), outgoing=m.from===me;
    rows.set(m.id,{id:m.id,text:m.text,outgoing,at:m.at,speaker:protagonistName(s, m.from),reply:outgoing && m.expectsReply && !answered,receipt:smsReadReceipt(m.at,now,answered,personState(s,m.to).phone.some(r=>r.id===m.id&&r.read))});
  }
  for(const m of social.messages) if(thread.id===m.channel+':'+m.targetId) {
    const outgoing=m.direction==='outgoing'; rows.set(m.id,{id:m.id,text:m.text,outgoing,at:m.at,speaker:m.speakerName,reply:outgoing && m.status==='pending',receipt:smsReadReceipt(m.at,now,m.status==='answered')});
  }
  for (const scene of savedPhonePerspectives(s, me, social)) {
    const bubble = rows.get(scene.messageId);
    if (bubble) (bubble.scenes ??= []).push(scene);
  }
  return mergeInbox(rows,s.phone.filter(m=>m.npcId===thread.contactId),(m,at)=>({id:m.id,text:m.text,outgoing:false,speaker:thread.name,at}));
}

/** Read-only lock screen view. Opening the phone doesn't consume a group or private unread. */
export function unreadLockPreview(s: WorldState) {
  const me=activeProtagonist(s), threads=new Map(phoneThreads(s).map(t=>[t.contactId,t]));
  const unread=new Set(groupUnread(s).map(row=>row.id));
  const groups=npcPhoneView(s,me).messages.flatMap(m=>{
    const t=threads.get('group:'+m.targetId);
    return m.channel==='group'&&unread.has(m.id)&&t
      ? [{id:m.id,name:t.name,text:m.speakerName+'：'+groupMessagePreview(m.text),at:m.at,avatarKey:t.id}]
      : [];
  });
  const personal=s.phone.filter(m=>!m.read).map(m=>{
    const t=threads.get(m.npcId);
    return {id:m.id,name:t?.name??'新消息',text:groupMessagePreview(m.text),at:inboxMinute(m.at),
      avatarKey:t?.id.slice(t.id.indexOf(':')+1)};
  });
  return [...personal,...groups].reverse().sort((a,b)=>b.at-a.at).slice(0,3);
}
