import type { WorldState } from '../frontend/types';
import { PROTAGONISTS, protagonistPersonId, type ProtagonistId } from './dual-protagonists';
import { personState, protagonistName } from './protagonist-world';
import { gameCalendar, gameMinute } from './game-calendar';
import { activeOtherSideNpcLocation, npcAt } from './other-side';
import { residentById, residentPresence } from './npc-cast';
import { residentSocialAgendaPresence } from './social-agenda';
import { getCampusInterior } from './campus-interiors';
import { highSchoolAt } from './high-schools';
import { homeRoom } from './home-floor-plan';
import { housingForInterior } from './majo-housing';
import { live2dIdentity } from './live2d-identity';
import { selectOutfit, type OutfitEnvironment } from './live2d-wardrobe';
import type { Live2dOutfit, Live2dPerson } from './live2d-pack';
import { resolveWeather } from './weather';
import { travelLocalClock } from './california';

export interface PhoneStageSnapshot {
  actorId: string;
  at: number;
  locationId: string | null;
  kind: 'room' | 'outdoor' | 'unknown';
  coords: {x:number;z:number} | null;
  outfitId: string | null;
  category: 'casual' | 'school' | 'work' | 'performance' | 'formal' | 'warm' | 'summer' | null;
}
const playable=(state:WorldState,id:string):ProtagonistId|undefined =>
  [...PROTAGONISTS,...(state.protagonists?.customProfile?['custom' as const]:[])].find(p=>id===p||id===`protagonist-${p}`||id===protagonistPersonId(p));

/** The remote actor's own state; never inherit the SMS sender's location. */
export function capturePhoneStage(state:WorldState,actorId:string):PhoneStageSnapshot {
  let locationId:string|null=null,kind:PhoneStageSnapshot['kind']='unknown',coords:PhoneStageSnapshot['coords']=null;
  const owner=playable(state,actorId);
  if(owner && state.protagonists){
    const actor=personState(state,owner);
    locationId=actor.interior?.roomId??actor.locationId;
    kind=actor.interior?'room':'outdoor';
    if(!actor.interior&&actor.scene)coords={x:actor.scene.x,z:actor.scene.z};
  } else {
    const agenda=residentSocialAgendaPresence(state,actorId);
    const point=npcAt(state,actorId);
    const override=activeOtherSideNpcLocation(state,actorId);
    const created=state.npcWorld?.npcs.find(row=>row.npcId===actorId)?.presence;
    const scheduled=residentPresence(actorId,state.clock,state.npcProfessions?.people[actorId]?.majorId,state.weather);
    if(agenda?.phase==='travel') { /* location in transit is not the destination */ }
    else if(point){locationId=point.locationId;kind=point.kind==='room'?'room':'outdoor';if(kind==='outdoor')coords={x:point.x,z:point.z};}
    else if(agenda?.phase==='present'){locationId=agenda.locationId;kind=getCampusInterior(locationId)&&!getCampusInterior(locationId)?.outdoors?'room':'outdoor';}
    else if(override){locationId=override.locationId;kind=getCampusInterior(locationId)&&!getCampusInterior(locationId)?.outdoors?'room':'outdoor';}
    else if(created&&created.until>gameMinute(state)){locationId=created.locationId;kind=getCampusInterior(locationId)&&!getCampusInterior(locationId)?.outdoors?'room':'outdoor';if(kind==='outdoor')coords={x:created.x,z:created.z};}
    else if(scheduled&& !('phase' in scheduled&&scheduled.phase==='travel')){
      locationId=scheduled.locationId;const flexible='flexible' in scheduled&&scheduled.flexible;kind=!flexible&&getCampusInterior(locationId)&&!getCampusInterior(locationId)?.outdoors?'room':'outdoor';
    }
  }
  // A saved indoor pose is authoritative; the same address outside a door is not an indoor room.
  if(kind==='room')coords=null;
  const person=live2dIdentity(owner??actorId)??live2dIdentity(owner?protagonistName(state,owner):residentById(actorId)?.name??actorId);
  const wardrobe=person?state.wardrobe?.[person]:undefined;
  const duty=!owner?residentPresence(actorId,state.clock,state.npcProfessions?.people[actorId]?.majorId,state.weather):null;
  const works=!!locationId&&duty?.locationId===locationId&&/值班|兼职|工作|上班|营业|接待/.test(duty.activity);
  return {actorId,at:gameMinute(state),locationId,kind,coords,outfitId:wardrobe?.outfitId??null,category:works?'work':wardrobe?.category??null};
}
export function phoneStageClock(stage:PhoneStageSnapshot) {
  return {day:Math.floor(stage.at/1440)+1,hour:Math.floor(stage.at%1440/60),minute:stage.at%60};
}
export function phoneStageCategory(stage:PhoneStageSnapshot):PhoneStageSnapshot['category'] {
  const location=stage.locationId;
  if(!location)return stage.category??'casual';
  if(highSchoolAt(location))return 'school';
  if(/(?:^|-)stage(?:-|$)|(?:^|-)live-hall(?:-|$)|^budokan-hall$/.test(location))return 'performance';
  if(/^(?:mlm-office|legal-office|office|clinic)(?:-|$)/.test(location))return 'work';
  if(stage.kind==='room'&&(homeRoom(location)||housingForInterior(location))||/home|house|bedroom|apartment|dorm|residential/.test(location))return 'casual';
  return stage.category??'casual';
}
/** The viewing outfit is a local projection. No wardrobe/save/LLM update. */
export function choosePhoneStageOutfit(state:WorldState,stage:PhoneStageSnapshot,person:Live2dPerson,models:readonly Live2dOutfit[],seed:string):Live2dOutfit|null {
  const clock=phoneStageClock(stage), local=stage.locationId?travelLocalClock(stage.locationId,clock):clock;
  const category=phoneStageCategory(stage);
  const available=models.filter(row=>row.person===person&&row.automatic!==false);
  const explicit=available.find(row=>row.id===stage.outfitId&&(!category||row.tags.includes(category)));
  if(explicit)return explicit;
  const preferred=available.filter(row=>category&&row.tags.includes(category));
  const env:OutfitEnvironment={day:clock.day,period:Math.floor(local.hour/6),month:gameCalendar(clock.day).month,location:stage.locationId??'',room:stage.kind==='room'?stage.locationId:null,
    weather:resolveWeather({...state,clock}).id,activity:category==='school'?'study':category==='work'?'work':category==='performance'?'performance':'ordinary',home:category==='casual'&&!!stage.locationId&&(/home|house|bedroom|apartment|dorm|residential/.test(stage.locationId)||!!housingForInterior(stage.locationId))};
  return selectOutfit(preferred.length?preferred:available,person,env,seed);
}
