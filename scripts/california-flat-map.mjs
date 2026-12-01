// California layers of the 2D map, derived from the sandbox model so both maps show the same coast,
// rivers, woods, towns and highways. `node scripts/california-flat-map.mjs` rewrites the California
// sheet in src/frontend/flat-map/data.json and leaves the pins, districts, routes and landmarks alone.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import polygonClipping from 'polygon-clipping';

export const CALIFORNIA_BOUNDS = [-216, -240, 216, 245];

/** Window where the detailed terrain replaces the outline. Both agree within 0.5 along its edges. */
const BAY = { x0: -168, x1: -81, z0: -52, z1: 8 };
/** The sandbox shader paints terrain below this height as water. */
const WATER_LEVEL = -0.18;

// ---------------------------------------------------------------- model reading

function readModel(glb) {
  const view = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  const jsonLength = view.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + jsonLength)));
  const locate = index => {
    const accessor = gltf.accessors[index], part = gltf.bufferViews[accessor.bufferView];
    return { accessor, at: 28 + jsonLength + (part.byteOffset ?? 0) + (accessor.byteOffset ?? 0), stride: part.byteStride };
  };
  const vertices = primitive => {
    const { accessor, at, stride } = locate(primitive.attributes.POSITION);
    return Array.from({ length: accessor.count }, (_, k) => [0, 4, 8].map(offset => view.getFloat32(at + k * (stride ?? 12) + offset, true)));
  };
  const triangles = primitive => {
    const points = vertices(primitive), { accessor, at } = locate(primitive.indices);
    const read = i => accessor.componentType === 5123 ? view.getUint16(at + i * 2, true) : view.getUint32(at + i * 4, true);
    return Array.from({ length: accessor.count / 3 }, (_, i) => [points[read(i * 3)], points[read(i * 3 + 1)], points[read(i * 3 + 2)]]);
  };
  const mesh = name => {
    const found = gltf.meshes.find(item => item.name === name);
    if (!found) throw new Error(`California model has no mesh ${name}`);
    return found.primitives;
  };
  return {
    // Material 0 is "Terrain and water".
    terrain: () => gltf.meshes.flatMap(item => item.primitives.filter(part => part.material === 0).flatMap(triangles)),
    triangles: name => mesh(name).flatMap(triangles),
    /** Roads, rivers, fields and walls are built from independent four-vertex faces. */
    quads: name => mesh(name).flatMap(part => {
      const points = vertices(part);
      return Array.from({ length: Math.floor(points.length / 4) }, (_, i) => points.slice(i * 4, i * 4 + 4));
    }),
  };
}

// ---------------------------------------------------------------- geometry

const flat = point => [point[0], point[2]];
const lengthOf = line => line.reduce((sum, [x, y], i) => i ? sum + Math.hypot(x - line[i - 1][0], y - line[i - 1][1]) : 0, 0);
const area = ring => Math.abs(ring.reduce((sum, [x, y], i) => { const [nx, ny] = ring[(i + 1) % ring.length]; return sum + x * ny - nx * y; }, 0)) / 2;

