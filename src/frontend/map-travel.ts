import { getNovelTravelQuote, getNovelWalkQuote, getRouteOutlook, isWalkableTrip, mapLocations, novelDestinations } from '../runtime/model';
import { isInternationalLocation } from '../runtime/california';
import { isBeijingLocation } from '../runtime/beijing';
import { requiresTransitReturn } from '../runtime/transit';
import { runInteraction } from './interaction-action';
import type { ShellActions, ShellModel } from './types';
const known=new Set(novelDestinations.map(p=>p.id));
export const isNovelTrip=(m:ShellModel,id:string,novel:boolean)=>novel||[m.state.locationId,id].some(p=>isInternationalLocation(p)||isBeijingLocation(p));
export function mapTrip(m:ShellModel,id:string,novel:boolean){
 const s=m.state,quoted=isNovelTrip(m,id,novel);
 if(!known.has(id))return {blocked:'此处仅供浏览。',minutes:0,fare:0,energy:0};
 if(quoted){const q=getNovelTravelQuote(s,id);return {blocked:q.alreadyThere?'当前地点':q.blockedReason||'',minutes:q.minutes,fare:q.fare,energy:q.energyCost}}
 const blocked=s.interior?'请先离开房间。':requiresTransitReturn(s.locationId,s.scene)?'请在附近公交站乘车返回校园。':id===s.locationId?'当前地点':!mapLocations.some(p=>p.id===id)?'请从附近入口步行前往。':'';
 return {blocked,minutes:15+getRouteOutlook(s,id).extraMinutes,fare:0,energy:5};
}
/** Walking is offered only for novel trips inside Tokyo that would cost a fare; undefined hides the button. */
export function mapWalk(m:ShellModel,id:string,novel:boolean){
 const s=m.state;
 if(!known.has(id)||id===s.locationId||!isNovelTrip(m,id,novel)||!isWalkableTrip(s.locationId,id))return undefined;
 if(getNovelTravelQuote(s,id).fare===0)return undefined;
 const q=getNovelWalkQuote(s,id);
 if(!q.blockedReason&&q.minutes===0)return undefined;
 return {blocked:q.blockedReason||'',minutes:q.minutes,fare:0,energy:q.energyCost};
}
export async function submitMapTrip(m:ShellModel,a:ShellActions,id:string,novel:boolean,walk=false){
 if(m.busy)return false;
 if(walk){const w=mapWalk(m,id,novel);if(!w||w.blocked)return false;return runInteraction(m,a,{type:'novel_travel',locationId:id,mode:'walk'});}
 if(mapTrip(m,id,novel).blocked)return false;
 const quoted=isNovelTrip(m,id,novel);
 const saved=await runInteraction(m,a,{type:quoted?'novel_travel':'travel',locationId:id});
 return saved&&quoted;
}
