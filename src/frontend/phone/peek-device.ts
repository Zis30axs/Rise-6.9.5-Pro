import type {ShellActions} from '../types';
import {protagonistNames} from '../../runtime/protagonist-world';
import type {NpcPeekPages} from '../../runtime/npc-peek-pages';
import {peekHistory} from './phone-history';

export type PhoneView=ReturnType<NonNullable<ShellActions['phoneApi']>['read']>;
export const mainApps=['calendar','photos','notes','weather','clock','cart','settings','music','chatgpt'] as const;
export const dockApps=['phone','messages','browser','camera'] as const;
export type PeekApp=(typeof mainApps)[number]|(typeof dockApps)[number];
export const appNames:Record<PeekApp,string>={calendar:'日历',photos:'相册',notes:'备忘录',weather:'天气',clock:'时钟',cart:'购物',settings:'设置',music:'音乐',phone:'电话',messages:'消息',browser:'浏览器',camera:'相机',chatgpt:'ChatGPT'};
export interface DeviceLine {id:string; speaker:string; text:string; own:boolean; at?:number}
export interface DeviceThread {key:string;name:string;lines:DeviceLine[];canDraft?:boolean}

export function npcDeviceThreads(v:PhoneView,person:{id:string;name:string;contact:boolean},pages?:NpcPeekPages):DeviceThread[]{
  const threads:DeviceThread[]=person.contact?[{key:'viewer',name:v.name,canDraft:true,
    lines:peekHistory(v,person.id).map(m=>({...m,own:!m.outgoing}))}]:[];
  for(const c of pages?.chats??[])threads.push({key:'peer:'+c.peer,name:c.peer,lines:c.lines.map((m,i)=>({id:String(i),speaker:m.from==='owner'?person.name:c.peer,text:m.text,own:m.from==='owner'}))});
  return threads;
}
/** Only call with the currently authorized owner's detached view. Keep thread IDs, not display names, as keys. */
export function inspectedDeviceThreads(v:PhoneView):DeviceThread[]{
  const channels=new Map<string,string>(),names=new Map<string,string>();
  const contactKeys=new Map(v.npcPhone.contacts.map(c=>[c.contactId,'npc:'+c.id]));
  for(const [id,name] of Object.entries(protagonistNames)){names.set('pro:'+id,name);contactKeys.set('protagonist-'+id,'pro:'+id);}
  for(const c of v.npcPhone.contacts)names.set('npc:'+c.id,c.name);
  for(const g of v.npcPhone.groups){const key='group:'+g.id;names.set(key,g.name);contactKeys.set(key,key);}
  for(const m of v.messages)channels.set(m.id,contactKeys.get(m.npcId)??'inbox:'+m.npcId);
  for(const m of v.npcPhone.messages)channels.set(m.id,m.channel+':'+m.targetId);
  for(const m of v.conversation)channels.set(m.id,'pro:'+(m.from===v.owner?m.to:m.from));
  const groups=new Map<string,DeviceThread>();
  for(const m of peekHistory(v)){
    const key=channels.get(m.id)!;let group=groups.get(key);
    if(!group){group={key,name:names.get(key)??'历史会话',lines:[]};groups.set(key,group);}
    group.lines.push({id:m.id,speaker:m.speaker,text:m.text,at:m.at,own:m.outgoing});
  }
  return [...groups.values()].sort((a,b)=>(b.lines.at(-1)?.at??0)-(a.lines.at(-1)?.at??0));
}
