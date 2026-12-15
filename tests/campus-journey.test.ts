import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { movement } from '../src/frontend/travel-art/receipts';
import { campusPath, campusPlace, thresholdWalk } from '../src/frontend/travel-art/campus';
import { schoolArt, travelSprite } from '../src/frontend/travel-art/cast';
import { renderScenery } from '../src/frontend/travel-art/scene.js';
import { corridorFrame, corridorLayout } from '../src/frontend/travel-art/corridor';
import { playTravel } from '../src/frontend/travel-art/shots';
import { gameDayFromISO } from '../src/runtime/game-calendar';
import { highSchools, highSchoolBuildings, schoolCorridors } from '../src/runtime/high-schools';
import { universityBuildings, roomIds } from '../src/runtime/university-campus';
import { homeRoom, SOYO_HOME, SOYO_FOYER, SOYO_BEDROOM } from '../src/runtime/home-floor-plan';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';
import type { TravelAction } from '../src/frontend/travel-art/route';

type World = ReturnType<typeof createInitialState>;
function initial() {
  const base = createInitialState();
  base.clock = { day: gameDayFromISO('2025-09-08'), hour: 12, minute: 12 };
  return reduceState(enableProtagonists(base), { type:'choose_academics', majorId:'music' });
}
const go = (locationId:string) => ({ type:'novel_travel', locationId, mode:'walk' } as const);
function step(before:World, action:TravelAction) {
  const after = reduceState(before, action);
  return { before, after, journey:movement(before, after, action).journey };
}
describe('校园 · 室内、楼门与室外步道', () => {
  it('所有学部、公共设施、三校各栋和走廊使用实际可逆的门洞与楼层', () => {
    const base=initial();
    const rooms=[...universityBuildings.flatMap(roomIds),...highSchoolBuildings.flatMap(b=>b.rooms.map(r=>r.id)),...schoolCorridors.keys()];
    for(const id of rooms) {
      const room=homeRoom(id)!;
      const point=campusPlace(id)!;
      expect(point.address,id).toBe(room.plan.address);
      const entry=thresholdWalk(id,'soyo',base,'entry');
      const exit=thresholdWalk(id,'soyo',base,'exit');
      if (point.kind==='garden'||point.kind==='field') {
        expect(entry,id).toBeUndefined(); expect(exit,id).toBeUndefined();
      } else {
        expect(entry?.rooms.at(-1),id).toBe(id);
        expect(exit?.rooms,id).toEqual(entry!.rooms.slice().reverse());
        expect(exit!.sheets[0].level,id).toBe(room.floor.id);
        expect(exit!.sheets.at(-1)!.level,id).toBe('1F');
        expect(exit!.corridor?.to ?? (id==='dorm-room'?'门口':''),id).toBe('门口');
        expect(exit!.length,id).toBeCloseTo(entry!.length);
      }
    }
  });
  for (const s of highSchools) it(s.name+'：校外、进门、跨层、回到门口，制服仅作背景',()=>{
    const base=initial();
    const gate=step(base,go(s.anchor)).after;
    const court=s.id+'-court';
    expect(campusPath(s.bus,s.anchor,base.clock)).toBeUndefined();
    expect(campusPath('gate',s.anchor,base.clock)).toBeUndefined();
    const toRoom=step(gate,go(court));
    const shot=toRoom.journey!.scene!;
    expect(shot.campus?.from.kind).toBe('gate');
    expect(shot.entry?.edge).toBe('entry');
    expect(shot.exit).toBeUndefined();
    const uniforms=schoolArt(s.id,shot.campus!.students,shot.campus!.minutes);
    expect(uniforms).toHaveLength(3);
    for (const p of uniforms) for (const pose of ['front','side'] as const) {
      const data = readFileSync('assets/travel-pico/residents/'+p.id+'-'+pose+'.webp');
      expect(p[pose]).toBe('data:image/webp;base64,'+data.toString('base64'));
    }
    const markup=renderScenery({...shot,mood:'sun'},travelSprite('soyo')!,'test',18.6,'atlas',{},uniforms);
    expect(markup).toContain('data-campus-yard="'+s.id+'"');
    expect(markup).toContain('data-student="'+s.id+'-student-');
    expect(markup).not.toContain('data-resident');
    expect(markup).not.toContain('pedestrian-atlas');
    const svg=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">'+markup+'</svg>','image/svg+xml');
    expect(svg.querySelector('parsererror')?.textContent).toBeUndefined();
    for(const use of svg.querySelectorAll('use')) expect(svg.getElementById(use.getAttribute('xlink:href')!.slice(1))).toBeTruthy();
    const upstairs=step(toRoom.after,go(s.id+'-council'));
    const path=upstairs.journey!.indoor!;
    expect(upstairs.journey!.scene).toBeUndefined();
    expect(path.actor).toBe('soyo');
    expect(path.corridor?.school).toBe(s.id);
    expect(path.sheets.map(sheet=>sheet.level)).toEqual(['1F','2F']);
    expect(gameMinute(upstairs.after)-gameMinute(upstairs.before)).toBe(2);
    const layout=corridorLayout(path);
    expect(corridorFrame(path,layout,1).y).toBe(-176);
    const toGate=step(upstairs.after,go(s.anchor));
    expect(toGate.journey?.indoor?.edge).toBe('exit');
    expect(toGate.journey?.scene).toBeUndefined();
    expect(toGate.after.interior).toBeFalsy();
    expect(toGate.after.locationId).toBe(s.anchor);
    expect(campusPath(s.anchor,court,{...base.clock,hour:20})?.students).toBeUndefined();
    expect(campusPath(s.anchor,court,{...base.clock,day:gameDayFromISO('2025-09-07')})?.students).toBeUndefined();
  });
  it('大学门前不进楼；直接进、出门和同层均不借道街景',()=>{
    const at=step(initial(),go('faculty-music-court'));
    expect(at.journey?.scene?.campus?.to.kind).toBe('building');
    expect(at.journey?.scene?.entry).toBeUndefined();
    const into=step(at.after,{type:'enter_interior',roomId:'faculty-music'});
    expect(into.journey?.indoor?.edge).toBe('entry');
    expect(into.journey?.scene).toBeUndefined();
    const desk=step(into.after,go('faculty-music-desk'));
    expect(desk.journey?.indoor?.sheets).toHaveLength(1);
    expect(gameMinute(desk.after)-gameMinute(into.after)).toBe(1);
    const out=step(desk.after,{type:'leave_interior'});
    expect(out.journey?.indoor?.edge).toBe('exit');
    expect(out.journey?.scene).toBeUndefined();
    expect(gameMinute(out.after)).toBe(gameMinute(desk.after));
    const past=step(desk.after,go('commercial'));
    expect(past.journey?.scene?.exit?.edge).toBe('exit');
    expect(past.journey?.scene?.campus).toBeUndefined();
  });
  it('跨楼共用一次播放时钟：先出门，穿过校园，最后进楼；跳过和减少动态效果都只结算一次',()=>{
    const start=step(initial(),go('faculty-music')).after;
    const scene=step(start,go('faculty-law')).journey!.scene!;
    expect(scene.campus?.from.school).toBe('university');
    expect(scene.campus?.students).toBeUndefined();
    expect(scene.exit?.edge).toBe('exit');
    expect(scene.entry?.edge).toBe('entry');
    for(const reduced of [true,false]) for(const skip of [true,false]) {
      let draw: FrameRequestCallback|undefined, count=0;
      const host={matchMedia:()=>({matches:reduced}),document:{hidden:false,addEventListener(){},removeEventListener(){}},
        requestAnimationFrame(f: FrameRequestCallback){draw=f;return 1},cancelAnimationFrame(){draw=undefined}} as unknown as Window;
      const stages=new Set<string>();
      playTravel(host,scene.mode,{read:()=>({speed:4,skip}),paint(p,leg){
        if(reduced&&leg)expect(p).toBe(1);
        stages.add(leg?.edge??'quad');
      },finish(){count++}},scene);
      for(let n=0;draw&&n<500;n++) draw(n*50);
      expect([...stages]).toEqual(skip?['exit']:['exit','quad','entry']);
      expect(count).toBe(1);
    }
  });
  it('操场、园艺庭院不穿模成教室，住宅室内走到门口停在图纸的真实外门',()=>{
    const school=step(initial(),go('tsukinomori-music')).after;
    const garden=step(school,go('tsukinomori-garden'));
    expect(garden.journey!.scene?.campus?.to.kind).toBe('garden');
    expect(garden.journey!.scene?.exit?.edge).toBe('exit');
    expect(garden.journey!.scene?.entry).toBeUndefined();
    const street=step(initial(),go(SOYO_HOME)).after;
    const house=step(street,{type:'enter_interior',roomId:SOYO_HOME});
    expect(house.journey?.indoor?.rooms).toEqual([SOYO_FOYER]);
    const bedroom=step(house.after,go(SOYO_BEDROOM)).after;
    const atDoor=step(bedroom,go(homeRoom(SOYO_BEDROOM)!.plan.address));
    const exit=step(bedroom,{type:'leave_interior'});
    expect(exit.journey?.indoor?.sheets.at(-1)?.points.at(-1)).toMatchObject({x:187,y:287});
    expect(exit.journey?.scene).toBeUndefined();
    expect(atDoor.journey?.scene).toBeUndefined();
  });
});
