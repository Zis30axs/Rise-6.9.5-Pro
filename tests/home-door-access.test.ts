import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { protagonistHomeRooms } from '../src/runtime/natural-interactions';
import { hereResidentialDoor } from '../src/runtime/residential-doors';
import { SOYO_FOYER, SOYO_HOME } from '../src/runtime/home-floor-plan';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';
import type { ProtagonistId } from '../src/runtime/dual-protagonists';

describe('private residential access', () => {
  it.each(Object.entries(protagonistHomeRooms) as [ProtagonistId,string][])('%s stops outside; only its separate door action enters', (owner,roomId) => {
    const initial = enableProtagonists(createInitialState());
    const switched = owner === 'custom'
      ? reduceState(initial,{type:'add_custom_protagonist',profile:{name:'林岬',description:'喜欢拍街景。'}})
      : reduceState(initial, {type:'switch_protagonist',target:owner});
    const start = reduceState(switched, {type:'novel_travel',locationId:'gate'});
    expect(()=>reduceState(start,{type:'enter_interior',roomId})).toThrow('门口');
    const door = parseState(JSON.parse(JSON.stringify(reduceState(start,{type:'novel_travel',locationId:roomId}))));
    expect(door.interior).toBeNull();
    expect(hereResidentialDoor(door)?.id).toBe(roomId);
    expect(gameMinute(reduceState(door,{type:'novel_travel',locationId:roomId}))).toBe(gameMinute(door));
    const inside=reduceState(door,{type:'enter_interior',roomId});
    expect(inside.interior?.roomId).toBe(roomId === SOYO_HOME ? SOYO_FOYER : roomId);
    const again=reduceState(inside,{type:'leave_interior'});
    expect(hereResidentialDoor(again)?.id).toBe(roomId);
  });
  it('a visit stops outside until you explicitly enter through the matching door', () => {
    const roomId=protagonistHomeRooms.sakiko;
    const door=reduceState(enableProtagonists(createInitialState()),{type:'novel_travel',locationId:roomId,mode:'walk'});
    expect(hereResidentialDoor(door)?.id).toBe(roomId);
    expect(()=>reduceState(door,{type:'enter_interior',roomId:protagonistHomeRooms.soyo})).toThrow('门口');
    expect(door.interior).toBeNull();
    const inside=reduceState(door,{type:'enter_interior',roomId});
    expect(inside.interior?.roomId).toBe(roomId);
    expect(hereResidentialDoor(reduceState(inside,{type:'leave_interior'}))?.id).toBe(roomId);
  });
  it('does not enter a neighbor sharing the five metre threshold radius', () => {
    const door=reduceState(enableProtagonists(createInitialState()),{type:'novel_travel',locationId:'emma-yuki-home'});
    expect(hereResidentialDoor(door)?.id).toBe('emma-yuki-home');
    expect(()=>reduceState(door,{type:'enter_interior',roomId:'sena-family-home'})).toThrow('门口');
  });
  it('keeps the door in compact story and in the expanded place panel', () => {
    const app=readFileSync('src/frontend/App.vue','utf8');
    const catalog=readFileSync('src/frontend/PlaceActions.vue','utf8');
    const details=readFileSync('src/frontend/LocationServices.vue','utf8');
    for (const source of [app,catalog,details]) {
      expect(source).toContain(':data-home-door="homeDoor.id"');
      expect(source).toContain("'开门回家' : '进门'");
    }
  });
});
