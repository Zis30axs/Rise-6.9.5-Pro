import { transitStops } from '../runtime/transit';
import { getNovelTravelQuote, getNovelTramQuote, getNovelWalkQuote, getNovelBikeQuote, isWalkableTrip, isBikeableTrip, novelDestinations, type NovelTravelQuote } from '../runtime/model';
import { AFTER_RAIN_SPIRIT_TITLE, AFTER_RAIN_WALK_MULTIPLIER, AFTER_RAIN_WALK_SAVINGS } from '../runtime/book-reading';
import { TRAINING_TRAVEL_MULTIPLIER, TRAINING_TRAVEL_SAVINGS } from '../runtime/neighborhood-gym';
import { bicycleEquipped } from '../runtime/equipment';
import { internationalConnections, type InternationalLeg } from '../runtime/california';
import { beijingConnections } from '../runtime/beijing';
import { formatGameNumber } from './format-game-number';
import { runInteraction } from './interaction-action';
import type { ShellActions, ShellModel } from './types';
const known=new Set(novelDestinations.map(p=>p.id));
/** Scheduled long-distance departures from a place, with the same legs the trip settles on. */
export function mapDepartures(locationId:string):InternationalLeg[]{
 const legs=[...internationalConnections(locationId),...beijingConnections(locationId)];
 return legs.filter((leg,i)=>known.has(leg.to)&&legs.findIndex(other=>other.to===leg.to)===i);
}
/** Other costs of the same quote, beyond the minutes, energy and fare shown on the place card. */
function tripCosts(q:NovelTravelQuote){
 return [
  q.foodEnergyCost?`食物能量储备 −${q.foodEnergyCost} kcal`:'',
  q.satietyCost?`饱腹 −${q.satietyCost}`:'',
  q.airportWalk?'步行进航站楼':q.rides.some(ride=>ride.vehicleId==='zbd04a')?'地铁联程':q.rides.length>1?'公交换乘':q.rides.length?'公交出行':'',
  q.regularTraining?`规律训练 · 精力 −${TRAINING_TRAVEL_SAVINGS}%`:'',
  q.rainReadingDiscount?`${AFTER_RAIN_SPIRIT_TITLE} · 精力 −${AFTER_RAIN_WALK_SAVINGS}%`:'',
 ].filter(Boolean).join(' · ');
}
function tripEnergy(q:NovelTravelQuote){
 const text=`${formatGameNumber(q.baseEnergyCost)} × ${formatGameNumber(q.baseEnergyMultiplier)} × 状态倍率 ${formatGameNumber(q.conditionMultiplier)}${q.regularTraining ? ` × 规律训练 ${TRAINING_TRAVEL_MULTIPLIER}` : ''}${q.rainReadingDiscount ? ` × ${AFTER_RAIN_SPIRIT_TITLE} ${AFTER_RAIN_WALK_MULTIPLIER}` : ''} ≈ ${formatGameNumber(q.calculatedEnergyCost)} 点精力`;
 return q.energyCost<q.calculatedEnergyCost?`${text}；精力不足仍可前往，实际扣除 ${formatGameNumber(q.energyCost)}`:text;
}
export function mapTrip(m:ShellModel,id:string){
 if(!known.has(id))return {via:[] as string[],ride:undefined,walkingMinutes:0,alreadyThere:false,blocked:'此处仅供浏览。',minutes:0,fare:0,energy:0,costs:'',energyNote:'',events:[] as NovelTravelQuote['events'],airportWalk:false,mobility:undefined as NovelTravelQuote['mobility']};
 const q=getNovelTravelQuote(m.state,id),open=!q.alreadyThere&&!q.blockedReason;
 const via=q.rides.slice(0,-1).flatMap(ride=>transitStops.find(stop=>stop.id===ride.toStopId)?.label ?? []);
 const ride = q.rides.some(leg => leg.vehicleId === 'zbd04a') ? 'metro' : q.rides.length ? 'bus' : undefined;
 return {via,ride,walkingMinutes:q.stopWalkMinutes??0,alreadyThere:q.alreadyThere,blocked:q.alreadyThere?'当前地点':q.blockedReason||'',minutes:q.minutes,fare:q.fare,energy:q.energyCost,
  costs:open?tripCosts(q):'',energyNote:open?tripEnergy(q):'',events:open?q.events:[],airportWalk:q.airportWalk===true,mobility:q.mobility};
}
/** Walking is offered only for trips inside Tokyo that would cost a fare; undefined hides the button. */
export function mapWalk(m:ShellModel,id:string){
 const s=m.state;
 if(!known.has(id)||!isWalkableTrip(s.locationId,id))return undefined;
 if(getNovelTravelQuote(s,id).fare===0)return undefined;
 const q=getNovelWalkQuote(s,id);
 if(!q.blockedReason&&q.minutes===0)return undefined;
 return {blocked:q.blockedReason||'',minutes:q.minutes,fare:0,energy:q.energyCost,regularTraining:q.regularTraining===true};
}
export function mapBike(m: ShellModel, id: string) {
 const s = m.state;
 if (!known.has(id) || !bicycleEquipped(s) || !isBikeableTrip(s.locationId, id)) return undefined;
 const q = getNovelBikeQuote(s, id);
 return { blocked: q.alreadyThere ? '当前地点' : q.blockedReason || '', minutes: q.minutes, fare: 0, energy: q.energyCost, regularTraining: q.regularTraining===true };
}
export function mapTram(m:ShellModel,id:string) {
 const s=m.state;
 if(!known.has(id))return undefined;
 const q=getNovelTramQuote(s,id);
 if(q.mobility?.mode!=='tram')return undefined;
 return {blocked:q.blockedReason||'',fare:q.fare,minutes:q.minutes,energy:q.energyCost,...q.mobility};
}
export async function submitMapTrip(m:ShellModel,a:ShellActions,id:string,mode?: 'walk' | 'bike' | 'tram'){
 if(m.busy)return false;
 const trip=mode==='tram'?mapTram(m,id):mode==='bike'?mapBike(m,id):mode==='walk'?mapWalk(m,id):mapTrip(m,id);
 if(!trip||trip.blocked)return false;
 return runInteraction(m,a,{type:'novel_travel',locationId:id,...(mode?{mode}:{})});
}
