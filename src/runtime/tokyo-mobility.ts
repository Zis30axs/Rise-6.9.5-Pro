import { estate, estateGate, estatePin, estatePins, estateWalk, estateRoute } from './tsurumaki-estate';
import { cityVenuePins } from './city-venue-pins';
import { highSchoolAt, highSchoolPins, highSchoolStopPins, highSchoolStreetId, highSchoolWalk, schoolStreetLeg, highSchools } from './high-schools';
import { universityWalk } from './university-walks';
import { universityPins, universityStreetId } from './university-campus';
import { shopPin } from './edogawa';
import data from '../frontend/flat-map/data.json';
import { budokanPins } from './budokan';
import { marketStreetPin } from './market-street';
import { fortuneKioskPin } from './fortune-kiosk-data';

type Point = readonly [number, number];
const tokyo = data.tokyo;
const pinById = new Map([...tokyo.pins.filter(p => p.kind === 'place'), ...cityVenuePins, ...budokanPins, shopPin, marketStreetPin, fortuneKioskPin, ...universityPins, ...highSchoolPins, ...highSchoolStopPins].map(p => [p.id, [p.x, p.y] as Point]));
pinById.set('city-park', [156.1, -107.2]);
pinById.set('tsukinomori-gate', [187.2, -111.2]);
pinById.set('asukayama-park', [278.4, -60.4]);
const len = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const nodes = tokyo.graph.nodes.map(([x, y]) => [x, y] as Point);
const streets = nodes.map(() => [] as [number, number, boolean][]);
for (const [a, b, foot] of tokyo.graph.edges) {
  const w = len(nodes[a], nodes[b]);
  streets[a].push([b, w, foot === 1]); streets[b].push([a, w, foot === 1]);
}
const closest = (p: Point, road = false) => nodes.reduce((best, n, i) =>
  (!road || streets[i].some(e => !e[2])) && (best < 0 || len(p, n) < len(p, nodes[best])) ? i : best, -1);
function streetPath(start: number, goal: number, road: boolean) {
  const cost = nodes.map(() => Infinity), parent = nodes.map(() => -1), spent = new Set<number>();
  cost[start] = 0;
  while (true) {
    const current = cost.reduce((best, n, i) => !spent.has(i) && n < (best < 0 ? Infinity : cost[best]) ? i : best, -1);
    if (current < 0) return null;
    if (current === goal) break;
    spent.add(current);
    for (const [v, w, foot] of streets[current]) {
      if ((!road || !foot) && cost[current] + w < cost[v]) {
        cost[v] = cost[current] + w; parent[v] = current;
      }
    }
  }
  const points: Point[] = [];
  for (let i = goal; i >= 0; i = parent[i]) points.unshift(nodes[i]);
  return { points, distance: cost[goal] };
}
const schoolStreets = new Map(highSchools.map(s => [s.point.join(','),s.street]));
const pathBetween = (a: Point, b: Point, road: boolean) =>
  streetPath(closest(schoolStreets.get(a.join(',')) ?? a, road), closest(schoolStreets.get(b.join(',')) ?? b, road), road);
