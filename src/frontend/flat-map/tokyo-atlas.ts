// Native positions, campus maps, and journey costs are in game units. This sheet is
// shared by the interactive map and switch camera; only display coordinates change.
import { universityWalk } from '../../runtime/university-walks';
import { planTokyoTram, tokyoTramLines, tokyoTramStops, type TokyoTramStopId } from '../../runtime/tokyo-mobility';
import { sheets, type Pin, type MapSheet } from './maps';
import source from './tokyo-streets.json?raw';
import anchors from './tokyo-anchors.json';

type Point = [number, number];
type CityGeometry = {
  roads: number[][][]; rails: [number, string, number[]][]; wet: number[][][];
  lands: [number, number[]][]; waterpaths: number[][]; passages: number[][]; yard: number[][];
  schools: [number, number, number, number, number][];
  bld: number[][]; stations: [number, number, string, number][]; districts: [number, number, string, number][];
  junctions: number[]; edges: number[];
};
let geometry: CityGeometry | undefined;
export function tokyoGeometry(): CityGeometry {
  return geometry ??= JSON.parse(source) as CityGeometry;
}
export type TokyoPin = Pin & { tone: number; priority: number; campus?: string };
const shorten: Record<string, string> = {
  'tsukinomori-gate':'月之森女子学园', 'hanasakigawa-gate':'花咲川女子学园','haneoka-gate':'羽丘女子学园',
  gate:'星见丘大学', 'ring-entrance':'Livehouse RiNG', aquarium:'阳光水族馆', 'manten-planetarium':'满天天文馆',
  'sunshine-shopping':'alpa 商场', 'observation-roof':'阳光60展望台', 'cosplay-convention':'文化会馆展厅',
  'book-cafe':'书架咖啡馆', 'matcha-shop':'茶寮翠泉', 'nippon-budokan':'日本武道馆', 'haneda-airport':'羽田机场',
  'takao-mountain':'高尾山麓', 'asukayama-park':'飞鸟山公园', asukayama:'喷泉广场', 'soyo-house':'长崎家',
  'kiyoaki-house':'清告家', 'toyokawa-house':'丰川家', 'residential-mutsumi':'若叶家', 'grand-commercial':'新宿商业区',
  commercial:'东池袋商业区', downtown:'目白台住宅区', 'shinjuku-neighborhood-gym':'新宿健身房',
};
const schoolKeys = ['tsukinomori','haneoka','hanasakigawa'];
// Normalized centres of the three actual building footprints in TokyoStreetLayers.
// This affects display coordinates only, never the travel graph or room identity.
const schoolFacilityCentres = [
  { teaching:[-.16,-.295], club:[-.26,.26], gym:[.285,.36] },
  { teaching:[-.18,-.2925], club:[-.105,-.045], gym:[-.22,.26] },
  { teaching:[-.175,-.29], club:[-.25,-.075], gym:[-.25,.245] },
] as const;
const uniIds = new Set(['library','study-room','teaching','classroom','sports','dorm','dorm-room','cafe','promenade','gate']);
const isUni = (id: string) => uniIds.has(id) || id.startsWith('uni-') || id.startsWith('faculty-');
export const uniTransform = 'translate(140 1100) rotate(-5.5004) scale(3.35 2.55) translate(12 27)';
function local(i: number, dx: number, dy: number): Point {
  const [x,y,,,a] = tokyoGeometry().schools[i], c = Math.cos(a), s = Math.sin(a);
  return [x + dx*c - dy*s, y + dx*s + dy*c];
}
function uniPoint([x,y]: number[]) { return local(3,(x+12)*3.35,(y+27)*2.55); }
function project(pin: Pin): TokyoPin {
  const id = pin.id, short = shorten[id] ?? pin.name.replace(/^.*女子学园 · /,'');
  if (id === 'takeshiba-pier') return { ...pin, x:2042, y:2909, short:'竹芝码头', tone:7, priority:10, icon:'ship' };
  const preset = anchors[id as keyof typeof anchors] as [number, number, number, number, string] | undefined;
  if (preset) {
    const [x,y,tone,priority,icon] = preset;
    return { ...pin,x,y,short,tone,priority,icon, ...(id==='tsukinomori' ? { visitPlaceId:'tsukinomori-gate' } : {}) };
  }
  if (isUni(id)) {
    const [x,y] = uniPoint([pin.x,pin.y]);
    return { ...pin,x,y,short, tone:pin.cat==='home'?5:pin.cat==='food'?4:0,priority:4,campus:'gate' };
  }
  const school = schoolKeys.findIndex(key => id.startsWith(key+'-'));
  if (school >= 0) {
    const [,,w,h] = tokyoGeometry().schools[school];
    const facility = id.endsWith('-court') ? 'teaching' : id.endsWith('-gym') ? 'gym' : 'club';
    const [dx,dy] = schoolFacilityCentres[school][facility];
    const [x,y] = local(school,w*dx,h*dy);
    return { ...pin,x,y,short,tone:0,priority:4,campus:schoolKeys[school]+'-gate' };
  }
  // Unknown future addresses stay in the directory and keep their native action;
  // do not silently place their old game coordinates in a different city grid.
  return { ...pin,short,tone:6,priority:-1 };
}
let sheet: (Omit<MapSheet, 'pins'> & { pins: TokyoPin[] }) | undefined;
export function tokyoAtlas() {
  return sheet ??= {
    name:sheets.tokyo.name, subtitle:sheets.tokyo.subtitle, layers:{}, bounds:[-3680,-1750,3070,3710],
    view:[-812,-345,1032,1199], pins:sheets.tokyo.pins.map(project),
  };
}

