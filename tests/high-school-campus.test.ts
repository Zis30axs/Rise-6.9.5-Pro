import { describe, expect, it } from 'vitest';
import { applyStoryActions, createInitialState, getNovelWalkQuote, parseState, reduceState } from '../src/runtime/model';
import { highSchools, highSchoolBuildings, highSchoolWalk, isHighSchoolRoutineTime, schoolActivityById, schoolRoomById } from '../src/runtime/high-schools';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { homeFloorRoute, homeRoom } from '../src/runtime/home-floor-plan';
import { gameDayFromISO } from '../src/runtime/game-calendar';
import { getLocationStatus, timedTravelClosure } from '../src/runtime/location-services';
import { nearbyTokyoBusStop } from '../src/runtime/transit';
import { positionOf, solveRoutePath } from '../src/frontend/flat-map/maps';
import { residentPresence } from '../src/runtime/npc-cast';
import { getInteriorPeople } from '../src/runtime/scene-context';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';

type State = ReturnType<typeof createInitialState>;
function at(hour=13, minute=0, date='2025-09-08') {
  const state=reduceState(createInitialState(),{type:'choose_academics',majorId:'computer-science'});
  state.clock={day:gameDayFromISO(date),hour,minute};
  return state;
}
const walk = (s:State, locationId:string) => { try { return reduceState(s,{type:'novel_travel',locationId,mode:'walk'}); } catch(e) { throw new Error(s.locationId+'→'+locationId+': '+e); } };
const interact = (s:State, interactionId:string) => applyStoryActions(s,[{type:'interact',interactionId}]);
describe('三所高中：地图、楼层、结算、学籍',()=>{
  it('开学前校舍开放只安排暑期活动，九月恢复课堂',()=>{
    const gym = 'tsukinomori-gym', home = 'amaori-family-home', haruna = 'watanare-haruna';
    const time = (date:string, hour:number, minute=0) => ({day:gameDayFromISO(date), hour, minute});
    for (const date of ['2025-08-28', '2025-08-29', '2026-08-31']) {
      const morning = time(date,10);
      for (const school of highSchools) {
        expect(getInteriorPeople(school.id+'-court',[],morning)).toEqual([]);
      }
      expect(isHighSchoolRoutineTime(gym,morning)).toBe(true);
      expect(getInteriorPeople(gym,[],morning)).toContainEqual(expect.objectContaining({
        id:haruna, description:expect.stringContaining('暑期羽毛球训练'),
      }));
      expect(residentPresence(haruna,time(date,8,59))).toMatchObject({locationId:home,available:true});
      expect(residentPresence(haruna,time(date,9))?.locationId).toBe(gym);
      expect(residentPresence(haruna,morning,'music')?.locationId).toBe(gym);
      expect(residentPresence(haruna,time(date,11,29))?.locationId).toBe(gym);
      expect(residentPresence(haruna,time(date,11,30))?.locationId).toBe(home);
    }
    for (const date of ['2025-08-30','2025-08-31','2025-09-15','2026-08-11']) {
      expect(residentPresence(haruna,time(date,10))).toMatchObject({locationId:home,available:true});
    }
    expect(residentPresence('bang-rana',time('2025-08-28',14))?.locationId).toBe('hanasakigawa-music');
    expect(residentPresence('hs-haneoka-natsumi',time('2025-08-29',9))?.locationId).toBe('haneoka-field');
    expect(residentPresence(haruna,time('2025-09-01',10))?.locationId).toBe('tsukinomori-court');
    expect(residentPresence(haruna,time('2025-09-01',16))?.locationId).toBe(gym);
    expect(residentPresence(haruna,time('2028-08-28',10))?.locationId).toBe(home);
  });
  it('到三校门口，进每栋楼，上楼进指定房间，再返回门外，可存读档',()=>{
    for(const school of highSchools){
      const gate=walk(at(),school.anchor);
      expect(gate.locationId).toBe(school.anchor);
      expect(getNovelBackground(school.anchor,13).id).toBe(school.anchor+'-day');
      if(school.id!=='tsukinomori'){
        expect(positionOf(school.bus)?.pin.cat).toBe('transit');
        const arrival = reduceState(at(),{type:'novel_travel',locationId:school.bus});
        expect(arrival.locationId).toBe(school.bus);
        const approach=getNovelWalkQuote(arrival,school.anchor);
        expect(approach.minutes).toBeGreaterThan(0);
        expect(approach.minutes).toBeLessThan(10);
      }
      for(const b of highSchoolBuildings.filter(b=>b.school===school)){
        expect(nearbyTokyoBusStop(b.address)?.locationId).toBe(school.bus);
        expect(positionOf(b.address)?.region).toBe('tokyo');
        expect(getAdjacentLocations(gate).map(p=>p.id)).toContain(b.address);
        expect(getNovelWalkQuote(gate,b.address).minutes).toBeGreaterThan(0);
        expect(solveRoutePath('tokyo',school.anchor,b.address)).toEqual(highSchoolWalk(school.anchor,b.address));
        const entry=walk(gate,b.address);
        for(const room of b.rooms){
          expect(homeFloorRoute(b.address,room.id,'soyo')).toBeTruthy();
          const visited=walk(entry,room.id);
          expect(visited.interior?.roomId).toBe(room.id);
          expect(parseState(JSON.parse(JSON.stringify(visited))).interior).toEqual(visited.interior);
          expect(walk(visited,school.anchor).locationId).toBe(school.anchor);
        }
        if (b.rooms.length>2) expect(homeRoom(b.rooms[2].id)?.floor.id).toBe('2F');
      }
    }
  });
  it('所有房间交互都结算实际收益；学习任务按日衰减，乐器与锻炼复用原有机制',()=>{
    for(const [id, entry] of schoolRoomById){
      const place=walk(walk(at(),entry.building.address),id);
      const action=id+'-activity';
      const spec=getCampusInterior(id)!.interactions[0];
      expect(schoolActivityById.get(action)?.id).toBe(id);
      const result=interact(place,action);
      expect(result.clock.hour*60+result.clock.minute - place.clock.hour*60-place.clock.minute).toBe(spec.minutes);
      if(entry.effect!=='study') expect(result.player.morale).toBeGreaterThan(place.player.morale);
      if(entry.effect==='music' || entry.effect==='study') {
        expect(result.academics?.studyEfficiency?.minutes).toBe(spec.minutes);
        expect(result.academics?.coursework?.length ?? 0).toBe(0);
        if(entry.effect==='study') expect(result.academics?.lastGain?.points).toBeGreaterThan(0);
        if(entry.effect==='music') expect(result.livehouseVisit?.skill.soyo).toBeGreaterThan(0);
      }
      parseState(JSON.parse(JSON.stringify(result)));
    }
    const academy=walk(at(),'haneoka-court');
    academy.academics!.studyEfficiency={day:academy.clock.day,minutes:119};
    const finished=interact(academy,'haneoka-court-activity');
    expect(finished.academics?.lastGain?.efficiencyWeight).toBe(100+23*75);
    academy.academics!.studyEfficiency.minutes=480;
    expect(()=>interact(academy,'haneoka-court-activity')).toThrow(/学习疲劳/);
  });
  it('三校夜间、周末及法定假日都能进校进楼、换房并完成活动',()=>{
    for(const [hour, minute, date] of [[23, 45, '2025-09-08'], [13, 0, '2025-09-07'], [13, 0, '2025-09-15']] as const){
      for(const school of highSchools){
        const state=at(hour,minute,date);
        expect(timedTravelClosure(school.anchor,state.clock)).toBeNull();
        const gate=walk(state,school.anchor);
        expect(gate.locationId).toBe(school.anchor);
        for(const building of highSchoolBuildings.filter(b=>b.school===school)){
          const entry=walk(gate,building.address);
          for(const room of building.rooms){
            expect(getLocationStatus(room.id,state.clock)).toMatchObject({isOpen:true,hoursLabel:'全天开放',minutesUntilClose:null});
            const visited=walk(entry,room.id);
            const result=interact(visited,room.id+'-activity');
            expect(result.interior?.roomId).toBe(room.id);
            expect(result.clock).not.toEqual(visited.clock);
          }
        }
      }
    }
    const riverside=walk(at(),'city-park');
    const oldGate=walk(riverside,'tsukinomori-gate');
    expect(oldGate.interior?.roomId).toBe('tsukinomori-gate');
    expect(parseState(JSON.parse(JSON.stringify(oldGate))).interior).toEqual(oldGate.interior);
    expect(walk(oldGate,'tsukinomori-campus').locationId).toBe('tsukinomori-campus');
    const gym=walk(at(),'haneoka-gym');
    gym.clock.hour=17; gym.clock.minute=35;
    const finish=interact(gym,'haneoka-gym-activity').clock;
    expect(finish.hour*60+finish.minute).toBeGreaterThan(17*60+45);
  });
  it('要乐奈的日程落在花咲川；大学角色不被安排回高中',()=>{
    const state=at(10);
    expect(residentPresence('bang-rana',state.clock)?.locationId).toBe('hanasakigawa-court');
    for (const inactive of [at(23), at(10,0,'2025-09-07'), at(10,0,'2025-09-15')])
      expect(schoolRoomById.has(residentPresence('bang-rana',inactive.clock)?.locationId ?? '')).toBe(false);
    for(const id of ['bang-tomori','bang-anon','bang-taki','bang-mutsumi','bang-umiri']) {
      expect(schoolRoomById.has(residentPresence(id,state.clock)?.locationId ?? '')).toBe(false);
    }
  });
});
