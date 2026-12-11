import { expect, it } from 'vitest';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { homeRooms } from '../src/runtime/home-floor-plan';
import { applyStoryActions, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { CLEANLINESS_GUARD_ID, hygieneProgress, recordHygiene } from '../src/runtime/hygiene';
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
  state = applyStoryActions(state, [{ type: 'interact', interactionId: wc + '-hands' }]);
  expect(hygieneProgress(state, 'soyo').count).toBe(25);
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
