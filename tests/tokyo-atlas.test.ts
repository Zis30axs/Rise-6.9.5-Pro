import { createApp, nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import FlatMap from '../src/frontend/flat-map/FlatMap.vue';
import { sheets } from '../src/frontend/flat-map/maps';
import { tokyoAtlas, tokyoDrawingPath, tokyoGeometry, tokyoServiceLines, tokyoServiceStops, tokyoTrails } from '../src/frontend/flat-map/tokyo-atlas';
import { tokyoAnnotationLayout } from '../src/frontend/flat-map/tokyo-layout';
import { regionalLayout } from '../src/frontend/flat-map/regional-layout';
import { mapTrip } from '../src/frontend/map-travel';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createInitialState } from '../src/runtime/model';
import { tokyoTramLines, tokyoWalkGeometry } from '../src/runtime/tokyo-mobility';

function inside(x: number, y: number, ring: number[]) {
  let odd = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const yi = ring[i + 1], yj = ring[j + 1];
    if ((yi > y) !== (yj > y) && x < (ring[j] - ring[i]) * (y - yi) / (yj - yi) + ring[i]) odd = !odd;
  }
  return odd;
}

describe('native Tokyo street atlas', () => {
  it('projects every existing address onto land without adding any station or demo travel IDs', () => {
    const { pins, bounds: [left, top, right, bottom] } = tokyoAtlas();
    const { wet } = tokyoGeometry();
    expect(pins.map(p => [p.id, p.kind])).toEqual(sheets.tokyo.pins.map(p => [p.id, p.kind]));
    for (const { id, x, y, priority } of pins) {
      expect(priority, id).toBeGreaterThanOrEqual(0);
      expect(x >= left && y >= top && x <= right && y <= bottom, id).toBe(true);
      expect(wet.some(poly => poly.filter(r => inside(x, y, r)).length % 2), id).toBe(false);
    }
    expect(pins.find(p => p.id === 'tsukinomori')).toMatchObject({ kind: 'sight', visitPlaceId: 'tsukinomori-gate' });
    expect(sheets.tokyo.pins.find(p => p.id === 'haneda-airport')).toMatchObject({ x: -115, y: 226 });
    expect(tokyoDrawingPath('gate', 'cdg-airport')).toEqual([]);
    expect(tokyoDrawingPath('gate', '池袋站')).toEqual([]);
  });

  it('traces existing lines through the projected stops, keeping game IDs intact', () => {
    const stops = tokyoServiceStops(), lines = tokyoServiceLines();
    expect(lines.map(l => l.id)).toEqual(tokyoTramLines.map(l => l.id));
    for (const line of lines) {
      let previous = -1;
      for (const stop of line.stops) {
        const [x, y] = stops.find(s => s.id === stop)!.point;
        const index = line.points.findIndex(([u, v], i) => i > previous && u === x && v === y);
        expect(index, line.id + ':' + stop).toBeGreaterThan(previous);
        previous = index;
      }
    }
    expect(tokyoTrails().filter(t => t.points.length > 1).map(t => t.id)).toEqual(tokyoWalkGeometry.map(t => t.id));
  });

  it('updates station, road, rail and number labels when moving around the city', () => {
    const sheet = tokyoAtlas();
    const visible = (scale: number) => {
      const view = { sheet, pins: sheet.pins, center: { x: 110, y: 427 }, size: { w: 1024, h: 768 },
        scale, zoom: scale / .4, chosen: '', here: 'gate', origin: '', controls: [],
        showLabels: true, showRail: true, showPins: true };
      const art = tokyoAnnotationLayout(view, new Set(), false, false);
      return { stops: art.stations, labels: regionalLayout(art.lines).labels };
    };
    const overview = visible(.4), detail = visible(1.4);
    expect(overview.stops.length).toBeGreaterThan(0);
    expect(overview.labels.some(l => l.kind === 'shield')).toBe(true);
    expect(overview.labels.some(l => l.tone === 'rail')).toBe(true);
    expect(overview.labels.some(l => l.tone === 'major' && l.kind === 'road')).toBe(true);
    expect(detail.labels).not.toEqual(overview.labels);
  });

  it('opens the game card directly, prevents invalid trips and quotes only from the real position', async () => {
    const model = { state: createInitialState(), busy: false, notice: '' } as ShellModel;
    const before = JSON.stringify(model.state), interact = vi.fn(async () => true);
    const el = document.createElement('div');
    const app = createApp(FlatMap, { model, actions: { interact } as unknown as ShellActions });
    const click = async (selector: string) => {
      el.querySelector<HTMLButtonElement>(selector)!.click();
      await nextTick();
    };
    const choose = async (id: string) => {
      const input = el.querySelector<HTMLInputElement>('.fm-tools input')!;
      input.value = id;
      input.dispatchEvent(new Event('input'));
      await nextTick();
      await click('[data-place="' + id + '"]');
    };
    try {
      app.mount(el);
      await nextTick();
      expect(el.querySelector('[data-tokyo-atlas]')).not.toBeNull();
      expect(el.querySelector('canvas, iframe')).toBeNull();
      expect(el.querySelectorAll('[data-tokyo-school]')).toHaveLength(4);
      expect(el.querySelectorAll('[data-tokyo-rail]')).toHaveLength(8);
      await choose('takao-summit');
      expect(el.querySelector<HTMLButtonElement>('[data-quick-transfer]')?.disabled).toBe(false);
      expect(el.querySelector('[data-transfer-via]')?.textContent).toContain('高尾山');
      expect(el.querySelector('[data-mode="direct"]')).toBeNull();
      await choose('ring-entrance');
      const pin = el.querySelector('[data-pin="ring-entrance"]')!;
      expect(pin.querySelector('image')?.getAttribute('href')).toMatch(/^data:image\/svg\+xml/);
      pin.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await nextTick();
      expect(el.querySelector('.fm-detail h3')?.textContent).toContain('RiNG');
      await click('[data-route-origin]');
      await choose('library');
      expect(el.querySelector('[data-atlas-preview]')?.textContent).toContain('地图预览');
      expect(el.querySelector('[data-atlas-route] path')).not.toBeNull();
      expect(el.querySelector('.fm-go')).toBeNull();
      await click('[data-route-origin-reset]');
      expect(el.querySelector('[data-atlas-preview]')).toBeNull();
      expect(el.querySelector('.fm-detail-cta .fm-mode-line strong')?.textContent).toContain(mapTrip(model, 'library').minutes + ' 分钟');
      expect(JSON.stringify(model.state)).toBe(before);
      expect(interact).not.toHaveBeenCalled();
      await click('.fm-go');
      expect(interact).toHaveBeenCalledExactlyOnceWith({ type: 'novel_travel', locationId: 'library' });
    } finally { app.unmount(); }
  });
});
