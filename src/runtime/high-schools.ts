import { gameWeekday } from './game-calendar';
import { isJapanesePublicHoliday } from './japan-calendar-events';
import type { WorldState } from '../frontend/types';

type Point = readonly [number, number];
type Activity = 'study' | 'music' | 'training' | 'rest' | 'social';
type Room = readonly [key: string, name: string, detail: string, label: string, effect: Activity];
type Building = readonly [name: string, entrance: Point, footprint: string, rooms: readonly Room[], split: number];
interface School {
  id: string; name: string; anchor: string; bus: string; point: Point; street: Point; scene: Point;
  boundary: string; garden: string; sport: string; courtyard: string; color: string; darkColor: string; detail: string;
  buildings: readonly Building[];
}
export const highSchools: readonly School[] = [
  {
    id:'tsukinomori',name:'月之森女子学园',anchor:'tsukinomori-campus',bus:'city-park',point:[187.2,-111.2],street:[193,-91.3],scene:[209,-132],
    boundary:'M178,-114 182,-151 198,-156 224,-152 233,-135 231,-101 209,-99 192,-103Z',
    garden:'M193,-148h15v10h-15Z M182,-133h12v12h-12Z',sport:'M217,-145h12v17h-12Z',
    courtyard:'M195,-134h15v15h-15Z',color:'#dbc5ae',darkColor:'#5b454a',
    detail:'红砖门柱之间的铁拱悬着金钟。正门内的步道绕过树丛，伸向本馆、园艺庭院和排练楼。',
    buildings:[
      ['教学本馆',[198,-119],'M190,-123v-11h15v6h8v5Z',[
        ['court','普通教室','窗外的树影落在旧木桌上，讲台边放着收齐的讲义。','整理课堂讲义','study'],
        ['clinic','保健室','屏风后面有两张床，窗边的水壶随时可以倒温水。','坐下喝水休息','rest'],
        ['library','图书室','木书架围住临窗长桌，书签旁记着借阅日期。','查阅学习资料','study'],
        ['council','学生会室','墙上的时间表按颜色分出活动日和社团借用时段。','帮忙核对活动安排','social'],
      ],168],
      ['音乐与园艺楼',[190,-138],'M181,-145h8v4h5v4h-13Z',[
        ['music','音乐教室','立式钢琴旁摆着几张靠墙的谱架，门内可以听见轻声试奏。','练习合奏声部','music'],
        ['garden','园艺庭院','修枝剪挂在工具栏上，小径两边各有一排育苗盆。','浇水并记下花苗长势','rest'],
        ['club','吹奏乐部室','乐器柜尽头留了低音提琴的位置，合奏谱按声部分放。','练习吹奏乐分谱','music'],
      ],200],
      ['体育馆',[221,-118],'M217,-125h11v10h-11Z',[
        ['gym','体育馆','木地板上叠着羽球和排球的边线，器材架靠近入口。','做一组羽球步法训练','training'],
        ['field','操场','沿校舍的一侧有树荫，其余空地留作跑道和集合。','沿跑道间歇慢跑','training'],
      ],220],
    ],
  },
  {
    id:'hanasakigawa',name:'花咲川女子学园',anchor:'hanasakigawa-gate',bus:'hanasakigawa-stop',point:[111,92],street:[121.6,104.3],scene:[-114,115],
    boundary:'M77,76 88,69 116,69 122,83 117,102 104,106 80,102 74,89Z',
    garden:'M82,77h9v8h-9Z M108,74h7v5h-7Z',sport:'M78,88h14v11h-14Z',
    courtyard:'M94,87h12v11H94Z',color:'#bbd8ca',darkColor:'#36574e',
    detail:'薄荷绿砖墙旁的折叠铁门通向植有樱树的前庭。体育馆在庭院另一侧，放学后的琴声从走廊尽头传出来。',
    buildings:[
      ['教学楼',[103,85],'M94,74h14v10H94Z',[
        ['court','普通教室','黑板旁贴着小测日程，窗边的课桌错开了半排。','复习当天的课堂笔记','study'],
        ['clinic','保健室','拉帘隔出安静的一角，值班桌上摊开了来访登记。','在保健室缓一缓','rest'],
        ['library','图书室','低书架上有社团旧刊，靠门的桌子能看到放学人流。','摘录资料要点','study'],
        ['council','学生会室','值日表、器材出借册和社团申请薄并排挂在墙上。','帮忙清点借用登记','social'],
      ],142],
      ['社团栋',[107,99],'M100,99h14v4h-14Z',[
        ['music','音乐教室','带轮子的谱架靠在两边，五线谱黑板前留出试听位置。','对着节拍器练习','music'],
        ['club','轻音活动室','鼓组旁接着两台音箱，延长线卷在门后。','练习一段乐队曲目','music'],
      ],194],
      ['体育设施',[91,88],'M80,81h12v6H80Z',[
        ['gym','体育馆','体育馆一端是器材门，另一端挂着成排的跳绳。','做一组协调训练','training'],
        ['field','操场','球场边的短直道接到围网旁，课后仍有人在跑步。','在围网旁练折返跑','training'],
      ],120],
    ],
  },
  {
    id:'haneoka',name:'羽丘女子学园',anchor:'haneoka-gate',bus:'haneoka-stop',point:[232,56],street:[229,47.4],scene:[112,128],
    boundary:'M202,54 214,50 241,53 249,65 245,88 232,92 207,86 199,72Z',
    garden:'M203,67h10v14h-10Z M237,62h7v10h-7Z',sport:'M229,76h15v10h-15Z',
    courtyard:'M215,65h15v16h-15Z',color:'#bbcad5',darkColor:'#334c5d',
    detail:'白色藤架拱跨过正门方柱，铺石步道通向白墙蓝窗的教学楼。放学前后，天文部会把当晚可见的星座写上公告板。',
    buildings:[
      ['教学楼',[223,63],'M214,55h15v7h-15Z',[
        ['court','普通教室','窗侧的课桌能望见前庭，黑板角落留着当天值日生的名字。','完成一页随堂习题','study'],
        ['library','图书室','阅览桌旁有一排自然科学丛书，书页间夹着手写索引。','查阅学科参考书','study'],
        ['council','学生会室','桌上摊着课外活动申请和各社团的活动日历。','帮忙安排社团场地','social'],
        ['clinic','保健室','床边的薄帘把外面的走廊声隔开一点。','坐下喝水歇一阵','rest'],
      ],180],
      ['课外活动楼',[224,84],'M217,85h13v4h-13Z',[
        ['music','音乐教室','墙边有钢琴与折叠谱架，窗台上压着合唱谱。','练习伴奏片段','music'],
        ['club','课外活动室','桌上散着活动海报、剪贴本和借还登记簿。','帮同学整理活动板','social'],
        ['observatory','天文部室','星图、双筒望远镜和旧观测记录放在靠窗的长桌上。','用星图规划一次观测','study'],
      ],130],
      ['体育设施',[238,75],'M232,67h9v7h-9Z',[
        ['gym','体育馆','球筐沿边线摆着，看台下有垫子和拉伸栏。','做一组拉伸与平衡训练','training'],
        ['field','操场','跑道沿围网转弯，中央的草地留给球类练习。','绕跑道慢跑几圈','training'],
      ],212],
    ],
  },
];
const nameOf = (school: School, name: string) => school.name + ' · ' + name;
const roomId = (school: string,key: string) => school+'-'+key+(school==='haneoka' && key==='music' ? '-room' : '');
export const highSchoolBuildings = highSchools.flatMap(school => school.buildings.map(([name, point, footprint, rooms, split], i) => ({
  school, name, point, footprint, split, address: roomId(school.id,rooms[0][0]), scene: [school.scene[0] + (i-1)*3, school.scene[1]] as Point,
  rooms: rooms.map(([key,name,detail,label,effect]) => ({ key, name, detail, label, effect, id: roomId(school.id,key) })),
})));
export const schoolRoomById = new Map(highSchoolBuildings.flatMap(building =>
  building.rooms.map(room => [room.id, { ...room, building }] as const)));
