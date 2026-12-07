import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { protagonistHomeRooms } from '../src/runtime/natural-interactions';
import { hereResidentialDoor } from '../src/runtime/residential-doors';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';
import type { ProtagonistId } from '../src/runtime/dual-protagonists';

describe('private residential access', () => {
  it.each(Object.entries(protagonistHomeRooms) as [ProtagonistId,string][])('%s stops outside; only its separate door action enters', (owner,roomId) => {
    const start = reduceState(enableProtagonists(createInitialState()), {type:'switch_protagonist',target:owner});
    expect(()=>reduceState(start,{type:'enter_interior',roomId})).toThrow('门口');
    const door = parseState(JSON.parse(JSON.stringify(reduceState(start,{type:'novel_travel',locationId:roomId}))));
    expect(door.interior).toBeNull();
    expect(hereResidentialDoor(door)?.id).toBe(roomId);
    expect(gameMinute(reduceState(door,{type:'novel_travel',locationId:roomId}))).toBe(gameMinute(door));
    expect(()=>reduceState(door,{type:'knock_home',roomId})).toThrow('你家');
    const inside=reduceState(door,{type:'enter_interior',roomId});
    expect(inside.interior?.roomId).toBe(roomId);
    const again=reduceState(inside,{type:'leave_interior'});
    expect(hereResidentialDoor(again)?.id).toBe(roomId);
  });
  it('walking to someone else’s home cannot admit you or authorize a different nearby door', () => {
    const roomId=protagonistHomeRooms.sakiko;
    const door=reduceState(enableProtagonists(createInitialState()),{type:'novel_travel',locationId:roomId,mode:'walk'});
    expect(hereResidentialDoor(door)?.id).toBe(roomId);
    expect(()=>reduceState(door,{type:'enter_interior',roomId:protagonistHomeRooms.soyo})).toThrow('门口');
    expect(()=>reduceState(door,{type:'enter_interior',roomId})).toThrow('敲门');
    const after=reduceState(door,{type:'knock_home',roomId});
    expect(after.interior).toBeNull();
    expect(after.scene).toEqual(door.scene);
    expect(after.journal.at(-1)?.text).toContain('丰川家门口敲了门');
  });
  it('keeps the door in compact story and in the expanded place panel', () => {
    const app=readFileSync('src/frontend/App.vue','utf8');
    const catalog=readFileSync('src/frontend/PlaceActions.vue','utf8');
    for (const source of [app,catalog]) {
      expect(source).toContain(':data-home-door="homeDoor.id"');
      expect(source).toContain("'开门回家' : '敲门'");
    }
  });
});
