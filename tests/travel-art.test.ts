import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { GeneratedStory } from '../src/frontend/types';
import { sceneCamera } from '../src/frontend/travel-art/camera';
import { callingSlot, encounterLines } from '../src/frontend/travel-art/lines';
import { planMeeting, sightingStops } from '../src/frontend/travel-art/encounters';
import { streetArt, travelSprite } from '../src/frontend/travel-art/cast';
import { arrivalsAfterSave, movement, storyWithTravel } from '../src/frontend/travel-art/receipts';
import { illustratedJourney } from '../src/frontend/travel-art/route';
import { residents, travelResidents } from '../src/frontend/travel-art/residents';
import { renderScenery } from '../src/frontend/travel-art/scene.js';
import { travelShots } from '../src/frontend/travel-art/shots';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { poppinLineup } from '../src/runtime/poppin-party';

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

it('plays actual trips for a custom protagonist and ignores a no-op', () => {
  const before = atStop();
  const trip = movement(before, reduceState(before, walk), walk, 'custom').journey!;
  expect(trip.scene).toMatchObject({ actor: 'custom', mode: 'walk' });
  expect(encounterLines(trip.scene!, 'bang-mutsumi', 'road').question).toBeTruthy();
  expect(movement(before, before, walk).journey).toBeUndefined();
});

it.each(['soyo01', 'sakiko01', 'emma02', 'custom01'] as const)('plays every shot without sheets for %s', rig => {
  const before = atStop();
  const actor = rig.slice(0, -2) as 'soyo' | 'sakiko' | 'emma' | 'custom';
  const base = movement(before, reduceState(before, walk), walk, actor).journey!.scene!;
  const sprite = { rig, vector: true } as const;
  for (const mode of ['walk', 'bike', 'bus', 'train', 'boat', 'plane', 'taxi'] as const) {
    const scene = { ...base, mode };
    const svg = renderScenery(scene, sprite, 'trip', travelShots(mode).duration, 'data:image/gif;base64,AAAA');
    expect(svg).toContain('id="trip-traveler-front"');
    expect(svg).not.toMatch(/NaN|Infinity|data:image\/gif/);
    if (mode === 'walk' || mode === 'bike') {
      expect(svg).toContain('data-rig="' + actor + '-' + mode + '"');
      expect(svg).toContain('xlink:href="#trip-profile-head"');
    } else expect(svg).toContain('data-role="passenger"');
  }
});

