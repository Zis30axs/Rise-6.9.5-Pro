import type { NetworkPost } from '../../runtime/network-posts';
import type { NetworkPhotoId } from '../../runtime/network-media';

export function postTags(text:string){
  return new Set(Array.from(text.matchAll(/[#＃]([\p{L}\p{M}\p{N}_·-]{1,28})(?![\p{L}\p{M}\p{N}_·-])[#＃]?/gu),m=>m[1]));
}
export function matchesPost(text:string,query:string){
  const q=query.toLowerCase().replaceAll('＃','#');
  if(q.startsWith('#') && q.endsWith('#') && q.length>2)return [...postTags(text)].some(t=>t.toLowerCase()===q.slice(1,-1));
  return text.toLowerCase().replaceAll('＃','#').includes(q);
}
export function campusTopics(posts: readonly NetworkPost[]) {
  const topics = new Map<string,{tag:string;count:number;photo?:NetworkPhotoId}>();
  for (const post of posts) {
    if(post.parent || post.author==='band:crychic')continue;
    for(const tag of postTags(post.text)){
      if(/crychic/i.test(tag))continue;
      const row=topics.get(tag)??{tag,count:0,photo:post.photo}; row.count++; row.photo??=post.photo; topics.set(tag,row);
    }
  }
  return [...topics.values()].sort((a,b)=>b.count-a.count);
}
export function postedAgo(at:number,now:number){
  const n=Math.max(0,now-at);
  return !n?'刚刚':n<60?`${n} 分钟前`:n<1440?`${Math.floor(n/60)} 小时前`:`${Math.floor(n/1440)} 天前`;
}
