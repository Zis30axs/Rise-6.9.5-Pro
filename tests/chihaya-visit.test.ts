import { createApp, h, nextTick, reactive, shallowRef, toRaw } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import PlaceActions from '../src/frontend/PlaceActions.vue';
import { positionOfMapPresence } from '../src/frontend/flat-map/presence';
import { tokyoAtlasPin, tokyoDrawingPath } from '../src/frontend/flat-map/tokyo-atlas';
import { illustratedJourney } from '../src/frontend/travel-art/route';
import type { ShellActions, ShellModel, WorldAction, WorldState } from '../src/frontend/types';
import { bedSleepAccess } from '../src/runtime/bed-sleep';
import { INTERIOR_ENTRANCE_RANGE } from '../src/runtime/campus-interiors';
import { gameMinute } from '../src/runtime/game-calendar';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { commitStoryTurn, createNewGameState, getNovelTravelQuote, parseState, reduceState } from '../src/runtime/model';
import { hereResidentialDoor, streetOrigin } from '../src/runtime/residential-doors';
import { createAgenda, socialMinute } from '../src/runtime/social-agenda';
import type { SocialInvitation } from '../src/runtime/natural-interactions';
import { storyWithTravel } from '../src/frontend/travel-art/receipts';
import { personState } from '../src/runtime/protagonist-world';
import { otherSideOpportunity, sameOtherSidePlace } from '../src/runtime/other-side';
import { residentCurrentLocationId, worldMapRadarPeople, worldSceneRoster } from '../src/runtime/world-presence';

const chihaya = 'residential-anon', amaori = 'amaori-family-home';
const bedroom = chihaya + '-anon', parents = chihaya + '-parents';
const fresh = () => reduceState(createNewGameState(), { type: 'choose_academics', majorId: 'music' });
const go = (s: WorldState, locationId: string) => reduceState(s, { type: 'novel_travel', locationId });
const enter = (s: WorldState, roomId: string) => reduceState(s, { type: 'enter_interior', roomId });
const reload = (s: WorldState) => parseState(JSON.parse(JSON.stringify(s)));
const waitUntil = (s: WorldState, hour: number) => {
  const end = hour * 60;
  for (let rest = end - s.clock.hour * 60 - s.clock.minute; rest > 0; rest -= 120)
    s = reduceState(s, { type: 'wait', minutes: Math.min(rest, 120) });
  return s;
};