function segmentDistance([x, y], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
const lineDistance = (point, lines) => Math.min(...lines.flatMap(line => line.slice(1).map((end, i) => segmentDistance(point, line[i], end))));

/** Douglas-Peucker on an open line. */
function reduce(line, tolerance) {
  let far = 0, at = 0;
  for (let i = 1; i < line.length - 1; i++) { const d = segmentDistance(line[i], line[0], line.at(-1)); if (d > far) { far = d; at = i; } }
  return far > tolerance ? [...reduce(line.slice(0, at + 1), tolerance).slice(0, -1), ...reduce(line.slice(at), tolerance)] : [line[0], line.at(-1)];
}
function reduceRing(ring, tolerance) {
  const half = Math.floor(ring.length / 2);
  return [...reduce(ring.slice(0, half + 1), tolerance).slice(0, -1), ...reduce([...ring.slice(half), ring[0]], tolerance).slice(0, -1)];
}

/** Marching squares over a grid whose border is below zero: closed boundaries of the positive area. */
function contours({ width, height, value, x, z }) {
  const points = new Map(), links = new Map();
  const crossing = (i1, j1, i2, j2) => {
    const key = `${i1},${j1},${i2},${j2}`;
    if (!points.has(key)) {
      const a = value(i1, j1), b = value(i2, j2), t = a / (a - b);
      points.set(key, [x(i1) + t * (x(i2) - x(i1)), z(j1) + t * (z(j2) - z(j1))]);
    }
    return key;
  };
  const link = (a, b) => { for (const [from, to] of [[a, b], [b, a]]) links.set(from, [...(links.get(from) ?? []), to]); };
  for (let j = 0; j < height - 1; j++) for (let i = 0; i < width - 1; i++) {
    const corners = [value(i, j), value(i + 1, j), value(i + 1, j + 1), value(i, j + 1)];
    const inside = corners.map(item => item > 0);
    const edges = [[i, j, i + 1, j], [i + 1, j, i + 1, j + 1], [i, j + 1, i + 1, j + 1], [i, j, i, j + 1]];
    const cut = [0, 1, 2, 3].filter(e => inside[e] !== inside[(e + 1) % 4]).map(e => crossing(...edges[e]));
    if (cut.length === 2) link(cut[0], cut[1]);
    if (cut.length === 4) {
      // Saddle: the cell centre decides which pair of corners stays connected.
      const joined = (corners.reduce((sum, item) => sum + item, 0) > 0) === inside[0];
      const [top, right, bottom, left] = cut;
      if (joined) { link(top, right); link(bottom, left); } else { link(left, top); link(right, bottom); }
    }
  }
  const rings = [], used = new Set();
  for (const first of links.keys()) {
    if (used.has(first)) continue;
    const ring = [];
    for (let key = first; key !== undefined; key = links.get(key).find(next => !used.has(next))) { used.add(key); ring.push(points.get(key)); }
    if (ring.length > 2) rings.push(ring);
  }
  return rings;
}

/** Nested boundaries alternate between inside and outside, which is exactly an exclusive-or. */
const combine = rings => rings.length ? polygonClipping.xor(...rings.map(ring => [ring])) : [];
/** Rings for one SVG path under the nonzero rule: outlines and holes wind in opposite directions. */
const pathRings = polygons => polygons.flatMap(polygon => polygon.map(ring => ring.slice(0, -1)));

function grid(box, step) {
  const x0 = box.x0 - 2 * step, z0 = box.z0 - 2 * step;
  const width = Math.round((box.x1 - box.x0) / step) + 5, height = Math.round((box.z1 - box.z0) / step) + 5;
  return { width, height, step, x0, z0, x: i => x0 + i * step, z: j => z0 + j * step, edge: (i, j) => i === 0 || j === 0 || i === width - 1 || j === height - 1 };
}

// ---------------------------------------------------------------- land

/** Top surface height minus the water level across the Bay Area window. */
function bayField(triangles) {
  const cells = grid(BAY, 0.2), top = new Float64Array(cells.width * cells.height).fill(-Infinity);
  for (const [a, b, c] of triangles) {
    const den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (!den) continue;
    const from = (values, origin) => Math.max(0, Math.floor((Math.min(...values) - origin) / cells.step));
    const to = (values, origin, size) => Math.min(size - 1, Math.ceil((Math.max(...values) - origin) / cells.step));
    const xs = [a[0], b[0], c[0]], zs = [a[2], b[2], c[2]];
    for (let j = from(zs, cells.z0); j <= to(zs, cells.z0, cells.height); j++) for (let i = from(xs, cells.x0); i <= to(xs, cells.x0, cells.width); i++) {
      const x = cells.x(i), z = cells.z(j);
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / den;
      const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / den;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const y = u * a[1] + v * b[1] + (1 - u - v) * c[1], k = j * cells.width + i;
      if (y > top[k]) top[k] = y;
    }
  }
  return { ...cells, value: (i, j) => {
    const y = top[j * cells.width + i];
    return cells.edge(i, j) || y === -Infinity ? -1 : y - WATER_LEVEL || 1e-9;
  } };
}

/**
 * The statewide outline, with the Bay Area coastline taken from the terrain. The other `shore` rings are
 * local clip shapes; drawn over the outline their opposite winding cancels the fill and floods the bay.
 */
function landPolygons(sandbox, model) {
  const window = [[[BAY.x0, BAY.z0], [BAY.x1, BAY.z0], [BAY.x1, BAY.z1], [BAY.x0, BAY.z1]]];
  const rings = contours(bayField(model.terrain())).map(ring => reduceRing(ring, 0.4)).filter(ring => ring.length > 2 && area(ring) > 0.05);
  const bay = polygonClipping.intersection(combine(rings), window);
  return polygonClipping.union(polygonClipping.difference([sandbox.shore[0]], window), bay);
}

export function californiaLand(sandbox, glb) {
  return pathRings(landPolygons(sandbox, readModel(glb)));
}

// ---------------------------------------------------------------- features

/** Soft patches around scattered samples: a sum of small bells, cut at a fixed level. */
function patches(samples, step, minimumArea) {
  const box = { x0: -216, x1: 216, z0: -245, z1: 250 }, cells = grid(box, step), sum = new Float32Array(cells.width * cells.height);
  for (const { at: [x, z], spread } of samples) {
    const reach = Math.ceil(3 * spread / step), ci = Math.round((x - cells.x0) / step), cj = Math.round((z - cells.z0) / step);
    for (let j = Math.max(0, cj - reach); j <= Math.min(cells.height - 1, cj + reach); j++) for (let i = Math.max(0, ci - reach); i <= Math.min(cells.width - 1, ci + reach); i++) {
      sum[j * cells.width + i] += Math.exp(-((cells.x(i) - x) ** 2 + (cells.z(j) - z) ** 2) / (2 * spread * spread));
    }
  }
  const field = { ...cells, value: (i, j) => cells.edge(i, j) ? -1 : sum[j * cells.width + i] - 0.55 || 1e-9 };
  return combine(contours(field).map(ring => reduceRing(ring, step * 0.8)).filter(ring => ring.length > 2 && area(ring) > minimumArea));
}

const centre = quad => [quad.reduce((s, p) => s + p[0], 0) / quad.length, quad.reduce((s, p) => s + p[2], 0) / quad.length];

function greenery(model) {
  const trees = (name, spread) => model.quads(name).map(quad => ({ at: centre(quad), spread }));
  // Fields are flat rectangles; sampling their area turns each farming district into one soft patch.
  const fields = model.quads('california-central-valley-fields').flatMap(quad => [0.15, 0.5, 0.85].flatMap(u => [0.15, 0.5, 0.85].map(v => {
    const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
    return { at: flat(mix(mix(quad[0], quad[1], u), mix(quad[3], quad[2], u), v)), spread: 0.8 };
  })));
  return [
    ...patches([...trees('california-regional-woodland', 1.4), ...fields], 0.5, 1.5),
    ...patches(trees('california-bay-parks', 0.22), 0.15, 0.12),
  ];
}

function rivers(model) {
  const round = point => point.map(value => Math.round(value * 100) / 100);
  const pieces = model.triangles('california-rivers-lakes').map(triangle => triangle.map(point => round(flat(point)))).filter(ring => area(ring) > 0.002);
  return polygonClipping.union(...pieces.map(ring => [ring]));
}

/** Centre lines of a road mesh: each face runs from the middle of one short edge to the other. */
function centreLines(model, name, tolerance) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2];
  const lines = [];
  for (const quad of model.quads(name)) {
    const from = mid(quad[0], quad[1]), to = mid(quad[2], quad[3]), last = lines.at(-1);
    if (last && Math.hypot(last.at(-1)[0] - from[0], last.at(-1)[1] - from[1]) < 0.12) last.push(to); else lines.push([from, to]);
  }
  return lines.map(line => reduce(line, tolerance));
}

