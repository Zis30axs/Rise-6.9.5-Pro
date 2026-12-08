import { PROTAGONISTS, PROTAGONIST_PERSON_ID_LIST } from './dual-protagonists';
import { resolveNetworkAccount } from './network-identities';
import { networkPhoto, type NetworkPhotoId } from './network-media';

/** Display-only pages. No SMS, order, payment, URL or actionable payload is represented here. */
export interface NpcPeekPages {
  chats: {peer:string; lines:{from:'owner'|'peer'; text:string}[]}[];
  chatgpt?: { question: string; answer: string }[];
  notes:string[]; searches:string[]; cart:string[]; photos:NetworkPhotoId[];
}
const playableIds = new Set<string>([...PROTAGONISTS,...PROTAGONIST_PERSON_ID_LIST]);
export function reservedPeekIdentity(label:string) {
  const key=label.trim().toLowerCase();
  return key.startsWith('protagonist-') || ['我','本人','玩家','主角','me'].includes(key) || playableIds.has(key) || playableIds.has(resolveNetworkAccount(key)?.personId ?? '');
}
function invalid():never {throw Error('这部手机中的记录不完整，请重新查看。');}
function record(raw:unknown, keys:string[]) {
  if(!raw || typeof raw!=='object' || Array.isArray(raw) || Object.keys(raw).length!==keys.length || !keys.every(k=>Object.hasOwn(raw,k)))return invalid();
  return raw as Record<string,unknown>;
}
function list<T>(raw:unknown, max:number, read:(v:unknown)=>T):T[] {
  if(!Array.isArray(raw)||raw.length>max)return invalid();return raw.map(read);
}
function text(raw:unknown,max:number) {
  return typeof raw==='string' && raw.trim() && raw.length<=max && !/[\u0000-\u001f<>]/.test(raw) ? raw.trim() : invalid();
}
const PAGE_BUDGET=1700;
export function parseNpcPeekPages(raw:unknown):NpcPeekPages {
  const hasChat = !!raw && typeof raw === 'object' && Object.hasOwn(raw, 'chatgpt');
  const p=record(raw,['chats','notes','searches','cart','photos', ...(hasChat ? ['chatgpt'] : [])]);
  const chatgpt = hasChat ? list(p.chatgpt, 3, entry => {
    const row = record(entry, ['question', 'answer']);
    return {question: text(row.question, 100), answer: text(row.answer, 160)};
  }) : undefined;
  const chats=list(p.chats,3,r=>{
    const chat=record(r,['peer','lines']),peer=text(chat.peer,32);
    if(reservedPeekIdentity(peer))return invalid();
    const lines=list(chat.lines,5,l=>{const row=record(l,['from','text']);
      if(row.from!=='owner'&&row.from!=='peer')return invalid();
      return {from:row.from as 'owner'|'peer',text:text(row.text,100)};});
    if(!lines.length)return invalid();return {peer,lines};
  });
  if(new Set(chats.map(c=>c.peer)).size!==chats.length)return invalid();
  const pages={chats,...(chatgpt ? {chatgpt} : {}),notes:list(p.notes,4,x=>text(x,120)),searches:list(p.searches,5,x=>text(x,60)),cart:list(p.cart,4,x=>text(x,70)),photos:list(p.photos,4,x=>networkPhoto(x)??invalid())};
  if(JSON.stringify(pages).length>PAGE_BUDGET)return invalid(); // Leave room for the existing operation receipt and NPC ID.
  return pages;
}

/** Keep the new snapshot intact; fill remaining space with older records on an explicit continuation only. */
export function continueNpcPeekPages(raw:unknown, before?:NpcPeekPages):NpcPeekPages {
  const next=parseNpcPeekPages(raw);if(!before)return next;
  function insert<T>(list:T[],value:T,limit:number,front=false){
    if(list.length>=limit)return false;
    if(front)list.unshift(value);else list.push(value);
    if(JSON.stringify(next).length<=PAGE_BUDGET)return true;
    if(front)list.shift();else list.pop();return false;
  }
  for(const old of before.chats){
    const chat=next.chats.find(c=>c.peer===old.peer);
    if(!chat){insert(next.chats,structuredClone(old),3);continue;}
    let n=Math.min(old.lines.length,chat.lines.length);
    while(n && !old.lines.slice(-n).every((l,i)=>l.from===chat.lines[i].from && l.text===chat.lines[i].text))n--;
    for(let i=old.lines.length-n-1;i>=0;i--)if(!insert(chat.lines,{...old.lines[i]},5,true))break;
  }
  if (before.chatgpt?.length) {
    const chats = next.chatgpt ??= [];
    for (const row of [...before.chatgpt].reverse()) {
      if (!chats.some(c => c.question === row.question && c.answer === row.answer)) insert(chats, {...row}, 3, true);
    }
    if (!chats.length) delete next.chatgpt;
  }
  function retain<T>(dest:T[],source:T[],limit:number){for(const value of source)if(!dest.includes(value))insert(dest,value,limit);}
  retain(next.notes,before.notes,4);retain(next.searches,before.searches,5);retain(next.photos,before.photos,4);retain(next.cart,before.cart,4);
  return next;
}