export const schoolActivityById = new Map([...schoolRoomById.values()].map(room => [room.id + '-activity', room]));
export const schoolCorridors = new Map<string, {building: typeof highSchoolBuildings[number]; level: number}>(highSchoolBuildings.flatMap(building =>
  [0,...(building.rooms.length > 2 ? [1] : [])].map(level =>
    [`${building.address}-hall-${level+1}`, {building, level}] as const)));
const schoolsByPlace = new Map(highSchools.flatMap(school => [[school.anchor,school], [school.id+'-gate',school]] as const));
export function highSchoolAt(id: string) { return schoolRoomById.get(id)?.building.school ?? schoolCorridors.get(id)?.building.school ?? schoolsByPlace.get(id); }
export function highSchoolStreetId(id: string) { return schoolRoomById.get(id)?.building.address ?? schoolCorridors.get(id)?.building.address ?? (id === 'tsukinomori-campus' ? 'tsukinomori-gate' : id); }
export const schoolGates = highSchools.map(s => ({
  id:s.anchor, label:nameOf(s,'正门内侧'), x:s.scene[0], z:s.scene[1], detail:s.detail,
}));
export const highSchoolStops = highSchools.filter(s => s.id !== 'tsukinomori').map(s => ({
  id: s.id === 'hanasakigawa' ? 'hanasakigawa-stop' as const : 'haneoka-stop' as const,
  name:s.id==='hanasakigawa' ? '花咲川学园前' : '羽丘学园前',
  x:s.scene[0]+9,z:s.scene[1],point:s.street,
}));
export const highSchoolStopPins = highSchoolStops.map(s=>({
  id:s.id,name:s.name,x:s.point[0],y:s.point[1],kind:'place',cat:'transit',group:'交通站点',desc:'沿人行道可以步行到校门。'
}));
export const highSchoolPins = highSchools.flatMap(s => [
  ...(s.id === 'tsukinomori' ? [] : [{ id:s.anchor, name:nameOf(s,'正门'), x:s.point[0], y:s.point[1], kind:'place', cat:'school', group:s.name, desc:s.detail }]),
  ...highSchoolBuildings.filter(b => b.school === s).map(b => ({id:b.address,name:nameOf(s,b.name),x:b.point[0],y:b.point[1],kind:'place',cat:'school',group:s.name,desc:b.rooms[0].detail})),
]);

