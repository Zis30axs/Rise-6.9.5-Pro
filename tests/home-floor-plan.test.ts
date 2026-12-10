import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick, reactive, toRaw } from 'vue';
import HomeFloorPlan from '../src/frontend/HomeFloorPlan.vue';
import { districtMapPlaces } from '../src/frontend/map-districts';
import { SOYO_BEDROOM, SOYO_FOYER, SOYO_HOME, homeFloorRoute } from '../src/runtime/home-floor-plan';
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
    expect(kitchenAt(living)?.roomId).toBe(SOYO_HOME);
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
      const upper = Array.from(root.querySelectorAll<HTMLButtonElement>('nav button')).find(b => b.textContent?.includes('2F'))!;
      upper.click();
      await nextTick();
      expect(data.state.interior?.roomId).toBe(SOYO_HOME);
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
