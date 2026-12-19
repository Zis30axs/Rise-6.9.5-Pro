import { createApp } from 'vue';
import { expect, it } from 'vitest';
import { interactionJourney, newTransitJourneys } from '../src/frontend/interaction-controller';
import { recordedRide } from '../src/frontend/travel-art/route';
import TransitProgress from '../src/frontend/TransitProgress.vue';
import { commitStoryTurn, createInitialState, getNovelTravelQuote, getNovelTramQuote, parseState, reduceState } from '../src/runtime/model';
import type { GeneratedStory, TransitJourney } from '../src/frontend/types';

it('uses the departure weather and actual stops, including when the ride crosses dusk', () => {
  const state = createInitialState();
  state.locationId = 'bus-stop';
  state.clock = { day: 1, hour: 16, minute: 59 };
  state.weather = { day: 1, id: 'rain' };
  getNovelTramQuote(state, 'commercial');
  expect(newTransitJourneys(state, state)).toEqual([]);
  const ridden = reduceState(state, { type: 'novel_travel', locationId: 'commercial', mode: 'tram' });
  const saved = parseState(JSON.parse(JSON.stringify(ridden)));
  expect(saved.clock.hour).toBe(17);
  expect(newTransitJourneys(state, saved).map(item => item.journey)).toEqual([
    { kind: 'tram', from: '南门交通站', to: '东池袋', departureHour: 16, weather: 'rain' },
  ]);
  expect(newTransitJourneys(saved, saved)).toEqual([]);
  const walked = reduceState(state, { type: 'novel_travel', locationId: 'commercial', mode: 'walk' });
  expect(newTransitJourneys(state, walked)).toEqual([]);
});

it('reports every settled narrative ride in order, including a round trip, without replaying a saved turn', () => {
  const start = createInitialState();
  start.locationId = 'bus-stop';
  const input = '我坐轻轨去东池袋，又沿原路坐车回来。';
  const reply: GeneratedStory = { text: input, phoneMessages: [], worldActions: [
    { type: 'travel', mode: 'tram', locationId: 'commercial' },
    { type: 'travel', mode: 'tram', locationId: 'bus-stop' },
  ] };
  const ids = { userId: 'user-tram', assistantId: 'assistant-tram' };
  const end = commitStoryTurn(start, input, reply, ids);
  expect(newTransitJourneys(start, end).map(item => item.journey.to)).toEqual(['东池袋', '南门交通站']);
  expect(newTransitJourneys(end, commitStoryTurn(end, input, reply, ids))).toEqual([]);
});

it('starts the bus at boarding time and excludes fare previews, failed rides and the Metro', () => {
  const state = createInitialState();
  state.locationId = 'bus-stop';
  state.clock = { day: 1, hour: 16, minute: 59 };
  state.weather = { day: 1, id: 'rain' };
  getNovelTravelQuote(state, 'commercial');
  expect(newTransitJourneys(state, state)).toHaveLength(0);
  const ride = { type: 'ride_transit', vehicleId: 'btr82a', stopId: 'commercial' } as const;
  const end = parseState(JSON.parse(JSON.stringify(reduceState(state, ride))));
  expect(end.clock.hour).toBe(17);
  expect(newTransitJourneys(state, end).map(row => row.journey)).toEqual([
    { kind: 'bus', from: '高田校园接驳站', to: '池袋／东池袋站', departureHour: 16, weather: 'rain' },
  ]);
  expect(newTransitJourneys(end, end)).toHaveLength(0);
  const metro = reduceState(state, { ...ride, vehicleId: 'zbd04a', stopId: 'downtown' });
  expect(newTransitJourneys(state, metro)).toHaveLength(0);
  state.player.balance = 0;
  expect(() => reduceState(state, ride)).toThrow();
});

it('keeps the actual transfer stop on a two-bus map trip', () => {
  const start = reduceState(createInitialState(), { type: 'novel_travel', locationId: 'takao-mountain' });
  const end = reduceState(start, { type: 'novel_travel', locationId: 'highland' });
  const receipts = newTransitJourneys(start, end);
  expect(receipts).toHaveLength(2);
  expect(interactionJourney(receipts)).toMatchObject({
    kind: 'bus', from: '高尾山风景区站', via: '高田校园接驳站', to: '高原住宅区坡脚站',
  });
});

it('queues an actual narrative bus ride once and recognizes the return airport shuttle', () => {
  const start = createInitialState();
  start.locationId = 'bus-stop';
  const input = '我乘机场接驳车去羽田。';
  const reply: GeneratedStory = { text: input, phoneMessages: [], worldActions: [{ type: 'travel', locationId: 'haneda-airport' }] };
  const ids = { userId: 'user-shuttle', assistantId: 'assistant-shuttle' };
  const end = commitStoryTurn(start, input, reply, ids);
  const [shuttle] = newTransitJourneys(start, end);
  expect(shuttle.journey.kind).toBe('bus');
  expect(newTransitJourneys(end, commitStoryTurn(end, input, reply, ids))).toHaveLength(0);
  const returned = reduceState(end, { type: 'novel_travel', locationId: 'bus-stop' });
  expect(newTransitJourneys(end, returned)[0].journey).toMatchObject({ kind: 'bus', from: shuttle.journey.to, to: shuttle.journey.from });
});

for (const kind of ['bus', 'tram'] as const) {
  it.each([
    [12, 'sunny', 'day', 'false'], [12, 'rain', 'day', 'true'],
    [17, 'cloudy', 'dusk', 'false'], [18, 'storm', 'dusk', 'true'],
    [23, 'sunny', 'night', 'false'], [3, 'rain', 'night', 'true'],
  ] as const)(`renders the ${kind} with the matching light at %i in %s`, (hour, weather, time, rain) => {
    const journey: TransitJourney = { kind, from: '南门交通站', to: '东池袋', departureHour: hour, weather };
    const target = document.createElement('div');
    const scene = recordedRide('custom', journey).scene!;
    const app = createApp(TransitProgress, { journey, scene, progress: 75, elapsed: 75 });
    try {
      app.mount(target);
      const stage = target.querySelector<HTMLElement>('.transit-progress')!;
      expect(stage.dataset.vehicle).toBe(kind);
      expect(stage.dataset.time).toBe(time);
      expect(stage.dataset.rain).toBe(rain);
      expect(stage.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('75');
      expect(stage.querySelector<HTMLElement>('.transit-travelled')?.style.width).toBe('75%');
      expect(stage.querySelector('[data-traveler="custom"] [data-role="vehicle"]')).toBeTruthy();
      expect(stage.querySelector('[data-role="passenger"]')).toBeTruthy();
      expect(stage.querySelector('.transit-platform, .travel-line')).toBeNull();
      expect(stage.querySelector('.travel-stops')?.textContent).toContain('南门交通站');
    } finally { app.unmount(); }
  });
}