/** Roof faces are the level ones; they are the building footprints. */
function roofs(model, name) {
  return model.quads(name)
    .filter(quad => Math.max(...quad.map(p => p[1])) - Math.min(...quad.map(p => p[1])) < 0.002)
    .map(quad => quad.map(flat)).filter(ring => area(ring) > 0.002);
}

// ---------------------------------------------------------------- sheet

/** Roads the model does not carry, kept so their names sit on a line. */
const LOCAL_ROADS = {
  'I-280 硅谷走廊': [[-128.5, -24], [-122, -14], [-114, -5]],
  'Market St 市场街': [[-129.2, -26.2], [-127.4, -27.3], [-126.7, -27.6]],
  'El Camino Real': [[-125.5, -17.5], [-118.2, -9.2], [-111.5, -4.5]],
  'Sunset Blvd 日落大道': [[29.5, 163.5], [35.5, 159.5], [42, 158.5]],
};

/** The coast highway: Monterey, Bixby bridge, then just inland of the shore to Los Angeles. */
function coastHighway(sandbox) {
  const place = id => { const found = [...sandbox.landmarks, ...sandbox.sights].find(item => item.id === id); return [found.x, found.z]; };
  const shore = sandbox.shore[0].filter(([x, z]) => z > 50 && z < 165 && x < 31).map(([x, z]) => [x + 1.8, z - 1.2]);
  return [place('california-monterey'), place('bixby'), ...shore, place('california-los-angeles')];
}

