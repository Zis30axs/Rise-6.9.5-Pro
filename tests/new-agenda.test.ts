import { PROTAGONIST_PERSON_ID_LIST } from '../src/runtime/dual-protagonists';
import {describe,expect,it} from 'vitest';
import {createInitialState,parseState,reduceState} from '../src/runtime/model';
import {enableProtagonists,reduceProtagonistAction} from '../src/runtime/protagonist-world';
import {gameDayFromISO,gameMinute} from '../src/runtime/game-calendar';
import {allResidentCast,residentPresence} from '../src/runtime/npc-cast';
import {worldMapRadarPeople, worldScenePeople} from '../src/runtime/world-presence';
import {applySocialInvitationReply,pendingSmsInvitationContext,type SocialInvitation} from '../src/runtime/natural-interactions';
import {mapPersonDirectory} from '../src/frontend/map-person-directory';
import {positionOfMapAddress} from '../src/frontend/flat-map/presence';
import {calendarPlaces,agendaRoute} from '../src/frontend/agenda-route';
import {outingRooms} from '../src/runtime/resident-day';
import {getCampusInterior} from '../src/runtime/campus-interiors';
import {getLocationStatus} from '../src/runtime/location-services';
import {getInteriorPeople} from '../src/runtime/scene-context';
import {journeyMinutes} from '../src/runtime/sms-visit';

