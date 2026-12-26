import { ourNotesCatalog } from '../runtime/live2d-pack';
import type { EnsembleDefinition } from './live2d-ensemble-assets';

const origin = 'https://haneoka.org';
const catalog = new Map(ourNotesCatalog.map(row => [row.key,row]));
const dbName = 'unread-city-ournotes-models-v1';
const maxFile = 32_000_000, maxModel = 100_000_000, maxFiles = 768;
export interface OurNotesData { definition: EnsembleDefinition; files: Record<string, Blob> }
const fallback = new Map<string, OurNotesData>();
let cacheEpoch = 0;
let pruning: Promise<void> | undefined;
function checkSignal(signal?: AbortSignal) { if (signal?.aborted) throw new DOMException('已取消','AbortError'); }
function root(key: string) {
  if (!catalog.has(key)) throw Error('衣装不存在');
  return `${origin}/runtime/intl/live2d/${key}/`;
}
export function ourNotesAssetUrl(key: string, ref: string, kind: 'png'|'moc3'|'json'): string {
  if (typeof ref !== 'string' || !ref || /[\\?#\0]/.test(ref)) throw Error('衣装资源地址无效');
  const url = new URL(ref,root(key));
  const modelRoot = `/runtime/intl/live2d/${key}/`;
  if(url.origin!==origin || url.username || url.password || url.search || url.hash ||
    !(url.pathname.startsWith(modelRoot) || (kind==='png' && url.pathname.startsWith('/runtime/intl/unity/Assets/AddressableResources/Character/Live2D/'))) ||
    !url.pathname.endsWith('.'+kind)) throw Error('衣装资源地址无效');
  return url.href;
}
async function fetchBlob(url:string, limit:number, signal?:AbortSignal) {
  checkSignal(signal);
  const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!response.ok)throw Error(`衣装下载失败 (${response.status})`);
  if(Number(response.headers.get('content-length'))>limit)throw Error('衣装资源过大');
  if(!response.body){const blob=await response.blob();if(blob.size>limit)throw Error('衣装资源过大');return blob;}
  const reader=response.body.getReader(); const chunks: ArrayBuffer[]=[]; let size=0;
  try { for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Error('衣装资源过大');} chunks.push(value.slice().buffer as ArrayBuffer);} }
  finally {reader.releaseLock();}
  return new Blob(chunks,{type:response.headers.get('content-type')||'application/octet-stream'});
}
function openDb():Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{const req=indexedDB.open(dbName,1);req.onupgradeneeded=()=>req.result.createObjectStore('models');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('衣装缓存暂不可用'));});
}
async function stored(key:string):Promise<OurNotesData|undefined> {
  if(fallback.has(key))return fallback.get(key);
  try {const db=await openDb();try {return await new Promise((resolve,reject)=>{const req=db.transaction('models').objectStore('models').get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});} finally {db.close();}}catch{return undefined;}
}
async function persist(key:string,data:OurNotesData):Promise<boolean> {
  try {const db=await openDb();try {await new Promise<void>((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put(data,key);tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(tx.error);});return true;}finally{db.close();}}
  catch {fallback.delete(key);fallback.set(key,data);while(fallback.size>2)fallback.delete(fallback.keys().next().value!);return false;}
}
/** Purge models removed from the current wardrobe; leave kept downloads intact. */
export function pruneOurNotesCache() {
  return pruning??=(async()=>{
    for(const key of fallback.keys())if(!catalog.has(key))fallback.delete(key);
    try {const db=await openDb();try{await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('models','readwrite'),store=tx.objectStore('models'),req=store.openKeyCursor();
      req.onsuccess=()=>{const cursor=req.result;if(!cursor)return;if(typeof cursor.key!=='string'||!catalog.has(cursor.key))store.delete(cursor.key);cursor.continue();};
      tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(tx.error);
    });}finally{db.close();}}catch{/* storage unavailable */}
  })();
}
export async function hasOurNotesModel(key:string) {if(!catalog.has(key))return false;await pruneOurNotesCache();const data=await stored(key);return !!data;}
export async function clearOurNotesCache() { cacheEpoch++;fallback.clear();try{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').clear();tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(tx.error);});}finally{db.close();}}catch{/* blocked/unsupported local storage */} }
const normalize=(name:string)=>name.replace(/^exp_|^mtn_/,'').replace(/_C$/,'');
export async function downloadOurNotesModel(key:string,signal?:AbortSignal,report?:(n:number,total:number)=>void):Promise<{data:OurNotesData; persistent:boolean}> {
  const epoch=cacheEpoch;root(key);checkSignal(signal);await pruneOurNotesCache();checkSignal(signal);
  const hit=await stored(key);checkSignal(signal);if(hit)return {data:hit,persistent:!fallback.has(key)};
  const config=JSON.parse(await (await fetchBlob(root(key)+'model3.json',1_000_000,signal)).text());
  const refs=config.FileReferences;
  if(config.Version!==3 || !refs || !Array.isArray(refs.Textures) || refs.Textures.length<1 || refs.Textures.length>16)throw Error('衣装描述无效');
  const resources=new Map<string,{name:string;kind:'png'|'moc3'|'json'}>();
  function resource(ref:string,kind:'png'|'moc3'|'json') {
    const url=ourNotesAssetUrl(key,ref,kind);let row=resources.get(url);
    if(!row){row={name:`resource-${resources.size}.${kind}`,kind};resources.set(url,row);}
    return row.name;
  }
  const definition:EnsembleDefinition={format:'cubism4',model:resource(refs.Moc,'moc3'),textures:refs.Textures.map((x:string)=>resource(x,'png')),motions:{},expressions:[]};
  if(refs.Physics)definition.physics=resource(refs.Physics,'json');
  if(refs.Pose)definition.pose=resource(refs.Pose,'json');
  if(Array.isArray(config.Groups))definition.groups=config.Groups.filter((g:{Target?:string;Name?:string;Ids?:unknown})=>g.Target==='Parameter'&&['EyeBlink','LipSync'].includes(g.Name??'')&&Array.isArray(g.Ids)&&g.Ids.every(id=>typeof id==='string'));
  for(const [group,list] of Object.entries(refs.Motions??{})){
    if(!Array.isArray(list))continue;
    for(const item of list){if(typeof item.File!=='string')continue;
      // The portable descriptor puts everything under Motion. Preserve the
      // source action names rather than playing the first (often angry) clip.
      const stem=item.File.split('/').pop()!.replace(/\.motion3\.json$/,'');
      const action=normalize(group==='Motion'?stem:group); (definition.motions[action]??=[]).push({file:resource(item.File,'json')});
    }
  }
  for(const item of (Array.isArray(refs.Expressions)?refs.Expressions:[]))if(typeof item?.Name==='string'&&typeof item?.File==='string')definition.expressions.push({name:normalize(item.Name),file:resource(item.File,'json')});
  if(resources.size>maxFiles)throw Error('衣装资源数量过多');
  const queue=[...resources.entries()];const files:Record<string,Blob>={};let size=0,done=0;
  const controller=new AbortController();const cancel=()=>controller.abort();signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();
  try {await Promise.all(Array.from({length:Math.min(4,queue.length)},async()=>{while(queue.length){const [url,row]=queue.shift()!;
    const blob=await fetchBlob(url,maxFile,controller.signal);size+=blob.size;if(size>maxModel)throw Error('单套衣装超过下载上限');
    const head=new Uint8Array(await blob.slice(0,8).arrayBuffer());
    if(row.kind==='moc3'&&String.fromCharCode(...head.slice(0,4))!=='MOC3')throw Error('Live2D 模型无效');
    if(row.kind==='png'&&head.join(',')!=='137,80,78,71,13,10,26,10')throw Error('纹理无效');
    if(row.kind==='json')JSON.parse(await blob.text());
    files[row.name]=blob;report?.(++done,resources.size);
  }}));}catch(error){controller.abort();throw error;}finally{signal?.removeEventListener('abort',cancel);}
  checkSignal(signal);if(epoch!==cacheEpoch)throw Error('衣装已移除');
  const data={definition,files};return {data,persistent:await persist(key,data)};
}