// The Tokyo sheet uses game-map units. Include the path from each pin to the street.
const WALK_UNITS_PER_MINUTE = 5.5;
const TRAM_UNITS_PER_MINUTE = 24;
const streetMinutesCache = new Map<string, number>();
export function tokyoStreetWalkMinutes(from: string, to: string): number | undefined {
  if (estatePin.has(from) || estatePin.has(to)) return estateRoute(from, to)?.minutes;
  const a = pinById.get(highSchoolStreetId(universityStreetId(from))), b = pinById.get(highSchoolStreetId(universityStreetId(to)));
  if (!a || !b) return undefined;
  if (from === to) return 0;
  const key = from < to ? from + ':' + to : to + ':' + from;
  const cached = streetMinutesCache.get(key);
  if (cached !== undefined) return cached;
  const school = highSchoolWalk(from,to);
  const campus = school ?? universityWalk(from,to);
  if (campus) {
    const distance = campus.reduce((sum,p,i) => sum + (i ? len(p,campus[i-1]) : 0),0);
    return Math.max(1, Math.ceil(distance / WALK_UNITS_PER_MINUTE));
  }
  const leaving = schoolStreetLeg(from), entering = schoolStreetLeg(to);
  if (leaving || entering) {
    const street = tokyoStreetWalkMinutes(leaving?.gate ?? from, entering?.gate ?? to);
    const inside = (points: number[][]) => points.reduce((sum,p,i) => sum + (i ? len(p,points[i-1]) : 0),0);
    if (street !== undefined) return Math.max(1,street + Math.ceil((inside(leaving?.points ?? [])+inside(entering?.points ?? []))/WALK_UNITS_PER_MINUTE));
  }
  if (from !== 'gate' && to !== 'gate'  && (universityWalk(from,'gate') || universityWalk('gate',to))) {
    const first = tokyoStreetWalkMinutes(from,'gate'), second = tokyoStreetWalkMinutes('gate',to);
    if (first !== undefined && second !== undefined) {
      streetMinutesCache.set(key, first + second);
      return first + second;
    }
  }
  const path = pathBetween(a, b, false);
  // A few outlying streets are separate pieces of the drawn network.
  let distance = len(a, b);
  if (!path) distance *= 1.25;
  else if (path.points.length > 1) distance = len(a, path.points[0]) + path.distance + len(b, path.points[path.points.length - 1]);
  const minutes = Math.max(1, Math.ceil(distance / WALK_UNITS_PER_MINUTE));
  streetMinutesCache.set(key, minutes);
  return minutes;
}
// A taxi travels on the same mapped street edges as the city, never on foot-only links.
const roadEdges = tokyo.graph.edges.flatMap(([a, b, foot]) => foot === 1 ? [] : [{ a, b, length: len(nodes[a], nodes[b]) }]);
const curbPoints = new Map<string, ReturnType<typeof findCurb>>();
function findCurb(id: string) {
  const pin = pinById.get(id);
  if (!pin) return null;
  const access = schoolStreets.get(pin.join(',')) ?? pin;
  let best: { a: number; b: number; t: number; point: Point; length: number; gap: number } | null = null;
  for (const edge of roadEdges) {
    if (!edge.length) continue;
    const a = nodes[edge.a], b = nodes[edge.b];
    const t = Math.min(1, Math.max(0, ((access[0] - a[0]) * (b[0] - a[0]) + (access[1] - a[1]) * (b[1] - a[1])) / edge.length ** 2));
    const point: Point = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
    const gap = len(access, point);
    if (!best || gap < best.gap) best = { ...edge, t, point, gap };
  }
  // More distant pins are not curbside stops. The player must walk to a road first.
  return best && best.gap <= WALK_UNITS_PER_MINUTE * 4 ? best : null;
}

function roadCurb(id: string) {
  if (!curbPoints.has(id)) curbPoints.set(id, findCurb(id));
  return curbPoints.get(id) ?? null;
}

export function hasTokyoTaxiCurb(id: string) {
  return !tokyoWalkRestriction('gate', id) && !schoolStreetLeg(id)
    && (id === 'gate' || !universityWalk(id, 'gate')) && !!roadCurb(id);
}

export function tokyoTaxiRoad(from: string, to: string): { distance: number; points: Point[] } | null {
  if (from === to || !hasTokyoTaxiCurb(from) || !hasTokyoTaxiCurb(to)) return null;
  const a = roadCurb(from)!, b = roadCurb(to)!;
  const direct = a.a === b.a && a.b === b.b;
  let result = direct ? { distance: Math.abs(a.t - b.t) * a.length, points: [a.point, b.point] } : null;
  if (!direct) for (const [i, ra] of [[a.a, a.t], [a.b, 1 - a.t]]) {
    for (const [j, rb] of [[b.a, b.t], [b.b, 1 - b.t]]) {
      const route = streetPath(i, j, true);
      if (!route) continue;
      const distance = route.distance + ra * a.length + rb * b.length;
      if (!result || distance < result.distance) result = { distance, points: [a.point, ...route.points, b.point] };
    }
  }
  // Adjacent addresses sharing a curb should be reached on foot.
  return result && result.distance >= 1 ? result : null;
}

function pin(id: string): Point {
  const result = pinById.get(id);
  if (!result) throw new Error('Unknown Tokyo stop: ' + id);
  return result;
}