it('illustrates journal-only rides once and keeps the recorded time and stops', () => {
  const before = atStop();
  const after = reduceState(before, { ...walk, mode: 'tram' });
  const arrivals = arrivalsAfterSave(before, after, []);
  expect(arrivals).toHaveLength(1);
  const { journey, id } = arrivals[0];
  expect(journey.scene).toMatchObject({ mode: 'train', mood: 'rain' });
  expect(journey.scene!.from.name).toBe(journey.from);
  expect(journey.scene!.to.name).toBe(journey.to);
  expect(arrivalsAfterSave(before, after, [id])).toEqual([]);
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
  // Without the atlas the same cast is drawn as vectors, including the walker.
  expect(roles(fallback)).toEqual(people);
  expect(fallback).toContain('data-walking="true"');
  expect(fallback).not.toMatch(/pedestrian-atlas|data:image\/gif|NaN|Infinity/);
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

it('places a shop worker by the arrival clock and only keeps IDs on the illustrated trip', () => {
  const before = atStop();
  before.clock = { day: 1, hour: 17, minute: 23 };
  const visit = { ...walk, locationId: 'edogawa-music' };
  const after = reduceState(before, visit);
  const scene = illustratedJourney('sakiko', before, after, visit)!.scene!;
  expect(scene.residents?.destination).toBe('poppin-tae');
  expect(JSON.stringify(scene)).not.toContain('data:image/');
  expect(travelResidents(before, after, scene)).toEqual(scene.residents);
  const closed = { ...after, clock: { day: 1, hour: 19, minute: 30 } };
  expect(travelResidents(before, closed, scene).destination).toBeUndefined();
  expect(travelResidents(before, after, { ...scene, to: { ...scene.to, kind: 'home' } }).destination).toBeUndefined();
  expect(travelResidents(before, after, { ...scene, mode: 'plane' })).toEqual({});
  expect(travelResidents(before, after, { ...scene, from: { ...scene.from, region: 'paris' } })).toEqual({});
});

it('varies the street sighting with the trip, without repeating a resident at an endpoint', () => {
  const state = atStop();
  const base = illustratedJourney('soyo', state, reduceState(state, walk), walk)!.scene!;
  const scene = { ...base, from: { ...base.from, id: 'bookshop' }, to: { ...base.to, id: 'ring-entrance' } };
  const sightings = new Set<string | undefined>();
  for (let minute = 0; minute < 30; minute++) {
    const start = { ...state, clock: { day: 1, hour: 17, minute } };
    const end = { ...start, clock: { ...start.clock, minute: minute + 8 } };
    const cast = travelResidents(start, end, scene);
    expect(cast.departure).toBe('bang-tomori');
    expect(cast.destination).toBe('bang-taki');
    const ids = Object.values(cast);
    expect(new Set(ids).size).toBe(ids.length);
    sightings.add(cast.road);
  }
  expect(sightings.has(undefined)).toBe(true);
  expect(sightings.size).toBeGreaterThan(1);
});

it('can draw local poses independently of the street atlas and restores pedestrians when missing', () => {
  const state = atStop();
  const scene = illustratedJourney('soyo', state, reduceState(state, walk), walk)!.scene!;
  const sprite = travelSprite('soyo')!;
  const art = renderScenery(scene, sprite, 'town', 18.6, undefined, {
    road: { id: 'side-view', src: 'blob:profile', side: true },
    destination: { id: 'front-view', src: 'blob:standing', side: false },
  });
  expect(art).toContain('data-spot="road" data-view="side"');
  expect(art).toContain('data-spot="destination" data-view="front"');
  expect(art).not.toContain('pedestrian-atlas');
  expect(art).not.toMatch(/NaN|Infinity/);
  const ordinary = renderScenery(scene, sprite, 'town', 18.6, 'blob:atlas', {});
  expect(ordinary).toContain('data-passerby=');
  expect(ordinary).not.toContain('data-resident=');
});

it('ships two distinct built-in poses per resident, including the whole Poppin’Party lineup', () => {
  expect(residents).toEqual(expect.arrayContaining(poppinLineup.map(member => member.id)));
  expect(residents).toEqual(expect.arrayContaining(['bang-kokoro', 'bang-mashiro', 'bang-aya', 'bang-himari', 'bang-nanami', 'bang-yukina', 'bang-arale', 'bang-rokka', 'bang-viola', 'bang-nonoka']));
  expect(residents).toHaveLength(23);
  const pictures = new Set<string>();
  for (const id of residents) {
    const art = streetArt({ road: id, destination: id });
    expect(art.road).toMatchObject({ id, side: true });
    expect(art.destination).toMatchObject({ id, side: false });
    expect(art.road!.src).toMatch(/^(data:image\/webp;|.*\.webp(?:\?|$))/);
    expect(art.destination!.src).toMatch(/^(data:image\/webp;|.*\.webp(?:\?|$))/);
    expect(streetArt({ road: id }, 'road').road!.src).toBe(art.destination!.src);
    expect(streetArt({ road: id }, undefined, 'road').road!.src).toBe(art.destination!.src);
    pictures.add(art.road!.src);
    pictures.add(art.destination!.src);
  }
  expect(pictures.size).toBe(residents.length * 2);
});

it('keeps encounters playable without a picture importer in settings', () => {
  const shell = readFileSync('src/frontend/App.vue', 'utf8');
  expect(shell).not.toMatch(/TravelArtSettings|更换双视图|导入双视图|uc-travel-portraits/);
  expect(shell).toContain('<StoryEngineSettings');
  const cast = readFileSync('src/frontend/travel-art/cast.ts', 'utf8');
  expect(cast).not.toMatch(/\.\/wardrobe|unread-city\.travel\.residents|localStorage/);
});

it('selects the four new residents at their scheduled destinations', () => {
  const state = atStop();
  const base = illustratedJourney('soyo', state, reduceState(state, walk), walk)!.scene!;
  for (const [place, ids] of [
    ['circle', ['poppin-kasumi', 'poppin-arisa']],
    ['city-park', ['poppin-rimi']],
    ['street-cafe', ['poppin-saya']],
  ] as const) {
    const scene = { ...base, to: { ...base.to, id: place } };
    const seen = new Set<string>();
    for (let minute = 0; minute < 30; minute++) {
      const before = { ...state, clock: { day: 1, hour: 17, minute } };
      const after = { ...before, locationId: place, clock: { ...before.clock, minute: minute + 8 } };
      const { destination } = travelResidents(before, after, scene);
      if (destination) seen.add(destination);
    }
    for (const id of ids) expect(seen.has(id), id).toBe(true);
  }
});

it('keeps the two possible routes independent when stopping for Mutsumi', () => {
  const start = atStop();
  start.locationId = 'gate';
  start.clock = { day: 1, hour: 17, minute: 0 };
  const end = reduceState(start, walk);
  const scene = illustratedJourney('soyo', start, end, walk)!.scene!;
  scene.residents = { road: 'bang-mutsumi' };
  const [{ person }] = sightingStops(scene);
  const { meeting, faced } = planMeeting(start, end, scene, person);
  expect(meeting.question).toBe('欸？是小睦，要不要看看她？');
  expect(meeting.detail).toContain('神田川');
  expect(meeting.detail + meeting.question).not.toMatch(/LLM|MVU|world_actions|模型|存档|bang-/);
  expect(faced.scene?.encounterId).toBe('bang-mutsumi');
  const direct = reduceState(start, { ...walk, locationId: 'city-park' });
  expect(faced.clock).toEqual(direct.clock);
  expect(faced.player.energy).toBe(direct.player.energy);
  expect(faced.locationId).toBe('city-park');
  expect(start.locationId).toBe('gate');
  expect(end.locationId).toBe('commercial');
  expect(end.scene?.encounterId).toBeFalsy();
  expect(faced.story).toEqual(start.story);
});

it('offers a park resident only on the final platform frame and keeps the paid bus trip on a tap', () => {
  const before = atStop();
  const ride = { type: 'novel_travel', locationId: 'city-park' } as const;
  const arrival = reduceState(before, ride);
  const scene = movement(before, arrival, ride, 'soyo').journey!.scene!;
  expect(scene.mode).toBe('bus');
  const stops = sightingStops(scene);
  expect(stops).toHaveLength(1);
  expect(stops[0]).toMatchObject({ at: 1, person: { slot: 'destination' } });
  expect(['bang-mutsumi', 'poppin-rimi']).toContain(stops[0].person.id);
  expect(stops[0].person.call).toBeUndefined();
  const { meeting, faced } = planMeeting(before, arrival, scene, stops[0].person);
  expect(meeting.detail).toBe('下车后和她打招呼');
  expect(faced.scene?.encounterId).toBe(stops[0].person.id);
  expect(faced.locationId).toBe(arrival.locationId);
  expect(faced.clock).toEqual(arrival.clock);
  expect(faced.player.balance).toBe(arrival.player.balance);
  expect(faced.transit.sequence).toBe(arrival.transit.sequence);
});

it.each(['bus', 'train', 'taxi'] as const)('keeps the %s clear of platform encounters, even for Uika', mode => {
  const state = atStop();
  const base = illustratedJourney('sakiko', state, reduceState(state, walk), walk)!.scene!;
  const scene = { ...base, mode, residents: { departure: 'bang-anon', road: 'bang-mutsumi', destination: 'bang-uika' } as const };
  expect(callingSlot(scene)).toBeUndefined();
  const stops = sightingStops(scene);
  expect(stops.map(stop => stop.person.slot)).toEqual(['departure', 'destination']);
  expect(stops.every(stop => !stop.person.call)).toBe(true);
  expect(stops[1].at).toBe(1);
  expect(() => planMeeting(state, state, scene, { id: 'bang-mutsumi', name: '小睦', slot: 'road' })).toThrow();

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.innerHTML = renderScenery(scene, travelSprite('sakiko')!, 'platform', travelShots(mode).duration,
    undefined, streetArt(scene.residents));
  expect(svg.querySelector('[data-spot="road"]')).toBeNull();
  expect(svg.querySelector('[data-role="platform"] [data-spot="destination"]')).toBeTruthy();
  const times = (role: string) => svg.querySelector('[data-role="' + role + '"]')!.parentElement!
    .querySelector('animate')!.getAttribute('keyTimes')!.split(';').map(Number);
  const platform = times('platform'), vehicle = times('vehicle');
  expect(platform[2]).toBeLessThanOrEqual(vehicle[1]);
  expect(vehicle[4]).toBeLessThanOrEqual(platform[3]);
});

it('reserves the special Uika greeting for Sakiko and never forces a call at departure', () => {
  const start = atStop();
  start.clock = { day: 1, hour: 17, minute: 0 };
  const visit = { ...walk, locationId: 'circle' };
  const end = reduceState(start, visit);
  const scene = illustratedJourney('sakiko', start, end, visit)!.scene!;
  scene.residents = { destination: 'bang-uika' };
  const [{ person }] = sightingStops(scene);
  expect(person.call).toBe('小祥小祥！快过来！');
  const { meeting, faced } = planMeeting(start, end, scene, person);
  expect(meeting.question).toBe('初华…？要不要去一趟？');
  expect(faced.clock).toEqual(end.clock);
  expect(faced.player.balance).toBe(end.player.balance);
  expect(faced.scene?.encounterId).toBe('bang-uika');
  expect(sightingStops({ ...scene, actor: 'soyo' })[0].person.call).not.toBe(person.call);
  expect(sightingStops({ ...scene, residents: { departure: 'bang-uika' } })[0].person.call).toBeUndefined();
  expect(sightingStops({ ...scene, residents: {} })).toEqual([]);
  expect(streetArt({ road: 'bang-uika' }, undefined, 'road').road).toMatchObject({ side: false, calling: true });
});

it('gives each resident a voice, a viewpoint-specific thought and a chance to call out', () => {
  const state = atStop();
  const scene = illustratedJourney('soyo', state, reduceState(state, walk), walk)!.scene!;
  const voices = new Set<string>();
  for (const id of residents) {
    const thoughts = new Set<string>();
    for (const actor of ['soyo', 'sakiko', 'renako', 'emma'] as const) {
      const { voice, question } = encounterLines({ ...scene, actor }, id, 'destination');
      expect(voice + question).not.toMatch(/LLM|MVU|world_actions|模型|存档|bang-/);
      thoughts.add(question);
    }
    expect(thoughts.size).toBeGreaterThanOrEqual(3);
    voices.add(encounterLines(scene, id, 'destination').voice);
    const cast = { ...scene, residents: { destination: id } };
    const days = Array.from({ length: 100 }, (_, day) => callingSlot({ ...cast, day: day + 1 }));
    expect(days).toContain('destination');
    expect(days).toContain(undefined);
  }
  expect(voices.size).toBe(residents.length);
  const priority = { ...scene, actor: 'sakiko' as const, residents: { road: 'bang-anon', destination: 'bang-uika' } as const };
  expect(sightingStops(priority).filter(stop => stop.person.call).map(stop => stop.person.id)).toEqual(['bang-uika']);
});

it('keeps the traveller and a roadside speaker within the same frame on wide and tall screens', () => {
  const state = atStop();
  const base = illustratedJourney('soyo', state, reduceState(state, walk), walk)!.scene!;
  for (const [width, height] of [[320,568],[390,844],[844,390],[1280,800],[1440,900]]) {
    for (const direction of [1,-1] as const) for (const caller of ['road', undefined] as const) {
      const scene = { ...base, direction, residents: { road: 'bang-umiri' } as const };
      const [x,y,w,h] = sceneCamera(scene, 'moving', caller, { width, height }).split(' ').map(Number);
      const speaker = 600 + direction * (caller ? 248 : -304);
      expect(w / h).toBeCloseTo(width / height, 3);
      expect(x).toBeLessThan(Math.min(510, speaker - 70));
      expect(x + w).toBeGreaterThan(Math.max(690, speaker + 70));
      expect(y).toBeLessThan(310);
      expect(y + h).toBeGreaterThan(560);
    }
  }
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
  const state = reduceState(createInitialState(), { type: 'novel_travel', locationId: 'takao-mountain' });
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

it('connects the Chitose posts to the deck and the same quadratic arch throughout a trip', () => {
  const before = atStop();
  const base = illustratedJourney('soyo', before, reduceState(before, walk), walk)!.scene!;
  const bridge = { ...base.to, id: 'chitose-bridge', name: '千登世桥' };
  const park = { ...base.to, id: 'city-park', name: '神田川沿岸公园' };
  const scenes = [
    base,
    { ...base, to: bridge, direction: -1 as const },
    { ...base, from: bridge, mode: 'bike' as const },
    { ...base, to: park },
    { ...base, from: park, to: bridge, mode: 'train' as const },
  ];
  const view = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const scene of scenes) {
    view.innerHTML = renderScenery(scene, travelSprite('soyo')!, 'chitose');
    expect(view.querySelectorAll('[data-landmark="chitose-bridge"]')).toHaveLength(1);
    const landmark = view.querySelector('[data-landmark="chitose-bridge"]')!;
    expect(landmark.textContent?.match(/千登世桥/g)).toHaveLength(1);
    // The train also names its destination on the vehicle, separate from the bridge plaque.
    const onTrain = scene.mode === 'train' && scene.to.id === bridge.id;
    if (onTrain) {
      expect(view.querySelector('[data-role="vehicle"]')?.textContent).toContain(bridge.name);
    }
    expect(view.textContent?.match(/千登世桥/g)).toHaveLength(onTrain ? 2 : 1);
  }
  const span = view.querySelector('[data-landmark="chitose-bridge"]')!;
  const deck = span.querySelector('[data-bridge-part="deck"]')!;
  const soffit = Number(deck.getAttribute('y')) + Number(deck.getAttribute('height'));
  const coordinates = (p: Element) => p.getAttribute('d')!.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
  const [left, y0, , control, right, y1] = coordinates(span.querySelector('[data-bridge-part="arch"]')!);
  const posts = span.querySelectorAll('[data-bridge-part="post"]');
  expect(posts).toHaveLength(11);
  for (const post of posts) {
    const [x, top, footX, bottom] = coordinates(post);
    const t = (x - left) / (right - left);
    expect(footX).toBe(x);
    expect(top).toBe(soffit);
    expect(bottom).toBeCloseTo((1 - t) ** 2 * y0 + 2 * t * (1 - t) * control + t ** 2 * y1);
  }
});

it('escapes labels inside the SVG', () => {
  const before = atStop();
  const scene = illustratedJourney('renako', before, reduceState(before, walk), walk)!.scene!;
  const art = renderScenery({ ...scene, to: { ...scene.to, name: '<script>' } }, travelSprite('renako')!, 'escape');
  expect(art).toContain('&lt;script&gt;');
  expect(art).not.toContain('<script>');
});

it.each(['soyo', 'sakiko', 'renako', 'emma', 'custom'] as const)('separates the two pedalling legs and grips for %s in both directions', actor => {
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
