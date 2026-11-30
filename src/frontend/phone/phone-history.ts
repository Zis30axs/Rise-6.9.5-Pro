import type {ShellActions,WorldState} from '../types';
import {inboxMinute} from '../../runtime/game-calendar';
import {protagonistNames} from '../../runtime/protagonist-world';

type InboxRow = WorldState['phone'][number];
type Snapshot = ReturnType<NonNullable<ShellActions['phoneApi']>['read']>;
interface MessageLine {id:string;at:number;speaker:string;text:string;outgoing:boolean}

/** A reply often has a second copy in the inbox. Keep the conversation's insertion
 * order for ties: sending and replying do not necessarily advance the game minute. */
export function mergeInbox<T extends {id:string;at:number}>(canonical:Map<string,T>, inbox:readonly InboxRow[], project:(row:InboxRow,at:number)=>T) {
  for(const row of inbox){
    if(canonical.has(row.id))continue;
    canonical.set(row.id,project(row,inboxMinute(row.at)));
  }
  return [...canonical.values()].sort((a,b)=>a.at-b.at);
}

/** Input is an already authorized view, never a cached or invented second phone. */
export function peekHistory(v:Snapshot, npcId?:string): MessageLine[] {
  const contact=npcId===undefined?undefined:v.npcPhone.contacts.find(c=>c.id===npcId);
  if(npcId!==undefined&&!contact)return [];
  const rows=new Map<string,MessageLine>();
  if(!contact)for(const m of v.conversation)rows.set(m.id,{id:m.id,at:m.at,outgoing:m.from===v.owner,speaker:protagonistNames[m.from],text:m.text});
  for(const m of v.npcPhone.messages){
    if(contact&&(m.channel!=='npc'||m.targetId!==contact.id))continue;
    const outgoing=m.direction==='outgoing';
    rows.set(m.id,{id:m.id,at:m.at,outgoing,speaker:outgoing?v.name:m.speakerName,text:m.text});
  }
  const names=new Map(v.npcPhone.contacts.map(c=>[c.contactId,c.name]));
  for(const [id,name] of Object.entries(protagonistNames))names.set('protagonist-'+id,name);
  const inbox=contact?v.messages.filter(m=>m.npcId===contact.contactId):v.messages;
  return mergeInbox(rows,inbox,(m,at)=>({id:m.id,at,outgoing:false,speaker:names.get(m.npcId)??'联系人',text:m.text}));
}
