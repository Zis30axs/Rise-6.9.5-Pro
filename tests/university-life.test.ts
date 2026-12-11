import { describe, expect, it } from 'vitest';
import { applyStoryActions, createInitialState, getNovelWalkQuote, parseState, reduceState } from '../src/runtime/model';
import { campusActivityEffects, universityBuildings, roomIds } from '../src/runtime/university-campus';
import { getAcademicTimetable } from '../src/runtime/academics';
import { courseStanding } from '../src/runtime/university-coursework';
import { worldSceneRoster } from '../src/runtime/world-presence';
import { homeFloorRoute, homeRoom } from '../src/runtime/home-floor-plan';
import { gameDayFromISO } from '../src/runtime/game-calendar';
import { positionOf, solveRoutePath } from '../src/frontend/flat-map/maps';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { residentPresence } from '../src/runtime/npc-cast';
import { universityTerm } from '../src/runtime/university-term';
import { enableProtagonists } from '../src/runtime/protagonist-world';

type State = ReturnType<typeof createInitialState>;
const travel = (s:State,id:string) => reduceState(s,{type:'novel_travel',locationId:id,mode:'walk'});
const interact = (s:State,id:string) => applyStoryActions(s,[{type:'interact',interactionId:id}]);
const names = (s:State) => worldSceneRoster(s).map(r => r.person.id);
function monday() {
  let state = reduceState(createInitialState(),{type:'choose_academics',majorId:'computer-science'});
  state.clock = {day:gameDayFromISO('2025-09-08'),hour:7,minute:0};
  return state;
}
const wait = (s:State,minutes:number) => applyStoryActions(s,[{type:'rest',kind:'wait',minutes}]);
const at = (s:State,hour:number,minute=0) => wait(s,hour*60+minute-s.clock.hour*60-s.clock.minute);

