import { describe, expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import { mapLocationPoint } from '../src/frontend/campus-map-layout';
import FlatMap from '../src/frontend/flat-map/FlatMap.vue';
import { positionOf, sheets, solveRoutePath } from '../src/frontend/flat-map/maps';
import { regionalLayout, type RegionalView } from '../src/frontend/flat-map/regional-layout';
import { positionOfMapPresence } from '../src/frontend/flat-map/presence';
import { districtMapPlaces } from '../src/frontend/map-districts';
import { mapDepartures, mapTrip, submitMapTrip } from '../src/frontend/map-travel';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';
import type { ShellActions, ShellModel, WorldState } from '../src/frontend/types';
import { travelLocalClock } from '../src/runtime/california';
import { getLocationServiceQuote } from '../src/runtime/location-services';
import { validateStoryActions } from '../src/runtime/story-actions';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { hotelAtLocation } from '../src/runtime/hotels';
import { createInitialState, locations, novelDestinations, parseState, reduceState } from '../src/runtime/model';

const inventory = [
  // region, travel destinations, exhibits, undirected local paths
  ['beijing', 33, 0, 48],
  ['california', 15, 7, 17],
  ['paris', 8, 0, 8],
  ['london', 4, 18, 33],
  ['moscow', 5, 26, 49],
] as const;

function savedAt(locationId: string): ShellModel {
  // Pre-atlas overseas saves carry the stable location ID and no Tokyo scene pose.
  const state = createInitialState();
  state.locationId = locationId;
  state.player.balance = 350_000;
  return { state: parseState(JSON.parse(JSON.stringify(state))), busy: false, notice: '' } as ShellModel;
}
const minute = ({ clock }: WorldState) => clock.day * 1440 + clock.hour * 60 + clock.minute;

describe('map-anchored road labels', () => {
  const sheet = { ...sheets.beijing, pins: [], districts: [], roads: [
    { name: '机场高速', tier: 'major', code: 'S12', pts: [[-4000, 0], [0, 0], [4000, 0]] },
  ] };
  const view: RegionalView = { sheet, pins: [], size: { w: 1024, h: 600 }, center: { x: 0, y: 0 },
    scale: 1, zoom: 1, chosen: '', here: '', origin: '', controls: [],
    showLabels: true, showPins: true, showRail: true };

  it.each([390, 1440])('moves names and shields with the road at width %i', w => {
    const base = { ...view, size: { w, h: 480 } };
    const before = regionalLayout(base).labels;
    const after = regionalLayout({ ...base, center: { x: 21, y: -14 } }).labels;
    expect(new Set(before.map(l => l.kind))).toEqual(new Set(['road', 'shield']));
    for (const label of before.filter(l => l.x > 55 && l.x < w - 55)) {
      const moved = after.find(other => other.key === label.key)!;
      expect(moved.x).toBeCloseTo(label.x - 21);
      expect(moved.y).toBeCloseTo(label.y + 14);
      expect(moved.angle).toBe(label.angle);
    }
    expect(regionalLayout({ ...base, center: { x: 2600, y: 0 } }).labels.length).toBeGreaterThan(0);
    expect(regionalLayout({ ...base, showLabels: false }).labels).toHaveLength(0);
  });

  it('hides obstructed labels without relocating their neighbors or changing the saved projection', () => {
    const before = regionalLayout(view).labels;
    const { x, y, key } = before.find(l => l.kind === 'shield')!;
    const blocked = regionalLayout({ ...view, controls: [[x - 2, y - 2, x + 2, y + 2]] }).labels;
    expect(blocked).toEqual(before.filter(l => l.key !== key));
    const zoomed = regionalLayout({ ...view, scale: 1.05 }).labels;
    for (const label of zoomed) {
      const old = before.find(l => l.key === label.key)!;
      expect(label.x - 512).toBeCloseTo((old.x - 512) * 1.05);
    }
    expect(regionalLayout(view).labels).toEqual(before);
  });
});

describe('regional atlas and the existing travel ledger', () => {
  it.each(inventory)('%s: restores saved destinations; exhibits cannot become destinations', async (region, places, sights) => {
    const { pins } = sheets[region];
    expect(pins.filter(p => p.kind === 'place')).toHaveLength(places);
    expect(pins.filter(p => p.kind === 'sight')).toHaveLength(sights);
    expect(new Set(pins.map(p => p.id)).size).toBe(places + sights);
    const campus = new Set(districtMapPlaces('campus').map(p => p.id));
    const origin = savedAt('haneda-airport'), interact = vi.fn(async () => true);
    for (const pin of pins) {
      expect(campus.has(pin.id), pin.id).toBe(false);
      if (pin.kind === 'place') {
        const { state } = savedAt(pin.id);
        expect(state).toMatchObject({ locationId: pin.id, scene: null, interior: null });
        expect(positionOfMapPresence(state)).toEqual({ region, pin });
        expect(locations.find(place => place.id === pin.id)).toMatchObject({ x: 0, y: 0 });
        const adjacent = getAdjacentLocations(state).map(p => p.id).sort();
        const destinations = mapDepartures(pin.id).map(leg => leg.to);
        const hotel = hotelAtLocation(pin.id);
        if (hotel) destinations.push(hotel.lobbyId);
        expect(adjacent, pin.id).toEqual(destinations.sort());
      } else {
        expect(positionOf(pin.id)).toBeUndefined();
        expect(novelDestinations.some(d => d.id === pin.id)).toBe(false);
        expect(mapDepartures(pin.id)).toEqual([]);
        expect(await submitMapTrip(origin, { interact } as unknown as ShellActions, pin.id)).toBe(false);
      }
    }
    expect(interact).not.toHaveBeenCalled();
  });

  it.each(inventory)('%s: every authored path meets both pins and uses the runtime timetable where playable', (region, _places, _sights, count) => {
    const { pins, routeGraph = [] } = sheets[region];
    const coords = new Map(pins.map(p => [p.id, [p.x, p.y]]));
    expect(routeGraph).toHaveLength(count);
    expect(new Set(routeGraph.map(r => [r.from, r.to].sort().join(':'))).size).toBe(count);
    for (const edge of routeGraph) {
      for (const [from, to] of [[edge.from, edge.to], [edge.to, edge.from]]) {
        const path = solveRoutePath(region, from, to);
        expect(path.length).toBeGreaterThan(1);
        expect(path).toEqual(from === edge.from ? edge.pts : [...edge.pts].reverse());
        expect(path[0]).toEqual(coords.get(from));
        expect(path.at(-1)).toEqual(coords.get(to));
        expect(path.every(p => p.length === 2 && p.every(Number.isFinite))).toBe(true);
        const leg = mapDepartures(from).find(route => route.to === to);
        if (leg) expect(leg, from + ' → ' + to).toMatchObject({ minutes: edge.minutes, method: edge.method });
        else expect(['london', 'moscow']).toContain(region);
      }
    }
  });

  it.each([
    ['haneda-airport', 'beijing-beijing-station', 330, 42000, 'flight'],
    ['haneda-airport', 'sfo-airport', 600, 48000, 'flight'],
    ['haneda-airport', 'cdg-airport', 865, 86000, 'flight'],
    ['haneda-airport', 'london-heathrow', 895, 88000, 'flight'],
    ['haneda-airport', 'moscow-svo', 920, 76000, 'flight'],
    ['beijing-bell-drum', 'beijing-shichahai', 12, 0, 'nearby'],
    ['sfo-airport', 'california-sacramento', 125, 4200, 'transit'],
    ['sfo-airport', 'google-canopy', 55, 1450, 'transit'],
    ['cdg-airport', 'paris-roissypole', 12, 0, 'transit'],
    ['paris-arc', 'paris-eiffel', 28, 450, 'transit'],
    ['paris-louvre', 'paris-alexandre', 32, 0, 'nearby'],
  ] as const)('quotes and settles %s ↔ %s at the original duration and fare', (a, b, minutes, fare, kind) => {
    for (const [from, to] of [[a, b], [b, a]]) {
      const m = savedAt(from);
      expect(getAdjacentLocations(m.state)).toContainEqual(expect.objectContaining({ id: to, kind }));
      expect(mapTrip(m, to)).toMatchObject({ minutes, fare, blocked: '' });
      const after = parseState(reduceState(m.state, { type: 'novel_travel', locationId: to }));
      expect(after).toMatchObject({ locationId: to, scene: null, interior: null });
      expect(minute(after) - minute(m.state)).toBe(minutes);
      expect(m.state.player.balance - after.player.balance).toBe(fare);
    }
  });

  it.each([
    ['london', ['london-heathrow', 'london-paddington', 'london-denmark-street', 'london-covent-garden']],
    ['moscow', ['moscow-svo', 'moscow-belorussky', 'moscow-tverskaya', 'moscow-historical-museum', 'moscow-red-square']],
  ] as const)('keeps the %s arrival route connected and returnable', (region, stops) => {
    const path = ['haneda-airport', ...stops, ...[...stops].slice(0, -1).reverse(), 'haneda-airport'];
    let state = savedAt(path[0]).state;
    for (const to of path.slice(1)) {
      const from = state.locationId;
      expect(validateStoryActions([{ type: 'travel', locationId: to }], state)).toMatchObject([{ type: 'travel', locationId: to }]);
      if (from !== 'haneda-airport' && to !== 'haneda-airport') expect(solveRoutePath(region, from, to).length).toBeGreaterThan(1);
      state = parseState(reduceState(state, { type: 'novel_travel', locationId: to }));
      expect(state).toMatchObject({ locationId: to, scene: null, interior: null });
    }
    expect(state.player.balance).toBeLessThan(350_000);
  });

  it('uses Beijing local hours and the same payment in the service and its receipt', () => {
    const { state } = savedAt('beijing-qianmen');
    const id = 'beijing-qianmen-noodles';
    state.clock = { day: 5, hour: 10, minute: 30 }; // 09:30 in Beijing.
    expect(getLocationServiceQuote(state, id).blockedReason).toBeTruthy();
    state.clock.hour = 11;
    expect(getLocationServiceQuote(state, id)).toMatchObject({ blockedReason: null, minutes: 20, price: 480 });
    const next = reduceState(state, { type: 'location_service', serviceId: id });
    expect(next.player.balance).toBe(state.player.balance - 480);
    expect(minute(next) - minute(state)).toBe(20);
  });

  it('rejects fictitious lines and keeps preview-only or multi-stop journeys out of the travel transaction', async () => {
    expect(solveRoutePath('california', 'sfo-airport', 'stanford')).toEqual([]);
    expect(solveRoutePath('paris', 'cdg-airport', 'haneda-airport')).toEqual([]);
    expect(solveRoutePath('london', 'london-heathrow', 'london-anon-school').length).toBeGreaterThan(2);
    expect(solveRoutePath('moscow', 'moscow-svo', 'moscow-red-square').length).toBeGreaterThan(2);
    const interact = vi.fn(async () => true);
    for (const [from, to] of [
      ['london-heathrow', 'london-covent-garden'], ['moscow-svo', 'moscow-red-square'],
      ['haneda-airport', 'beijing-forbidden-city'], ['sfo-airport', 'googleplex'],
      ['sfo-airport', 'california-redding'], ['cdg-airport', 'paris-louvre'],
    ]) {
      const m = savedAt(from), before = JSON.stringify(m.state);
      expect(mapTrip(m, to).blocked).toBeTruthy();
      expect(await submitMapTrip(m, { interact } as unknown as ShellActions, to)).toBe(false);
      expect(JSON.stringify(m.state)).toBe(before);
    }
    expect(interact).not.toHaveBeenCalled();
  });

  it('keeps the Haneda camera anchor, map coordinates and local clocks independent', () => {
    expect(districtMapPlaces('haneda-airport').map(p => p.id)).toContain('haneda-airport');
    expect(mapLocationPoint('haneda-airport')).toEqual({ x: 455, z: 440 });
    expect(positionOf('haneda-airport')).toMatchObject({ region: 'tokyo', pin: { x: -115, y: 226 } });
    expect(positionOf('beijing-beijing-station')).toMatchObject({ region: 'beijing', pin: { x: 963, y: 897 } });
    const clock = { day: 5, hour: 0, minute: 18 };
    expect(travelLocalClock('beijing-beijing-station', clock)).toEqual({ day: 4, hour: 23, minute: 18 });
    expect(travelLocalClock('haneda-airport', clock)).toEqual({ day: 5, hour: 0, minute: 18 });
  });

  it('keeps a manual route separate from travel, then quotes the real departure after reset', async () => {
    const model = savedAt('sfo-airport'), before = JSON.stringify(model.state);
    const interact = vi.fn(async () => true), el = document.createElement('div');
    const app = createApp(FlatMap, { model, actions: { interact } as unknown as ShellActions });
    const click = async (selector: string) => {
      el.querySelector<HTMLButtonElement>(selector)!.click();
      await nextTick();
    };
    const select = async (id: string) => {
      const search = el.querySelector<HTMLInputElement>('.fm-tools input')!;
      search.value = id;
      search.dispatchEvent(new Event('input'));
      await nextTick();
      await click('[data-place="' + id + '"]');
    };
    try {
      app.mount(el);
      await nextTick();
      await select('california-redding');
      expect(el.querySelector<HTMLButtonElement>('[data-quick-transfer]')?.disabled).toBe(false);
      expect(el.querySelector('[data-transfer-via]')?.textContent).toContain('萨克拉门托');
      expect(el.querySelector('[data-transfer-quote]')?.textContent).toMatch(/290 分钟.*¥8100/);
      expect(el.querySelector('[data-atlas-route] path')).not.toBeNull();
      await click('[data-route-origin]');
      await select('california-sacramento');
      expect(el.querySelector('[data-atlas-preview]')).not.toBeNull();
      expect(el.querySelector('[data-atlas-route] path')).not.toBeNull();
      expect(el.querySelector('.fm-go')).toBeNull();
      await select('stanford');
      expect(el.querySelector('[data-atlas-preview]')?.textContent).toContain('暂无连通路线');
      expect(el.querySelector('[data-atlas-route]')).toBeNull();
      expect(el.querySelector('.fm-go')).toBeNull();
      await select('california-sacramento');
      await click('[data-route-origin-reset]');
      expect(el.querySelector('[data-atlas-preview]')).toBeNull();
      expect(el.querySelector('[data-atlas-route] path')).not.toBeNull();
      expect(el.querySelector('[data-trip-method]')?.textContent).toBe('城际铁路');
      expect(el.querySelector('.fm-option[data-mode="direct"] .fm-estimate')?.textContent).toMatch(/125 分钟.*¥4200/);
      expect(JSON.stringify(model.state)).toBe(before);
      expect(interact).not.toHaveBeenCalled();
      await click('.fm-go');
      expect(interact).toHaveBeenCalledExactlyOnceWith({ type: 'novel_travel', locationId: 'california-sacramento' });
    } finally { app.unmount(); }
  });

  it.each(['station', 'west', 'south'])('keeps Beijing %s station artwork tied to its actual save ID', suffix => {
    const id = 'beijing-beijing-' + suffix;
    expect(getNovelBackground(id, 12)).toMatchObject({
      source: 'city-art', id: id + '-day', src: getNovelBackground('beijing-' + suffix, 12).src,
    });
    expect(positionOf('beijing-' + suffix)).toBeUndefined();
  });
});
