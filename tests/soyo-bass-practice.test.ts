import { expect, it, vi } from 'vitest';
import { createApp, nextTick, reactive, toRaw } from 'vue';
import App from '../src/frontend/App.vue';
import PlaceActions from '../src/frontend/PlaceActions.vue';
import { sakikoPianoLines } from '../src/frontend/SoyoBassPractice.vue';
import { getCampusInterior, sakikoPianoPractice } from '../src/runtime/campus-interiors';
import { isInteriorInteractionAvailable } from '../src/runtime/world-presence';
import type { ShellActions, ShellModel, WorldAction } from '../src/frontend/types';
import { applyStoryActions, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists, personState } from '../src/runtime/protagonist-world';

import { emptyLivehouseVisit, instrumentSkill, prepareLivehouseService } from '../src/runtime/livehouse-visit';
import { validateStoryActions } from '../src/runtime/story-actions';
import { MAX_ACADEMIC_POINTS } from '../src/runtime/academics';

it('先展示练琴插画和台词，返回不耗时，继续只完成一次练习', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const student = reduceState(enableProtagonists(createInitialState()), { type: 'choose_academics', majorId: 'music' });
  const state = reduceState(reduceState(student, { type: 'novel_travel', locationId: 'soyo-house' }), { type: 'enter_interior', roomId: 'soyo-house' });
  const model = reactive({ state, busy: false, notice: '', mode: 'demo', phoneContactUnread: [] } as unknown as ShellModel);
  const dispatch = vi.fn((action: WorldAction) => { model.state = reduceState(toRaw(model.state), action); });
  const root = document.body.appendChild(document.createElement('div'));
  const app = createApp(App, { model, actions: { dispatch } as unknown as ShellActions });
  try {
    app.mount(root);
    const reader = root.querySelector<HTMLElement>('[data-reading-layer]')!;
    const practice = () => reader.querySelector<HTMLButtonElement>('[data-place-activity="soyo-bass-practice"]')!;
    const scene = () => reader.querySelector<HTMLElement>('.soyo-bass-practice')!;
    const minute = () => model.state.clock.day * 1440 + model.state.clock.hour * 60 + model.state.clock.minute;
    const before = minute();
    practice().click(); await nextTick();
    const firstLine = scene().querySelector('p')!.textContent;
    expect(firstLine).toBeTruthy();
    expect(scene().querySelector('img')?.getAttribute('src')).toBeTruthy();
    expect(scene().closest('dialog, [role="dialog"]')).toBeNull();
    expect(reader.querySelector('[data-bass-receipt], [data-room-activity-receipt]')).toBeNull();
    scene().querySelector<HTMLButtonElement>('.soyo-bass-back')!.click(); await nextTick();
    expect(minute()).toBe(before);
    practice().click(); await nextTick();
    expect(scene().querySelector('p')!.textContent).not.toBe(firstLine);
    const secondLine = scene().querySelector('p')!.textContent;
    const confirm = scene().querySelector<HTMLButtonElement>('[data-practice-mode="score"]')!;
    confirm.click(); confirm.click();
    await vi.waitFor(() => expect(scene().querySelector('[data-bass-receipt]')?.textContent).toContain('35 分钟'));
    expect(scene().querySelector('.soyo-coda-voice p')?.textContent).toBe(secondLine);
    expect(scene().querySelector('[data-bass-receipt] h2')?.textContent).toBe('练习结束');
    const metrics = Array.from(scene().querySelectorAll('.soyo-coda-metrics > div'), row =>
      [row.querySelector('dt')?.textContent, row.querySelector('dd')?.textContent]);
    expect(metrics).toContainEqual(['乐器熟练度', '+4']);
    expect(metrics).toContainEqual(['基础乐理', '+7']);
    expect(model.state.academics?.lastGain?.points).toBe(7);
    const details = scene().querySelector<HTMLDetailsElement>('details')!;
    expect(details.open).toBe(true);
    const detailRows = Array.from(details.querySelectorAll('dl > div'), row =>
      [row.querySelector('dt')?.textContent, row.querySelector('dd')?.textContent]);
    expect(detailRows).toContainEqual(['当前精力', String(Number(model.state.player.energy.toFixed(2)))]);
    expect(detailRows).toContainEqual(['结束时间', expect.stringMatching(/\d\d:\d\d$/)]);
    expect(reader.querySelector('[data-room-activity-receipt]')).toBeNull();
    scene().querySelector<HTMLButtonElement>('.soyo-bass-next')!.click(); await nextTick();
    expect(practice()).toBeTruthy();
    expect(reader.querySelector('[data-room-activity-receipt]')).toBeNull();
    expect(minute() - before).toBe(35);
    expect(dispatch.mock.calls.filter(([a]) => a.type === 'interior_interact')).toHaveLength(1);
  } finally {
    app.unmount(); root.remove(); vi.unstubAllGlobals();
  }
});

