import type { NetworkPost } from '../../runtime/network-posts';
import type { NetworkPhotoId } from '../../runtime/network-media';

const hashtags = /[#＃]([\p{L}\p{M}\p{N}_·-]{1,28})(?![\p{L}\p{M}\p{N}_·-])[#＃]?/gu;
export function postTags(text:string) {
  return new Set(Array.from(text.matchAll(hashtags),m=>m[1]));
}
/** Keep punctuation and line breaks intact. Never interpret a post as HTML. */
export function postTextParts(text:string) {
  let cursor=0;
  const parts:{text:string;topic?:string}[]=[];
  for (const hit of text.matchAll(hashtags)) {
    const index=hit.index??cursor;
    if (index>cursor) parts.push({text:text.slice(cursor,index)});
    parts.push({text:hit[0],topic:'#'+hit[1]+'#'});
    cursor=index+hit[0].length;
  }
  if (cursor<text.length) parts.push({text:text.slice(cursor)});
  return parts;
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
