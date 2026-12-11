import { universityBuildings, universityStreetId } from './university-campus';

type Point = [number, number];
const entrances: [string, Point][] = universityBuildings.map(b => [b.address, [b.x, b.y]]);
entrances.push(['gate', [-9.2,34.5]], ['promenade', [-10.6,15.5]], ['sports',[32,-13.4]], ['cafe',[3.7,7.1]]);
for (const b of universityBuildings.filter(b => b.legacy)) entrances.push([b.parent,[b.x,b.y]]);

const rows = [-74,-47,-16,6,16,34.5];
const avenues = [-66,-28,6,39];
const walks = new Map<string, Map<string, number>>();
const points = new Map<string, Point>();
const doors = new Map<string, string>();
const segments: string[] = [];
function path(a: Point, b: Point) {
  const u = a.join(','), v = b.join(',');
  if (u === v || walks.get(u)?.has(v)) return;
  const length = Math.hypot(a[0]-b[0], a[1]-b[1]);
  for (const [key, other, point] of [[u,v,a],[v,u,b]] as const) {
    points.set(key, point);
    if (!walks.has(key)) walks.set(key, new Map());
    walks.get(key)!.set(other, length);
  }
  segments.push('M'+u+'L'+v);
}
for (const [index, row] of rows.entries()) {
  const doorsHere = entrances.filter(([,p]) => rows.reduce((a,b) => Math.abs(a-p[1]) <= Math.abs(b-p[1]) ? a : b) === row);
  const axes = index < 4 ? avenues : [-28,6];
  const ticks = Array.from(new Set([...axes, ...doorsHere.map(([,p]) => p[0])])).sort((a,b) => a-b);
  for (let j = 1; j < ticks.length; j++) path([ticks[j-1],row],[ticks[j],row]);
  if (index) for (const x of axes) path([x,rows[index-1]],[x,row]);
  for (const [id,p] of doorsHere) { path(p,[p[0],row]); doors.set(id,p.join(',')); }
}
export const universityWalkDrawing = segments.join(' ');
const routes = new Map<string, Point[]>();
export function universityWalk(from: string, to: string): Point[] | undefined {
  const start = doors.get(universityStreetId(from)), end = doors.get(universityStreetId(to));
  if (!start || !end) return;
  const key = start+'>'+end;
  if (routes.has(key)) return routes.get(key);
  const costs = new Map([[start,0]]), previous = new Map<string,string>(), pending = new Set([start]);
  while (pending.size) {
    const here = [...pending].reduce((a,b) => costs.get(a)! <= costs.get(b)! ? a : b);
    if (here === end) break;
    pending.delete(here);
    for (const [next, distance] of walks.get(here) ?? []) {
      const cost = costs.get(here)! + distance;
      if (cost >= (costs.get(next) ?? Infinity)) continue;
      costs.set(next,cost); previous.set(next,here); pending.add(next);
    }
  }
  if (!costs.has(end)) return;
  const route: Point[] = [];
  for (let step: string | undefined = end; step; step = previous.get(step)) route.unshift(points.get(step)!);
  routes.set(key,route);
  return route;
}