export function californiaSheet(sandbox, glb, previous) {
  const model = readModel(glb), land = landPolygons(sandbox, model);
  const clip = polygons => polygons.length ? polygonClipping.intersection(polygons, land) : [];
  const near = value => Math.round(value * 10) / 10, fine = value => Math.round(value * 100) / 100;
  const path = (lines, close, round = near) => lines.filter(line => line.length > 1)
    .map(line => 'M' + line.map(point => point.map(round).join(',')).join(' ') + (close ? 'Z' : '')).join('');

  const intercity = centreLines(model, 'california-intercity-roads', 0.15);
  const [interstate5, , highway101, interstate80East] = intercity;
  const trip = route => reduce(route.points.map(point => [point.x, point.z]), 0.3);
  const bayCrossing = trip(sandbox.routes.find(route => route.from === 'sfo-airport' && route.to === 'california-sacramento'));
  const highways = [...intercity, bayCrossing];
  const coast = coastHighway(sandbox);
  // Trips the highways do not already follow still need a road to their destination.
  const connectors = sandbox.routes.filter(route => {
    const line = route.points.map(point => [point.x, point.z]);
    return lengthOf(line) > 8 && line.filter(point => lineDistance(point, [...highways, coast]) < 3).length < line.length * 0.6;
  }).map(trip);
  const majors = [...connectors, coast, ...Object.values(LOCAL_ROADS)];

  const streets = ['california-bay-street-grid', 'california-secondary-streets', 'california-regional-streets']
    .flatMap(name => centreLines(model, name, 0.15)).filter(line => lengthOf(line) > 0.6);

  const bayRoofs = roofs(model, 'california-bay-neighborhoods').sort((a, b) => area(b) - area(a)).slice(0, 350);
  const townRoofs = ['california-regional-centers', 'california-silicon-valley-and-los-angeles']
    .flatMap(name => roofs(model, name).filter((_, i) => i % 2 === 0));
  const buildings = [...bayRoofs, ...townRoofs].filter(ring => lineDistance(ring[0], [...highways, coast]) > 0.35);
  const townSamples = [
    ...roofs(model, 'california-bay-neighborhoods').filter((_, i) => i % 3 === 0).map(ring => ({ ring, spread: 0.3 })),
    ...townRoofs.map(ring => ({ ring, spread: 0.7 })),
  ].map(({ ring, spread }) => ({ at: ring[0], spread }));

  // Road names and badges sit on the drawn lines. A badge keeps its old spot, moved off the road's markers.
  const labelled = [
    { name: 'US-101 海湾公路', pts: highway101, tier: 'highway', minZoom: 0.8 },
    { name: 'I-5 中央谷地高速', pts: interstate5, tier: 'highway', minZoom: 0.8 },
    { name: 'CA-1 一号海岸公路', pts: coast, tier: 'major', minZoom: 0.9 },
    { name: 'I-80 跨湾高速', pts: [...bayCrossing, ...interstate80East], tier: 'highway', minZoom: 1 },
    { name: 'I-280 硅谷走廊', pts: LOCAL_ROADS['I-280 硅谷走廊'], tier: 'major', minZoom: 1.8 },
    { name: 'Market St 市场街', pts: LOCAL_ROADS['Market St 市场街'], tier: 'local', minZoom: 3 },
    { name: 'El Camino Real', pts: LOCAL_ROADS['El Camino Real'], tier: 'local', minZoom: 2.5 },
    { name: 'Sunset Blvd 日落大道', pts: LOCAL_ROADS['Sunset Blvd 日落大道'], tier: 'local', minZoom: 2.2 },
  ];
  const roads = labelled.map(road => ({ ...road, pts: road.pts.map(point => point.map(near)) }));
  const shields = previous.shields.map(shield => {
    const line = labelled.find(road => road.name.startsWith(`${shield.code} `)).pts;
    const samples = line.slice(1).flatMap((end, i) => Array.from({ length: 40 }, (_, k) => line[i].map((value, axis) => value + (end[axis] - value) * k / 40)));
    const clear = samples.filter(([x, z]) => previous.pins.every(pin => Math.hypot(pin.x - x, pin.y - z) > 5));
    const distance = ([x, z]) => Math.hypot(x - shield.x, z - shield.y);
    const [x, y] = (clear.length ? clear : samples).reduce((best, point) => distance(point) < distance(best) ? point : best);
    return { ...shield, x: near(x), y: near(y) };
  });

  const layers = {
    land: path(pathRings(land), true),
    subblock: path(pathRings(clip(patches(townSamples, 0.25, 0.3))), true),
    green: path(pathRings(clip(greenery(model))), true),
    water: path(pathRings(clip(rivers(model))), true, fine),
    runway: previous.layers.runway,
    landmark: previous.layers.landmark,
    block: path(buildings, true, fine),
    road: path(streets, false, fine),
    major: path(majors, false),
    highway: path(highways, false),
  };
  return { ...previous, bounds: CALIFORNIA_BOUNDS, layers, roads, shields, declutter: true };
}

