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

/** Clip each segment to the visible window, merging adjacent visible stretches.
 * Sampling the original segment midpoint loses road names when zoomed in. */
function visibleRuns(road: RoadLabel, project: (x: number, y: number) => Point, w: number, h: number) {
  const runs: Run[] = [];
  for (let i = 1; i < road.pts.length; i++) {
    const [ax, ay] = road.pts[i - 1], [bx, by] = road.pts[i];
    const [x, y] = project(ax, ay), [u, v] = project(bx, by);
    const dx = u - x, dy = v - y, length = Math.hypot(dx, dy);
    if (!length) continue;
    let t0 = 0, t1 = 1;
    for (const [direction, margin] of [[-dx, x - 8], [dx, w - 8 - x], [-dy, y - 8], [dy, h - 8 - y]]) {
      if (!direction) {
        if (margin < 0) { t1 = -1; break; }
      } else if (direction < 0) t0 = Math.max(t0, margin / direction);
      else t1 = Math.min(t1, margin / direction);
    }
    if (t1 <= t0) continue;
    const start: Point = [x + dx * t0, y + dy * t0];
    let run = runs.at(-1);
    if (!run || distance(run.points.at(-1)!, start) > 1) {
      run = { points: [start], lengths: [0], length: 0 };
      runs.push(run);
    }
    run.length += (t1 - t0) * length;
    run.points.push([x + dx * t1, y + dy * t1]);
    run.lengths.push(run.length);
  }
  return runs.filter(run => run.length > 38).map(run => ({ road, run }));
}

function pointAt(run: Run, offset: number): Point {
  let i = 1;
  while (i + 1 < run.points.length && run.lengths[i] < offset) i++;
  const f = (offset - run.lengths[i - 1]) / (run.lengths[i] - run.lengths[i - 1] || 1);
  const [a, b] = run.points[i - 1], [x, y] = run.points[i];
  return [a + (x - a) * f, b + (y - b) * f];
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
  const prominent = (p: Pin) => p.id === chosen || p.id === origin || p.id === here;
  const priority = (p: Pin) => (p.id === chosen ? 500 : p.id === origin ? 300 : p.id === here ? 200 : 0) + (p.priority ?? 0);
  const matching = new Set(view.pins.map(p => p.id));
  const pins = sheet.pins.filter(p => prominent(p) || (view.showPins && matching.has(p.id)))
    .sort((a, b) => priority(b) - priority(a));
  for (const pin of pins) {
    const [x, y] = project(pin.x, pin.y);
    if (x < 0 || x > w || y < 0 || y > h) continue;
    const base = (compact ? 36 : 41) + Math.log2(view.zoom) * 5 + ((pin.priority || 0) >= 8 ? 6 : 0);
    const size = Math.round(clamp(base, 24, 56) + (prominent(pin) ? 10 : 0));
    const box: ControlRect = [x - size / 2, y - size * .67, x + size / 2, y + size * .33];
    const dot = pin.id !== chosen && !free(box, 3);
    const mark: ControlRect = dot ? [x - 5, y - 5, x + 5, y + 5] : box;
    if (dot && !free(mark)) continue;
    markers.push({ pin, x, y, size, dot });
    taken.push(mark);
  }
  for (const marker of markers) {
    if (marker.dot) continue;
    const { pin, x, y, size } = marker;
    const text = pin.short || pin.name, font = prominent(pin) ? 15 : compact ? 13 : 14;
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
  if (!view.showLabels) return { markers, labels };

  function place(kind: Caption['kind'], tone: string, text: string, x: number, y: number, font: number, angle = 0) {
    const badge = kind === 'shield';
    const vertical = !badge && Math.abs(angle) > 1.27 && /^[\u4e00-\u9fff]+$/.test(text);
    const width = vertical ? text.length * (font + 2) + 3 : widthOf(text, font) + (badge ? 12 : 5);
    const height = font + (badge ? 8 : 6);
    const s = Math.abs(Math.sin(angle)), c = Math.abs(Math.cos(angle));
    const dx = (c * width + s * height) / 2, dy = (s * width + c * height) / 2;
    const box: ControlRect = [x - dx, y - dy, x + dx, y + dy];
    if (!free(box, badge ? 5 : 3)) return false;
    taken.push(box);
    const rotation = angle * 180 / Math.PI + (vertical && angle < 0 ? 180 : 0);
    labels.push({ kind, tone, text, x, y, font, angle: rotation, vertical, width, height });
    return true;
  }
  const roads = (sheet.roads || []).filter(road => road.tier !== 'rail' || view.showRail)
    .flatMap(road => visibleRuns(road, project, w, h))
    .sort((a, b) => b.run.length - a.run.length);
  const seen = new Map<string, Point[]>();
  function nameRoad({ road, run }: { road: RoadLabel; run: Run }, badge: boolean) {
    const text = badge ? road.code : road.name;
    if (!text) return;
    const id = (badge ? 'code:' : 'name:') + text, nearby = seen.get(id) || [];
    if (nearby.length >= 2) return;
    const rail = road.tier === 'rail', major = road.tier === 'major';
    const font = badge ? 10.5 : rail ? 11 : major ? 11.5 : 10.5;
    const width = widthOf(text, font) + 9;
    if (run.length < (badge ? width : width * 1.24)) return;
    const tone = badge && !rail ? (/^(G\d|I[- ]|A\d|M\d)/.test(text) ? 'highway' : 'local') : road.tier;
    for (const f of badge ? [.35, .65, .5, .2, .8, .1, .9] : [.53, .8, .22, .4, .65, .1, .9, .3, .7]) {
      const offset = f * run.length, [x, y] = pointAt(run, offset);
      if (nearby.some(point => distance(point, [x, y]) < 460)) continue;
      let angle = 0;
      if (!badge) {
        if (offset < width / 2 || offset > run.length - width / 2) continue;
        const a = pointAt(run, offset - width / 2), b = pointAt(run, offset + width / 2);
        // Reject hairpins, bridge turns and other spans too curved for a straight label.
        if (distance(a, b) < width * .96 || distance([x, y], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) > 6) continue;
        angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
        if (angle > Math.PI / 2) angle -= Math.PI;
        if (angle < -Math.PI / 2) angle += Math.PI;
        if (Math.abs(angle) > 1.42 && /[\u4e00-\u9fff]/.test(text)) angle = Math.PI / 2;
      }
      if (place(badge ? 'shield' : 'road', tone, text, x, y, font, angle)) {
        nearby.push([x, y]);
        seen.set(id, nearby);
        if (run.length < 640 || nearby.length >= 2) break;
      }
    }
  }
  for (const item of roads) if (item.road.code) nameRoad(item, true);
  for (const district of sheet.districts || []) {
    const [x, y] = project(district.x, district.y);
    const tone = /河|湖|海峡|海湾|洋|海岸/.test(district.name) ? 'water' : 'area';
    place('district', tone, district.name, x, y, compact ? 14 : 16);
  }
  for (const tier of ['major', 'rail', 'road', 'minor']) {
    for (const item of roads) if (item.road.tier === tier) nameRoad(item, false);
  }
  return { markers, labels };
}