const exercise = { type: 'interior_interact', interactionId: 'soyo-bass-practice' } as const;

function atMusicCorner() {
  const student = reduceState(createInitialState(), { type: 'choose_academics', majorId: 'music' });
  const home = reduceState(reduceState(student, { type: 'novel_travel', locationId: 'soyo-house' }), { type: 'enter_interior', roomId: 'soyo-house' });
  return reduceState(home, { type: 'novel_approach', interactionId: exercise.interactionId });
}

it('默认指法和显式指法收益相同，RiNG 读取同一熟练度，满级可继续照谱学乐理', () => {
  const home = atMusicCorner();
  const finger = reduceState(home, exercise);
  expect(finger).toEqual(reduceState(home, { ...exercise, practiceMode: 'fingering' }));
  expect(finger.academics).toEqual(home.academics);
  expect(prepareLivehouseService(finger, 'livehouse-practice-1h')?.facts.skillBefore).toBe(4);
  finger.livehouseVisit!.skill.soyo = 99;
  const last = reduceState(finger, exercise);
  expect(instrumentSkill(last)).toBe(100);
  const score = parseState(reduceState(last, { ...exercise, practiceMode: 'score' }));
  expect(instrumentSkill(score)).toBe(100);
  expect(score.academics?.lastGain).toMatchObject({ subjectId: 'music-theory', points: 7, minutes: 35, channel: 'soyo-house' });
  expect(score.academics?.subjects.filter(row => row.subjectId !== 'music-theory').every(row => row.points === 0)).toBe(true);
  const full = score.academics!.subjects.find(row => row.subjectId === 'music-theory')!;
  full.points = MAX_ACADEMIC_POINTS - 0.25;
  score.academics!.lastGain!.totalPoints = full.points;
  const capped = parseState(reduceState(score, { ...exercise, practiceMode: 'score' }));
  expect(capped.academics?.lastGain).toMatchObject({ points: 0.25, totalPoints: MAX_ACADEMIC_POINTS });
  expect(reduceState(capped, { ...exercise, practiceMode: 'score' }).academics).toEqual(capped.academics);
});

it('自然语言照谱给正在练习的另一位主角记跨专业乐理，拒绝给其他互动附加练琴收益', () => {
  let state = reduceState(enableProtagonists(createInitialState()), { type: 'switch_protagonist', target: 'sakiko' });
  state = reduceState(state, { type: 'choose_academics', majorId: 'law' });
  state = reduceState(reduceState(state, { type: 'novel_travel', locationId: 'soyo-house' }), { type: 'enter_interior', roomId: 'soyo-house' });
  const input = { type: 'interact', interactionId: exercise.interactionId, practiceMode: 'score' };
  const actions = validateStoryActions([input], state);
  const beforeSoyo = personState(state, 'soyo').academics;
  const next = parseState(applyStoryActions(state, actions));
  expect(next.livehouseVisit?.skill).toEqual({ ...emptyLivehouseVisit().skill, sakiko: 4 });
  expect(personState(next, 'soyo').academics).toEqual(beforeSoyo);
  expect(personState(next, 'sakiko').academics?.subjects).toContainEqual({ subjectId: 'music-theory', points: 7 });
  expect(next.journal.at(-1)?.text).toContain('基础乐理 +7');
  expect(() => validateStoryActions([{ ...input, interactionId: 'soyo-brew-tea' }], state)).toThrow();
  expect(() => validateStoryActions([{ ...input, practiceMode: 'anything' }], state)).toThrow();
  const broke = atMusicCorner();
  broke.player.energy = 0;
  expect(() => reduceState(broke, { ...exercise, practiceMode: 'score' })).toThrow(/精力不足/);
  expect(instrumentSkill(broke)).toBe(0);
  expect(broke.academics?.lastGain).toBeNull();
});

