import { createApp, nextTick } from 'vue';
import { describe, expect, it } from 'vitest';
import FlatMap from '../src/frontend/flat-map/FlatMap.vue';
import { positionOfMapPresence } from '../src/frontend/flat-map/presence';
import { tokyoAtlas, tokyoDrawingPath, tokyoGeometry, tokyoServiceStops } from '../src/frontend/flat-map/tokyo-atlas';
import { sceneLandmarks } from '../src/frontend/scene-layout';
import type { WorldState } from '../src/frontend/types';
import { campusInteriors, getCampusInterior } from '../src/runtime/campus-interiors';
import { homeRooms } from '../src/runtime/home-floor-plan';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { createInitialState, getNovelTravelQuote, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists, personState } from '../src/runtime/protagonist-world';
import { hereResidentialDoor, isAtResidentialDoor, streetOrigin } from '../src/runtime/residential-doors';
import { getSceneArea, sceneLocationId } from '../src/runtime/scene-context';
import { worldMapRadarPeople } from '../src/runtime/world-presence';

const emma = 'emma-yuki-home';
const homes = campusInteriors.filter(room => room.privateHome);
const pin = (id: string) => tokyoAtlas().pins.find(place => place.id === id)!;
const point = (id: string) => [pin(id).x, pin(id).y];
const initial = () => enableProtagonists(createInitialState());
const travel = (s: WorldState, locationId: string) => reduceState(s, { type: 'novel_travel', locationId });
const reload = (s: WorldState) => parseState(JSON.parse(JSON.stringify(s)));
const renako = (s: WorldState) => worldMapRadarPeople(s).find(row => row.person.protagonistId === 'renako')!;
const arrival = () => reload(travel(reduceState(initial(), { type: 'switch_protagonist', target: 'renako' }), emma));