// These windows constrain NPC routines only; player access is unrestricted.
const hoursByKey: Record<string, readonly [number, number]> = {
  clinic:[495,990], council:[735,1065], club:[735,1065], observatory:[735,1080],
  gym:[480,1065], field:[480,1065], library:[495,1050], music:[480,1065],
};
export const highSchoolWorkday = (day: number) => gameWeekday(day) <= 5 && !isJapanesePublicHoliday(day);
function highSchoolRoutineHours(id: string): readonly [number, number] | undefined {
  const room = schoolRoomById.get(id);
  if (schoolCorridors.has(id)) return [450,1080];
  if (room) return hoursByKey[room.key] ?? [450,1080];
  if (id === highSchoolAt(id)?.anchor && id !== 'tsukinomori-campus') return undefined;
  if (id === 'tsukinomori-campus') return [450,1080];
}
export function isHighSchoolRoutineTime(id: string, clock: Pick<WorldState['clock'], 'hour'|'minute'> & { day?: number }) {
  const hours = highSchoolRoutineHours(id);
  const minute = clock.hour * 60 + clock.minute;
  return !hours || (highSchoolWorkday(clock.day ?? 1) && minute >= hours[0] && minute < hours[1]);
}
export const highSchoolStudy = (id: string) => ['study','music'].includes(schoolActivityById.get(id)?.effect ?? '');
export const highSchoolCgKey = (id: string) => schoolActivityById.has(id) ? id : undefined;
export const schoolActivityEffects = [...schoolActivityById].map(([id,r]) => [id, {
  ...(r.effect === 'music' ? { instrument:true } : {}), ...(r.effect === 'training' ? { training:true } : {}),
}] as const);

function campusLeg(id: string): number[][] {
  const school = highSchoolAt(id);
  if (!school) return [];
  const room = schoolRoomById.get(id) ?? schoolCorridors.get(id);
  const point = room?.building.point;
  if (!point) return [[...school.point]];
  // Match the drawn paths: formal axial walk, L-shaped yard, and straight path to a T junction.
  const elbow: Point = school.id === 'hanasakigawa' ? [school.point[0],point[1]]
    : school.id === 'haneoka' ? [school.point[0],66] : [199,school.point[1]];
  return [[...school.point],[...elbow],[...point]];
}
export function highSchoolWalk(from: string, to: string): number[][] | undefined {
  const a = highSchoolAt(from), b = highSchoolAt(to);
  if (!a || a !== b || from === to) return;
  return [...campusLeg(from).reverse(), ...campusLeg(to).slice(1)];
}
export function schoolStreetLeg(id: string): { gate: string; points: number[][] } | undefined {
  const school = highSchoolAt(id);
  if (!school || id === school.id+'-gate' || id === school.anchor) return;
  return { gate:school.id+'-gate', points:campusLeg(id) };
}
export const highSchoolPaths = (id: string) => highSchoolBuildings.filter(b => b.school.id === id)
  .map(b => 'M'+campusLeg(b.address).map(p => p.join(',')).join('L')).join(' ');