it('两种茶歇共用插画，沙发小憩用独立插画，且每次只结算一次', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const student = reduceState(enableProtagonists(createInitialState()), { type: 'choose_academics', majorId: 'music' });
  const state = reduceState(reduceState(student, { type: 'novel_travel', locationId: 'soyo-house' }), { type: 'enter_interior', roomId: 'soyo-house' });
  state.clock = { ...state.clock, hour: 18, minute: 0 };
  const model = reactive({ state, busy: false, notice: '', mode: 'demo', phoneContactUnread: [] } as unknown as ShellModel);
  const dispatch = vi.fn((action: WorldAction) => { model.state = reduceState(toRaw(model.state), action); });
  const root = document.body.appendChild(document.createElement('div'));
  const app = createApp(App, { model, actions: { dispatch } as unknown as ShellActions });
  try {
    app.mount(root);
    const minute = () => model.state.clock.day * 1440 + model.state.clock.hour * 60 + model.state.clock.minute;
    const image = () => root.querySelector('[data-soyo-tea-cg]')?.getAttribute('src');
    const line = () => root.querySelector('.soyo-coda-voice p')?.textContent;
    let previousImage: string | null | undefined;
    let previousLine: string | null | undefined;
    for (const [id, minutes] of [['soyo-brew-tea', 20], ['soyo-mother-chat', 25]] as const) {
      const before = minute();
      const button = root.querySelector<HTMLButtonElement>(`[data-here-strip] [data-place-activity="${id}"]`)!;
      button.click(); button.click();
      await vi.waitFor(() => expect(root.querySelector(`[data-tea-receipt="${id}"]`)?.textContent).toContain(`${minutes} 分钟`));
      expect(image()).toBeTruthy();
      expect(line()).toBeTruthy();
      if (previousImage) expect(image()).toBe(previousImage);
      expect(line()).not.toBe(previousLine);
      previousImage = image();
      previousLine = line();
      expect(minute() - before).toBe(minutes);
      expect(root.querySelector('[data-bass-receipt], [data-practice-mode], [data-room-activity-receipt]')).toBeNull();
      root.querySelector<HTMLButtonElement>('.soyo-bass-next')!.click();
      await nextTick();
      expect(root.querySelector('[data-soyo-tea-cg]')).toBeNull();
      expect(minute() - before).toBe(minutes);
    }
    let lastSofaLine: string | null | undefined;
    const sofa = { type: 'interior_interact', interactionId: 'soyo-sofa-rest' };
    for (let i = 0; i < 2; i++) {
      const before = minute();
      const rest = root.querySelector<HTMLButtonElement>('[data-here-strip] [data-place-activity="soyo-sofa-rest"]')!;
      rest.click(); rest.click();
      await vi.waitFor(() => expect(root.querySelector('[data-sofa-receipt="soyo-sofa-rest"]')?.textContent).toContain('30 分钟'));
      const sofaArt = root.querySelector('[data-soyo-sofa-cg]')?.getAttribute('src');
      expect(sofaArt).toBeTruthy();
      expect(sofaArt).not.toBe(previousImage);
      expect(line()).toBeTruthy();
      expect(line()).not.toBe(lastSofaLine);
      lastSofaLine = line();
      expect(minute() - before).toBe(30);
      root.querySelector<HTMLButtonElement>('.soyo-bass-next')!.click();
      await nextTick();
      expect(root.querySelector('[data-soyo-sofa-cg]')).toBeNull();
      expect(minute() - before).toBe(30);
    }
    expect(dispatch.mock.calls.map(([action]) => action).filter(action => action.type === 'interior_interact'))
      .toEqual([{ type: 'interior_interact', interactionId: 'soyo-brew-tea' },
        { type: 'interior_interact', interactionId: 'soyo-mother-chat' }, sofa, sofa]);
  } finally {
    app.unmount(); root.remove(); vi.unstubAllGlobals();
  }
});

