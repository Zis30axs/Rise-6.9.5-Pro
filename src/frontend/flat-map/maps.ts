import { beijingTravelLeg } from '../../runtime/beijing';
import { internationalLeg } from '../../runtime/california';
import { londonPlaces } from '../../runtime/london';
import { moscowPlaces } from '../../runtime/moscow';
import { highSchools, highSchoolPins, highSchoolStopPins, highSchoolStreetId, highSchoolWalk, schoolStreetLeg } from '../../runtime/high-schools';
import { universityWalk } from '../../runtime/university-walks';
import { universityPins, universityStreetId } from '../../runtime/university-campus';
import { shopPin } from '../../runtime/edogawa';
import data from './data.json';
import { budokanPins } from '../../runtime/budokan';
import { marketStreetPin } from '../../runtime/market-street';
import { fortuneKioskPin } from '../../runtime/fortune-kiosk-data';
import { asukayamaWestEntrance, kandaRiversideEntrance, tokyoCampusExterior } from './tokyo-areas';
export type Region = keyof typeof data;
export type Pin = {
  id: string; name: string; x: number; y: number;
  group: string; kind: string; cat?: string; sub?: string; desc?: string; visitPlaceId?: string;
  icon?: string; priority?: number; short?: string;
};
export type RoadLabel = { name: string; pts: number[][]; tier: string; minZoom?: number; code?: string };
export type RoadShield = { code: string; x: number; y: number; kind: string };
export type DistrictMark = { id: string; name: string; x: number; y: number };
export type RouteEdge = { from: string; to: string; minutes: number; method: string; pts: number[][] };
export type AtlasLayer = {
  type: string; d: string; color?: string; rule?: 'nonzero' | 'evenodd'; width?: number;
};
export type MapSheet = {
  name: string;
  subtitle?: string;
  base?: string;
  water?: string;
  /** Ordered passes matter: islands cut through water, then bridges cross it. */
  atlasLayers?: AtlasLayer[];
  /** Everything the sheet draws; panning stays inside it. */
  bounds: number[];
  /** Opening frame when it differs from bounds, e.g. Paris opens on the city and pans out to the airport. */
  view?: number[];
  layers: Record<string, string>;
  pins: Pin[];
  roads?: RoadLabel[];
  shields?: RoadShield[];
  /** Dense, winding road data: keep road names and badges off the markers. */
  declutter?: boolean;
  districts?: DistrictMark[];
  routeGraph?: RouteEdge[];
  graph?: { nodes: number[][]; edges: number[][] };
};
type AtlasSource = Omit<MapSheet, 'layers' | 'routeGraph'> & {
  atlasLayers: AtlasLayer[];
  routeGraph: (Pick<RouteEdge, 'from' | 'to' | 'pts'> & Partial<Pick<RouteEdge, 'minutes' | 'method'>>)[];
};

function regionalSheet(source: AtlasSource, enabledPlaces?: readonly { id: string; name: string; subtitle: string; description: string }[]): MapSheet {
  const promoted = enabledPlaces ? new Map(enabledPlaces.map(place => [place.id, place])) : null;
  const pins = source.pins.map(pin => {
    const place = promoted?.get(pin.id);
    return place ? { ...pin, kind: 'place', name: place.name, sub: place.subtitle, desc: place.description } : pin;
  });
  // Keep the native layer dictionary for consumers that don't paint individual passes.
  const layers: Record<string, string> = {};
  for (const { type, d } of source.atlasLayers) {
    const key = type === 'park' ? 'green' : type;
    layers[key] = (layers[key] ?? '') + d;
  }

  // Playable edges carry geometry only. Never turn map coordinates or preview
  // timings into prices, permissions or settlement; those belong to the runtime.
  const routeGraph = source.routeGraph.flatMap(edge => {
    const { from, to, pts } = edge;
    const leg = beijingTravelLeg(from, to) ?? internationalLeg(from, to) ?? (promoted ? edge : null);
    if (leg?.minutes == null || !leg.method) return [];
    return [{ from, to, pts, minutes: leg.minutes, method: leg.method }];
  });
  return { ...source, pins, layers, routeGraph };
}