const monday=gameDayFromISO('2025-09-08');
function world(day=monday,hour=10) {
  const s=createInitialState();
  s.clock={day,hour,minute:0};
  s.weather={day,id:'sunny'};
  return enableProtagonists(s);
}
const locate=(s:ReturnType<typeof world>)=>mapPersonDirectory(s,worldMapRadarPeople(s),id=>positionOfMapAddress(id)?.pin.name);
function pending(targetId:string, locationId:string) {
  const s=world();
  const row:SocialInvitation={owner:'soyo',id:'inv',messageId:'npc:inv',day:monday,source:'sms',
    targetName:targetId,targetId,locationId,status:'pending',time:'18:00',message:'傍晚见面吗？',response:null,createdAt:gameMinute(s)};
  s.protagonists!.socialInvitations=[row];
  return s;
}
describe('城市日程与公开活动',()=>{
  it('only locates people where the live scene can actually show them',()=>{
    const observed=new Set<string>();
    for (const location of outingRooms) {
      expect(positionOfMapAddress(location)?.pin.id).toBe(location);
      expect(journeyMinutes('gate',location)).toBeGreaterThan(0);
    }
    for (const day of [monday,monday+5,monday+6]) for (const hour of [10,14,19,20]) {
      const s=world(day,hour);
      const directory=locate(s);
      const locations=new Map<string,string[]>();
      for(const r of allResidentCast){
        if(PROTAGONIST_PERSON_ID_LIST.includes(r.id))continue;
        const a=residentPresence(r.id,s.clock,s.npcProfessions?.people[r.id]?.majorId,s.weather);
        if(!a || !('phase' in a))continue;
        const pin=directory.find(p=>p.id===r.id);
        if(a.phase==='travel'){
          expect(pin?.locationId).toBeUndefined();
          continue;
        }
        if(!pin)continue;
        expect(pin.locationId,r.id).toBe(a.locationId);
        expect(getLocationStatus(a.locationId,s.clock)?.isOpen??true,a.locationId).toBe(true);
        observed.add(a.locationId);
        if(!getCampusInterior(a.locationId))continue;
        if(!locations.has(a.locationId))locations.set(a.locationId,getInteriorPeople(a.locationId,s.contacts,s.clock,[],s.npcProfessions,s.weather).map(p=>p.id));
        expect(locations.get(a.locationId)).toContain(r.id);
      }
    }
    for(const id of ['star-net','star-cinema','manten-planetarium','chitose-bridge','fortune-kiosk']) expect(observed.has(id),id).toBe(true);
  });
  it('can walk up to a real group from search and find them once, including after reload',()=>{
    const s=world(monday+5,19);
    const group=locate(s).filter(row=>row.locationId==='star-net' && row.activity?.includes('重装机械部'));
    expect(group.length).toBeGreaterThan(1);
    const there=parseState(reduceState(s,{type:'novel_travel',locationId:group[0]!.locationId!}));
    for(const member of group)expect(worldScenePeople(there).filter(p=>p.id===member.id)).toHaveLength(1);
  });
  it('does not dispatch Taki through her shift and keeps feasible meetings near the agreed time',()=>{
    const blocked=pending('bang-taki','chitose-bridge');
    expect(pendingSmsInvitationContext(blocked,'npc:inv')?.scheduleConflict).toBeTruthy();
    const accept=(s:typeof blocked)=>applySocialInvitationReply(s,'npc:inv','accepted','好。').protagonists!.socialInvitations![0];
    expect(accept(blocked).agenda).toBeUndefined();
    for (const id of ['star-net','star-cinema','chitose-bridge']){
      const plan=accept(pending('bang-tomori',id)).agenda!;
      expect(plan.steps[0].at%1440).toBeGreaterThan(16*60);
      expect(plan.steps[0].done).toBe(false);
      expect(plan.steps[1].at%1440).toBe(18*60);
    }
  });
  it('round-trips calendar destinations, checks repeats as a unit and never treats an area as a venue',()=>{
    const s=world();
    const save=(locationId:string,state=s,repeat?:'daily'|'weekly',id='event')=>reduceProtagonistAction(state,{type:'phone_app',
      requestId:'request-'+id,owner:'soyo',command:{type:'calendar_save',locationId,id,title:'到访',start:gameMinute(s)+1440,
        duration:30,...(repeat?{repeat}:{})}});
    const places=calendarPlaces();
    expect(places.find(p=>p.id==='city-roads')).toBeUndefined();
    for(const id of ['haneda-airport','beijing-forbidden-city','sfo-airport','star-cinema','chitose-bridge']){
      expect(places.some(x=>x.id===id)).toBe(true);
      expect(parseState(save(id)).protagonists!.devices.soyo.calendar.at(-1)?.locationId).toBe(id);
    }
    const saved=parseState(save('star-net',s,'weekly'));
    expect(saved.protagonists!.devices.soyo.calendar).toHaveLength(4);
    expect(()=>save('star-net',saved,'daily','other')).toThrow(/冲突/);
    expect(saved.protagonists!.devices.soyo.calendar).toHaveLength(4);
  });
  it('warns about a transfer that cannot fit even when times do not overlap',()=>{
    const s=world();
    const start=gameMinute(s)+120;
    const target={key:'a',kind:'calendar' as const,title:'见面',id:'a',locationId:'chitose-bridge',start,end:start+45,place:'千登世桥'};
    const previous={...target,key:'b',locationId:'downtown',start:start-60,end:start-5};
    expect(agendaRoute(s,target,[previous,target])?.notice).toContain('迟到');
  });
});

it('地图找人可以打开公开活动，选中本人并提交实际行程',async()=>{
  const {createApp,nextTick}=await import('vue');
  const {default:FlatMap}=await import('../src/frontend/flat-map/FlatMap.vue');
  const state=world(monday+5,19);
  const model={state,busy:false,notice:''};
  const actions={dispatch:(action:Parameters<typeof reduceState>[1])=>{model.state=reduceState(state,action);}};
  const host=document.createElement('div');
  const app=createApp(FlatMap,{model,actions,tokyoOnly:true});
  app.mount(host);
  try{
    const click=async(label:string)=>{
      const button=[...host.querySelectorAll('button')].find(b=>b.textContent?.includes(label));
      expect(button,label).toBeTruthy();
      button!.click();await nextTick();
    };
    await nextTick();
    await click('找人物');await click('公开活动');await click('重装机械部的伙伴');
    expect(host.querySelector('[data-here-people]')?.textContent).toContain('重装机械部');
    const go=host.querySelector<HTMLButtonElement>('.fm-go')!;
    expect(go.disabled).toBe(false);
    go.click();await nextTick();
    expect(model.state.interior?.roomId).toBe('star-net');
    expect(worldScenePeople(model.state).some(p=>p.id==='oc-t90')).toBe(true);
  }finally{app.unmount();}
});
