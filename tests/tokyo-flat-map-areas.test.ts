import { createApp, h } from 'vue';
import { expect, it } from 'vitest';
import MapLayers from '../src/frontend/flat-map/MapLayers.vue';
import { sheets } from '../src/frontend/flat-map/maps';
import { showCampusPin, tokyoAreaLabels, tsukinomoriFootpath } from '../src/frontend/flat-map/tokyo-areas';

it('joins the existing pedestrian approach at the Tokyo bridge and uses separate entrance and plaza pins', () => {
  const { nodes, edges } = sheets.tokyo.graph!;
  const nodeId = (x: number, y: number) => nodes.findIndex(p => p[0] === x && p[1] === y);
  const bridgeStart = nodeId(201.7, -67.3), bridgeEnd = nodeId(173.1, -64.5);
  expect(bridgeStart).toBeGreaterThanOrEqual(0);
  expect(bridgeEnd).toBeGreaterThanOrEqual(0);
  expect(edges.some(([a, b]) => [a, b].includes(bridgeStart) && [a, b].includes(bridgeEnd))).toBe(true);
  expect(tsukinomoriFootpath.slice(2, 4)).toEqual([nodes[bridgeStart], nodes[bridgeEnd]]);
  const pins = sheets.tokyo.pins;
  const gate = pins.find(p => p.id === 'tsukinomori-gate')!;
  const school = pins.find(p => p.id === 'tsukinomori')!;
  expect(gate.kind).toBe('place');
  expect(school.kind).toBe('sight');
  expect(tsukinomoriFootpath[0]).toEqual([gate.x, gate.y]);
  const riverside = pins.find(p => p.id==='city-park')!;
  expect(tsukinomoriFootpath.at(-1)).toEqual([riverside.x,riverside.y]);
  expect([school.x,school.y]).not.toEqual([gate.x,gate.y]);
  const entrance = pins.find(p => p.id === 'asukayama-park')!;
  const fountain = pins.find(p => p.id === 'asukayama')!;
  expect([entrance.x, entrance.y]).not.toEqual([fountain.x, fountain.y]);
});

it('keeps campus overview readable but preserves selected, current and filtered pins', () => {
  for (const scale of [0.64, 1.28]) {
    expect(showCampusPin('library', scale, false, '', '')).toBe(false);
    expect(showCampusPin('library', scale, true, '', '')).toBe(true);
    expect(showCampusPin('library', scale, false, 'library', '')).toBe(true);
    expect(showCampusPin('library', scale, false, '', 'library')).toBe(true);
    expect(showCampusPin('tsukinomori-gate', scale, false, '', '')).toBe(true);
  }
  expect(showCampusPin('library', 2.8, false, '', '')).toBe(true);
  expect(tokyoAreaLabels.find(l => l.text === '星见丘大学')?.minScale).toBeUndefined();
  expect(tokyoAreaLabels.find(l => l.text === '园艺庭院')?.minScale).toBeGreaterThan(3);
});

it('renders Tokyo area outlines in both themes and adds detail only when requested', () => {
  for (const [theme, detail] of [['day', true], ['dark', false]] as const) {
    const el = document.createElement('div');
    const app = createApp({render: () => h('svg', [h(MapLayers, { sheet: sheets.tokyo, theme, detail, streets: detail })])});
    app.mount(el);
    try {
      expect(el.querySelectorAll('[data-map-area]')).toHaveLength(6);
      expect(el.querySelectorAll('[data-map-area-detail]')).toHaveLength(detail ? 6 : 0);
      expect(!!el.querySelector('[data-map-campus-footpath]')).toBe(detail);
      expect(el.querySelector('[data-map-area="tsukinomori"]')?.getAttribute('fill')).toBe(theme === 'day' ? '#dbc5ae' : '#5b454a');
    } finally {
      app.unmount();
    }
  }
});
