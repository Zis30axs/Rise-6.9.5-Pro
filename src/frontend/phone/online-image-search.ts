/** Optional display-only media. No extra model call, proxy, search API or world-state writes. */
import {networkImageSearch} from '../../runtime/network-media';
export function safeThumbnail(raw:unknown):string|undefined {
  if(typeof raw!=='string'||raw.length>1800)return;
  try {
    const u=new URL(raw);
    if(u.protocol!=='https:'||u.username||u.password||u.port||!(/^(?:tse\d+\.mm\.bing\.net|th\.bing\.com)$/i.test(u.hostname)))return;
    if(!u.pathname.startsWith('/th'))return;
    return u.href;
  } catch { return; }
}
export function parseBingThumbnails(html:string):string[] {
  const text=html.replace(/&quot;|&#34;|&#x22;/gi,'"').replace(/&amp;/gi,'&');
  const found=new Set<string>();
  for(const match of text.matchAll(/"turl"\s*:\s*("(?:\\.|[^"\\])*")/g)){
    try {
      const url=safeThumbnail(JSON.parse(match[1]));
      if(url)found.add(url);
    } catch { /* Ignore malformed result. */ }
    if(found.size>=12)break;
  }
  return [...found];
}
const ttl=7*24*60*60*1000;
const memory=new Map<string,{until:number;urls:string[]}>();
const CACHE_LIMIT=64, CACHE_KEY='unread-city:online-media:v2';
let hydrated=false;
const pending=new Map<string,Promise<string[]>>();
let cooldown=0;
const REQUEST_TIMEOUT_MS=30_000, FAILURE_COOLDOWN_MS=60_000, MAX_CONCURRENT=3;
let active=0;
const waiting: (()=>void)[]=[];
function schedule(run:()=>Promise<string[]>):Promise<string[]> {
  return new Promise(resolve=>{
    const start=()=>{
      active++;
      void Promise.resolve().then(run).then(resolve,()=>resolve([])).finally(()=>{
        active--;
        waiting.shift()?.();
      });
    };
    if(active<MAX_CONCURRENT)start();else waiting.push(start);
  });
}
function putCache(query:string,row:{until:number;urls:string[]}) {
  memory.delete(query);memory.set(query,row);
  while(memory.size>CACHE_LIMIT)memory.delete(memory.keys().next().value!);
}
function hydrateCache(){
  if(hydrated)return;hydrated=true;
  try{
    const rows=JSON.parse(localStorage.getItem(CACHE_KEY)||'[]');
    if(!Array.isArray(rows))return;
    for(const entry of rows.slice(-CACHE_LIMIT)){
      if(!Array.isArray(entry)||entry.length!==2)continue;
      const query=networkImageSearch(entry[0]),row=entry[1];
      if(!query||!row||!Number.isFinite(row.until)||row.until<=Date.now()||!Array.isArray(row.urls))continue;
      const urls=row.urls.slice(0,12).map(safeThumbnail).filter((x:unknown):x is string=>typeof x==='string');
      if(urls.length)putCache(query,{until:row.until,urls});
    }
  }catch{ /* Storage may be unavailable. */ }
}
function cached(query:string):string[]|undefined {
  hydrateCache();
  const hit=memory.get(query);
  if(!hit)return;
  if(hit.until<=Date.now()){memory.delete(query);return;}
  putCache(query,hit);return hit.urls;
}
function persistCache(){
  try{localStorage.setItem(CACHE_KEY,JSON.stringify([...memory].filter(([,row])=>row.until>Date.now()&&row.urls.length)));}catch{}
}
class RetryableSearchError extends Error {}
async function fetchThumbnails(query:string):Promise<string[]> {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),REQUEST_TIMEOUT_MS);
  try {
    const url=new URL('https://www.bing.com/images/search');
    url.searchParams.set('q',query);url.searchParams.set('adlt','strict');
    const response=await fetch(url.href,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
    if(response.status>=500&&response.status<=599)throw new RetryableSearchError('Temporary search server failure');
    if(!response.ok||response.type==='opaque')throw Error('Image search unavailable');
    if(Number(response.headers.get('content-length')||0)>3_000_000)throw Error('Response too large');
    const reader=response.body?.getReader();
    if(!reader)return [];
    const decoder=new TextDecoder();let html='',size=0;
    try {
      for(;;){
        const {done,value}=await reader.read();if(done)break;
        size+=value.byteLength;if(size>3_000_000){await reader.cancel();throw Error('Response too large');}
        html+=decoder.decode(value,{stream:true});
      }
      html+=decoder.decode();
    }finally{reader.releaseLock();}
    return parseBingThumbnails(html);
  }catch(error){
    if(controller.signal.aborted||error instanceof TypeError||error instanceof RetryableSearchError)throw new RetryableSearchError('Temporary network failure');
    throw error;
  }finally{clearTimeout(timer);}
}
async function search(query:string):Promise<string[]> {
  const hit=cached(query);if(hit)return hit;
  if(Date.now()<cooldown)return [];
  for(let attempt=0;attempt<2;attempt++){
    try {
      const urls=await fetchThumbnails(query);
      const row={until:Date.now()+(urls.length?ttl:FAILURE_COOLDOWN_MS),urls};
      putCache(query,row);
      if(urls.length)persistCache();
      return urls;
    }catch(error){
      // Fetch reports CORS rejection and many network failures as the same TypeError.
      // Retry once only; do not retry permanent HTTP errors or oversized responses.
      if(attempt===0&&error instanceof RetryableSearchError){
        await new Promise<void>(resolve=>setTimeout(resolve,1000));
        if(Date.now()>=cooldown)continue;
      }
      cooldown=Math.max(cooldown,Date.now()+FAILURE_COOLDOWN_MS);
      return [];
    }
  }
  return [];
}
export function onlineImageCandidates(raw:unknown):Promise<string[]> {
  const query=networkImageSearch(raw);if(!query)return Promise.resolve([]);
  const hit=cached(query);if(hit)return Promise.resolve(hit);
  const existing=pending.get(query);if(existing)return existing;
  // Up to three active searches; identical topics still share a result.
  const task=schedule(()=>search(query)).finally(()=>pending.delete(query));
  pending.set(query,task);return task;
}
export function selectOnlineImage(urls:readonly string[],postId:string):string|undefined {
  if(!urls.length)return;
  let hash=2166136261;for(const ch of postId)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return urls[(hash>>>0)%urls.length];
}