// These are map-only anchors; place IDs, world coordinates, and travel costs are unchanged.
const tokyoPinAnchors: Readonly<Record<string, readonly [number, number]>> = {
  'tsukinomori-gate': tokyoCampusExterior,
  tsukinomori: [203,-125],
  'city-park': kandaRiversideEntrance,
  'asukayama-park': asukayamaWestEntrance,
};
export const sheets: Record<Region, MapSheet> = {
  world: data.world,
  beijing: regionalSheet(data.beijing),
  california: regionalSheet(data.california),
  london: regionalSheet(data.london, londonPlaces),
  moscow: regionalSheet(data.moscow, moscowPlaces),
  paris: regionalSheet(data.paris),
  tokyo: {
    ...data.tokyo,
    pins: [
      ...data.tokyo.pins.map(pin => {
        if (pin.id === marketStreetPin.id) return marketStreetPin;
        const anchor = tokyoPinAnchors[pin.id];
        return anchor ? { ...pin, x: anchor[0], y: anchor[1] } : pin;
      }),
      ...budokanPins, shopPin, fortuneKioskPin, ...universityPins, ...highSchoolPins, ...highSchoolStopPins,
    ],
  },
};
export const regions: Region[] = ['world', 'tokyo', 'beijing', 'california', 'london', 'moscow', 'paris'];
export const order = ['land', 'pavement', 'subblock', 'green', 'water', 'runway', 'minor', 'road', 'major', 'highway', 'rail', 'trail', 'block', 'landmark'];

const position = new Map<string, { region: Region; pin: Pin }>();
for (const region of regions) {
  for (const pin of sheets[region].pins) {
    if (pin.kind === 'place') position.set(pin.id, { region, pin });
  }
}
export const positionOf = (id: string) => position.get(highSchoolStreetId(universityStreetId(id)));
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export const CAT_COLORS: Record<string, string> = {
  shopping: '#d89b28',
  food: '#ea6828',
  transit: '#3b82f6',
  park: '#1ca672',
  school: '#0ea5e9',
  culture: '#8b5cf6',
  sport: '#0f9d83',
  home: '#64748b',
  medical: '#ef4444',
  office: '#6366f1',
  region: '#14b8a6',
  landmark: '#38bdf8',
};

export function pinColor(p: Pin): string {
  return CAT_COLORS[p.cat || 'landmark'] || '#38bdf8';
}

export function glyph(p: Pin) {
  if (p.kind === 'region') return '◎';
  if (p.cat === 'transit' || /机场|车站|交通站|接驳站|换乘站/.test(p.name)) return '↗';
  if (p.cat === 'park' || /公园|山顶|绿道|山麓|花园|山道|森林/.test(p.name)) return '♧';
  if (p.cat === 'school' || /校园|学校|教学|图书/.test(p.name)) return '▤';
  if (p.cat === 'food') return '☕';
  if (p.cat === 'sport') return '◆';
  if (p.cat === 'shopping' || /店|餐厅|商场|市场|咖啡|小卖/.test(p.name)) return '▣';
  if (p.cat === 'home') return '⌂';
  if (p.cat === 'medical') return '✚';
  return '◆';
}

export function labels(
  pins: { pin: Pin; x: number; y: number }[],
  width: number,
  height: number,
  chosen: string,
  here: string,
  zoom = 1
) {
  const boxes: number[][] = [];
  const limit = zoom >= 3 ? 34 : zoom >= 1.8 ? 24 : 16;
  return pins
    .slice()
    .sort(
      (a, b) =>
        Number(b.pin.id === chosen) * 8 +
        Number(b.pin.id === here) * 4 +
        Number(b.pin.kind === 'place') -
        (Number(a.pin.id === chosen) * 8 +
          Number(a.pin.id === here) * 4 +
          Number(a.pin.kind === 'place'))
    )
    .flatMap((p) => {
      const w = Array.from(p.pin.name).reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 12.5 : 7), 0) + 10;
      for (const side of [1, -1]) {
        const x = side === 1 ? p.x + 13 : p.x - 13 - w;
        const y = p.y - 11;
        if (
          boxes.length >= limit ||
          x < 6 ||
          x + w > width - 6 ||
          y < 6 ||
          y + 22 > height - 6 ||
          boxes.some(([a, b, c, d]) => x < c + 4 && x + w > a - 4 && y < d + 3 && y + 22 > b - 3)
        )
          continue;
        boxes.push([x - 2, y, x + w, y + 22]);
        return [{ ...p, tx: side === 1 ? x : x + w, anchor: (side === 1 ? 'start' : 'end') as 'start' | 'end' }];
      }
      return [];
    });
}

