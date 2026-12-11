import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick, reactive, toRaw } from 'vue';
import roomBook from '../src/worldbook/home-rooms.json';
import HomeFloorPlan from '../src/frontend/HomeFloorPlan.vue';
import { districtMapPlaces } from '../src/frontend/map-districts';
import { SOYO_BEDROOM, SOYO_FOYER, SOYO_HOME, homeFloorRoute, homeRooms } from '../src/runtime/home-floor-plan';
import { campusInteriors, getCampusInterior } from '../src/runtime/campus-interiors';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { applyStoryActions, createInitialState, getNovelTravelQuote, getNovelWalkQuote, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { hereResidentialDoor } from '../src/runtime/residential-doors';
import { kitchenAt } from '../src/runtime/cooking';

const travel = (state: ReturnType<typeof createInitialState>, locationId: string) => reduceState(state, { type: 'novel_travel', locationId });
const own = () => enableProtagonists(createInitialState());
const arrive = (state = own()) => travel(state, SOYO_HOME);
const enter = (state = arrive()) => reduceState(state, { type: 'enter_interior', roomId: SOYO_HOME });

describe('长崎家室内平面', () => {
  it('街道只显示住宅，必须先到门口，进门进入玄关', () => {
    const street = arrive();
    expect(hereResidentialDoor(street)?.id).toBe(SOYO_HOME);
    expect(street.interior).toBeNull();
    expect(districtMapPlaces('downtown').map(p => p.id)).toContain(SOYO_HOME);
    expect(districtMapPlaces('downtown').some(p => [SOYO_FOYER, SOYO_BEDROOM].includes(p.id))).toBe(false);
    expect(getAdjacentLocations(street).some(p => [SOYO_FOYER, SOYO_BEDROOM].includes(p.id))).toBe(false);
    expect(getNovelTravelQuote(street, SOYO_BEDROOM).blockedReason).toBeTruthy();
    expect(() => reduceState(street, { type: 'enter_interior', roomId: SOYO_BEDROOM })).toThrow();
    expect(enter(street).interior?.roomId).toBe(SOYO_FOYER);
  });

  it('换房间不结算出行，保存房号，并从玄关原路出门', () => {
    const street = arrive();
    const foyer = enter(street);
    expect(getNovelTravelQuote(foyer, SOYO_BEDROOM).blockedReason).toBeNull();
    expect(kitchenAt(foyer)).toBeFalsy();
    const living = travel(foyer, SOYO_HOME);
    expect(kitchenAt(living)).toBeNull();
    expect(kitchenAt(travel(living, 'soyo-house-kitchen'))?.roomId).toBe(SOYO_HOME);
    expect(getNovelWalkQuote(living, SOYO_BEDROOM)).toMatchObject({ minutes: 0, fare: 0, energyCost: 0, blockedReason: null });
    const bed = parseState(travel(living, SOYO_BEDROOM));
    expect(bed.interior?.roomId).toBe(SOYO_BEDROOM);
    expect(bed.clock).toEqual(foyer.clock);
    expect(bed.player).toEqual(foyer.player);
    expect(applyStoryActions(bed, [{ type: 'go_home' }]).interior?.roomId).toBe(SOYO_BEDROOM);
    const out = travel(travel(travel(bed, SOYO_HOME), SOYO_FOYER), 'downtown');
    expect(out.interior).toBeNull();
    expect(out.scene).toEqual(street.scene);
    expect(hereResidentialDoor(out)?.id).toBe(SOYO_HOME);
  });

  it('所有住宅入口和学生宿舍都绑定到完整的房间图', () => {
    const expected = campusInteriors.filter(room => room.privateHome || room.id === 'dorm-room').map(room => room.id).sort();
    expect([...new Set([...homeRooms.values()].map(place => place.plan.address))].sort()).toEqual(expected);
    expect(homeFloorRoute('toyokawa-house', 'toyokawa-house-bed1', 'sakiko')).toBeTruthy();
    expect(homeFloorRoute('kiyoaki-house', 'kiyoaki-house-bed2', 'sakiko')).toBeTruthy();
    expect(homeFloorRoute('kiyoaki-house', 'kiyoaki-house-bed1', 'sakiko')).toBeNull();
    expect(homeFloorRoute('emma-yuki-home', 'emma-yuki-home-bed1', 'emma')).toBeTruthy();
    expect(homeFloorRoute('residential-uika', 'residential-uika-loft', 'sakiko')).toBeTruthy();
  });

  it('每间房在世界书、户型和场景中共用一份简介', () => {
    expect(roomBook.entries).toHaveLength(homeRooms.size);
    for (const entry of roomBook.entries) {
      const id = entry.extensions.homeRoomId;
      const prose = homeRooms.get(id)!.room.detail;
      expect(prose.trim()).toBeTruthy();
      expect(entry.content).toBe(entry.name + '：\n' + prose);
      expect(getCampusInterior(id)?.description).toBe(prose);
      expect(entry.constant).toBe(false);
    }
    const karaoke = 'residential-mutsumi-karaoke';
    expect(homeFloorRoute('residential-mutsumi-studio', karaoke, 'soyo')).toEqual([
      'residential-mutsumi-studio', 'residential-mutsumi-soundlock', karaoke,
    ]);
    expect(getCampusInterior(karaoke)?.interactions.map(item => item.label)).toContain('点歌唱一首');
  });

  it('每个功能房间都有实质活动，厨房只在对应的房间开放', () => {
    const interior = enter().interior!;
    for (const { plan, room } of homeRooms.values()) {
      const kitchen = kitchenAt({ interior: { ...interior, roomId: room.id } });
      expect(kitchen?.roomId ?? null).toBe(room.finish === 'kitchen' ? plan.address : null);
      if (room.finish === 'stair' || ['hall','hall2','landing','gallery'].includes(room.key)) continue;
      expect(kitchen || getCampusInterior(room.id)!.interactions.some(item => item.minutes > 0)).toBeTruthy();
    }
  });

  it('旧档保留泡茶后的时间和状态，新活动只能在厨房结算', () => {
    const living = travel(enter(), SOYO_HOME);
    const action = { type: 'interact', interactionId: 'soyo-brew-tea' } as const;
    const saved = { ...living, interior: { ...living.interior!, activityId: action.interactionId } };
    const restored = parseState(saved);
    expect(restored.interior).toEqual(living.interior);
    expect(restored.player).toEqual(living.player);
    expect(restored.clock).toEqual(living.clock);
    expect(() => applyStoryActions(restored, [action])).toThrow();
    const kitchen = travel(restored, 'soyo-house-kitchen');
    expect(parseState(applyStoryActions(kitchen, [action])).interior?.activityId).toBe(action.interactionId);
  });

  it('访客能进入客餐厅，但 UI、步行和剧情都不能擅入卧室', () => {
    const guest = reduceState(own(), { type: 'switch_protagonist', target: 'sakiko' });
    const living = travel(enter(arrive(guest)), SOYO_HOME);
    expect(getAdjacentLocations(living).map(p => p.id)).not.toContain(SOYO_BEDROOM);
    expect(getNovelTravelQuote(living, SOYO_BEDROOM).blockedReason).toContain('私人卧室');
    expect(getNovelWalkQuote(living, SOYO_BEDROOM).blockedReason).toContain('私人卧室');
    expect(() => applyStoryActions(living, [{ type: 'travel', locationId: SOYO_BEDROOM }])).toThrow('私人卧室');
  });

  it('从若叶家地下练习室跨层回玄关，并区分甘织姐妹的房门', () => {
    expect(homeFloorRoute('residential-mutsumi-studio', 'residential-mutsumi-entry', 'soyo'))
      .toEqual(expect.arrayContaining(['residential-mutsumi-stB', 'residential-mutsumi-stG']));
    const home = 'amaori-family-home';
    expect(homeFloorRoute(home, home + '-renako', 'renako')?.at(-1)).toBe(home + '-renako');
    expect(homeFloorRoute(home, home + '-haruna', 'renako')).toBeNull();
    expect(homeFloorRoute(home, home + '-renako', 'soyo')).toBeNull();
    expect(homeFloorRoute(home, SOYO_BEDROOM, 'soyo')).toBeNull();
  });

  it.each([390, 1280])('宽度 %i 下换层只查看，选择房间才移动', async width => {
    const previousWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
    const root = document.body.appendChild(document.createElement('div'));
    const data = reactive({ state: enter(), street: false });
    const people = [{ id: 'guest', name: '同行者' }];
    const app = createApp({
      setup: () => () => {
        if (data.street) return h('button', { class: 'floor-return', onClick: () => { data.street = false; } }, '返回室内地图');
        const interior = data.state.interior;
        return interior && h(HomeFloorPlan, {
          roomId: interior.roomId, busy: false, protagonist: 'soyo', people,
          activities: getCampusInterior(interior.roomId)!.interactions.map(item => ({ ...item, disabled: false })),
          canCook: !!kitchenAt(data.state),
          onActivity: (interactionId: string) => { data.state = applyStoryActions(toRaw(data.state), [{ type: 'interact', interactionId }]); },
          onMove: (id: string) => { data.state = travel(toRaw(data.state), id); },
          onStreet: () => { data.street = true; },
          onExit: () => { data.state = travel(toRaw(data.state), 'downtown'); },
        });
      },
    });
    try {
      app.mount(root);
      expect(root.querySelector('.floor-art svg')?.getAttribute('viewBox')).toBe('-15 -14 398 335');
      expect(root.querySelectorAll('[data-floor-room]')).toHaveLength(8);
      root.querySelector<HTMLButtonElement>('.floor-person-pin')!.click();
      await nextTick();
      expect(root.querySelector('.floor-people')?.textContent).toContain('同行者');
      root.querySelector<HTMLButtonElement>('.floor-out')!.click();
      await nextTick();
      expect(root.querySelector('.floor-plan')).toBeNull();
      expect(data.state.interior?.roomId).toBe(SOYO_FOYER);
      root.querySelector<HTMLButtonElement>('.floor-return')!.click();
      await nextTick();
      root.querySelector<HTMLButtonElement>(`[data-floor-room="${SOYO_HOME}"]`)!.click();
      await nextTick();
      expect(data.state.interior?.roomId).toBe(SOYO_HOME);
      expect(root.querySelector('.floor-people')).toBeNull();
      expect(root.querySelector('[data-floor-activity="soyo-brew-tea"]')).toBeNull();
      root.querySelector<HTMLButtonElement>('[data-floor-room="soyo-house-kitchen"]')!.click();
      await nextTick();
      expect(root.querySelector('[data-floor-cook]')).toBeTruthy();
      root.querySelector<HTMLButtonElement>('[data-floor-activity="soyo-brew-tea"]')!.click();
      await nextTick();
      expect(data.state.interior?.activityId).toBe('soyo-brew-tea');
      expect(root.querySelector('.floor-room-description')?.textContent).toBe(getCampusInterior('soyo-house-kitchen')!.description);
      const upper = Array.from(root.querySelectorAll<HTMLButtonElement>('nav button')).find(b => b.textContent?.includes('2F'))!;
      upper.click();
      await nextTick();
      expect(data.state.interior?.roomId).toBe('soyo-house-kitchen');
      expect(root.querySelector('[data-floor-activity], [data-floor-cook]')).toBeNull();
      const bedroom = root.querySelector<HTMLButtonElement>(`[data-floor-room="${SOYO_BEDROOM}"]`)!;
      bedroom.click();
      await nextTick();
      expect(data.state.interior?.roomId).toBe(SOYO_BEDROOM);
      root.querySelector<HTMLButtonElement>('[data-floor-room="soyo-house-st2"]')!.click();
      await nextTick();
      expect(data.state.interior?.roomId).toBe('soyo-house-st1');
      root.querySelector<HTMLButtonElement>('[data-floor-exit]')!.click();
      expect(data.state.interior).toBeNull();
      expect(hereResidentialDoor(data.state)?.id).toBe(SOYO_HOME);
    } finally {
      app.unmount(); root.remove();
      Object.defineProperty(window, 'innerWidth', { value: previousWidth, configurable: true });
    }
  });
});
