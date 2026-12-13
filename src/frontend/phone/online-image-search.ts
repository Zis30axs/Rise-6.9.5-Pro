/** Optional display-only media. Searches never use the story model or write to world state. */
import { networkImageSearch } from '../../runtime/network-media';
import { fetchSearchImages, readSearchText, safeThumbnail } from './image-search-api';
import {
  loadImageSearchSettings, loadImageSearchKey, needsImageSearchKey, storeImageSearchSettings, type ImageSearchSettings,
} from './image-search-settings';

export { safeThumbnail } from './image-search-api';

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
type CacheEntry = { until: number; urls: string[] };
const bingCache = new Map<string, CacheEntry>();
const CACHE_LIMIT=64, CACHE_KEY='unread-city:online-media:v2';
let hydrated=false;
const bingPending = new Map<string, Promise<string[]>>();
let bingCooldown=0;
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
function putCache(query: string, row: CacheEntry, cache = bingCache) {
  cache.delete(query);
  cache.set(query, row);
  while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value!);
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
function cached(query: string, cache = bingCache): string[] | undefined {
  if (cache === bingCache) hydrateCache();
  const hit = cache.get(query);
  if(!hit)return;
  if(hit.until<=Date.now()){cache.delete(query);return;}
  putCache(query, hit, cache);return hit.urls;
}
function persistCache(){
  try{localStorage.setItem(CACHE_KEY,JSON.stringify([...bingCache].filter(([,row])=>row.until>Date.now()&&row.urls.length)));}catch{}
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
    return parseBingThumbnails(await readSearchText(response, 3_000_000));
  }catch(error){
    if(controller.signal.aborted||error instanceof TypeError||error instanceof RetryableSearchError)throw new RetryableSearchError('Temporary network failure');
    throw error;
  }finally{clearTimeout(timer);}
}
async function searchBing(query:string):Promise<string[]> {
  const hit=cached(query);if(hit)return hit;
  if(Date.now()<bingCooldown)return [];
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
        if(Date.now()>=bingCooldown)continue;
      }
      bingCooldown=Math.max(bingCooldown,Date.now()+FAILURE_COOLDOWN_MS);
      return [];
    }
  }
  return [];
}
function bingCandidates(query: string): Promise<string[]> {
  const hit=cached(query);if(hit)return Promise.resolve(hit);
  const existing=bingPending.get(query);if(existing)return existing;
  // Up to three active searches; identical topics still share a result.
  const task=schedule(()=>searchBing(query)).finally(()=>bingPending.delete(query));
  bingPending.set(query,task);return task;
}
// Only Bing's original cache is persisted. Changing keys invalidates queued and in-flight API work.
function createApiSession() {
  return {
    controller: new AbortController(),
    cache: new Map<string, CacheEntry>(),
    pending: new Map<string, Promise<string[]>>(),
    cooldown: 0,
  };
}
let api = createApiSession();

export function saveImageSearchSettings(settings: ImageSearchSettings, key?: string) {
  storeImageSearchSettings(settings, key);
  api.controller.abort();
  api = createApiSession();
}

export function onlineImageCandidates(raw: unknown): Promise<string[]> {
  const query = networkImageSearch(raw);
  if (!query) return Promise.resolve([]);
  const settings = loadImageSearchSettings();
  const key = loadImageSearchKey(settings);
  if (needsImageSearchKey(settings) ? !key : !settings.custom.endpoint) return bingCandidates(query);

  const session = api;
  const existing = session.pending.get(query);
  if (existing) return existing;
  const hit = cached(query, session.cache);
  if (hit?.length) return Promise.resolve(hit);
  if (hit || Date.now() < session.cooldown) return bingCandidates(query);

  const { signal } = session.controller;
  const task = schedule(async () => {
    if (signal.aborted || Date.now() < session.cooldown) return [];
    try {
      const urls = await fetchSearchImages(query, settings, key, signal);
      putCache(query, { until: Date.now() + (urls.length ? ttl : FAILURE_COOLDOWN_MS), urls }, session.cache);
      return urls;
    } catch {
      session.cooldown = Date.now() + FAILURE_COOLDOWN_MS;
      return [];
    }
  }).then(urls => {
    // Never wait for another queue slot from inside a running job.
    if (signal.aborted) return [];
    return urls.length ? urls : bingCandidates(query);
  }).finally(() => session.pending.delete(query));
  session.pending.set(query, task);
  return task;
}

/** A valid search response can still contain broken images. Try the crawler just once. */
export async function backupImageCandidates(raw: unknown, failed: readonly string[]): Promise<string[]> {
  const query = networkImageSearch(raw);
  if (!query || !failed.length || cached(query) === failed) return [];
  if (cached(query, api.cache) === failed) {
    putCache(query, { until: Date.now() + FAILURE_COOLDOWN_MS, urls: [] }, api.cache);
  }
  const fallback = await bingCandidates(query);
  return fallback.filter(url => !failed.includes(url));
}

export function selectOnlineImage(urls:readonly string[],postId:string):string|undefined {
  if(!urls.length)return;
  let hash=2166136261;for(const ch of postId)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return urls[(hash>>>0)%urls.length];
}
