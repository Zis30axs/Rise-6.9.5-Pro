import { tokyoBridge } from '../../runtime/tokyo-mobility';
import { highSchools, highSchoolBuildings, highSchoolPaths, schoolRoomById } from '../../runtime/high-schools';
import { universityBuildings } from '../../runtime/university-campus';
import { universityWalkDrawing } from '../../runtime/university-walks';
/** Drawing geometry in the existing Tokyo sheet's coordinates. No gameplay locations or travel costs. */
export const tokyoCampusExterior = [187.2, -111.2] as const;
export const kandaRiversideEntrance = [156.1, -107.2] as const;
export const asukayamaWestEntrance = [278.4, -60.4] as const;
export const tsukinomoriFootpath = [...tokyoBridge].reverse();
export const footpathD = 'M' + tsukinomoriFootpath.map(p => p.join(',')).join(' L');

type Area = {
  id: string;
  kind: 'school' | 'park';
  boundary: string;
  surface?: string;
  walk?: string;
  buildings?: string;
  garden?: string;
  sport?: string;
  water?: string;
  tint?: string; tintDark?: string; approach?: string;
};
type Label = {
  text: string;
  x: number;
  y: number;
  minScale?: number;
};

export const universityMapRoofs = universityBuildings.map(building => {
  const { x, y, id } = building;
  const gym = id === 'uni-gym';
  const notched = ['uni-library', 'faculty-law', 'uni-admin'].includes(id);
  const angled = ['faculty-music', 'uni-clubs', 'faculty-design'].includes(id);
  const footprint = gym ? 'm-9,-2v-9h18v9Z'
    : notched ? 'm-8,-2v-8h16v8h-4v-4h-8v4Z'
    : angled ? 'm-7,-2v-6l5,-3h8l2,5v4Z'
    : building.major ? 'm-7,-2v-7h10v2h4v5Z' : 'm-7,-2v-7h14v7Z';
  const left = gym ? 9 : notched ? 8 : 7;
  const height = gym || angled ? 9 : notched ? 8 : 7;
  return {
    id: building.address, name: building.name, d: `M${x},${y}${footprint}`,
    hit: { x: x - left, y: y - 2 - height, width: angled ? 15 : 2 * left, height },
  };
});

export const tokyoAreas: readonly Area[] = [
  {
    id: 'hoshimigaoka', kind: 'school',
    boundary: 'M-95,-91 -62,-93 20,-94 64,-90 66,-67 65,-19 52,2 41,17 18,22 10,36 -30,36 -33,12 -55,7 -94,10Z',
    walk: universityWalkDrawing,
    buildings: universityMapRoofs.map(roof => roof.d).join(' '),
    surface: 'M-26,-41h22v13h-22Z',
    garden: 'M-63,-40h13v12h-13Z M9,-68h12v10H9Z M-88,-14h13v5h-13Z',
    sport: 'M28,-11h16v9H28Z',
  },
  {
    id: 'kanda-river', kind: 'park',
    boundary: 'M153.1,-121.7 154.4,-119.4 161.5,-94.8 160.2,-91.8 157.7,-96.5 152.8,-115.7Z',
    walk: 'M153.6,-119.1 155.1,-112.8 156.5,-106.8 159.9,-95.6',
  },
  {
    id: 'asukayama', kind: 'park',
    boundary: 'M275.5,-74.1 284,-82.8 296.2,-84.2 306.5,-79 308.8,-69.8 311.8,-49.6 307.8,-41.3 294.7,-40.4 283,-39.1 281.6,-45.7Z',
    walk: 'M278.4,-60.4 284.3,-61 290.7,-59.6 M295.4,-61.8 299.2,-69.5 303.7,-72.4 M297,-57.4 303.5,-51.3 307.4,-48.5 M294.2,-56.5 293.4,-47.4 286.1,-43.8',
    surface: 'M288.1,-61.9 293.1,-65 298.3,-62 299.6,-57.4 295.6,-54 290.3,-55 287.2,-57.9Z',
    water: 'M293,-62.4A2.5,2.5 0 1 0 293,-57.4A2.5,2.5 0 1 0 293,-62.4Z',
  },
  ...highSchools.map(s => ({
    id:s.id,kind:'school' as const,boundary:s.boundary,surface:s.courtyard,walk:highSchoolPaths(s.id),
    buildings:highSchoolBuildings.filter(b=>b.school===s).map(b=>b.footprint).join(' '),
    garden:s.garden,sport:s.sport,tint:s.color,tintDark:s.darkColor,
    approach:'M'+s.point.join(',')+'L'+s.street.join(','),
  })),
];

export const tokyoAreaLabels: readonly Label[] = [
  { text: '星见丘大学', x: -12, y: 1 },
  ...highSchools.map(s=>({text:s.name,x:s.point[0],y:s.point[1]-4})),
  { text:'园艺庭院',x:188,y:-126,minScale:3.5 },
  { text:'轻音活动室',x:108,y:103,minScale:3.5 },
  { text:'天文部室',x:227,y:89,minScale:3.5 },
  { text: '飞鸟山公园', x: 292, y: -72.8 },
  { text: '过桥步行', x: 188, y: -72.5, minScale: 2.6 },
  { text: '喷泉', x: 295, y: -54, minScale: 3.5 },
];

export function showCampusPin(
  id: string, scale: number, filtered: boolean, selectedId: string, hereId: string,
) {
  if (schoolRoomById.has(id)) return filtered || id===selectedId || id===hereId || scale>=2.6;
  return filtered || id === selectedId || id === hereId || scale >= 1.45
    || (!id.startsWith('faculty-') && !id.startsWith('uni-') && !['library', 'study-room', 'teaching', 'classroom', 'sports', 'gate'].includes(id));
}