export const TOKYO_TRAM_FARE = 150;
export const TOKYO_TRAM_WAIT_MINUTES = 4;
export const TOKYO_TRAM_TRANSFER_MINUTES = 4;
const stopCatalog = {
  campus: { name:'校园南门', point:[-4.7,46.2], at:'gate' },
  south: { name:'南门交通站', point:[62.1,52], at:'bus-stop' },
  takada: { name:'高田', point:[85.8,-22.6], at:'akihabara-games' },
  kanda: { name:'神田川西岸', point:[152.3,-62.9] },
  mejiro: { name:'目白台', point:pin('downtown'), at:'downtown' },
  zoshigaya: { name:'杂司谷', point:pin('home'), at:'home' },
  grocery: { name:'二丁目', point:pin('residential-supermarket'), at:'residential-supermarket' },
  sunshine: { name:'Sunshine City', point:pin('sunshine-shopping'), at:'sunshine-shopping' },
  ikebukuro: { name:'东池袋', point:pin('commercial'), at:'commercial' },
  chitose: { name:'千登世桥', point:pin('chitose-bridge'), at:'chitose-bridge' },
  takao: { name:'高尾山麓', point:[2,-99], at:'takao-mountain' },
  shinjuku: { name:'新宿', point:pin('grand-commercial'), at:'grand-commercial' },
  omotesando: { name:'表参道', point:pin('harajuku-pop-up'), at:'harajuku-pop-up' },
} as const satisfies Record<string, { name: string; point: Point; at?: string }>;
export type TokyoTramStopId = keyof typeof stopCatalog;
export const tokyoTramStops = Object.entries(stopCatalog).map(([id, s]) => ({
  id: id as TokyoTramStopId, name:s.name, point:nodes[closest(s.point, true)], at:'at' in s ? s.at as string : undefined,
}));
const stopById = new Map(tokyoTramStops.map(s => [s.id, s]));
export const tokyoTramLines = [
  { id:'T1', name:'南门—神田川线', color:'#b03b72', dark:'#fa8fb9', stops:['campus','south','takada','kanda'] },
  { id:'T2', name:'目白台—杂司谷线', color:'#b76725', dark:'#f8bb75', stops:['south','mejiro','zoshigaya','grocery'] },
  { id:'T3', name:'池袋—千登世线', color:'#3468b0', dark:'#80baff', stops:['south','sunshine','ikebukuro','chitose'] },
  { id:'T4', name:'新宿—高尾山麓线', color:'#7053aa', dark:'#c4abef', stops:['takada','takao','shinjuku','omotesando'] },
] as const satisfies readonly { id:string; name:string; color:string; dark:string; stops:readonly TokyoTramStopId[] }[];
type RailLeg = { from:TokyoTramStopId; to:TokyoTramStopId; line:string; minutes:number; points:Point[] };
const travelGraph = new Map<TokyoTramStopId, RailLeg[]>();
export const tokyoRailGeometry = tokyoTramLines.map(r => {
  const segments = r.stops.slice(1).map((to, i) => {
    const from = r.stops[i];
    const street = pathBetween(stopById.get(from)!.point, stopById.get(to)!.point, true);
    if (!street || street.points.length < 2) throw new Error('Cannot draw rail segment ' + from + '–' + to);
    const minutes = 1 + Math.ceil(street.distance / TRAM_UNITS_PER_MINUTE);
    const leg = {from, to, line:r.id, minutes, points:street.points};
    const back = {...leg, from:to, to:from, points:[...leg.points].reverse()};
    for (const l of [leg, back]) {
      if (!travelGraph.has(l.from)) travelGraph.set(l.from, []);
      travelGraph.get(l.from)!.push(l);
    }
    return street.points;
  });
  return {...r, points:segments.flatMap((p,i) => i ? p.slice(1) : p)};
});

