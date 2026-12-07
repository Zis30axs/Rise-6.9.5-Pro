import { createApp } from 'vue';
import { expect, it } from 'vitest';
import { newTramJourneys } from '../src/frontend/interaction-controller';
import TramProgress from '../src/frontend/TramProgress.vue';
import { commitStoryTurn, createInitialState, getNovelTramQuote, parseState, reduceState } from '../src/runtime/model';
import type { GeneratedStory, TramJourney } from '../src/frontend/types';

it('uses the departure weather and actual stops, including when the ride crosses dusk', () => {
  const state = createInitialState();
  state.locationId = 'bus-stop';
  state.clock = { day: 1, hour: 16, minute: 59 };
  state.weather = { day: 1, id: 'rain' };
  getNovelTramQuote(state, 'commercial');
  expect(newTramJourneys(state, state)).toEqual([]);
  const ridden = reduceState(state, { type: 'novel_travel', locationId: 'commercial', mode: 'tram' });
  const saved = parseState(JSON.parse(JSON.stringify(ridden)));
  expect(saved.clock.hour).toBe(17);
  expect(newTramJourneys(state, saved).map(item => item.journey)).toEqual([
    { from: '南门交通站', to: '东池袋', departureHour: 16, weather: 'rain' },
  ]);
  expect(newTramJourneys(saved, saved)).toEqual([]);
  const walked = reduceState(state, { type: 'novel_travel', locationId: 'commercial', mode: 'walk' });
  expect(newTramJourneys(state, walked)).toEqual([]);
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
  expect(newTramJourneys(start, end).map(item => item.journey.to)).toEqual(['东池袋', '南门交通站']);
  expect(newTramJourneys(end, commitStoryTurn(end, input, reply, ids))).toEqual([]);
});

it.each([
  [12, 'sunny', 'day', 'false'], [12, 'rain', 'day', 'true'],
  [17, 'cloudy', 'dusk', 'false'], [18, 'storm', 'dusk', 'true'],
  [23, 'sunny', 'night', 'false'], [3, 'rain', 'night', 'true'],
] as const)('renders the train with the matching light and rail progress at %i in %s', (hour, weather, time, rain) => {
  const journey: TramJourney = { from: '南门交通站', to: '东池袋', departureHour: hour, weather };
  const target = document.createElement('div');
  const app = createApp(TramProgress, { journey, progress: 75 });
  try {
    app.mount(target);
    const bar = target.querySelector<HTMLElement>('[role=progressbar]')!;
    expect(bar.dataset.time).toBe(time);
    expect(bar.dataset.rain).toBe(rain);
    expect(bar.getAttribute('aria-valuenow')).toBe('75');
    expect(bar.style.getPropertyValue('--trip-position')).toBe('75%');
    expect(bar.querySelector('.tram-car svg')).toBeTruthy();
    expect(bar.textContent).toContain('南门交通站');
  } finally { app.unmount(); }
});
