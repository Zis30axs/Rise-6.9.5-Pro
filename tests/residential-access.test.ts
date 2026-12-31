import { createApp, h, nextTick, shallowRef } from 'vue';
import { describe, expect, it } from 'vitest';
import HomeFloorPlan from '../src/frontend/HomeFloorPlan.vue';
import PlaceActions from '../src/frontend/PlaceActions.vue';
import { positionOfMapPresence } from '../src/frontend/flat-map/presence';
import { tokyoAtlasPin, tokyoDrawingPath } from '../src/frontend/flat-map/tokyo-atlas';
import { illustratedJourney } from '../src/frontend/travel-art/route';
import { indoorWalk } from '../src/frontend/travel-art/indoor';
import { thresholdWalk } from '../src/frontend/travel-art/campus';
import type { ShellModel, WorldState } from '../src/frontend/types';
import { bedSleepAccess } from '../src/runtime/bed-sleep';
import { campusInteriors, getCampusInterior, INTERIOR_ENTRANCE_RANGE } from '../src/runtime/campus-interiors';
import type { ProtagonistId } from '../src/runtime/dual-protagonists';
import { gameMinute } from '../src/runtime/game-calendar';
import { homeFloorNeighbors, homeFloorRoute, homeRoom, homeRooms, sameHome, SOYO_FOYER, SOYO_HOME } from '../src/runtime/home-floor-plan';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { createNewGameState, getNovelTravelQuote, getNovelWalkQuote, getNovelTramQuote, parseState, reduceState } from '../src/runtime/model';
import { npcAt } from '../src/runtime/other-side';
import { personState, protagonistNearby } from '../src/runtime/protagonist-world';
import { hereResidentialDoor, residentialDoor, residentialDoorsInReach, streetOrigin } from '../src/runtime/residential-doors';
import { createAgenda, socialMinute } from '../src/runtime/social-agenda';
import type { SocialInvitation } from '../src/runtime/natural-interactions';
import { hostedHomeVisit, isInteriorInteractionAvailable } from '../src/runtime/world-presence';

const homes = campusInteriors.filter(room => room.privateHome);
const fresh = () => reduceState(createNewGameState(), { type: 'choose_academics', majorId: 'music' });
const reload = (s: WorldState) => parseState(JSON.parse(JSON.stringify(s)));
const go = (s: WorldState, locationId: string, mode?: 'walk' | 'tram') =>
  reduceState(s, { type: 'novel_travel', locationId, ...(mode ? { mode } : {}) });
const enter = (s: WorldState, roomId: string) => reduceState(s, { type: 'enter_interior', roomId });
const inside = (s: WorldState, address: string) => enter(go(s, address), address);
const switchTo = (s: WorldState, target: ProtagonistId) =>
  target === s.protagonists!.accounts.active ? s : reduceState(s, { type: 'switch_protagonist', target });
const waitUntil = (s: WorldState, hour: number, minute = 20) => {
  const end = hour * 60 + minute;
  while (gameMinute(s) < end) s = reduceState(s, { type: 'wait', minutes: Math.min(120, end - gameMinute(s)) });
  return s;
};
const privateRooms = [...homeRooms.values()].filter(row => row.room.private);
const playable = [
  ['soyo', 'soyo-house-bedroom'], ['sakiko', 'toyokawa-house-bed1'], ['sakiko', 'kiyoaki-house-bed2'],
  ['emma', 'emma-yuki-home-bed1'], ['renako', 'amaori-family-home-renako'],
] as const;
// Do not count background-only relatives or office reception as a standing invitation.
// Each other occupied bedroom, including 清告's, follows the actual resident schedule.
const protectedOccupants = new Set(['shiina-maki',
  'toyokawa-sadaharu', 'watanare-hitoe']);
const protectedRooms = privateRooms.filter(({room}) => !room.owner || protectedOccupants.has(room.owner));
const scheduled = privateRooms.filter(row => !protectedRooms.includes(row) &&
  !playable.some(([, id]) => id === row.room.id) && row.room.owner !== 'toyokawa-mizuho');

