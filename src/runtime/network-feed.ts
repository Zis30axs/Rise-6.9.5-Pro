import type {WorldState} from '../frontend/types';
import {allNetworkAccounts,guestAccount,isReplyOnlyNetworkAccount,isVerifiedIssuer,registerNetworkGuests,resolveNetworkAccount,type InternetState, type NetworkAccount} from './network-identities';
import {syncScheduledDeepMindPosts} from './deepmind-dispatches';
import {invalidPost,postText,type NetworkPost} from './network-posts';
import {buildXitterMarketPublicFacts} from './stock-market/intelligence';
import {gameCalendar} from './game-calendar';
import {resolveWeather,weatherNarrative} from './weather';
import {pendingWorldChronicle} from './world-chronicle';
import {networkPhoto, networkImageSearch, type NetworkPhotoId} from './network-media';
export {postText,parseNetworkFeed,type NetworkPost} from './network-posts';
export const NETWORK_UPDATE_LIMIT = 8192;
interface NetworkDraftBase {author:string;text:string;likes?:string[]}
export interface NetworkDraft extends NetworkDraftBase {photo?:NetworkPhotoId;image_search?:string;comments?:NetworkDraftBase[]}
const MAX_SEEDED_COMMENTS = 3, MAX_SEEDED_LIKES = 8;

export function publicFacts(s:WorldState){
  const {day,hour,minute}=s.clock;
  return [...buildXitterMarketPublicFacts(day,(day-1)*1440+hour*60+minute),
    {id:'calendar',text:gameCalendar(day).iso}, {id:'weather',text:weatherNarrative(resolveWeather(s)).summary},
    ...(pendingWorldChronicle({clock:s.clock})?.events??[]).map(e=>({id:'chronicle:'+e.id,text:e.availableAtGMT8+'：'+e.title+'。'+e.fact}))];
}
function parseDraftBase(raw: unknown, maxText = 280): NetworkDraftBase {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return invalidPost();
  const r=raw as Record<string,unknown>;
  const likes = Array.isArray(r?.likes) ? [...new Set<string>(r.likes.filter((id: unknown): id is string =>
    typeof id === 'string' && /^[\w:.-]{1,100}$/.test(id)))].slice(0, MAX_SEEDED_LIKES) : [];
  return {author:postText(r?.author,100),text:postText(r.text,maxText),...(likes.length?{likes}:{})};
}
export function parseNetworkDrafts(value:unknown):NetworkDraft[]{
  if(!Array.isArray(value)||value.length>4)return invalidPost();
  return value.map(r=>{
    const base = parseDraftBase(r);
    const photo = networkPhoto(r?.photo);
    const image_search = photo?undefined:networkImageSearch(r?.image_search);
    const comments: NetworkDraftBase[] = [];
    if (Array.isArray(r?.comments)) for (const candidate of r.comments.slice(0, MAX_SEEDED_COMMENTS)) {
      try { comments.push(parseDraftBase(candidate, 120)); } catch { /* An invalid opening comment should not discard the post. */ }
    }
    return {...base,...(photo?{photo}:{}),...(image_search?{image_search}:{}),...(comments.length?{comments}:{})};
  });
}
export function appendNetworkPosts(s:WorldState,requestId:string,owner:string,parent:string|null,items:NetworkDraft[],manual:boolean):InternetState {
  const at=(s.clock.day-1)*1440+s.clock.hour*60+s.clock.minute;
  let net:InternetState=syncScheduledDeepMindPosts(s.protagonists!.internet??{guests:[],follows:[]},at)!;
  const posts=[...(net.posts??[])];
  if(posts.length+items.length>600)throw Error('动态记录已满。');
  if(parent!==null&&!posts.some(p=>p.id===parent&&p.parent===null))throw Error('原动态不存在。');
  const accountFor = (r: NetworkDraftBase, isReply: boolean): NetworkAccount => {
    let a=resolveNetworkAccount(r.author)??allNetworkAccounts(net).find(a=>a.id===r.author||a.nickname===r.author||'@'+a.username===r.author);
    if(!a){if(manual||r.author.includes(':')||r.author.startsWith('@'))return invalidPost();a=guestAccount(r.author);}
    if(a.dormant||isVerifiedIssuer(a.id)||(!isReply&&isReplyOnlyNetworkAccount(a.id))||(manual?a.id!==owner:a.id===owner))return invalidPost();
    const {id,nickname}=a;
    if (a.kind==='guest' && !allNetworkAccounts(net).some(row=>row.id===id)) net=registerNetworkGuests(net,[nickname]);
    return a;
  };
  const likeIds=(r:NetworkDraftBase,author:string)=>{
    if(manual||!r.likes?.length)return [];
    const allowed=new Set(allNetworkAccounts(net).filter(a=>!a.dormant&&!isVerifiedIssuer(a.id)&&a.id!==owner&&a.id!==author).map(a=>a.id));
    return [...new Set(r.likes.filter(id=>allowed.has(id)))].slice(0,MAX_SEEDED_LIKES);
  };
  // Keep space for every root in the current batch even if the feed is almost full.
  let roomForComments=600-posts.length-items.length;
  items.forEach((r,index)=>{
    const a=accountFor(r, parent!==null), id=requestId+':'+index;
    const photo=networkPhoto(r.photo); if(parent!==null && photo)return invalidPost();
    const image_search=parent===null&&!manual&&!photo?networkImageSearch(r.image_search):undefined;
    const replies: NetworkPost[] = [];
    if(parent===null&&!manual) for(const [replyIndex,c] of (r.comments??[]).slice(0,MAX_SEEDED_COMMENTS).entries()){
      if(roomForComments<=0)break;
      try {
        const ca=accountFor(c, true);
        replies.push({id:id+':c'+replyIndex,author:ca.id,parent:id,text:c.text,at,likes:likeIds(c,ca.id)});
        roomForComments--;
      } catch { /* A stale or disallowed account may not poison the rest of the feed. */ }
    }
    posts.push({id,author:a.id,parent,text:r.text,at,likes:likeIds(r,a.id),...(photo?{photo}:{}),...(image_search?{image_search}:{})},...replies);
  });
  return {...net,posts};
}
