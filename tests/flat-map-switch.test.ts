import { createApp, h, nextTick, reactive } from 'vue';
import { expect, it } from 'vitest';
import SwitchFlatMap from '../src/frontend/flat-map/SwitchFlatMap.vue';
import { positionOf, sheets } from '../src/frontend/flat-map/maps';
import type { ProtagonistSwitchPhase, SwitchEndpoint } from '../src/frontend/protagonist-switch';

function mountSwitch(destination: string, roomId?: string) {
  const source: SwitchEndpoint = { protagonist: 'soyo', locationId: 'gate', scene: null, interior: null, mapAnchor: { x: 0, z: 0 } };
  const target: SwitchEndpoint = { ...source, protagonist: 'sakiko', locationId: destination,
    interior: roomId ? { roomId, x: 1, z: 2, yaw: 0, activityId: null, lastStudy: null, lastRest: null } : null };
  const clock = reactive({ phase: 'ascent' as ProtagonistSwitchPhase, progress: 0, committed: false });
  const el = document.createElement('div');
  const app = createApp({ render: () => h(SwitchFlatMap, { source, target, ...clock }) });
  app.mount(el);
  return { el, app, async frame(phase: ProtagonistSwitchPhase, progress: number, committed = false) {
    Object.assign(clock, { phase, progress, committed });
    await nextTick();
    const svg = el.querySelector('svg:last-child')!;
    const [left, top, width, height] = svg.getAttribute('viewBox')!.split(' ').map(Number);
    return { region: svg.getAttribute('data-switch-region'), x: left + width / 2, y: top + height / 2, width };
  } };
}

it('pans before the switch commits; ascent and descent zoom around the two real pins', async () => {
  const { app, frame, el } = mountSwitch('downtown', 'toyokawa-house');
  const a = positionOf('gate')!.pin, b = positionOf('toyokawa-house')!.pin;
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

it('uses world pins between different local sheets and descends onto the airport pin', async () => {
  const { app, frame } = mountSwitch('cdg-airport');
  const tokyo = sheets.world.pins.find(p => p.id === 'tokyo')!, paris = sheets.world.pins.find(p => p.id === 'paris')!;
  try {
    expect((await frame('ascent', 0)).region).toBe('tokyo');
    const mid = await frame('traverse', .5);
    expect(mid.region).toBe('world');
    expect(mid.x).toBeCloseTo((tokyo.x + paris.x) / 2);
    expect((await frame('waiting', 0, true)).x).toBeCloseTo(paris.x);
    const landed = await frame('descent', 1, true);
    expect(landed.region).toBe('paris');
    expect(landed.x).toBeCloseTo(positionOf('cdg-airport')!.pin.x);
  } finally { app.unmount(); }
});