describe('住宅门牌与人物定位', () => {
  it('keeps the actor’s exterior pose, not the viewer’s home or a district centroid, across a save and switch', async () => {
    const door = arrival();
    expect(door).toMatchObject({ locationId: 'home', interior: null, scene: { x: -190, z: 130 } });
    expect(streetOrigin(door)).toBe(emma);
    const s = reduceState(door, { type: 'switch_protagonist', target: 'soyo' });
    expect(renako(s)).toMatchObject({ locationId: emma, placeId: 'home', atDoor: true, atCurrentPlace: false });
    expect(positionOfMapPresence(personState(s, 'renako'))?.pin).toEqual(pin(emma));
    const route = tokyoDrawingPath(streetOrigin(s), emma);
    expect(route.at(-1)).toEqual(point(emma));

    const root = document.createElement('div');
    const app = createApp(FlatMap, { model: { state: s, busy: false, notice: '' }, actions: {}, tokyoOnly: true });
    app.mount(root);
    try {
      await nextTick();
      [...root.querySelectorAll('button')].find(el => el.textContent === '找人物')!.click();
      await nextTick();
      const input = root.querySelector<HTMLInputElement>('[aria-label="搜索人物姓名"]')!;
      input.value = '玲奈子';
      input.dispatchEvent(new Event('input'));
      await nextTick();
      const result = root.querySelector<HTMLButtonElement>('.map-person-results li button')!;
      expect(result.textContent).toContain('艾玛与月代雪的家 · 门口');
      result.click();
      await nextTick();
      expect(root.querySelector('.fm-mark.is-chosen')?.getAttribute('data-pin')).toBe(emma);
      expect(root.querySelector('.fm-detail h3')?.textContent).toBe(pin(emma).name);
      expect(root.querySelector('[data-here-people]')?.textContent).toContain('玲奈子门口');
    } finally { app.unmount(); }
  });

  it('distinguishes sharing a district, sharing a threshold and being inside', () => {
    const outside = reduceState(initial(), { type: 'switch_protagonist', target: 'emma' });
    expect(streetOrigin(outside)).toBe(emma);
    expect(renako(outside)).toMatchObject({ locationId: 'home', atDoor: false, atCurrentPlace: false });
    const door = arrival();
    const together = reduceState(door, { type: 'switch_protagonist', target: 'emma' });
    expect(renako(together)).toMatchObject({ locationId: emma, atDoor: true, atCurrentPlace: true });
    const inside = reduceState(door, { type: 'enter_interior', roomId: emma });
    const foyer = reload(travel(inside, emma + '-entry'));
    expect(foyer.interior?.roomId).toBe(emma + '-entry');
    const other = reduceState(foyer, { type: 'switch_protagonist', target: 'emma' });
    expect(renako(other)).toMatchObject({ locationId: emma, placeId: 'home', atDoor: false, atCurrentPlace: false });
    expect(positionOfMapPresence(foyer)?.pin).toEqual(pin(emma));
  });

  it.each([[emma, 'sena-family-home'], ['nikaido-house', 'ouzuka-residence'], ['koyanagi-home', 'residential-margo']])(
    'never reports both overlapping doors as current: %s and %s', (a, b) => {
      const door = travel(initial(), a);
      expect(getNovelTravelQuote(door, a).alreadyThere).toBe(true);
      expect(getNovelTravelQuote(door, b).alreadyThere).toBe(false);
      const links = getAdjacentLocations(door).map(r => r.id);
      expect(links).not.toContain(b);
      expect(getNovelTravelQuote(door, b).minutes).toBeGreaterThan(0);
      expect(() => reduceState(door, { type: 'enter_interior', roomId: b })).toThrow(/门口/);
      expect(links).not.toContain(a);
      expect(hereResidentialDoor(reload(travel(door, b)))?.id).toBe(b);
    });

  it('uses one exact, routable address per residence and projects every floor back onto it', () => {
    const local = tokyoGeometry().districts.filter(([, , , active]) => active);
    expect(new Set(homes.map(h => point(h.id).join(','))).size).toBe(homes.length);
    for (const room of homes) {
      const { id, parentLocationId: district, entrance } = room;
      const areaId = getSceneArea(entrance.x, entrance.z)!.id;
      expect(sceneLocationId(areaId), id).toBe(district);
      const pose = { locationId: district, interior: null, scene: { ...entrance, areaId, seed: 'saved', encounterId: null } };
      expect(homes.filter(h => isAtResidentialDoor(pose, h)).map(h => h.id), id).toEqual([id]);
      expect(positionOfMapPresence(pose)?.pin, id).toEqual(pin(id));
      const route = tokyoDrawingPath(district, id);
      expect(route[0], id).toEqual(point(district));
      expect(route.at(-1), id).toEqual(point(id));
      if (district === 'home') {
        const { x, y } = pin(id);
        const distance = ([u, v]: number[]) => Math.hypot(x - u, y - v);
        expect([...local].sort((a, b) => distance([a[0],a[1]]) - distance([b[0],b[1]]))[0][2], id).toBe('杂司谷');
      }
      const publicPoint = sceneLandmarks.find(l => sceneLocationId(l.id) === district)!;
      expect(hereResidentialDoor({ ...pose, scene: { ...pose.scene, x: publicPoint.x, z: publicPoint.z } }), id).toBeUndefined();
    }
    for (const [roomId, { plan }] of homeRooms) {
      if (!getCampusInterior(plan.address)?.privateHome) continue;
      const room = getCampusInterior(roomId)!;
      expect(room.parentLocationId, roomId).toBe(getCampusInterior(plan.address)!.parentLocationId);
      const interior = { roomId, ...room.spawn, activityId: null, lastStudy: null, lastRest: null };
      expect(positionOfMapPresence({ locationId: roomId, scene: null, interior })?.pin, roomId).toEqual(pin(plan.address));
    }
    for (const stop of tokyoServiceStops().filter(stop => ['mejiro','zoshigaya','grocery'].includes(stop.id))) {
      expect(stop.point, stop.id).toEqual(point(stop.at!));
    }
  });
});
