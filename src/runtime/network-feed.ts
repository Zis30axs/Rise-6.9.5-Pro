import type {WorldState} from '../frontend/types';
import {allNetworkAccounts,guestAccount,registerNetworkGuests,resolveNetworkAccount,type InternetState} from './network-identities';
import {invalidPost,postText} from './network-posts';
import {buildXitterMarketPublicFacts} from './stock-market/intelligence';
import {gameCalendar} from './game-calendar';
import {resolveWeather,weatherNarrative} from './weather';
import {pendingWorldChronicle} from './world-chronicle';
import {networkPhoto, type NetworkPhotoId} from './network-media';
export {postText,parseNetworkFeed,type NetworkPost} from './network-posts';
export interface NetworkDraft {author:string;text:string;fact:string|null;photo?:NetworkPhotoId}

export function publicFacts(s:WorldState){
  const {day,hour,minute}=s.clock;
  return [...buildXitterMarketPublicFacts(day,(day-1)*1440+hour*60+minute),
    {id:'calendar',text:gameCalendar(day).iso}, {id:'weather',text:weatherNarrative(resolveWeather(s)).summary},
    ...(pendingWorldChronicle({clock:s.clock})?.events??[]).map(e=>({id:'chronicle:'+e.id,text:e.availableAtGMT8+'：'+e.title+'。'+e.fact}))];
}
export function parseNetworkDrafts(value:unknown):NetworkDraft[]{
  if(!Array.isArray(value)||value.length>4)return invalidPost();
  return value.map(r=>{
    const photo=networkPhoto(r?.photo);
    return {author:postText(r?.author,100),text:postText(r.text),fact:r.fact==null?null:postText(r.fact,150),...(photo?{photo}:{})};
  });
}
export function appendNetworkPosts(s:WorldState,requestId:string,owner:string,parent:string|null,items:NetworkDraft[],manual:boolean):InternetState {
  let net:InternetState=s.protagonists!.internet??{guests:[],follows:[]};
  const posts=[...(net.posts??[])];
  if(posts.length+items.length>600)throw Error('动态记录已满。');
  if(parent!==null&&!posts.some(p=>p.id===parent&&p.parent===null))throw Error('原动态不存在。');
  const facts=items.some(r=>r.fact!==null)?new Set(publicFacts(s).map(f=>f.id)):new Set<string>();
  const at=(s.clock.day-1)*1440+s.clock.hour*60+s.clock.minute;
  items.forEach((r,index)=>{
    let a=resolveNetworkAccount(r.author)??allNetworkAccounts(net).find(a=>a.id===r.author||a.nickname===r.author||'@'+a.username===r.author);
    if(!a){if(manual||r.author.includes(':')||r.author.startsWith('@'))return invalidPost();a=guestAccount(r.author);net=registerNetworkGuests(net,[a.nickname]);}
    if(a.dormant||(manual?a.id!==owner:a.id===owner))return invalidPost();
    if((a.kind==='institution'||a.kind==='band')&&!r.fact || r.fact&&!facts.has(r.fact))return invalidPost();
    const photo=networkPhoto(r.photo); if(parent!==null && photo)return invalidPost();
    posts.push({id:requestId+':'+index,author:a.id,parent,text:r.text,at,likes:[],...(photo?{photo}:{})});
  });
  return {...net,posts};
}
