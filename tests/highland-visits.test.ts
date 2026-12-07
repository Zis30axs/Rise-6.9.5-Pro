import { describe, expect, it } from 'vitest';
import { Box3 } from 'three';
import { createHighlandModel } from '../src/frontend/highland-geometry';
import { districtMapPlaces } from '../src/frontend/map-districts';
import { createInitialState, getNovelTravelQuote, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists, personState } from '../src/runtime/protagonist-world';
import { affinityPersonaPrompt } from '../src/runtime/affinity-personas';
import { worldSceneContext } from '../src/runtime/world-presence';

const home = 'residential-mutsumi';
const prompt = (state: ReturnType<typeof createInitialState>) => affinityPersonaPrompt(state, worldSceneContext(state), '聊聊吧。');

describe('高原住宅区与启航商贸探班', () => {
  it('places the villa and its cucumber trellises on the district model', () => {
    const model = createHighlandModel();
    const house = model.getObjectByName('Wakaba-house-and-balcony')!;
    const vines = model.getObjectByName('Cucumber-planters-and-trellises')!;
    const bounds = new Box3().setFromObject(model);
    expect(bounds.containsBox(new Box3().setFromObject(house))).toBe(true);
    expect(new Box3().setFromObject(vines).min.y).toBeGreaterThan(6);
    expect(districtMapPlaces('highland').map(place => place.id)).toEqual(['highland', home]);
  });

  it('takes visitors to the Wakaba front door without admitting them', () => {
    const district = reduceState(enableProtagonists(createInitialState()), { type: 'novel_travel', locationId: 'highland' });
    expect(district.locationId).toBe('highland');
    expect(getNovelTravelQuote(district, home).blockedReason).toBeNull();
    const door = parseState(reduceState(district, { type: 'novel_travel', locationId: home }));
    expect(door.locationId).toBe('highland');
    expect(door.interior).toBeNull();
    expect(()=>reduceState(door,{type:'enter_interior',roomId:home})).toThrow('敲门');
    expect(reduceState(door,{type:'knock_home',roomId:home}).journal.at(-1)?.text).toContain('若叶家门口');
    expect(prompt(door)).not.toContain('到高原住宅区的若叶家做客，陪睦');
  });

  it('uses Sakiko’s own recent paid work when another protagonist visits her', () => {
    let s = enableProtagonists(createInitialState());
    s.contacts.find(person => person.id === 'protagonist-sakiko')!.affinity = 65;
    s = reduceState(s, { type: 'novel_travel', locationId: 'mlm-office' });
    s = reduceState(s, { type: 'switch_protagonist', target: 'sakiko' });
    s = reduceState(s, { type: 'novel_travel', locationId: 'mlm-office' });
    const asSoyo = (state: typeof s) => reduceState(state, { type: 'switch_protagonist', target: 'soyo' });
    s = reduceState(s, { type: 'novel_approach', interactionId: 'mlm-observe-board' });
    s = reduceState(s, { type: 'interior_interact', interactionId: 'mlm-observe-board' });
    expect(prompt(asSoyo(s))).not.toContain('在新宿启航商贸探班');
    s = reduceState(s, { type: 'novel_approach', interactionId: 'mlm-phone-sales' });
    s = reduceState(s, { type: 'interior_interact', interactionId: 'mlm-phone-sales' });
    s = parseState(asSoyo(s));
    expect(personState(s, 'sakiko').interior?.roomId).toBe('mlm-office');
    expect(prompt(s)).toContain('在新宿启航商贸探班');
    expect(prompt(reduceState(s, { type: 'wait', minutes: 61 }))).not.toContain('在新宿启航商贸探班');
  });
});
