/** Save representation only: parsing an internet identity must not initialize the simulation or market. */
import {networkPhoto, networkImageSearch, type NetworkPhotoId} from './network-media';
export interface NetworkPost {id:string;author:string;text:string;parent:string|null;at:number;likes:string[];photo?:NetworkPhotoId;image_search?:string}

/** Opening public posts belong only to a new chat, never synthesized when reading an existing feed. */
export function openingNetworkPosts(now: number): NetworkPost[] {
  return [
    { id:'campus-opening-tomori',author:'person:bang-tomori',at:Math.max(0,now-28),text:'回家的路上，捡到了一颗像月亮的石头。抬头时，天还亮着。 #放学后的天空#',photo:'park-dusk',parent:null,likes:[] },
    { id:'campus-opening-anon',author:'person:bang-anon',at:Math.max(0,now-12),text:'排练结束！今天的光也太好看了。趁它还在窗边，拍一张！ #练习室日记# #放学后的天空#',photo:'classroom-dusk',parent:null,likes:[] },
  ];
}
export function invalidPost():never {throw Error('动态内容或账号无效。');}
export function postText(v:unknown,max=280):string {
  return typeof v==='string' && v.trim() && v.length<=max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v) ? v.trim() : invalidPost();
}
function identifier(v:unknown):string {return typeof v==='string'&&/^[\w:.-]{1,120}$/.test(v)?v:invalidPost();}
export function parseNetworkFeed(raw:unknown,accounts:ReadonlySet<string>):NetworkPost[] {
  if(!Array.isArray(raw)||raw.length>600)return invalidPost();
  const seen=new Set<string>(),roots=new Set<string>();
  return raw.map(row=>{
    if(!row||typeof row!=='object')return invalidPost();
    const id=identifier(row.id),author=identifier(row.author),parent=row.parent===null?null:identifier(row.parent);
    if(seen.has(id)||!accounts.has(author)||!Number.isSafeInteger(row.at)||row.at<0||(parent!==null&&!roots.has(parent)))return invalidPost();
    if(!Array.isArray(row.likes)||row.likes.length>1000||!row.likes.every((account:unknown)=>typeof account==='string'&&accounts.has(account)))return invalidPost();
    seen.add(id);if(parent===null)roots.add(id);
    const photo=networkPhoto(row.photo); if(parent!==null && photo)return invalidPost();
    const image_search=parent===null&&!photo?networkImageSearch(row.image_search):undefined;
    return {id,author,parent,text:postText(row.text),at:row.at,likes:[...new Set<string>(row.likes)],...(photo?{photo}:{}),...(image_search?{image_search}:{})};
  });
}