describe('全住宅 · 新开局逐址核对', () => {
  it('47 处独立门牌：地图落点、可用交通、实际耗时、进门按钮与结算一致', async () => {
    expect(homes).toHaveLength(47);
    const start = fresh();
    const current = shallowRef(start);
    const root = document.createElement('div');
    const app = createApp({ render: () => h(PlaceActions, {
      model: { state: current.value, busy: false, notice: '' } as ShellModel,
    }) });
    app.mount(root);
    try {
      for (const { id, parentLocationId } of homes) {
        const pin = tokyoAtlasPin(id)!;
        const path = tokyoDrawingPath(streetOrigin(start), id);
        expect(path.at(-1), id).toEqual([pin.x, pin.y]);
        for (const mode of [undefined, 'walk', 'tram'] as const) {
          const quote = (mode === 'tram' ? getNovelTramQuote : mode === 'walk' ? getNovelWalkQuote : getNovelTravelQuote)(start, id);
          if (quote.blockedReason) {
            expect(mode, id).toBe('tram');
            expect(() => go(start, id, mode), id).toThrow(quote.blockedReason);
            continue;
          }
          const door = reload(go(start, id, mode));
          expect(door.interior, id).toBeNull();
          expect(door.locationId, id).toBe(parentLocationId);
          expect(gameMinute(door) - gameMinute(start), id).toBe(quote.minutes);
          expect(start.player.balance - door.player.balance, id).toBe(quote.fare);
          expect(hereResidentialDoor(door)?.id, id).toBe(id);
          expect(positionOfMapPresence(door)?.pin, id).toEqual(pin);
          expect(residentialDoorsInReach(door).map(room => room.id), id).toEqual([id]);
          expect(getAdjacentLocations(door).filter(link => residentialDoor(link.id)), id).toEqual([]);
          expect(getNovelTravelQuote(door, id), id).toMatchObject({ alreadyThere: true, minutes: 0 });
          if (mode) continue;
          current.value = door;
          await nextTick();
          expect([...root.querySelectorAll('[data-home-door]')].map(button => button.getAttribute('data-home-door')), id).toEqual([id]);
          const room = reload(enter(door, id));
          expect(room.interior?.roomId, id).toBe(id === SOYO_HOME ? SOYO_FOYER : id);
          expect(streetOrigin(room), id).toBe(id);
          expect(room.clock, id).toEqual(door.clock);
          expect(hereResidentialDoor(go(room, parentLocationId))?.id, id).toBe(id);
        }
      }
    } finally { app.unmount(); }
  }, 120000);

  it('旧坐标半径有交集的每对住宅也只有一个当前入口，不能从另一户直接开门或查手机', () => {
    const start = fresh();
    let overlapping = 0;
    for (const a of homes) for (const b of homes) {
      if (a.id >= b.id || a.parentLocationId !== b.parentLocationId ||
        Math.hypot(a.entrance.x - b.entrance.x, a.entrance.z - b.entrance.z) >= 2 * INTERIOR_ENTRANCE_RANGE) continue;
      overlapping++;
      const door = go(start, a.id);
      const midpoint = { ...door, scene: { ...door.scene!, x: (a.entrance.x + b.entrance.x) / 2, z: (a.entrance.z + b.entrance.z) / 2 } };
      // One exact midpoint is the public district anchor, which takes precedence.
      expect(residentialDoorsInReach(midpoint).length).toBeLessThanOrEqual(1);
      const overlap = { ...midpoint, scene: { ...midpoint.scene, x: midpoint.scene.x + .01, z: midpoint.scene.z + .01 } };
      const resolved = residentialDoorsInReach(overlap);
      expect(resolved, a.id).toHaveLength(1);
      const remote = resolved[0].id === a.id ? b.id : a.id;
      expect(() => enter(overlap, remote)).toThrow(/门口/);
      expect(getAdjacentLocations(overlap).filter(place => residentialDoor(place.id))).toEqual([]);
      const quote = getNovelTravelQuote(door, b.id);
      expect(quote.minutes, b.id).toBeGreaterThan(0);
      const other = go(door, b.id);
      expect(gameMinute(other) - gameMinute(door)).toBe(quote.minutes);
      expect(hereResidentialDoor(other)?.id).toBe(b.id);
      Object.assign(personState(door, 'renako'), { locationId: other.locationId, scene: other.scene, interior: null });
      expect(protagonistNearby(door, 'renako')).toBe(false);
    }
    expect(overlapping).toBeGreaterThanOrEqual(11);
  }, 60000);

  it('逐间检查平面图按钮、相邻门、报价、实际移动、地图定位和无条件退路，包括宿舍与受限旧档', async () => {
    const start = fresh();
    const addresses = new Set([...homeRooms.values()].map(place => place.plan.address));
    expect(addresses.size).toBe(48);
    expect(homeRooms.size).toBe(528);
    let checked = 0;
    for (const address of addresses) {
      const startRoom = residentialDoor(address) ? inside(start, address) : go(start, address);
      const plan = homeRoom(address)!.plan;
      const entry = plan.floors.flatMap(floor => floor.rooms).find(room => room.key === 'entry')!;
      const access = hostedHomeVisit(startRoom);
      const root = document.createElement('div');
      const app = createApp(HomeFloorPlan, { state: startRoom, roomId: startRoom.locationId, busy: false, protagonist: 'soyo' });
      app.mount(root);
      try {
        for (const [index, floor] of plan.floors.entries()) {
          root.querySelectorAll<HTMLButtonElement>('.floor-tabs button')[index].click();
          await nextTick();
          for (const room of floor.rooms) {
            if (!homeRooms.has(room.id)) continue;
            checked++;
            const id = room.id, source = startRoom.locationId;
            const button = root.querySelector<HTMLButtonElement>('[data-floor-room="' + id + '"]')!;
            const route = homeFloorRoute(source, id, 'soyo', undefined, access);
            expect(button?.disabled, id).toBe(id === source || !route);
            const q = getNovelTravelQuote(startRoom, id);
            expect(!!q.blockedReason, id).toBe(!route);
            expect(!!getNovelWalkQuote(startRoom, id).blockedReason, id).toBe(!route);
            if (!route) {
              expect(room.private, id).toBe(true);
              expect(() => go(startRoom, id), id).toThrow();
            } else if (id !== source) {
              expect(indoorWalk(source, id, 'soyo', undefined, undefined, access)?.rooms, id).toEqual(route);
              if (address !== 'dorm-room') expect(q, id).toMatchObject({ minutes: 0, fare: 0, energyCost: 0 });
            }
            // A save that was already in a now-closed room must still have a way out.
            const at = route ? (source === id ? startRoom : go(startRoom, id))
              : reduceState(startRoom, { type: 'debug_update', locationId: id });
            expect(at.interior?.roomId, id).toBe(id);
            expect(streetOrigin(at), id).toBe(address);
            if (residentialDoor(address)) expect(positionOfMapPresence(at)?.pin.id, id).toBe(address);
            const links = getAdjacentLocations(at).map(link => link.id);
            for (const neighbor of homeFloorNeighbors(id)) {
              expect(links.includes(neighbor), id + ' → ' + neighbor).toBe(!getNovelTravelQuote(at, neighbor).blockedReason);
            }
            const exit = homeFloorRoute(id, entry.id, 'custom');
            expect(exit, id).toBeTruthy();
            expect(thresholdWalk(id, 'soyo', at, 'exit')?.rooms, id).toEqual(exit);
            if (residentialDoor(address)) {
              const parent = residentialDoor(address)!.parentLocationId;
              const out = go(at, parent);
              expect(hereResidentialDoor(out)?.id, id).toBe(address);
              expect(out.clock, id).toEqual(at.clock);
              expect(out.player.balance, id).toBe(at.player.balance);
              expect(illustratedJourney('soyo', at, out, { type: 'novel_travel', locationId: parent })?.indoor?.edge, id).toBe('exit');
            }
          }
        }
      } finally { app.unmount(); }
    }
    expect(checked).toBe(homeRooms.size);
  }, 120000);
});

