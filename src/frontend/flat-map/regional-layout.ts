import { clamp, type MapSheet, type Pin, type RoadLabel } from './maps';

type Point = [number, number];
export type ControlRect = [left: number, top: number, right: number, bottom: number];
export interface RegionalView {
  sheet: MapSheet;
  pins: Pin[];
  center: { x: number; y: number };
  size: { w: number; h: number };
  scale: number;
  zoom: number;
  chosen: string;
  here: string;
  origin: string;
  controls: ControlRect[];
  showLabels: boolean;
  showRail: boolean;
  showPins: boolean;
}
interface Marker {
  pin: Pin;
  x: number;
  y: number;
  size: number;
  dot: boolean;
  label?: { x: number; y: number; text: string; font: number };
}
interface Caption {
  key: string; mapX: number; mapY: number;
  x: number; y: number; angle: number; text: string; font: number;
  width: number; height: number; vertical: boolean;
  kind: 'road' | 'district' | 'shield';
  tone: string;
}
interface Run { points: Point[]; lengths: number[]; length: number }
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Screen-space estimates keep placement deterministic without a canvas or DOM reflow.
const widthOf = (text: string, font: number) => Math.ceil(Array.from(text).reduce((width, ch) =>
  width + (ch.charCodeAt(0) > 255 ? 1.04 : /[MW@]/.test(ch) ? .93 : .66) * font, 0));

interface Anchor extends Caption { dx: number; dy: number }
interface Plan {
  scale: number;
  compact: boolean;
  rail: boolean;
  districts: MapSheet['districts'];
  grid: Map<string, Anchor[]>;
}
// The sheet data is immutable. Keep only the last detail level of each road set.
const plans = new WeakMap<RoadLabel[], Plan>();
const noRoads: RoadLabel[] = [];
const cellAt = (px: number) => Math.floor(px / 256);

function measure(road: RoadLabel, scale: number): Run {
  const points: Point[] = [], lengths: number[] = [];
  let length = 0;
  for (const [x, y] of road.pts) {
    const point: Point = [x * scale, y * scale];
    if (points.length) {
      const step = distance(points[points.length - 1], point);
      if (!step) continue;
      length += step;
    }
    points.push(point);
    lengths.push(length);
  }
  return { points, lengths, length };
}

function pointAt(run: Run, offset: number): Point {
  let lo = 0, hi = run.points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (run.lengths[mid] < offset) lo = mid;
    else hi = mid;
  }
  const f = (offset - run.lengths[lo]) / (run.lengths[hi] - run.lengths[lo]);
  const [a, b] = run.points[lo], [x, y] = run.points[hi];
  return [a + (x - a) * f, b + (y - b) * f];
}

/** Lay out the whole sheet at the smallest scale in the zoom band. No viewport,
 * pin or toolbar can move a name to a different point on its road. */