it('妈妈离开客餐厅就移除两处茶歇入口，文字与直接动作也不能结算', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const student = reduceState(enableProtagonists(createInitialState()), { type: 'choose_academics', majorId: 'music' });
  const home = reduceState(reduceState(student, { type: 'novel_travel', locationId: 'soyo-house' }), { type: 'enter_interior', roomId: 'soyo-house' });
  const away = { ...home, clock: { ...home.clock, hour: 12, minute: 0 } };
  const present = { ...home, clock: { ...home.clock, hour: 18, minute: 0 } };
  const interactionId = 'soyo-mother-chat';
  expect(() => reduceState(away, { type: 'interior_interact', interactionId })).toThrow(/妈妈现在不在客餐厅/);
  expect(() => applyStoryActions(away, [{ type: 'interact', interactionId }])).toThrow(/妈妈现在不在客餐厅/);
  const arrived = reduceState(present, { type: 'novel_approach', interactionId });
  expect(reduceState(arrived, { type: 'interior_interact', interactionId }).clock.minute).toBe(25);
  const model = reactive({ state: away, busy: false, notice: '', mode: 'demo', phoneContactUnread: [] } as unknown as ShellModel);
  const reader = document.body.appendChild(document.createElement('div'));
  const catalog = document.body.appendChild(document.createElement('div'));
  const app = createApp(App, { model, actions: { dispatch: vi.fn() } as unknown as ShellActions });
  const place = createApp(PlaceActions, { model, catalog: true });
  try {
    app.mount(reader); place.mount(catalog);
    for (const root of [reader, catalog]) {
      expect(root.querySelector('[data-place-activity="soyo-brew-tea"]')).toBeTruthy();
      expect(root.querySelector('[data-place-activity="soyo-mother-chat"]')).toBeNull();
    }
    model.state = present; await nextTick();
    for (const root of [reader, catalog]) expect(root.querySelector('[data-place-activity="soyo-mother-chat"]')).toBeTruthy();
    model.state = away; await nextTick();
    for (const root of [reader, catalog]) expect(root.querySelector('[data-place-activity="soyo-mother-chat"]')).toBeNull();
  } finally {
    app.unmount(); place.unmount(); reader.remove(); catalog.remove(); vi.unstubAllGlobals();
  }
});

