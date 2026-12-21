import { mapTransfer } from './map-transfer';
import { coastalTransfer, islandAddress } from '../runtime/shikine';
import { getNovelTravelQuote, getNovelTramQuote, getNovelWalkQuote, isWalkableTrip, novelDestinations } from '../runtime/model';
import { getLocationStatus } from '../runtime/location-services';
import { cityOfLocation } from '../runtime/city';
import { gameMinute } from '../runtime/game-calendar';
import { journeyMinutes } from '../runtime/sms-visit';
import { screenings } from '../runtime/leisure';
import { agendaDay, agendaTime, type AgendaEntry } from './agenda-view';
import type { WorldState } from './types';

export const calendarPlaces = () => {
  const names=new Map(novelDestinations.map(p=>[p.id,p.name]));
  return novelDestinations.map(p=>{
    const city=cityOfLocation(p.id).name;
    const area=p.parentLocationId && names.get(p.parentLocationId);
    return { id:p.id, name:p.name, group:area ? city+' · '+area : city };
  });
};

export function venueHint(locationId:string,start:number,duration:number) {
  const clock={day:agendaDay(start),hour:Math.floor(start/60)%24,minute:start%60};
  const status=getLocationStatus(locationId,clock);
  if(status && !status.isOpen) return '该时段未开放 · '+status.hoursLabel;
  if(status && status.minutesUntilClose!==null && status.minutesUntilClose<duration)
    return '活动结束前会关门 · '+status.hoursLabel;
  if(locationId==='star-cinema') {
    const show=screenings(start)[0];
    if(show) return (agendaDay(show.at)===clock.day?'下一场 ':'次日 ')+agendaTime(show.at)+' · '+show.film.name+' · '+show.film.duration+' 分钟';
  }
  return '';
}

export function agendaRoute(state:WorldState,row:AgendaEntry,entries:readonly AgendaEntry[]) {
  if(row.done || row.tentative || row.stockCode || row.start<gameMinute(state))return;
  const now=gameMinute(state);
  const previous=entries.filter(e=>e.key!==row.key && !e.stockCode && !e.done && !e.tentative &&
    e.start<row.start && (e.end??e.start)>now).at(-1);
  const ready=previous?.end??previous?.start??now;
  const origin=previous?.locationId??state.interior?.roomId??state.locationId;
  const hint=venueHint(row.locationId,row.start,(row.end??row.start)-row.start);
  const options:{name:string;minutes:number;mode?:'walk'|'tram'}[]=[];
  let blocked='';
  if(origin!==row.locationId) {
    if(previous){
      const duration=journeyMinutes(origin,row.locationId);
      if(duration!==undefined) options.push({name:'接续路程',minutes:duration});
      else blocked='两地需另查转程';
    }else{
      const trip=getNovelTravelQuote(state,row.locationId);
      if(!trip.blockedReason && trip.minutes>0) options.push({name:trip.rides.length?'乘车':'前往',minutes:trip.minutes});
      else if(trip.blockedReason) {
        blocked=trip.blockedReason;
        if([origin,row.locationId].some(id=>islandAddress(id)||coastalTransfer(id))) {
          const route=mapTransfer({state},row.locationId);
          if(route && !route.blocked) options.push({name:route.ids.includes('shikine-nobushi')?'转船联程':'转程',minutes:route.minutes});
          else if(route?.blocked)blocked=route.blocked;
        }
      }
      if(isWalkableTrip(origin,row.locationId)) {
        const walk=getNovelWalkQuote(state,row.locationId);
        if(!walk.blockedReason && walk.minutes>0 && !options.some(o=>o.minutes===walk.minutes))
          options.push({name:'步行',minutes:walk.minutes,mode:'walk'});
      }
      const tram=getNovelTramQuote(state,row.locationId);
      if(!tram.blockedReason && tram.mobility?.mode==='tram' && tram.minutes>0)
        options.push({name:'轻轨',minutes:tram.minutes,mode:'tram'});
    }
  }
  options.sort((a,b)=>a.minutes-b.minutes);
  const latest=row.start-(options[0]?.minutes??0);
  const late=ready-latest;
  const notice=late>0 ? (previous?'接上项安排':'现在出发')+'预计迟到 '+late+' 分钟'
    : options.length ? (agendaDay(latest)<agendaDay(row.start)?'前一天 ':'')+agendaTime(latest)+' 前出发'
    : blocked;
  return {notice,hint,late:late>0,options,previous:!!previous};
}