function labelPlan(sheet: MapSheet, scale: number, compact: boolean, rail: boolean) {
  const roads = sheet.roads ?? noRoads;
  const cached = plans.get(roads);
  if (cached && cached.scale === scale && cached.rail === rail &&
      cached.compact === compact && cached.districts === sheet.districts) return cached.grid;
  // Avoid comparing every pair of labels on long, highly magnified roads.
  const grid = new Map<string, Anchor[]>();
  function place(key: string, kind: Caption['kind'], tone: string, text: string, x: number, y: number, font: number, angle = 0) {
    const badge = kind === 'shield';
    const vertical = !badge && Math.abs(angle) > 1.27 && /^[\u4e00-\u9fff]+$/.test(text);
    const width = vertical ? text.length * (font + 2) + 3 : widthOf(text, font) + (badge ? 12 : 5);
    const height = font + (badge ? 8 : 6);
    const s = Math.abs(Math.sin(angle)), c = Math.abs(Math.cos(angle));
    const dx = (c * width + s * height) / 2, dy = (s * width + c * height) / 2;
    const pad = badge ? 5 : 3;
    const gx = cellAt(x), gy = cellAt(y);
    for (let i = gx - 1; i <= gx + 1; i++) {
      for (let j = gy - 1; j <= gy + 1; j++) {
        const bucket = grid.get(i + ',' + j);
        if (!bucket) continue;
        for (const other of bucket) {
          if (Math.abs(x - other.x) < dx + other.dx + pad && Math.abs(y - other.y) < dy + other.dy + pad) return false;
          if (kind === other.kind && text === other.text && Math.hypot(x - other.x, y - other.y) < 195) return false;
        }
      }
    }
    const rotation = angle * 180 / Math.PI + (vertical && angle < 0 ? 180 : 0);
    const anchor = { key, kind, tone, text, x, y, mapX: x / scale, mapY: y / scale,
      dx, dy, font, angle: rotation, vertical, width, height };
    const cell = gx + ',' + gy;
    if (!grid.has(cell)) grid.set(cell, []);
    grid.get(cell)!.push(anchor);
    return true;
  }

  const lines = roads.map((road, index) => ({ road, index, run: measure(road, scale) }))
    .filter(({ road, run }) => run.length > 38 && (rail || road.tier !== 'rail'))
    .sort((a, b) => b.run.length - a.run.length);
  function nameRoad({ road, index, run }: typeof lines[number], badge: boolean) {
    const text = badge ? road.code : road.name;
    if (!text) return;
    const font = badge ? 10.5 : road.tier === 'rail' ? 11 : road.tier === 'major' ? 11.5 : 10.5;
    const width = widthOf(text, font) + 9;
    if (run.length < (badge ? width : width * 1.24)) return;
    const tone = badge && road.tier !== 'rail' ? (/^(G\d|I[- ]|A\d|M\d)/.test(text) ? 'highway' : 'local') : road.tier;
    // Subdivide by whole-road arc length. Alternating thirds keep existing
    // anchors when doubling the density and interleave route shields with names.
    const level = Math.max(0, Math.floor(Math.log2(run.length / 220)));
    const count = 2 ** level;
    const phase = badge === (level % 2 === 0) ? 2 / 3 : 1 / 3;
    for (let slot = 0; slot < count; slot++) {
      for (const shift of [0, -.1, .1, .2, -.2]) {
        const fraction = (slot + phase + shift) / count;
        const offset = fraction * run.length;
        if (offset < width / 2 || offset > run.length - width / 2) continue;
        const [x, y] = pointAt(run, offset);
        let angle = 0;
        if (!badge) {
          const a = pointAt(run, offset - width / 2), b = pointAt(run, offset + width / 2);
          // Reject hairpins, bridge turns and other spans too curved for a straight label.
          if (distance(a, b) < width * .96 || distance([x, y], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) > 6) continue;
          angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
          if (angle > Math.PI / 2) angle -= Math.PI;
          if (angle < -Math.PI / 2) angle += Math.PI;
          if (Math.abs(angle) > 1.42 && /[\u4e00-\u9fff]/.test(text)) angle = Math.PI / 2;
        }
        const kind = badge ? 'shield' : 'road';
        const key = kind + ':' + index + ':' + text + ':' + fraction.toFixed(8);
        if (place(key, kind, tone, text, x, y, font, angle)) break;
      }
    }
  }
  for (const item of lines) if (item.road.code) nameRoad(item, true);
  for (const district of sheet.districts || []) {
    const tone = /河|湖|海峡|海湾|洋|海岸/.test(district.name) ? 'water' : 'area';
    place('district:' + district.id, 'district', tone, district.name, district.x * scale, district.y * scale, compact ? 14 : 16);
  }
  for (const tier of ['major', 'rail', 'road', 'minor']) {
    for (const item of lines) if (item.road.tier === tier) nameRoad(item, false);
  }
  plans.set(roads, { scale, compact, rail, districts: sheet.districts, grid });
  return grid;
}