describe('千早家门牌与二楼访客', () => {
  it('同属杂司谷不等于相邻：从甘织家要先出发，抵达后才能进千早家', async () => {
    const a = go(fresh(), amaori);
    const quote = getNovelTravelQuote(a, chihaya);
    expect(quote.minutes).toBeGreaterThan(0);
    expect(quote.alreadyThere).toBe(false);
    const b = reload(go(a, chihaya));
    expect(gameMinute(b) - gameMinute(a)).toBe(quote.minutes);
    expect(Math.hypot(a.scene!.x - b.scene!.x, a.scene!.z - b.scene!.z)).toBeGreaterThan(INTERIOR_ENTRANCE_RANGE);
    const path = tokyoDrawingPath(amaori, chihaya);
    expect(path[0]).not.toEqual(path.at(-1));
    for (const [s, here, remote, endpoint] of [[a, amaori, chihaya, path[0]], [b, chihaya, amaori, path.at(-1)]] as const) {
      const pin = tokyoAtlasPin(here)!;
      expect(endpoint).toEqual([pin.x, pin.y]);
      expect(s.interior).toBeNull();
      expect(hereResidentialDoor(s)?.id).toBe(here);
      expect(streetOrigin(s)).toBe(here);
      expect(positionOfMapPresence(s)?.pin).toEqual(pin);
      expect(() => enter(s, remote)).toThrow(/门口/);
      expect(() => enter(s, bedroom)).toThrow(/房门/);
      expect(getNovelTravelQuote(s, bedroom).blockedReason).toMatch(/房门/);
      expect(enter(s, here).interior?.roomId).toBe(here);
      const nearby = { ...s, scene: { ...s.scene!, x: s.scene!.x - INTERIOR_ENTRANCE_RANGE + 1 } };
      expect(hereResidentialDoor(nearby)?.id).toBe(here);
      expect(getAdjacentLocations(nearby).map(row => row.id)).not.toContain(remote);
      expect(() => enter(nearby, remote)).toThrow(/门口/);
      const host = document.createElement('div');
      const app = createApp(PlaceActions, { model: { state: s, busy: false, notice: '' } });
      app.mount(host);
      try {
        await nextTick();
        expect(host.querySelector('[data-home-door]')?.getAttribute('data-home-door')).toBe(here);
        expect(host.querySelector('[data-adjacent-place="' + remote + '"]')).toBeNull();
      } finally { app.unmount(); }
      expect(getAdjacentLocations(s).map(p => p.id)).not.toContain(remote);
    }
  });

  it('不同门口的主角不会被当作同场，旁线也不能越过门口', () => {
    const a = go(fresh(), amaori), b = go(a, chihaya);
    const state = fresh(), person = personState(state, 'renako');
    Object.assign(person, { locationId: a.locationId, scene: a.scene, interior: null });
    Object.assign(state, { locationId: b.locationId, scene: b.scene, interior: null });
    expect(sameOtherSidePlace(state, 'soyo', 'renako')).toBe(false);
    expect(worldSceneRoster(state).some(row => row.person.protagonistId === 'renako')).toBe(false);
    expect(worldMapRadarPeople(state).find(row => row.person.protagonistId === 'renako'))
      .toMatchObject({ locationId: amaori, atDoor: true, atCurrentPlace: false, canTalk: false });
    for (let turn = 0; turn < 200; turn++) {
      state.protagonists!.narrativeTurn = turn;
      if (otherSideOpportunity(state).groups.some(group => group.length === 1 && group[0] === 'renako')) break;
    }
    expect(otherSideOpportunity(state).groups).toContainEqual(['renako']);
    const side = (locationId: string) => commitStoryTurn(state, '抬头。', {
      text: '素世抬起头。', phoneMessages: [],
      otherSide: [{ protagonists: ['renako'], locationId, text: '玲奈子推开门。' }],
    }, { userId: 'side-door-input', assistantId: 'side-door' });
    expect(() => side(chihaya)).toThrow(/门口/);
    expect(() => side(bedroom)).toThrow(/门口/);
    expect(personState(side(amaori), 'renako').interior?.roomId).toBe(amaori);
    person.scene = b.scene;
    expect(sameOtherSidePlace(state, 'soyo', 'renako')).toBe(true);
    expect(worldSceneRoster(state).some(row => row.person.protagonistId === 'renako')).toBe(true);
  });

  it('爱音外出时图上解释原因，在家后按真实楼梯走进卧室，不能借此进父母卧室或借床', async () => {
    const living = enter(go(fresh(), chihaya), chihaya);
    expect(residentCurrentLocationId(living, 'bang-anon')).not.toBe(chihaya);
    expect(getNovelTravelQuote(living, bedroom).blockedReason).toMatch(/爱音.*不在家/);
    expect(() => go(living, bedroom)).toThrow(/爱音.*不在家/);
    const { default: HomeFloorPlan } = await import('../src/frontend/HomeFloorPlan.vue');
    const s = shallowRef(living);
    const root = document.createElement('div');
    const app = createApp({ render: () => h(HomeFloorPlan, {
      state: s.value, roomId: s.value.locationId, busy: false, protagonist: 'soyo',
      onMove: (id: string) => { s.value = go(s.value, id); },
    }) });
    app.mount(root);
    const button = (id: string) => root.querySelector<HTMLButtonElement>('[data-floor-room="' + id + '"]')!;
    try {
      root.querySelectorAll<HTMLButtonElement>('.floor-tabs button')[1]!.click();
      await nextTick();
      expect(button(bedroom).disabled).toBe(true);
      expect(root.textContent).toMatch(/爱音.*不在家/);
      s.value = waitUntil(living, 20);
      await nextTick();
      expect(residentCurrentLocationId(s.value, 'bang-anon')).toBe(chihaya);
      expect(button(bedroom).disabled).toBe(false);
      expect(button(parents).disabled).toBe(true);
      const before = s.value;
      const after = go(before, bedroom);
      const journey = illustratedJourney('soyo', before, after, { type: 'novel_travel', locationId: bedroom });
      expect(journey?.indoor?.rooms).toEqual(['', '-hall', '-entry', '-st1', '-st2', '-landing', '-hall2', '-anon'].map(key => chihaya + key));
      root.querySelectorAll<HTMLButtonElement>('.floor-tabs button')[0]!.click();
      await nextTick();
      for (const [target, arrived] of [['-st1', '-st2'], ['-landing', '-landing'], ['-hall2', '-hall2'], ['-anon', '-anon']]) {
        if (target === '-anon') expect(getAdjacentLocations(s.value).map(p => p.id)).toContain(bedroom);
        button(chihaya + target).click();
        await nextTick();
        expect(s.value.interior?.roomId).toBe(chihaya + arrived);
      }
      const room = reload(s.value);
      expect(room.locationId).toBe(bedroom);
      expect(room.clock).toEqual(before.clock);
      expect(room.player.balance).toBe(before.player.balance);
      expect(positionOfMapPresence(room)?.pin.id).toBe(chihaya);
      expect(() => go(room, parents)).toThrow(/私人卧室/);
      expect(bedSleepAccess(room).blockedReason).toBeTruthy();
      const done = reduceState(room, { type: 'interior_interact', interactionId: bedroom + '-outfit' });
      expect(gameMinute(done) - gameMinute(room)).toBe(10);
      const late = waitUntil(done, 23);
      const landing = go(late, chihaya + '-hall2');
      expect(getNovelTravelQuote(landing, bedroom).blockedReason).toMatch(/爱音/);
      expect(hereResidentialDoor(go(landing, 'home'))?.id).toBe(chihaya);
    } finally { app.unmount(); }
  });

  it('赴约路上不算到家，真正到家后剧情和室内动画使用同一条动线', () => {
    const start = enter(go(fresh(), chihaya), chihaya);
    const time = (delta: number) => {
      const minute = socialMinute(start) + delta;
      return String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
    };
    const visit: SocialInvitation = {
      id: 'chihaya-visit', owner: 'soyo', targetId: 'bang-anon', targetName: '千早爱音',
      locationId: chihaya, day: 1, time: time(20), source: 'meeting', status: 'accepted',
      message: '在你家见吧。', createdAt: socialMinute(start), messageId: null, response: '好呀。',
    };
    visit.agenda = createAgenda({ rationale: '和素世在家见面', steps: [
      { kind: 'depart', day: 1, time: time(5), detail: '回家' },
      { kind: 'arrive', day: 1, time: time(20), detail: '到家' },
      { kind: 'leave', day: 1, time: time(45), detail: '出门' },
    ] }, visit, socialMinute(start));
    start.protagonists!.socialInvitations = [visit];
    const enRoute = reduceState(start, { type: 'wait', minutes: 6 });
    expect(getNovelTravelQuote(enRoute, bedroom).blockedReason).toMatch(/爱音/);
    const arrived = reload(reduceState(enRoute, { type: 'wait', minutes: 15 }));
    expect(getNovelTravelQuote(arrived, bedroom).blockedReason).toBeNull();
    expect(socialMinute(arrived)).toBeLessThan(19 * 60 + 30);
    const { next, trips } = storyWithTravel(arrived, '上楼。', {
      text: '两人沿楼梯上楼。', phoneMessages: [], worldActions: [{ type: 'travel', locationId: bedroom }],
    }, { userId: 'chihaya-user', assistantId: 'chihaya-story' });
    expect(next.interior?.roomId).toBe(bedroom);
    expect(trips.receipts[0]?.journey.indoor?.rooms.at(-1)).toBe(bedroom);
  });

  it('原生地图选千早家，出发到门口，进门后点楼梯和卧室', async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const { default: App } = await import('../src/frontend/App.vue');
    const state = waitUntil(go(fresh(), amaori), 20);
    const model = reactive({ state, busy: false, notice: '', mode: 'demo', phoneContactUnread: [] } as unknown as ShellModel);
    const actions = { dispatch(action: WorldAction) { model.state = reduceState(toRaw(model.state), action); } } as ShellActions;
    const root = document.body.appendChild(document.createElement('div'));
    const app = createApp(App, { model, actions });
    const click = async (selector: string) => {
      const el = root.querySelector<HTMLButtonElement>(selector);
      expect(el?.disabled, selector).toBe(false);
      el!.click();
      await nextTick(); await nextTick(); await nextTick();
    };
    try {
      app.mount(root);
      await nextTick();
      expect(root.querySelector('[data-home-door]')?.getAttribute('data-home-door')).toBe(amaori);
      expect(root.querySelector('[data-adjacent-place="' + chihaya + '"]')).toBeNull();
      await click('[aria-label="打开地图查看地点"]');
      expect(root.querySelector('.fm-mark.is-chosen')?.getAttribute('data-pin')).toBe(amaori);
      const search = root.querySelector<HTMLInputElement>('.fm-tools input')!;
      search.value = '千早';
      search.dispatchEvent(new Event('input'));
      await nextTick();
      await click('[data-place="' + chihaya + '"]');
      expect(root.querySelector('.fm-detail-cta [data-mode="direct"] .fm-go')?.textContent).toContain('前往门口');
      const minutes = getNovelTravelQuote(state, chihaya).minutes;
      expect(root.querySelector('.fm-detail-cta [data-mode="direct"] .fm-mode-line strong')?.textContent).toContain(minutes + ' 分钟');
      await click('.fm-detail-cta [data-mode="direct"] .fm-go');
      expect(gameMinute(model.state) - gameMinute(state)).toBe(minutes);
      expect(model.state.interior).toBeNull();
      await click('[data-home-door="' + chihaya + '"]');
      expect(model.state.locationId).toBe(chihaya);
      await click('[data-floor-room="' + chihaya + '-st1"]');
      expect(model.state.locationId).toBe(chihaya + '-st2');
      await click('[data-floor-room="' + bedroom + '"]');
      expect(model.state.locationId).toBe(bedroom);
      expect(root.querySelector('.floor-location h2')?.textContent).toBe('爱音的卧室');
      expect(root.querySelector('.floor-activities')?.textContent).not.toContain('上床睡觉');
      expect(root.querySelector('[data-floor-activity="' + bedroom + '-outfit"]')).not.toBeNull();
    } finally {
      app.unmount();
      root.remove();
      vi.unstubAllGlobals();
    }
  });
});