describe('在星见丘读书', () => {
  it('每个院馆可从街道进入、穿过楼梯、按同一张地图走回门前', () => {
    const state = monday();
    for (const b of universityBuildings) {
      const ids = roomIds(b);
      expect(positionOf(b.address)?.region).toBe('tokyo');
      const campus = travel(state,b.address);
      expect(campus.interior?.roomId).toBe(b.address);
      for (const id of ids) {
        expect(homeFloorRoute(b.address,id,'soyo'),id).toBeTruthy();
        const room = travel(campus,id);
        expect(parseState(JSON.parse(JSON.stringify(room))).interior?.roomId).toBe(id);
        expect(travel(room,b.parent).locationId).toBe(b.parent);
      }
      expect(getAdjacentLocations({...state,locationId:b.parent}).map(p=>p.id)).toContain(b.address);
      expect(getAdjacentLocations({...state,locationId:b.parent}).map(p=>p.id)).not.toContain(ids[2]);
      expect(homeRoom(ids[2])!.floor.id).toBe('2F');
      if (b.major) {
        const lessons = getAcademicTimetable(b.major);
        expect(lessons).toHaveLength(6);
        expect(new Set(lessons.map(s=>s.subjectId)).size).toBe(3);
        expect(lessons.every(s=>ids.includes(s.locationId) && getCampusInterior(s.locationId))).toBe(true);
      }
    }
    const near = getNovelWalkQuote(state,'uni-clubs'), far = getNovelWalkQuote(state,'faculty-computer-science');
    expect(far.minutes).toBeGreaterThan(near.minutes);
    expect(solveRoutePath('tokyo','gate','faculty-computer-science').length).toBeGreaterThan(4);
    expect(homeFloorRoute('dorm-room-wash','uni-dorm-studio','soyo')).toContain('dorm-room-hall');
  });
  it('旧街道坐标迁移到新门庭，原寝室盥洗间可原地读档', () => {
    const state = monday();
    const door = travel(state,'faculty-computer-science-court');
    const old = structuredClone(door);
    old.scene!.areaId = 'city-roads';
    old.locationId = 'city-roads';
    expect(parseState(old)).toMatchObject({locationId:door.locationId,scene:door.scene});
    const wash = travel(travel(state,'dorm-room'),'dorm-room-wash');
    expect(parseState(structuredClone(wash)).interior).toEqual(wash.interior);
    expect(solveRoutePath('tokyo','soyo-house','faculty-computer-science-studio').at(-1))
      .toEqual(solveRoutePath('tokyo','gate','faculty-computer-science').at(-1));
  });
  it('上课、讨论、交作业和午餐共用实际时钟，旧人物档不补造出勤', () => {
    const faculty = 'faculty-computer-science';
    const early = travel(monday(),faculty);
    expect(() => interact(early,'uni-attend')).toThrow();
    const practice = interact(early,faculty+'-practice');
    expect(practice.academics!.lastGain?.subjectId).toBe('cs-algorithms');
    expect(practice.academics!.coursework?.length ?? 0).toBe(0);
    const start = at(early,8,30);
    expect(names(start)).toEqual(expect.arrayContaining(['bang-anon','uni-teacher-computer-science']));
    const after = interact(start,'uni-attend');
    expect(after.clock).toMatchObject({hour:10,minute:0});
    expect(after.academics!.subjects[0].points).toBeGreaterThanOrEqual(90);
    expect(after.academics!.coursework).toHaveLength(1);
    expect(() => interact(after,'uni-attend')).toThrow();
    const group = interact(travel(after,faculty+'-seminar'),'uni-group');
    expect(group.journal.at(-1)?.text).toMatch(/一起/);
    expect(parseState(group).academics!.coursework!.at(-1)?.partner?.name).toBeTruthy();
    const work = interact(travel(group,faculty+'-desk'),'uni-homework');
    expect(() => interact(work,'uni-homework')).toThrow();
    const standing = courseStanding(parseState(JSON.parse(JSON.stringify(work))).academics!,start.clock.day);
    expect(standing.subjects[0]).toMatchObject({classes:1,submitted:1,groups:1,pending:[]});
    const lunch = at(travel(work,'uni-dining-studio'),12,5);
    expect(names(lunch)).toContain('bang-anon');
    const fed = reduceState(lunch,{type:'location_service',serviceId:'uni-set-meal'});
    expect(fed.player.balance).toBe(lunch.player.balance-380);
    expect(fed.clock.minute).toBe(30);
    const switched = reduceState(enableProtagonists(fed),{type:'switch_protagonist',target:'sakiko'});
    expect(switched.academics).toBeNull();
    expect(reduceState(switched,{type:'switch_protagonist',target:'soyo'}).academics!.coursework).toEqual(work.academics!.coursework);
    const old = structuredClone(work);
    delete old.academics!.coursework;
    expect(parseState(old).academics?.subjects).toEqual(work.academics!.subjects);
    expect(parseState(old).academics?.coursework).toBeUndefined();
  });
  it('学部自主实践提升对应学科，本专业和跨专业均有实际收益', () => {
    const room = 'faculty-music-studio', action = room + '-practice';
    const music = reduceState(createInitialState(),{type:'choose_academics',majorId:'music'});
    const own = interact(travel(music,room),action);
    expect(own.academics!.lastGain).toMatchObject({subjectId:'music-composition',points:20,interactionId:action});
    expect(parseState(JSON.parse(JSON.stringify(own))).academics!.lastGain).toEqual(own.academics!.lastGain);
    const cross = interact(travel(monday(),room),action);
    expect(cross.academics!.lastGain).toMatchObject({subjectId:'music-composition',interactionId:action});
    expect(cross.academics!.lastGain!.points).toBeGreaterThan(0);
    expect(parseState(cross).academics!.subjects.find(s=>s.subjectId==='music-composition')!.points).toBeGreaterThan(0);
    expect(()=>interact(travel(createInitialState(),room),action)).toThrow(/选择专业/);
  });
  it('所有公共设施活动均有明确实际用途，不再只有时间与精力消耗', () => {
    for (const b of universityBuildings.filter(b=>!b.major)) {
      roomIds(b).forEach((id,index)=>{
        if (!b.rooms[index][2]) return;
        const action = getCampusInterior(id)!.interactions.find(a=>a.id===id+'-activity')!;
        const effect = campusActivityEffects[action.id];
        expect(effect,action.id).toBeTruthy();
        expect(!!effect.subject || !!effect.instrument || !!effect.training || (effect.moraleDelta ?? 0)>0 || (effect.stressDelta ?? 0)<0 || (effect.healthDelta ?? 0)>0, action.id).toBe(true);
      });
    }
    const library = interact(travel(monday(),'uni-library-desk'),'uni-library-desk-activity');
    expect(library.academics!.lastGain).toMatchObject({subjectId:'cs-programming',points:20});
    expect(parseState(library).academics!.lastGain).toEqual(library.academics!.lastGain);
    const gym = interact(travel(monday(),'uni-gym-studio'),'uni-gym-studio-activity');
    expect(gym.gymTraining?.receipts).toHaveLength(1);
    const music = interact(travel(monday(),'uni-clubs-desk'),'uni-clubs-desk-activity');
    expect(music.livehouseVisit!.skill.soyo).toBeGreaterThan(0);
  });
  it('实践、期末考核、假期和既有工作班次各自按日历生效', () => {
    let s = travel(monday(),'faculty-computer-science-studio');
    s.clock = {day:gameDayFromISO('2025-09-11'),hour:8,minute:30};
    s = interact(s,'uni-attend');
    expect(s.academics!.coursework?.at(-1)?.kind).toBe('practical');
    for (const date of ['2025-09-15','2025-09-20','2026-01-05']) {
      const closed = {...s,clock:{day:gameDayFromISO(date),hour:8,minute:30}};
      expect(() => interact(closed,'uni-attend')).toThrow();
    }
    s = interact(travel(s,'faculty-computer-science-desk'),'uni-homework');
    s = travel(s,'faculty-computer-science');
    for (const date of ['2025-09-22','2025-09-29','2025-10-06']) {
      s.clock = {day:gameDayFromISO(date),hour:8,minute:30};
      s.player.energy=100;
      s=interact(s,'uni-attend');
    }
    s.clock={day:gameDayFromISO('2025-12-08'),hour:8,minute:30};
    expect(universityTerm(s.clock.day).exams).toBe(true);
    s.player.energy=100;
    s=interact(s,'uni-attend');
    expect(courseStanding(s.academics!,s.clock.day).credits).toBe(2);
    expect(parseState(s).academics?.coursework?.at(-1)?.kind).toBe('exam');
    s.clock={...s.clock,day:s.clock.day+7,hour:8,minute:30};
    expect(()=>interact(s,'uni-attend')).toThrow(/已经通过/);
    expect(residentPresence('poppin-tae',{...s.clock,hour:11})?.locationId).toBe('edogawa-music');
    expect(residentPresence('bang-anon',{day:gameDayFromISO('2025-09-09'),hour:17,minute:0})?.locationId).toBe('uni-clubs-seminar');
  });
});