export function regionalLayout(view: RegionalView) {
  const { size: { w, h }, center, scale, sheet, chosen, origin, here } = view;
  const compact = w <= 560;
  const project = (x: number, y: number): Point => [(x - center.x) * scale + w / 2, (y - center.y) * scale + h / 2];
  const taken = [...view.controls];
  function free([x, y, right, bottom]: ControlRect, pad = 1) {
    return x >= 4 && y >= 4 && right <= w - 4 && bottom <= h - 4 &&
      !taken.some(([l, t, r, b]) => x < r + pad && right > l - pad && y < b + pad && bottom > t - pad);
  }

  const markers: Marker[] = [], labels: Caption[] = [];
  const island = sheet.pins.some(p=>p.id==='shikine-nobushi');
  const overview = island && scale < .34;
  const prominent = (p: Pin) => p.id === chosen || p.id === origin || p.id === here;
  const priority = (p: Pin) => (p.id === chosen ? 500 : p.id === origin ? 300 : p.id === here ? 200 : 0) + (p.priority ?? 0);
  const matching = new Set(view.pins.map(p => p.id));
  const pins = sheet.pins.filter(p => prominent(p) || (view.showPins && matching.has(p.id)))
    .sort((a, b) => priority(b) - priority(a));
  for (const pin of pins) {
    const [x, y] = project(pin.x, pin.y);
    if (x < 0 || x > w || y < 0 || y > h) continue;
    const secondary = overview && (pin.priority ?? 0)<8 && !prominent(pin) && view.pins.length===sheet.pins.length;
    const base = (compact ? 36 : 41) + Math.log2(view.zoom) * 5 + ((pin.priority || 0) >= 8 ? 6 : 0);
    const size = Math.round((island ? clamp(scale*102+11,26,52) : clamp(base, 24, 56)) + (prominent(pin) ? (overview?5:10) : 0));
    const box: ControlRect = [x - size / 2, y - size * .67, x + size / 2, y + size * .33];
    if (secondary) continue;
    const dot = pin.id !== chosen && !free(box, 3);
    const mark: ControlRect = dot ? [x - 5, y - 5, x + 5, y + 5] : box;
    if (dot && !free(mark)) continue;
    markers.push({ pin, x, y, size, dot });
    taken.push(mark);
  }
  for (const marker of markers) {
    if (marker.dot) continue;
    const { pin, x, y, size } = marker;
    const text = pin.short || pin.name, font = overview ? (prominent(pin)?14:12) : prominent(pin) ? 15 : compact ? 13 : 14;
    const half = widthOf(text, font) / 2 + 4, bottom = y + size * .33 + 13, top = y - size * .67 - 13;
    const shifted = clamp(x, half + 6, w - half - 6);
    for (const [tx, ty] of [[x, bottom], [x + size / 2 + half + 4, y - 5],
      [x - size / 2 - half - 4, y - 5], [x, top], [shifted, bottom], [shifted, top]]) {
      const box: ControlRect = [tx - half, ty - 10, tx + half, ty + 10];
      if (!free(box)) continue;
      marker.label = { x: tx, y: ty, text, font };
      taken.push(box);
      break;
    }
  }
  // Paint the chosen landmark last, above secondary dots.
  markers.reverse();
  if (!view.showLabels || !(scale > 0) || !Number.isFinite(scale)) return { markers, labels };

  const layoutScale = 2 ** (Math.floor(Math.log2(scale) * 4) / 4);
  const grid = labelPlan(sheet, layoutScale, compact, view.showRail);
  const left = cellAt((center.x - w / (2 * scale)) * layoutScale);
  const right = cellAt((center.x + w / (2 * scale)) * layoutScale);
  const top = cellAt((center.y - h / (2 * scale)) * layoutScale);
  const bottom = cellAt((center.y + h / (2 * scale)) * layoutScale);
  for (let i = left; i <= right; i++) {
    for (let j = top; j <= bottom; j++) {
      const bucket = grid.get(i + ',' + j);
      if (!bucket) continue;
      for (const anchor of bucket) {
        const { mapX, mapY, dx, dy } = anchor;
        const [x, y] = project(mapX, mapY);
        // Hide a covered label in place. Never move it to fill a screen-space gap.
        if (free([x - dx, y - dy, x + dx, y + dy], anchor.kind === 'shield' ? 5 : 3)) {
          labels.push({ ...anchor, x, y });
        }
      }
    }
  }
  return { markers, labels };
}