const walkGeometry = (...ids: string[]) => ids.flatMap((id,i) => i ? [pin(ids[i-1]),...(pathBetween(pin(ids[i-1]),pin(id),false)?.points ?? []),pin(id)] : []);
export const tokyoBridge: Point[] = [[156.1,-107.2],[164.3,-88.9],[173.1,-64.5],[201.7,-67.3],[193,-91.3],[187.2,-111.2]];
const takaoTrail: Point[] = [[0,-108],[0,-103],[2,-99],[-25,-99],[-32,-130],[-47,-158],[-41,-182],[12,-187],[12,-192]];
const asukaTrail: Point[] = [[278.4,-60.4],[284.3,-61],[290.7,-59.6],[293,-60]];
export const tokyoWalkGeometry = [
  {id:'W1',name:'南门商铺街', points:[[-17,48.1],[-5.1,49.1],[19,51.2],[30.1,52.1],[51.4,54.1],[60.5,55.1],[62.1,52]] as Point[]},
  {id:'W2',name:'月之森过桥路', points:tokyoBridge},
  {id:'W3',name:'高尾山登山道', points:takaoTrail, spur:[[-32,-130],[-24,-151],[-24,-156]] as Point[]},
  {id:'W4',name:'池袋商业步行线', points:walkGeometry('ring-entrance','sunshine-shopping','otome-road')},
  {id:'W5',name:'目白台住宅散步线', points:walkGeometry('soyo-house','downtown','mizuho-apartment')},
  {id:'W6',name:'杂司谷邻里步行线', points:walkGeometry('residential-supermarket','onigawara-laundry','home')},
  {id:'W7',name:'校园林荫路', points:walkGeometry('library','promenade','gate')},
  {id:'W8',name:'飞鸟山公园步道', points:asukaTrail},
];

type WalkOnly = { id:string; name:string; entrance:string; members:Record<string,number>; label:string };
const gates: readonly WalkOnly[] = [
  {id:'W9', name:'弦卷家园内步道', entrance:estate.id, label:estateGate.label, members:Object.fromEntries(estatePins.map(p => [p.id, p.minutes]))},
  {id:'W3', name:'高尾山登山道', entrance:'takao-mountain', label:'高尾山麓', members:{'takao-mountain':0,'takao-teahouse':20,'takao-summit':45}},
  {id:'W8', name:'飞鸟山园内步道', entrance:'asukayama-park', label:'飞鸟山公园入口', members:{'asukayama-park':0,asukayama:6}},
  {id:'W2', name:'月之森正门过桥路', entrance:'city-park', label:'神田川沿岸公园', members:{'city-park':0,'tsukinomori-gate':7}},
];
export function tokyoWalkEntrance(id: string) {
  return gates.find(g => g.entrance !== id && Object.hasOwn(g.members, id))?.entrance;
}
export function tokyoWalkRestriction(from: string, to: string) {
  if (from === to) return null;
  if (from === 'tsukinomori-gate' && highSchoolAt(to)?.id === 'tsukinomori' || to === 'tsukinomori-gate' && highSchoolAt(from)?.id === 'tsukinomori') {
    const points = highSchoolWalk(from,to) ?? [];
    const distance = points.reduce((sum,p,i)=>sum+(i ? len(p,points[i-1]) : 0),0);
    return { name:'月之森校门步道', minutes:Math.max(1,Math.ceil(distance/WALK_UNITS_PER_MINUTE)), entrance:'tsukinomori-gate',
      label:'月之森正门',canWalk:true,message:'月之森校门步道仅限步行。',points };
  }
  const group = gates.find(g => (Object.hasOwn(g.members,from)&&from!==g.entrance) || (Object.hasOwn(g.members,to)&&to!==g.entrance));
  if (!group) return null;
  const canWalk = Object.hasOwn(group.members,from) && Object.hasOwn(group.members,to);
  const outbound = Object.hasOwn(group.members,from) && from !== group.entrance;
  // Multiple loops connect the six zones. Use the same weighted paths as the atlas.
  if (group.entrance === estate.id) return {
    name: group.name, label: group.label, entrance: group.entrance, canWalk,
    minutes: canWalk ? estateRoute(from, to)!.minutes : 0, points: estateWalk(from,to) ?? [],
    message: canWalk ? '弦卷家园内步道仅限步行。' : outbound ? '请先步行返回弦卷家正门。' : '请先前往弦卷家正门，再沿银杏大道入园。',
  };
  // Uphill takes longer than returning; both movements still cost some energy.
  const delta = canWalk ? group.members[to] - group.members[from] : 0;
  const minutes = canWalk ? Math.max(3, delta >= 0 || group.id !== 'W3' ? Math.abs(delta) : Math.ceil(-delta * .75)) : 0;
  return { name:group.name, minutes, entrance:group.entrance, label:group.label, canWalk,
    message:canWalk ? `${group.name}仅限步行。` : outbound ? `请先步行返回${group.label}。` : `请先前往${group.label}，再步行走完这段。`,
    points: group.id==='W3' ? takaoFootBetween(from,to) : group.id==='W8' ? (outbound ? [...asukaTrail].reverse() : asukaTrail) : (outbound ? [...tokyoBridge].reverse() : tokyoBridge) };
}
function takaoFootBetween(from:string,to:string):Point[] {
  const foot: Record<string, Point[]> = {
    'takao-mountain':takaoTrail.slice(0,5),
    'takao-teahouse':[[ -24,-156],[-24,-151],[-32,-130]],
    'takao-summit':takaoTrail.slice(4).reverse(),
  };
  return foot[from] && foot[to] ? [...foot[from],...foot[to].slice(0,-1).reverse()] : [];
}

