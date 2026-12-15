import { createApp, h, nextTick, reactive } from 'vue';
import { expect, it } from 'vitest';
import SwitchFlatMap from '../src/frontend/flat-map/SwitchFlatMap.vue';
import { tokyoAtlas } from '../src/frontend/flat-map/tokyo-atlas';
import { positionOf, sheets } from '../src/frontend/flat-map/maps';
import { switchEndpoint, type ProtagonistSwitchPhase, type SwitchEndpoint } from '../src/frontend/protagonist-switch';
import { SOYO_BEDROOM, SOYO_FOYER, SOYO_HOME } from '../src/runtime/home-floor-plan';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { positionOfMapPresence } from '../src/frontend/flat-map/presence';

const tokyoPin = (id: string) => tokyoAtlas().pins.find(pin => pin.id === id)!;

function mountSwitch(destination: string, roomId?: string) {
  const source: SwitchEndpoint = { protagonist: 'soyo', locationId: 'gate', scene: null, interior: null, mapAnchor: { x: 0, z: 0 } };
  const target: SwitchEndpoint = { ...source, protagonist: 'sakiko', locationId: destination,
    interior: roomId ? { roomId, x: 1, z: 2, yaw: 0, activityId: null, lastStudy: null, lastRest: null } : null };
  return mountEndpoints(source, target);
}

function mountEndpoints(source: SwitchEndpoint, target: SwitchEndpoint) {
  const clock = reactive({ phase: 'ascent' as ProtagonistSwitchPhase, progress: 0, committed: false });
  const el = document.createElement('div');
  const size = reactive({ width: 390, height: 844 });
  const app = createApp({ render: () => h(SwitchFlatMap, { source, target, ...clock, size, day: true }) });
  app.mount(el);
  return { el, app, size, async frame(phase: ProtagonistSwitchPhase, progress: number, committed = false) {
    Object.assign(clock, { phase, progress, committed });
    await nextTick();
    const svg = el.querySelector('svg:last-child')!;
    const [left, top, width, height] = svg.getAttribute('viewBox')!.split(' ').map(Number);
    return { region: svg.getAttribute('data-switch-region'), x: left + width / 2, y: top + height / 2, width };
  } };
}

it('pans before the switch commits; ascent and descent zoom around the two real pins', async () => {
  const { app, frame, el } = mountSwitch('downtown', 'toyokawa-house');
  const a = tokyoPin('gate'), b = tokyoPin('toyokawa-house');
  try {
    const close = await frame('ascent', 0), high = await frame('ascent', 1);
    expect(close.x).toBeCloseTo(a.x);
    expect(high.width).toBeGreaterThan(close.width);
    expect(await frame('traverse', 0)).toEqual(high);
    const mid = await frame('traverse', .5);
    expect(mid.x).toBeCloseTo((a.x + b.x) / 2);
    expect(mid.y).toBeCloseTo((a.y + b.y) / 2);
    const arrived = await frame('traverse', 1);
    expect(arrived.x).toBeCloseTo(b.x);
    expect(arrived.y).toBeCloseTo(b.y);
    expect(await frame('descent', 0, true)).toEqual(arrived);
    expect((await frame('descent', 1, true)).width).toBeCloseTo(close.width);
    expect((await frame('fade', .5, false)).x).toBeCloseTo(a.x); // save failed
    expect(el.querySelector('canvas')).toBeNull();
  } finally { app.unmount(); }
});

it('draws the native Tokyo streets and passive labels at phone and desktop sizes', async () => {
  const { app, el, frame, size } = mountSwitch('ring-entrance');
  try {
    expect(tokyoPin('gate').x).not.toBe(positionOf('gate')!.pin.x);
    for (const [width, height] of [[320, 568], [1440, 900]]) {
      Object.assign(size, { width, height });
      const mid = await frame('traverse', .5);
      expect(mid.x).toBeCloseTo((tokyoPin('gate').x + tokyoPin('ring-entrance').x) / 2);
      expect(el.querySelectorAll('[data-tokyo-atlas]')).toHaveLength(1);
      expect(el.querySelectorAll('[data-tokyo-school]')).toHaveLength(4);
      expect(el.querySelector('[data-tokyo-annotations]')).not.toBeNull();
      expect(el.querySelector('[data-map-campus-footpath], [role="button"], [tabindex], button, canvas')).toBeNull();
    }
  } finally { app.unmount(); }
});

