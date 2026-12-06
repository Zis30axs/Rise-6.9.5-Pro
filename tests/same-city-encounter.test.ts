import { describe, expect, it } from 'vitest';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { validateStoryActions } from '../src/runtime/story-actions';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';
import { residentCurrentLocationId, residentEncounterCityBlock, worldScenePeople } from '../src/runtime/world-presence';
import { getSceneArea, scenePersonAnchors } from '../src/runtime/scene-context';
import { cityOfLocation, isSameCity } from '../src/runtime/city';
import { getCampusInterior } from '../src/runtime/campus-interiors';

const RESIDENT = 'bang-nyamu';

function tokyoState() {
  const state = enableProtagonists(createInitialState());
  const anchor = scenePersonAnchors.find(row => row.locationId === 'convenience')!;
  const area = getSceneArea(anchor.x, anchor.z)!;
  state.locationId = 'convenience';
  state.scene = { x: anchor.x, z: anchor.z, yaw: 0, areaId: area.id, seed: 'same-city', encounterId: null };
  state.interior = null;
  return state;
}

/** No resident lives abroad, so the far side of the check is the protagonist travelling. */
function protagonistAbroad(locationId = 'paris-louvre') {
  const state = tokyoState();
  state.locationId = locationId;
  state.scene = null;
  return state;
}

describe('story encounters only reach residents in the same city', () => {
  it('groups places into cities', () => {
    expect(cityOfLocation('convenience').id).toBe('tokyo');
    expect(cityOfLocation('haneda-airport').id).toBe('tokyo');
    expect(cityOfLocation('takao-mountain').id).toBe('tokyo');
    expect(cityOfLocation('paris-louvre').name).toBe('巴黎');
    expect(cityOfLocation('cdg-airport').name).toBe('巴黎');
    expect(isSameCity('sfo-airport', 'apple-park')).toBe(true);
    expect(isSameCity('california-openai', 'california-los-angeles')).toBe(false);
    expect(isSameCity('paris-louvre', 'convenience')).toBe(false);
    const room = getCampusInterior('clinic')!;
    expect(isSameCity(room.id, room.parentLocationId)).toBe(true);
  });

  it('still lets a resident elsewhere in the same city be called over', () => {
    const state = tokyoState();
    expect(residentCurrentLocationId(state, RESIDENT)).not.toBe('convenience');
    expect(residentEncounterCityBlock(state, RESIDENT)).toBeNull();
    expect(validateStoryActions([{ type: 'talk', personId: RESIDENT }], state))
      .toEqual([{ type: 'talk', personId: RESIDENT }]);
    const met = reduceState(state, { type: 'encounter', personId: RESIDENT });
    expect(met.scene?.encounterId).toBe(RESIDENT);
    expect(parseState(JSON.parse(JSON.stringify(met))).scene?.encounterId).toBe(RESIDENT);
  });

  it('rejects calling over a resident who is in another city', () => {
    const state = protagonistAbroad();
    expect(residentEncounterCityBlock(state, RESIDENT)).toMatch(/东京.*巴黎/);
    expect(() => validateStoryActions([{ type: 'talk', personId: RESIDENT }], state)).toThrow(/东京.*不在同一城市/);
    expect(() => validateStoryActions([
      { type: 'talk', personId: RESIDENT },
      { type: 'exchange_contact', npcId: RESIDENT, consentQuote: '可以，加我吧。' },
    ], state)).toThrow(/东京/);
    expect(worldScenePeople(state).some(person => person.id === RESIDENT)).toBe(false);
  });

  it('treats the Bay Area as one city and other California stops as their own', () => {
    expect(residentEncounterCityBlock(protagonistAbroad('apple-park'), RESIDENT)).toMatch(/旧金山湾区/);
    expect(residentEncounterCityBlock(protagonistAbroad('california-los-angeles'), RESIDENT)).toMatch(/洛杉矶/);
  });
});