export function solveRoutePath(region: Region, fromId: string, toId: string): number[][] {
  const campus = region === 'tokyo' && (highSchoolWalk(fromId,toId) ?? universityWalk(fromId,toId));
  if (campus) return campus;
  if (region === 'tokyo' && fromId !== 'gate' && toId !== 'gate') {
    const leaving = universityWalk(fromId,'gate'), entering = universityWalk('gate',toId);
    if (leaving || entering) {
      const streets = solveRoutePath(region,leaving ? 'gate' : fromId,entering ? 'gate' : toId);
      return streets.length ? [...(leaving?.slice(0,-1) ?? []),...streets,...(entering?.slice(1) ?? [])] : [];
    }
  }
  if (region === 'tokyo') {
    const from = schoolStreetLeg(fromId), to = schoolStreetLeg(toId);
    if (from || to) {
      const mid = solveRoutePath(region,from?.gate ?? fromId,to?.gate ?? toId);
      return mid.length ? [...(from?.points.slice(1).reverse() ?? []),...mid,...(to?.points.slice(1) ?? [])] : [];
    }
  }
  const sheet = sheets[region];
  const fp = sheet.pins.find((p) => p.id === fromId);
  const tp = sheet.pins.find((p) => p.id === toId);
  if (!fp || !tp || fromId === toId) return [];

  if (region === 'tokyo' && sheet.graph) {
    const { nodes, edges } = sheet.graph;
    const adj: [number, number][][] = Array.from({ length: nodes.length }, () => []);
    for (const [u, v, walk] of edges) {
      const w = Math.hypot(nodes[u][0] - nodes[v][0], nodes[u][1] - nodes[v][1]) * (walk ? 1.05 : 1);
      adj[u].push([v, w]);
      adj[v].push([u, w]);
    }
    const nearest = (x: number, y: number) => {
      let b = 0, bd = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        const d = Math.hypot(nodes[i][0] - x, nodes[i][1] - y);
        if (d < bd) { bd = d; b = i; }
      }
      return b;
    };
    const anchor = (p: Pin) => highSchools.find(s=>s.id+'-gate'===p.id)?.street ?? [p.x,p.y] as const;
    const s = nearest(...anchor(fp)), e = nearest(...anchor(tp));
    const dist = new Float64Array(nodes.length).fill(Infinity);
    const prev = new Int32Array(nodes.length).fill(-1);
    const vis = new Uint8Array(nodes.length);
    dist[s] = 0;
    for (let k = 0; k < nodes.length; k++) {
      let u = -1, best = Infinity;
      for (let i = 0; i < nodes.length; i++) if (!vis[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0 || u === e) break;
      vis[u] = 1;
      for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
    if (dist[e] < Infinity) {
      const mid: number[][] = [];
      for (let cur = e; cur !== -1; cur = prev[cur]) mid.push(nodes[cur]);
      mid.reverse();
      return [[fp.x, fp.y], ...mid, [tp.x, tp.y]];
    }
  }

  if (sheet.routeGraph) return regionalPath(sheet.routeGraph, fromId, toId);

  return [[fp.x, fp.y], [(fp.x + tp.x) / 2, fp.y * 0.35 + ((fp.y + tp.y) / 2) * 0.65], [tp.x, tp.y]];
}

/** A direct service keeps its own geometry. Multi-leg paths are for map browsing only. */
function regionalPath(edges: RouteEdge[], from: string, to: string): number[][] {
  const direct = edges.find(edge => edge.from === from && edge.to === to);
  if (direct) return direct.pts;
  const reverse = edges.find(edge => edge.from === to && edge.to === from);
  if (reverse) return [...reverse.pts].reverse();

  const adjacent = new Map<string, RouteEdge[]>();
  function add(edge: RouteEdge) {
    if (!adjacent.has(edge.from)) adjacent.set(edge.from, []);
    adjacent.get(edge.from)!.push(edge);
  }
  for (const edge of edges) {
    add(edge);
    add({ ...edge, from: edge.to, to: edge.from, pts: [...edge.pts].reverse() });
  }
  const remaining = new Set(adjacent.keys());
  const cost = new Map([[from, 0]]);
  const previous = new Map<string, RouteEdge>();
  while (remaining.size) {
    let current: string | undefined, best = Infinity;
    for (const id of remaining) {
      const minutes = cost.get(id) ?? Infinity;
      if (minutes < best) { current = id; best = minutes; }
    }
    if (!current || current === to) break;
    remaining.delete(current);
    for (const edge of adjacent.get(current)!) {
      const next = best + edge.minutes;
      if (!remaining.has(edge.to) || next >= (cost.get(edge.to) ?? Infinity)) continue;
      cost.set(edge.to, next);
      previous.set(edge.to, edge);
    }
  }
  // No straight-line fallback for disconnected sights, including California exhibits.
  const legs: number[][][] = [];
  for (let id = to; id !== from;) {
    const edge = previous.get(id);
    if (!edge) return [];
    legs.unshift(edge.pts);
    id = edge.from;
  }
  return legs.flatMap((pts, i) => i ? pts.slice(1) : pts);
}