/** Swap one top-level sheet in the file text, so the hand-edited sheets around it stay byte for byte. */
function replaceSheet(text, key, sheet) {
  const start = text.indexOf(`"${key}":{`) + key.length + 3;
  let depth = 0, quoted = false;
  for (let i = start; i < text.length; i++) {
    const char = text[i];
    if (quoted) { if (char === '\\') i++; else if (char === '"') quoted = false; }
    else if (char === '"') quoted = true;
    else if (char === '{') depth++;
    else if (char === '}' && --depth === 0) return text.slice(0, start) + JSON.stringify(sheet) + text.slice(i + 1);
  }
  throw new Error(`Flat map data has no sheet ${key}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('../', import.meta.url);
  const dataUrl = new URL('src/frontend/flat-map/data.json', root);
  const text = readFileSync(dataUrl, 'utf8');
  const sandbox = JSON.parse(readFileSync(new URL('assets/california-sandbox/sandbox.json', root), 'utf8'));
  const sheet = californiaSheet(sandbox, readFileSync(new URL('assets/california-sandbox/sandbox.glb', root)), JSON.parse(text).california);
  writeFileSync(dataUrl, replaceSheet(text, 'california', sheet));
  console.info(Object.entries(sheet.layers).map(([key, value]) => `${key}: ${value.length}`).join('; '));
}
