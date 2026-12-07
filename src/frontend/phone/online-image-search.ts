/** Optional display-only media. No model prompt, proxy, search API or world-state writes. */
const topics: readonly [RegExp,string][] = [
  [/草莓蛋糕|蛋糕|甜点|甜品|布丁|芭菲/iu,'日本 咖啡店 甜点 摄影'],
  [/咖啡|拿铁|卡布奇诺/iu,'日本 咖啡店 咖啡 摄影'],
  [/拉面|乌冬|荞麦面/iu,'日本 拉面 美食 摄影'],
  [/猫咪|小猫|流浪猫|猫猫/iu,'日本 街头 猫咪 摄影'],
  [/小狗|狗狗|柴犬/iu,'日本 柴犬 摄影'],
  [/晚霞|夕阳|日落|黄昏/iu,'日本 街道 晚霞 摄影'],
  [/下雪|雪景|初雪/iu,'日本 城市 雪景 摄影'],
  [/樱花|赏樱/iu,'日本 樱花 公园 摄影'],
  [/水族馆|水母/iu,'日本 水族馆 水母 摄影'],
  [/海边|沙滩|海滩/iu,'日本 海边 风景 摄影'],
  [/公园|散步/iu,'日本 城市 公园 摄影'],
  [/贝斯|吉他|钢琴/iu,'乐器 静物 摄影'],
  [/图书馆|书店/iu,'日本 书店 图书馆 摄影'],
  [/烟花|花火/iu,'日本 花火 风景 摄影'],
];
export function onlineImageQuery(text:string):string|undefined {
  // Never transmit actual dialogue, names, usernames or player-entered text.
  if (/自拍|合照|合影|人像|裸|色情|私密|浴室|泳装|伤口|死亡|尸体|别搜|不要拍/u.test(text)) return;
  return topics.find(([pattern])=>pattern.test(text))?.[1];
}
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
function cacheKey(query:string){return 'unread-city:online-media:v1:'+query;}
function cached(query:string):string[]|undefined {
  const hit=memory.get(query);
  if(hit&&hit.until>Date.now())return hit.urls;
  try {
    const row=JSON.parse(localStorage.getItem(cacheKey(query))||'null');
    if(row&&Number.isFinite(row.until)&&row.until>Date.now()&&Array.isArray(row.urls)){
      const urls=row.urls.slice(0,12).map(safeThumbnail).filter((x:unknown):x is string=>typeof x==='string');
      if(urls.length){memory.set(query,{until:row.until,urls});return urls;}
    }
  }catch{ /* Storage may be disabled. */ }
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
      memory.set(query,row);
      if(urls.length)try{localStorage.setItem(cacheKey(query),JSON.stringify(row));}catch{}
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
export function onlineImageCandidates(query:string):Promise<string[]> {
  if(!topics.some(([,allowed])=>allowed===query))return Promise.resolve([]);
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
