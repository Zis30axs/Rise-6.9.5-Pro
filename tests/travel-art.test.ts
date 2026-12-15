import { expect, it } from 'vitest';
import type { GeneratedStory } from '../src/frontend/types';
import { travelSprite } from '../src/frontend/travel-art/cast';
import { arrivalsAfterSave, movement, storyWithTravel } from '../src/frontend/travel-art/receipts';
import { illustratedJourney } from '../src/frontend/travel-art/route';
import { renderScenery } from '../src/frontend/travel-art/scene.js';
import { travelShots } from '../src/frontend/travel-art/shots';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';

function atStop() {
  const state = createInitialState();
  state.locationId = 'bus-stop';
  state.clock = { day: 1, hour: 16, minute: 59 };
  state.weather = { day: 1, id: 'rain' };
  return state;
}
const walk = { type: 'novel_travel', locationId: 'commercial', mode: 'walk' } as const;

it.each(['soyo', 'sakiko', 'renako', 'emma'] as const)('uses %s for both poses without leaking the artwork into saves', actor => {
  const before = atStop();
  const after = reduceState(before, walk);
  const { journey } = movement(before, after, walk, actor);
  expect(journey?.scene).toMatchObject({ actor, mode: 'walk', mood: 'rain' });
  const svg = renderScenery(journey!.scene!, travelSprite(actor)!, 'sample');
  expect(svg).toContain('data-rig="' + actor + '-walk"');
  expect(svg).toContain('id="sample-traveler-front"');
  expect(svg).toContain('data-pose="side"');
  expect(svg).not.toContain('xlink:href="#traveler-');
  expect(JSON.stringify(parseState(after))).not.toContain('data:image/');
});

it('leaves a custom character and a no-op alone', () => {
  const before = atStop();
  expect(movement(before, reduceState(before, walk), walk, 'custom').journey).toBeUndefined();
  expect(movement(before, before, walk).journey).toBeUndefined();
});

it('keeps a single street cast for a journey and rotates walkers across days', () => {
  const before = atStop();
  const base = illustratedJourney('renako', before, reduceState(before, walk), walk)!.scene!;
  const scene = { ...base, mood: 'sun' as const, to: { ...base.to, id: 'bookshop', name: '街角书店' } };
  const draw = (day: number, atlas = 'blob:people') =>
    renderScenery({ ...scene, day }, travelSprite('renako')!, 'street', 18.6, atlas);
  const roles = (svg: string) => Array.from(svg.matchAll(/data-passerby="(\w+)"/g), match => match[1]);
  const art = draw(1);
  expect(base.day).toBe(before.clock.day);
  expect(art.match(/xlink:href="blob:people"/g)).toHaveLength(1);
  expect(art).toContain('xlink:href="#street-pedestrian-atlas"');
  const people = roles(art);
  expect(people).toContain('reader');
  expect(new Set(people).size).toBe(people.length);
  expect(roles(draw(1))).toEqual(people);
  const walker = (names: string[]) => names.find(name => name === 'jogger' || name === 'backpacker');
  expect(walker(people)).toBeDefined();
  expect(walker(roles(draw(2)))).not.toBe(walker(people));
  const fallback = draw(1, 'data:image/gif;base64,AA==');
  expect(fallback).not.toContain('data-passerby');
  expect(fallback).toContain('data-rig="renako-walk"');
});

it('keeps flight bystanders on the two terminal platforms', () => {
  const before = atStop();
  const base = illustratedJourney('soyo', before, reduceState(before, walk), walk)!.scene!;
  const scene = { ...base, mode: 'plane' as const, mood: 'sun' as const };
  const svg = renderScenery(scene, travelSprite('soyo')!, 'airport', travelShots('plane').duration, 'blob:people');
  expect(svg.match(/data-passerby="\w+"/g)).toEqual(['data-passerby="traveler"', 'data-passerby="tourist"']);
  expect(svg).not.toContain('data-walking="true"');
});