it.each([
  ['paris', 'cdg-airport'],
  ['beijing', 'beijing-beijing-station'],
  ['california', 'sfo-airport'],
] as const)('uses the world sheet before descending into %s at %s', async (region, id) => {
  const { app, frame, el } = mountSwitch(id);
  const tokyo = sheets.world.pins.find(p => p.id === 'tokyo')!;
  const destination = sheets.world.pins.find(p => p.id === region)!;
  const pin = positionOf(id)!.pin;
  try {
    expect((await frame('ascent', 0)).region).toBe('tokyo');
    expect(el.querySelector('[data-tokyo-atlas]')).not.toBeNull();
    const mid = await frame('traverse', .5);
    expect(mid.region).toBe('world');
    expect(mid.x).toBeCloseTo((tokyo.x + destination.x) / 2);
    expect(mid.y).toBeCloseTo((tokyo.y + destination.y) / 2);
    expect(el.querySelector('[data-atlas-layers]')).toBeNull();
    expect((await frame('waiting', 0, true)).x).toBeCloseTo(destination.x);
    const landed = await frame('descent', 1, true);
    expect(landed.region).toBe(region);
    expect(landed.x).toBeCloseTo(pin.x);
    expect(landed.y).toBeCloseTo(pin.y);
    expect(el.querySelector('[data-atlas-layers]')).not.toBeNull();
    expect(el.querySelector('[data-tokyo-atlas]')).toBeNull();
  } finally { app.unmount(); }
});

it('stays in Tokyo when switching out of and back into Soyo’s saved bedroom', async () => {
  const walk = (state: ReturnType<typeof createInitialState>, locationId: string) =>
    reduceState(state, { type: 'novel_travel', locationId });
  const street = walk(enableProtagonists(createInitialState()), SOYO_HOME);
  const foyer = reduceState(street, { type: 'enter_interior', roomId: SOYO_HOME });
  expect(foyer.interior?.roomId).toBe(SOYO_FOYER);
  const bedroom = walk(walk(foyer, SOYO_HOME), SOYO_BEDROOM);
  const pin = tokyoPin(SOYO_HOME);
  expect(bedroom.locationId).toBe(SOYO_BEDROOM);
  expect(positionOf(SOYO_BEDROOM)).toBeUndefined();
  for (const place of [street, foyer, bedroom]) expect(positionOfMapPresence(place)?.pin.id).toBe(SOYO_HOME);

  const emma = reduceState(bedroom, { type: 'switch_protagonist', target: 'emma' });
  for (const [state, from, to] of [[bedroom, 'soyo', 'emma'], [emma, 'emma', 'soyo']] as const) {
    const { app, frame, el } = mountEndpoints(switchEndpoint(state, from), switchEndpoint(state, to));
    try {
      const ascent = await frame('ascent', 0);
      expect(ascent.region).toBe('tokyo');
      if (from === 'soyo') expect(ascent.x).toBeCloseTo(pin.x);
      expect((await frame('traverse', .5)).region).toBe('tokyo');
      expect(el.querySelector('[data-switch-region="world"]')).toBeNull();
      const descent = await frame('descent', 1, true);
      expect(descent.region).toBe('tokyo');
      if (to === 'soyo') expect(descent.x).toBeCloseTo(pin.x);
    } finally { app.unmount(); }
  }
  const back = parseState(reduceState(emma, { type: 'switch_protagonist', target: 'soyo' }));
  expect(back.interior).toEqual(bedroom.interior);
  expect(back.scene).toEqual(bedroom.scene);
  expect(back.clock).toEqual(bedroom.clock);
});

it('does not draw a global flight when the other endpoint has no map pin', async () => {
  const { app, frame } = mountSwitch('city-roads');
  const gate = tokyoPin('gate');
  try {
    const mid = await frame('traverse', .5);
    expect(mid.region).toBe('tokyo');
    expect(mid.x).toBeCloseTo(gate.x);
    expect((await frame('descent', 1, true)).x).toBeCloseTo(gate.x);
  } finally { app.unmount(); }
});