describe('全住宅 · 权限按实际房主分开判断', () => {
  it('39 间定期可接待房：按真实日程开放，夜间关闭，不允许借用床铺，已在里面仍能离开', () => {
    expect(scheduled).toHaveLength(39);
    expect(scheduled.some(({ room }) => room.id === 'kiyoaki-house-bed1')).toBe(true);
    const start = fresh();
    for (const { plan, room } of scheduled) {
      const initial = inside(start, plan.address);
      const id = room.id;
      let home = waitUntil(initial, room.owner === 'majo-koko' ? 19 : 22);
      if (!sameHome(npcAt(home, room.owner)?.locationId, id)) {
        // Late outings can last until 22:30. The guest cannot enter ahead of the host.
        expect(getNovelTravelQuote(home, id).blockedReason, id).toBeTruthy();
        home = waitUntil(home, 22, 40);
      }
      const host = npcAt(home, room.owner);
      expect(sameHome(host?.locationId, id), id).toBe(true);
      expect(getNovelTravelQuote(home, id).blockedReason, id).toBeNull();
      const entered = reload(go(home, id));
      expect(entered.interior?.roomId, id).toBe(id);
      expect(illustratedJourney('soyo', home, entered, { type: 'novel_travel', locationId: id })?.indoor?.rooms.at(-1), id).toBe(id);
      const bed = getCampusInterior(id)!.interactions.find(item => item.bedSleep)!;
      expect(isInteriorInteractionAvailable(entered, bed.id), id).toBe(false);
      expect(bedSleepAccess(entered).blockedReason, id).toBeTruthy();
      expect(() => reduceState(entered, { type: 'interior_rest', roomId: id, minutes: 20 }), id).toThrow();
      const late = waitUntil(entered, 23);
      const hall = go(late, homeFloorNeighbors(id)[0]);
      expect(getAdjacentLocations(hall).some(link => link.id === id), id).toBe(false);
      expect(getNovelTravelQuote(hall, id).blockedReason, id).toMatch(/不方便接待/);
      expect(() => go(hall, id, 'walk'), id).toThrow(/不方便接待/);
      expect(hereResidentialDoor(go(hall, residentialDoor(plan.address)!.parentLocationId))?.id, id).toBe(plan.address);
    }
  }, 120000);

  it.each(playable)('%s 对 %s 拥有固定权限；访客须等本人进门，不能借宿或沿用旧 NPC 位置', (actor, id) => {
    const address = homeRoom(id)!.plan.address;
    const visitor = actor === 'soyo' ? 'sakiko' : 'soyo';
    const waiting = inside(switchTo(fresh(), visitor), address);
    expect(getNovelTravelQuote(waiting, id).blockedReason, id).toBeTruthy();
    const hostDoor = go(switchTo(waiting, actor), address);
    expect(getNovelTravelQuote(switchTo(hostDoor, visitor), id).blockedReason, id).toBeTruthy();
    const own = go(enter(hostDoor, address), id);
    expect(bedSleepAccess(own).blockedReason, id).toBeNull();
    const seen = reload(switchTo(own, visitor));
    expect(getNovelTravelQuote(seen, id).blockedReason, id).toBeNull();
    const visiting = go(seen, id);
    expect(bedSleepAccess(visiting).blockedReason, id).toBeTruthy();
    const late = waitUntil(visiting, 23);
    const living = go(late, address);
    expect(getNovelTravelQuote(living, id).blockedReason, id).toBeNull();
    expect(bedSleepAccess(switchTo(living, actor)).blockedReason, id).toBeNull();
  });

  it('同一户室友的房间独立、不向本户主角开放父母房，背景人物及办公空间不替代可接待房主', () => {
    expect(privateRooms).toHaveLength(73);
    expect(protectedRooms).toHaveLength(28);
    const start = fresh();
    for (const { room, plan } of protectedRooms) {
      const visitor = plan.address === 'amaori-family-home' ? 'renako' : 'soyo';
      const home = inside(switchTo(start, visitor), plan.address);
      expect(getNovelTravelQuote(home, room.id).blockedReason, room.id).toBeTruthy();
      expect(() => go(home, room.id), room.id).toThrow();
    }
    const home = waitUntil(inside(start, 'emma-yuki-home'), 22);
    expect(getNovelTravelQuote(home, 'emma-yuki-home-bed1').blockedReason).toBeTruthy();
    expect(getNovelTravelQuote(home, 'emma-yuki-home-bed2').blockedReason).toBeNull();
    const studio = inside(start, 'majo-studio');
    expect(bedSleepAccess(studio).blockedReason).toBeTruthy();
    expect(isInteriorInteractionAvailable(studio, 'studio-rest')).toBe(false);
  }, 60000);

  it('瑞穗的私人行程必须有实际抵达记录，离开后权限收回', () => {
    const address = 'mizuho-apartment', bedroom = address + '-bed1';
    const start = inside(switchTo(fresh(), 'sakiko'), address);
    expect(getNovelTravelQuote(start, bedroom).blockedReason).toBeTruthy();
    const time = (delta: number) => {
      const minute = socialMinute(start) + delta;
      return String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
    };
    const visit: SocialInvitation = {
      id: 'mizuho-home-visit', owner: 'sakiko', targetId: 'toyokawa-mizuho', targetName: '丰川瑞穗',
      locationId: address, day: 1, time: time(20), source: 'meeting', status: 'accepted',
      message: '喝茶', createdAt: socialMinute(start), messageId: null, response: '好的。',
    };
    visit.agenda = createAgenda({ rationale: '到家后见面', steps: [
      { kind: 'depart', day: 1, time: time(5), detail: '回家' },
      { kind: 'arrive', day: 1, time: time(20), detail: '到家' },
      { kind: 'leave', day: 1, time: time(45), detail: '出门' },
    ] }, visit, socialMinute(start));
    start.protagonists!.socialInvitations = [visit];
    const onWay = reduceState(start, { type: 'wait', minutes: 6 });
    expect(getNovelTravelQuote(onWay, bedroom).blockedReason).toBeTruthy();
    const arrived = reload(reduceState(onWay, { type: 'wait', minutes: 15 }));
    expect(getNovelTravelQuote(arrived, bedroom).blockedReason).toBeNull();
    const visited = go(arrived, bedroom);
    const done = go(reduceState(visited, { type: 'wait', minutes: 30 }), address);
    expect(getNovelTravelQuote(done, bedroom).blockedReason).toBeTruthy();
  });
});