type RailAccess = {id:TokyoTramStopId; minutes:number; points:Point[]};
const accessCache = new Map<string, RailAccess[]>();
function access(id:string): RailAccess[] {
  if (accessCache.has(id)) return accessCache.get(id)!;
  const leg = schoolStreetLeg(id);
  if (leg) {
    const inside = Math.ceil(leg.points.reduce((sum,p,i)=>sum+(i ? len(p,leg.points[i-1]) : 0),0)/WALK_UNITS_PER_MINUTE);
    return access(leg.gate).map(gate => ({id:gate.id, minutes:gate.minutes + inside,
      points:[...[...leg.points].reverse().map(([x,y])=>[x,y] as Point),...gate.points]}));
  }
  const p=pinById.get(highSchoolStreetId(id));
  if (!p) return [];
  const exact=tokyoTramStops.find(s=>s.at===id);
  if (exact) {
    const distance = len(p, exact.point);
    const minutes = id === 'bus-stop' || distance < 3 ? 0 : Math.ceil(distance / WALK_UNITS_PER_MINUTE);
    return [{id: exact.id, minutes, points: minutes ? [p, exact.point] : []}];
  }
  const maxAccess = 15 * WALK_UNITS_PER_MINUTE;
  const options=tokyoTramStops.flatMap(s=>{
    if(len(s.point,p)>maxAccess) return [];
    const route=pathBetween(p,s.point,false);
    if (!route) return [];
    const distance=route.distance+len(p,route.points[0]);
    return distance<=maxAccess ? [{id:s.id,distance,minutes:Math.ceil(distance/WALK_UNITS_PER_MINUTE),points:[p,...route.points]}] : [];
  }).sort((a,b)=>a.distance-b.distance || a.id.localeCompare(b.id));
  accessCache.set(id,options); return options;
}
function railJourney(a:RailAccess,b:RailAccess) {
  if (a.id===b.id) return null;
  const queue: {id:TokyoTramStopId;line:string;time:number;legs:RailLeg[]}[]=[{id:a.id,line:'',time:0,legs:[]}], settled=new Set<string>();
  while (queue.length) {
    queue.sort((x,y)=>x.time-y.time);
    const next=queue.shift()!, k=next.id+':'+next.line;
    if(settled.has(k))continue; settled.add(k);
    if(next.id===b.id) {
      const transfers=next.legs.filter((l,i)=>i>0&&l.line!==next.legs[i-1].line).length;
      return {from:stopById.get(a.id)!,to:stopById.get(b.id)!,legs:next.legs,transfers,
        walkMinutes:a.minutes+b.minutes,minutes:TOKYO_TRAM_WAIT_MINUTES+next.time+a.minutes+b.minutes,fare:TOKYO_TRAM_FARE,
        points:[...a.points,...next.legs.flatMap(l=>l.points),...b.points.slice().reverse()]};
    }
    for(const l of travelGraph.get(next.id)??[])queue.push({id:l.to,line:l.line,legs:[...next.legs,l],
      time:next.time+l.minutes+(next.line&&next.line!==l.line?TOKYO_TRAM_TRANSFER_MINUTES:0)});
  }
  return null;
}

// The closest stop may require a long detour. Compare the full journey, including
// transfers, and retain the geometry of the winning pair for the map preview.
export function planTokyoTram(from:string,to:string) {
  if (from === to) return null;
  const starts = access(from), ends = access(to);
  if (!starts.length || !ends.length || starts[0].id === ends[0].id) return null;
  let best: ReturnType<typeof railJourney> = null;
  for (const start of starts) for (const end of ends) {
    const trip = railJourney(start,end);
    if (trip && (!best || trip.minutes < best.minutes ||
        (trip.minutes === best.minutes && trip.walkMinutes < best.walkMinutes))) best = trip;
  }
  return best;
}
