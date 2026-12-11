import { expect, it } from 'vitest';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { homeRooms } from '../src/runtime/home-floor-plan';
import { applyStoryActions, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { CLEANLINESS_GUARD_ID, hygieneProgress, recordHygiene, applyHygieneRecovery } from '../src/runtime/hygiene';
import { enableProtagonists } from '../src/runtime/protagonist-world';

it('provides toilet, shower and brushing in the relevant rooms', () => {
  for (const { room } of homeRooms.values()) {
    const labels = getCampusInterior(room.id)!.interactions.map(row => row.label);
    if (room.key === 'wc') expect(labels).toEqual(expect.arrayContaining(['上厕所', '用洗手液洗手']));
    if (room.key === 'bath') expect(labels).toEqual(expect.arrayContaining(['泡个热水澡', '冲个澡', '刷牙']));
    if (room.key === 'wash') expect(labels).toEqual(expect.arrayContaining(['洗脸梳头', '刷牙']));
  }
});

it('counts completed actions, persists progress and unlocks a permanent spirit on the 25th', () => {
  let state = enableProtagonists(createInitialState());
  state = reduceState(state, { type: 'novel_travel', locationId: 'soyo-house' });
  state = reduceState(state, { type: 'enter_interior', roomId: 'soyo-house' });
  const wc = [...homeRooms.values()].find(({ plan, room }) => plan.address === 'soyo-house' && room.key === 'wc')!.room.id;
  state = reduceState(state, { type: 'novel_travel', locationId: wc });
  for (let i = 0; i < 24; i++) state = applyStoryActions(state, [{ type: 'interact', interactionId: wc + (i % 2 ? '-hands' : '-toilet') }]);
  expect(hygieneProgress(state, 'soyo')).toMatchObject({ count: 24, grantedAt: null });
  expect(state.protagonists!.strategy!.people.soyo.spirits.some(row => row.id === CLEANLINESS_GUARD_ID)).toBe(false);
  state = parseState(JSON.parse(JSON.stringify(state)));
  state = applyStoryActions(state, [{ type: 'interact', interactionId: wc + '-toilet' }]);
  const { grantedAt } = hygieneProgress(state, 'soyo');
  expect(grantedAt).not.toBeNull();
  expect(state.protagonists!.strategy!.people.soyo.spirits).toContainEqual({ id: CLEANLINESS_GUARD_ID, grantedAt, expiresAt: null });
  const notices = () => state.protagonists!.devices.soyo.notifications.filter(row => row.id.startsWith('spirit:cleanliness_guard:'));
  expect(notices()).toEqual([expect.objectContaining({ text: expect.stringContaining('清洁卫士'), read: false })]);
  state = applyStoryActions(state, [{ type: 'interact', interactionId: wc + '-hands' }]);
  expect(hygieneProgress(state, 'soyo').count).toBe(25);
  expect(notices()).toHaveLength(1);
  expect(state.protagonists!.devices.sakiko.notifications.some(row => row.id.startsWith('spirit:cleanliness_guard:'))).toBe(false);
  expect(hygieneProgress(state, 'sakiko').count).toBe(0);
  expect(parseState(JSON.parse(JSON.stringify(state))).hygiene).toEqual(state.hygiene);
});

it('does not record the same owner and game minute twice', () => {
  const state = createInitialState();
  state.hygiene = recordHygiene(state, 'soyo');
  state.hygiene = recordHygiene(state, 'soyo');
  expect(hygieneProgress(state, 'soyo').count).toBe(1);
  expect(hygieneProgress(state, 'sakiko').count).toBe(0);
});

it('recovers two health per new day only after the spirit unlocks', () => {
  const state = createInitialState();
  for (let minute = 0; minute < 25; minute++) {
    state.clock = { day: 5, hour: 10, minute };
    state.hygiene = recordHygiene(state, 'soyo');
  }
  state.clock = { day: 5, hour: 23, minute: 59 };
  state.player.health = 50;
  const control = { ...state };
  delete control.hygiene;
  const action = { type: 'wait', minutes: 1 } as const;
  const next = reduceState(state, action), base = reduceState(control, action);
  expect(next.player.health - base.player.health).toBe(2);
  expect(parseState(JSON.parse(JSON.stringify(next))).player).toEqual(next.player);
  const sameDay = reduceState(next, action), sameDayBase = reduceState(base, action);
  expect(sameDay.player.health - sameDayBase.player.health).toBe(2);
  const player = { ...state.player, health: 50 };
  const after = { ...state, clock: { day: 8, hour: 10, minute: 0 } };
  applyHygieneRecovery(state, after, 'sakiko', player);
  expect(player.health).toBe(50);
  applyHygieneRecovery(state, after, 'soyo', player);
  expect(player.health).toBe(56);
  player.health = 99;
  applyHygieneRecovery(state, after, 'soyo', player);
  expect(player.health).toBe(100);
});