const pinIndex = new Map<string, TokyoPin>();
/** Resolve a game address into the same street coordinates used by paths and markers. */
export function tokyoAtlasPin(id: string) {
  const result = pin(id);
  return result && result.priority >= 0 ? result : undefined;
}
function pin(id:string) {
  if (!pinIndex.size) for (const p of tokyoAtlas().pins) pinIndex.set(p.id,p);
  return pinIndex.get(id);
}
const xy = (p:Pin): Point => [p.x,p.y];
const dist = (a:Point,b:Point) => Math.hypot(a[0]-b[0],a[1]-b[1]);
function roadsGraph() {
  const { junctions: nodes, edges } = tokyoGeometry();
  const n = nodes.length / 2;
  const point = (i: number): Point => [nodes[2*i],nodes[2*i+1]];
  // Compact adjacency: no thousands of nested arrays for a phone to retain.
  const head = new Int32Array(n).fill(-1), next = new Int32Array(edges.length);
  for (let i=0; i<edges.length; i++) {
    const u=edges[i]; next[i]=head[u]; head[u]=i;
  }
  const nearest = new Map<string,number>();
  function junction(p: Point) {
    const key=p.join(','), cached=nearest.get(key);
    if (cached!==undefined) return cached;
    let best=Infinity, at=0;
    for (let i=0;i<n;i++) {
      const d=(nodes[i*2]-p[0])**2+(nodes[i*2+1]-p[1])**2;
      if (head[i]!==-1 && d<best) { best=d; at=i; }
    }
    nearest.set(key,at);
    return at;
  }
  // This is street artwork, never a second fare, journey time or permission source.
  const costs = new Float64Array(n), prior = new Int32Array(n);
  const score = new Float64Array(n);
  return function streets(a: Point,b: Point): Point[] {
    const start=junction(a), end=junction(b), goal=point(end);
    const open = new Set([start]);
    costs.fill(Infinity); costs[start]=0; score[start]=0; prior[start]=-1;
    while (open.size) {
      let u=start, best=Infinity;
      for (const v of open) if (score[v]<best) { best=score[v]; u=v; }
      if (u===end) {
        const out = [b];
        for (let v=end;v>=0;v=prior[v]) out.push(point(v));
        out.push(a);
        return out.reverse();
      }
      open.delete(u);
      const p=point(u);
      for (let i=head[u];i>=0;i=next[i]) {
        const v=edges[i^1], q=point(v), cost=costs[u]+dist(p,q);
        if (cost>=costs[v]) continue;
        prior[v]=u; costs[v]=cost; score[v]=cost+dist(q,goal); open.add(v);
      }
    }
    return [];
  };
}
let routeGraph: ReturnType<typeof roadsGraph> | undefined;
function streetPath(a:Point,b:Point) { return (routeGraph ??= roadsGraph())(a,b); }
const mountain: Record<string, Point[]> = {
  'takao-mountain':[[-3190,1620],[-3201,1593],[-3266,1590],[-3254,1543]],
  'takao-teahouse':[[-3302,1556],[-3286,1533],[-3254,1543]],
  'takao-summit':[[-3440,1448],[-3402,1438],[-3356,1471],[-3391,1500],[-3307,1496],[-3254,1543]],
};
function entrance(p:TokyoPin):Point[] {
  if (!p.campus) return [xy(p)];
  const gate = xy(pin(p.campus)!);
  if (p.campus==='gate') return [...(universityWalk(p.id,'gate') ?? []).map(uniPoint),gate];
  const i=schoolKeys.indexOf(p.campus.split('-')[0]);
  return [xy(p),local(i,0,0),gate];
}
function between(from:string,to:string):Point[] {
  const a=pin(from), b=pin(to);
  if (!a || !b || a.priority<0 || b.priority<0 || a.x===b.x && a.y===b.y) return [];
  if (isUni(from)&&isUni(to)) {
    const walk=universityWalk(from,to);
    if (walk?.length) return [xy(a),...walk.map(uniPoint),xy(b)];
  }
  if (a.campus && a.campus!=='gate' && a.campus===b.campus) return [xy(a),local(schoolKeys.indexOf(a.campus.split('-')[0]),0,0),xy(b)];
  if (mountain[from] && mountain[to]) return [...mountain[from],...mountain[to].slice(0,-1).reverse()];
  if ([from,to].every(id => id==='asukayama-park' || id==='asukayama')) return [xy(a),[1300,-1057],xy(b)];
  const left=entrance(a),right=entrance(b);
  const first=left.at(-1)!,last=right.at(-1)!;
  if (dist(first,last)<1) return [...left,...right.reverse()];
  const path=streetPath(first,last);
  return path.length ? [...left.slice(0,-1),...path,...right.slice(0,-1).reverse()] : [];
}
const itinerary = (...ids:string[]):Point[] => ids.slice(1).flatMap((id,i) => between(ids[i],id));
export function tokyoTrails() {
  return [
    ['bookshop','junction','street-cafe','bus-stop'],['city-park','tsukinomori-gate'],
    ['takao-mountain','takao-summit'],['ring-entrance','sunshine-shopping','otome-road'],
    ['soyo-house','downtown','mizuho-apartment'],['residential-supermarket','onigawara-laundry','home'],
    ['library','promenade','gate'],['asukayama-park','asukayama'],
  ].map((ids,i) => ({ id:'W'+(i+1),points:itinerary(...ids),spur:i===2?mountain['takao-teahouse']:undefined }));
}
// T1–T4 are service lines in the save. The geographic railways on the
// illustrated basemap are just landmarks, never new travel destinations.
const stationAnchors: Partial<Record<TokyoTramStopId,Point>> = {
  // T2 residential stops use the district / supermarket pin via s.at.
  takada:[-260,1051],kanda:[-338,896],
  ikebukuro:[432,154],shinjuku:[-398,1818],takao:[-3123,1558],
};
export function tokyoServiceStops() {
  return tokyoTramStops.map(s => ({ ...s, point:stationAnchors[s.id] ?? xy(pin(s.at!)!) }));
}
const legs = new Map<string,Point[]>();
function segment(a:TokyoTramStopId,b:TokyoTramStopId) {
  const key = a+':'+b;
  if (!legs.has(key)) {
    const stops=tokyoServiceStops(), pos=(id:TokyoTramStopId) => stops.find(s=>s.id===id)!.point;
    const path=streetPath(pos(a),pos(b));
    legs.set(key,path); legs.set(b+':'+a,path.slice().reverse());
  }
  return legs.get(key)!;
}
export function tokyoServiceLines() {
  return tokyoTramLines.map(line => ({ ...line,
    points:line.stops.slice(1).flatMap((to,i) => segment(line.stops[i],to)) }));
}
export function tokyoDrawingPath(from:string,to:string,tram=false):Point[] {
  if (!tram) return between(from,to);
  const plan=planTokyoTram(from,to), a=pin(from), b=pin(to);
  if (!plan || !a || !b) return [];
  const rail=plan.legs.flatMap(leg=>segment(leg.from,leg.to));
  if (!rail.length) return [];
  const left=entrance(a), right=entrance(b);
  const join=(p:Point,q:Point):Point[]=>dist(p,q)<1 ? [p] : streetPath(p,q);
  return [...left,...join(left.at(-1)!,rail[0]),...rail,...join(rail.at(-1)!,right.at(-1)!),...right.reverse()];
}
