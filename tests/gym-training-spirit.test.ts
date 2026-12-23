import { expect, it } from 'vitest';
import { createInitialState, getNovelBikeQuote, getNovelTravelQuote, getNovelWalkQuote, parseState, reduceState } from '../src/runtime/model';
import { GYM_ID, GYM_PARENT_ID, REGULAR_TRAINING_ID, TRAINING_EXPOSURE_MULTIPLIER, gymTrainingProgress, parseGymTraining, recordGymTraining } from '../src/runtime/neighborhood-gym';
import { getLocationServiceQuote } from '../src/runtime/location-services';
import { exposureRoll, exposureSeed, WEATHER_EFFECTS } from '../src/runtime/weather';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { BICYCLE_ITEM_ID } from '../src/runtime/online-shop';

it('counts cardio and strength once per completed day but excludes stretching', () => {
  const initial = createInitialState();
  initial.clock = { day: 5, hour: 10, minute: 0 };
  const outside = reduceState(initial, { type:'novel_travel', locationId:GYM_PARENT_ID });
  let state = reduceState(outside, { type: 'novel_travel', locationId: GYM_ID });
  state = reduceState(state, { type: 'location_service', serviceId: 'gym-stretch' });
  expect(state.gymTraining).toBeUndefined();
  state = reduceState(state, { type: 'location_service', serviceId: 'gym-cardio' });
  expect(gymTrainingProgress(state, 'soyo')).toMatchObject({ days: 1, active: false });
  state = reduceState(state, { type: 'location_service', serviceId: 'gym-strength' });
  state = reduceState(state, { type: 'location_service', serviceId: 'gym-strength' });
  expect(gymTrainingProgress(state, 'soyo')).toMatchObject({ days: 1, active: false });
  expect(gymTrainingProgress(state, 'sakiko')).toMatchObject({ days: 0, active: false });
  expect(parseState(JSON.parse(JSON.stringify(state))).gymTraining).toEqual(state.gymTraining);
});

it('unlocks immediately on the third distinct day and refreshes without stacking', () => {
  let state = createInitialState();
  // Cross a calendar week without losing any training days.
  for (const day of [3, 3, 5, 7, 8]) {
    state.clock = { day, hour: 10, minute: 0 };
    state.gymTraining = recordGymTraining(state, 'soyo');
  }
  expect(gymTrainingProgress(state, 'soyo')).toMatchObject({ days: 3, active: true, grantedAt: 9240, expiresAt: 20760 });
  state.clock = { day: 12, hour: 10, minute: 0 };
  state.inventory.push({ itemId: BICYCLE_ITEM_ID, quantity: 1, equipped: 'permanent-1' });
  const without = { ...state, gymTraining: { receipts: [] } };
  for (const preview of [getNovelWalkQuote, getNovelBikeQuote]) {
    const before = preview(without, 'commercial').energyCost;
    const q = preview(state, 'commercial');
    expect(q.regularTraining).toBe(true);
    expect(q.energyCost).toBeCloseTo(before * .75, 1);
  }
  expect(getNovelTravelQuote(state, 'commercial').energyCost).toBe(getNovelTravelQuote(without, 'commercial').energyCost);
  const parsed = parseState(enableProtagonists(state));
  const spirits = parsed.protagonists!.strategy!.people;
  expect(spirits.soyo.spirits.filter(row => row.id === REGULAR_TRAINING_ID)).toHaveLength(1);
  expect(spirits.sakiko.spirits.some(row => row.id === REGULAR_TRAINING_ID)).toBe(false);
  const switched = reduceState(parsed, { type: 'switch_protagonist', target: 'sakiko' });
  expect(gymTrainingProgress(switched, 'sakiko').active).toBe(false);
  const expiry = { ...state, clock: { day: 15, hour: 10, minute: 0 } };
  expect(gymTrainingProgress(expiry, 'soyo').active).toBe(false);
  expect(parseState(enableProtagonists(expiry)).protagonists!.strategy!.people.soyo.spirits).toEqual([]);
});

it('does not accept future or duplicate daily receipts', () => {
  const clock = { day: 2, hour: 10, minute: 0 };
  expect(() => parseGymTraining({ receipts: [{ owner: 'soyo', at: 2041 }] }, clock)).toThrow();
  expect(() => parseGymTraining({ receipts: [{ owner: 'soyo', at: 30 }, { owner: 'soyo', at: 60 }] }, clock)).toThrow();
});


it('restores health and energy at a new game day, but not on reload or same-day waiting', () => {
  const state = createInitialState();
  state.player.health = 50;
  state.player.energy = 50;
  for (const day of [5, 6, 7]) {
    state.clock = { day, hour: 10, minute: 0 };
    state.gymTraining = recordGymTraining(state, 'soyo');
  }
  state.clock = { day: 7, hour: 23, minute: 59 };
  const base = { ...state };
  delete base.gymTraining;
  const action = { type: 'wait', minutes: 1 } as const;
  const control = reduceState(base, action);
  const after = reduceState(state, action);
  expect(after.player.health - control.player.health).toBe(4);
  expect(after.player.energy - control.player.energy).toBe(10);
  expect(parseState(JSON.parse(JSON.stringify(after))).player).toEqual(after.player);
  const again = reduceState(after, action), controlAgain = reduceState(control, action);
  expect(again.player.health - controlAgain.player.health).toBe(4);
  expect(again.player.energy - controlAgain.player.energy).toBe(10);
});

it('reduces the existing weather health roll for the trained owner on outdoor exertion', () => {
  const state = createInitialState();
  for (const day of [5, 6, 7]) {
    state.clock = { day, hour: 10, minute: 0 };
    state.gymTraining = recordGymTraining(state, 'soyo');
  }
  state.locationId = 'sports';
  state.interior = null;
  const weather = { id: 'storm', day: 7 } as const;
  state.weather = weather;
  state.player.health = 45;
  const threshold = WEATHER_EFFECTS.storm.outdoorHealthChance;
  let exposed: typeof state | undefined;
  for (let hour = 11; hour < 21 && !exposed; hour++) for (let minute = 0; minute < 60; minute++) {
    const clock = { day: 7, hour, minute };
    const roll = exposureRoll(weather, exposureSeed(clock, 'service', 'jog@sports'));
    if (roll >= threshold * TRAINING_EXPOSURE_MULTIPLIER && roll < threshold) {
      exposed = { ...state, clock };
      break;
    }
  }
  expect(exposed).toBeDefined();
  const trained = getLocationServiceQuote(exposed!, 'jog');
  const untrained = getLocationServiceQuote({ ...exposed!, gymTraining: { receipts: [] } }, 'jog');
  expect(trained.blockedReason).toBeNull();
  expect(trained.playerAfter.health - untrained.playerAfter.health).toBe(2);
});
