import { universityBuildings } from '../../runtime/university-campus';
import { universityWalkDrawing } from '../../runtime/university-walks';
/** Drawing geometry in the existing Tokyo sheet's coordinates. No gameplay locations or travel costs. */
export const tokyoCampusExterior = [187.2, -111.2] as const;
export const kandaRiversideEntrance = [156.1, -107.2] as const;
export const asukayamaWestEntrance = [278.4, -60.4] as const;
export const tsukinomoriFootpath = [
  tokyoCampusExterior, [193, -91.3], [201.7, -67.3], [173.1, -64.5],
  [152.3, -62.9], [137.4, -62.2], [138.1, -58], [138, -56],
] as const;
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
};
type Label = {
  text: string;
  x: number;
  y: number;
  minScale?: number;
};

export const tokyoAreas: readonly Area[] = [
  {
    id: 'hoshimigaoka', kind: 'school',
    boundary: 'M-95,-91 -62,-93 20,-94 64,-90 66,-67 65,-19 52,2 41,17 18,22 10,36 -30,36 -33,12 -55,7 -94,10Z',
    walk: universityWalkDrawing,
    buildings: universityBuildings.map(b => {
      const footprint = b.id === 'uni-gym' ? 'm-9,-2v-9h18v9Z'
        : ['uni-library','faculty-law','uni-admin'].includes(b.id) ? 'm-8,-2v-8h16v8h-4v-4h-8v4Z'
        : ['faculty-music','uni-clubs','faculty-design'].includes(b.id) ? 'm-7,-2v-6l5,-3h8l2,5v4Z'
        : b.major ? 'm-7,-2v-7h10v2h4v5Z' : 'm-7,-2v-7h14v7Z';
      return 'M'+b.x+','+b.y+footprint;
    }).join(' '),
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
  {
    id: 'tsukinomori', kind: 'school',
    boundary: 'M117.7,-57.5 123,-59.2 150.1,-60.4 155,-48.1 161.8,-29.4 157.4,-27.7 126,-25.8Z',
    walk: 'M138.1,-58 141.1,-49.5 146.5,-34.5 M126.1,-45.2 142,-46.1 153.5,-46.8 M130,-33.8 154.7,-35.2',
    buildings: 'M121.4,-53.4 127.1,-53.8 126.9,-55.6 138.6,-56.1 139.4,-53.6 145.2,-53.9 147.5,-48 123.3,-46.6Z M129.3,-30.7 135.8,-31.2 136.5,-28.9 130,-28.6Z',
    garden: 'M128.7,-40.5A6.3,3.8 0 1 0 141.3,-40.5A6.3,3.8 0 1 0 128.7,-40.5Z M130.7,-40.5A4.3,2.45 0 1 0 139.3,-40.5A4.3,2.45 0 1 0 130.7,-40.5Z',
    sport: 'M145,-44 152.7,-44.5 155.5,-36.7 147.9,-36.2Z M146.4,-40.2 154,-40.6 M149,-44.3 151.7,-36.5',
    water: 'M134,-40.5A1,1 0 1 0 136,-40.5A1,1 0 1 0 134,-40.5Z',
  },
];

export const tokyoAreaLabels: readonly Label[] = [
  { text: '星见丘大学', x: -12, y: 1 },
  { text: '月之森女子学园', x: 139, y: -44.2 },
  { text: '飞鸟山公园', x: 292, y: -72.8 },
  { text: '过桥步行', x: 188, y: -72.5, minScale: 2.6 },
  { text: '本馆', x: 134.5, y: -50.7, minScale: 3.0 },
  { text: '玫瑰庭院', x: 135, y: -36.4, minScale: 3.5 },
  { text: '羽球场', x: 151.6, y: -38.1, minScale: 3.5 },
  { text: '喷泉', x: 295, y: -54, minScale: 3.5 },
];

export function showCampusPin(
  id: string, scale: number, filtered: boolean, selectedId: string, hereId: string,
) {
  return filtered || id === selectedId || id === hereId || scale >= 1.45
    || (!id.startsWith('faculty-') && !id.startsWith('uni-') && !['library', 'study-room', 'teaching', 'classroom', 'sports', 'gate'].includes(id));
}