it('祥子弹钢琴结算后显示专属插画、熟练度与不连续重复的台词', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const sakiko = reduceState(enableProtagonists(createInitialState()), { type: 'switch_protagonist', target: 'sakiko' });
  const student = reduceState(sakiko, { type: 'choose_academics', majorId: 'law' });
  const state = reduceState(reduceState(student, { type: 'novel_travel', locationId: 'toyokawa-house' }), { type: 'enter_interior', roomId: 'toyokawa-house' });
  const model = reactive({ state, busy: false, notice: '', mode: 'demo', phoneContactUnread: [] } as unknown as ShellModel);
  const dispatch = vi.fn((action: WorldAction) => { model.state = reduceState(toRaw(model.state), action); });
  let accept = false;
  const interact = vi.fn(async (action: WorldAction) => {
    if (!accept) return false;
    dispatch(action);
    return true;
  });
  const root = document.body.appendChild(document.createElement('div'));
  const app = createApp(App, { model, actions: { dispatch, interact } as unknown as ShellActions });
  try {
    app.mount(root);
    const minutes = () => model.state.clock.day * 1440 + model.state.clock.hour * 60 + model.state.clock.minute;
    const clickPiano = () => root.querySelector<HTMLButtonElement>(`[data-here-strip] [data-place-activity="${sakikoPianoPractice.id}"]`)!.click();
    const art = () => root.querySelector('[data-sakiko-piano-cg]');
    expect(root.querySelector('[data-place-activity="toyokawa-piano-observe"]')).toBeNull();
    const before = { minute: minutes(), energy: state.player.energy, skill: instrumentSkill(state) };
    clickPiano();
    expect(interact).toHaveBeenCalledTimes(1);
    await nextTick();
    expect(art()).toBeNull();
    expect(minutes()).toBe(before.minute);
    expect(instrumentSkill(model.state)).toBe(before.skill);
    accept = true;
    let previous: string | undefined;
    for (let i = 0; i < 2; i++) {
      clickPiano(); clickPiano();
      await vi.waitFor(() => expect(art()).toBeTruthy());
      expect(root.querySelector('[data-piano-receipt]')?.textContent).toMatch(/25 分钟.*乐器熟练度/);
      expect(root.querySelector('.sakiko-piano-scene strong')?.textContent).toBe('丰川祥子');
      const current = root.querySelector('.sakiko-piano-scene p')?.textContent;
      expect(sakikoPianoLines.map(line => `“${line}”`)).toContain(current);
      expect(current).not.toBe(previous);
      previous = current ?? undefined;
      expect(root.querySelector('[data-bass-receipt], [data-practice-mode]')).toBeNull();
      root.querySelector<HTMLButtonElement>('.soyo-bass-next')!.click();
      await nextTick();
      expect(art()).toBeNull();
    }
    expect(interact.mock.calls.map(([action]) => action)).toEqual(
      Array.from({ length: 3 }, () => ({ type: 'interior_interact', interactionId: sakikoPianoPractice.id })),
    );
    expect(minutes() - before.minute).toBe(50);
    expect(model.state.player.energy).toBe(before.energy - 8);
    expect(instrumentSkill(model.state)).toBeGreaterThan(before.skill);
    expect(model.state.livehouseVisit?.skill.soyo ?? 0).toBe(0);
  } finally {
    app.unmount(); root.remove(); vi.unstubAllGlobals();
  }
});

it('移除观察钢琴后旧存档仍能读取，其他视角不能结算祥子的练习', () => {
  const student = reduceState(enableProtagonists(createInitialState()), { type: 'choose_academics', majorId: 'music' });
  // A legacy guest save can still be read; ordinary travel can no longer create it.
  const home = reduceState(student, { type: 'debug_update', locationId: 'toyokawa-house' });
  const id = sakikoPianoPractice.id;
  expect(isInteriorInteractionAvailable(home, id)).toBe(false);
  const removed = 'toyokawa-piano-observe';
  expect(getCampusInterior('toyokawa-house')?.interactions.map(item => item.id))
    .toEqual([id, 'toyokawa-room-observe']);
  const near = reduceState(home, { type: 'novel_approach', interactionId: id });
  expect(() => reduceState(near, { type: 'interior_interact', interactionId: id })).toThrow('这是祥子的钢琴练习');
  expect(() => reduceState(near, { type: 'interior_interact', interactionId: removed })).toThrow('这项交互不属于当前房间');
  expect(() => applyStoryActions(near, [{ type: 'interact', interactionId: removed }])).toThrow();

  const legacy = { ...near, interior: { ...near.interior!, activityId: removed } };
  const loaded = parseState(legacy);
  expect(loaded.interior).toEqual(near.interior);
  expect(loaded.clock).toEqual(near.clock);
  expect(loaded.player).toEqual(near.player);
  expect(loaded.livehouseVisit).toEqual(near.livehouseVisit);
});
