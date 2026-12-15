import { describe, expect, it } from 'vitest';
import { movement, storyWithTravel } from '../src/frontend/travel-art/receipts';
import { indoorFrame, indoorWalk } from '../src/frontend/travel-art/indoor';
import { renderIndoorWalker } from '../src/frontend/travel-art/scene';
import { travelSprite } from '../src/frontend/travel-art/cast';
import { SOYO_BEDROOM, SOYO_FOYER, SOYO_HOME, homeFloorRoute } from '../src/runtime/home-floor-plan';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';

const go = (locationId: string) => ({ type: 'novel_travel', locationId } as const);
function foyer() {
  const street = reduceState(enableProtagonists(createInitialState()), go(SOYO_HOME));
  return reduceState(street, { type: 'enter_interior', roomId: SOYO_HOME });
}

describe('室内步行', () => {
  it('按真实门洞、楼梯换层，动画不进入存档或额外扣时', () => {
    const before = foyer(), action = go(SOYO_BEDROOM);
    const after = reduceState(before, action);
    const { journey } = movement(before, after, action);
    expect(journey?.scene).toBeUndefined();
    const walk = journey!.indoor!;
    expect(walk.rooms).toEqual(homeFloorRoute(SOYO_FOYER, SOYO_BEDROOM, 'soyo'));
    expect(walk.sheets.map(s => s.level)).toEqual(['1F', '2F']);
    expect(walk.sheets[0].points).toContainEqual(expect.objectContaining({ x: 178, y: 221 }));
    expect(walk.sheets[1].points).toContainEqual(expect.objectContaining({ x: 165, y: 186.5 }));
    const cut = (walk.sheets[0].end + walk.sheets[1].start) / (2 * walk.length);
    expect(indoorFrame(walk, cut).opacity).toBeCloseTo(0);
    expect(indoorFrame(walk, 1)).toMatchObject({ arrived: true, sheet: { level: '2F' } });
    expect(after.clock).toEqual(before.clock);
    expect(after.player).toEqual(before.player);
    expect(parseState(after).interior).toEqual(after.interior);
    expect(JSON.stringify(after)).not.toContain('durationMs');
  });

  it('不跨越私室和未入住的客房，跨建筑走原来的街景', () => {
    expect(indoorWalk(SOYO_HOME, SOYO_BEDROOM, 'emma')).toBeUndefined();
    expect(indoorWalk(SOYO_HOME, SOYO_HOME, 'soyo')).toBeUndefined();
    expect(indoorWalk('unknown', SOYO_BEDROOM, 'soyo')).toBeUndefined();
    expect(indoorWalk('hotel-beijing-lobby', 'hotel-beijing-bath', 'soyo')).toBeUndefined();
    expect(indoorWalk('hotel-beijing-lobby', 'hotel-beijing-bath', 'soyo', 'hotel-beijing')?.rooms)
      .toEqual(['hotel-beijing-lobby', 'hotel-beijing-room', 'hotel-beijing-bath']);
    const state = foyer(), outside = go('commercial');
    const { journey } = movement(state, reduceState(state, outside), outside);
    expect(journey?.scene?.to.id).toBe('commercial');
    expect(journey?.indoor).toBeUndefined();
  });

  it('校园同层、跨层仍按原规则分别花费一、两分钟', () => {
    const start = reduceState(enableProtagonists(createInitialState()), go('faculty-music'));
    for (const [target, cost] of [['faculty-music-desk', 1], ['faculty-music-studio', 2]] as const) {
      const action = go(target), end = reduceState(start, action);
      expect(gameMinute(end) - gameMinute(start)).toBe(cost);
      expect(movement(start, end, action).journey?.indoor?.sheets).toHaveLength(cost);
    }
  });

  it('分段回放换房，四种步态独立于街道和沿途居民，Persona 保留本人的身份', () => {
    const state = foyer(), text = '走到客厅，又上楼回了卧室。';
    const { trips } = storyWithTravel(state, text, { text, phoneMessages: [], worldActions: [
      { type: 'travel', locationId: SOYO_HOME }, { type: 'travel', locationId: SOYO_BEDROOM },
    ] }, { userId: 'walk-user', assistantId: 'walk-story' });
    expect(trips.receipts.map(r => r.journey.indoor?.rooms.at(-1))).toEqual([SOYO_HOME, SOYO_BEDROOM]);
    for (const actor of ['soyo', 'sakiko', 'emma', 'renako'] as const) {
      const svg = renderIndoorWalker(travelSprite(actor)!, actor);
      expect(svg).toContain('data-rig="' + actor + '-walk"');
      expect(svg).toContain('data-pose="front"');
      expect(svg).not.toContain('data-passerby');
    }
    expect(indoorWalk('majo-studio', 'majo-studio-kit', 'custom')?.actor).toBe('custom');
  });
});