it('distinguishes boarding the shuttle, flying and taking the train at the destination', () => {
  let state = atStop();
  state.player.balance = 150000;
  for (const [locationId, mode] of [['haneda-airport', 'bus'], ['sfo-airport', 'plane'],
    ['california-sacramento', 'train'], ['sfo-airport', 'train'], ['haneda-airport', 'plane']]) {
    const move = { type: 'novel_travel', locationId } as const;
    const end = reduceState(state, move);
    const { journey, covered } = movement(state, end, move);
    expect(journey?.scene).toMatchObject({ mode, from: { id: state.locationId }, to: { id: locationId } });
    expect(arrivalsAfterSave(state, end, covered)).toEqual([]);
    state = end;
  }
  expect(travelShots('plane').shots.map(shot => shot.name)).toEqual([
    'departure', 'departing', 'cabin', 'approaching', 'destination',
  ]);
});

it('keeps the change of bus in a single illustration', () => {
  const state = createInitialState();
  state.locationId = 'takao-mountain';
  const move = { type: 'novel_travel', locationId: 'highland' } as const;
  const end = reduceState(state, move);
  const { covered, journey } = movement(state, end, move);
  expect(journey).toMatchObject({ via: '高田校园接驳站', scene: { mode: 'bus' } });
  expect(covered).toHaveLength(2);
  expect(arrivalsAfterSave(state, end, covered)).toEqual([]);
});

it('plays story movements in order and suppresses the corresponding raw receipts and turn retries', () => {
  const state = atStop();
  const text = '我坐轻轨去东池袋，又沿原路坐车回来。';
  const reply: GeneratedStory = { text, phoneMessages: [], worldActions: [
    { type: 'travel', mode: 'tram', locationId: 'commercial' },
    { type: 'travel', mode: 'tram', locationId: 'bus-stop' },
  ] };
  const ids = { userId: 'user-tram', assistantId: 'assistant-tram' };
  const { next, trips } = storyWithTravel(state, text, reply, ids);
  expect(arrivalsAfterSave(state, next, [], trips).map(r => r.journey.scene?.to.id)).toEqual(['commercial', 'bus-stop']);
  expect(storyWithTravel(next, text, reply, ids).trips.receipts).toEqual([]);
});

it('escapes labels inside the SVG', () => {
  const before = atStop();
  const scene = illustratedJourney('renako', before, reduceState(before, walk), walk)!.scene!;
  const art = renderScenery({ ...scene, to: { ...scene.to, name: '<script>' } }, travelSprite('renako')!, 'escape');
  expect(art).toContain('&lt;script&gt;');
  expect(art).not.toContain('<script>');
});

it.each(['soyo', 'sakiko', 'renako', 'emma'] as const)('separates the two pedalling legs and grips for %s in both directions', actor => {
  const before = atStop();
  const base = illustratedJourney(actor, before, reduceState(before, walk), walk)!.scene!;
  for (const direction of [-1, 1] as const) {
    const svg = renderScenery({ ...base, direction, mode: 'bike' }, travelSprite(actor)!, 'bike', travelShots('bike').duration);
    const view = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    view.innerHTML = svg;
    const rig = view.querySelector('[data-rig="' + actor + '-bike"]')!;
    expect(rig.getAttribute('data-facing')).toBe(direction < 0 ? 'left' : 'right');
    const rider = rig.querySelector('[data-cycle-part="rider"]')!;
    for (const side of ['far', 'near']) {
      expect(rider.querySelector('[data-cycle-part="' + side + '-grip"]')).toBeTruthy();
      const leg = rider.querySelector('[data-cycle-part="' + side + '-leg"]')!;
      expect(leg.querySelectorAll('animateTransform[type="translate"]').length).toBeGreaterThanOrEqual(3);
      expect(leg.querySelectorAll('animateTransform[type="rotate"]').length).toBeGreaterThanOrEqual(4);
    }
    expect(rider.innerHTML).not.toContain('#bike-traveler-side"');
    expect(svg).not.toMatch(/NaN|Infinity/);
  }
});
