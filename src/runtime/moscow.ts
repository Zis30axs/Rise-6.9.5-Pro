import type { InternationalLeg } from './california';
import type { LocationService } from './location-services';
import { regionalClock } from './regional-clock';
import { regionalEffects, type RegionalVenueHours } from './regional-service-effects';

// Use the atlas IDs, including the museum pin for its public forecourt only.
export const moscowPlaces = [
  { id: 'moscow-svo', name: '谢列梅捷沃国际机场', subtitle: '莫斯科 · 到达大厅',
    description: '行李车一辆挨一辆地排在玻璃门旁。顺着列车标志走，能搭上开往白俄罗斯站的机场快线。' },
  { id: 'moscow-belorussky', name: '白俄罗斯火车站', subtitle: '莫斯科 · 特维尔关卡广场',
    description: '薄荷绿的站楼前，拎着大箱子的旅客往机场快线站台赶。去普希金广场的人则在这里换乘地铁。' },
  { id: 'moscow-tverskaya', name: '特维尔大街与普希金广场', subtitle: '莫斯科 · 林荫环路',
    description: '从特维尔大街拐进小广场，普希金铜像脚下常有人等朋友。花岗岩基座的两侧刻着诗句。' },
  { id: 'moscow-historical-museum', name: '国家历史博物馆门前', subtitle: '莫斯科 · 马涅什广场一侧',
    description: '博物馆的红砖墙一直砌到尖顶下。站在门前能看清窗拱一层层挑出的花边，绕过楼角就是红场。' },
  { id: 'moscow-red-square', name: '红场', subtitle: '莫斯科 · 克里姆林宫红墙外',
    description: '深色方石从历史博物馆一直铺到圣瓦西里大教堂。越过古姆百货的屋顶，能看见重工业人民委员部几座高塔间的空中连桥。' },
] as const;

const ids: ReadonlySet<string> = new Set(moscowPlaces.map(place => place.id));
export const isMoscowLocation = (id: string) => ids.has(id);
export const moscowLocalClock = regionalClock('Europe/Moscow');

// Round-trip capable game legs, priced in yen per direction. The air itinerary
// includes the connection; the four local segments follow the existing atlas.
export const moscowTravelLegs: readonly InternationalLeg[] = [
  { from: 'haneda-airport', to: 'moscow-svo', minutes: 920, fare: 76000, method: '羽田－莫斯科联程航班' },
  { from: 'moscow-svo', to: 'moscow-belorussky', minutes: 35, fare: 1250, method: '谢列梅捷沃机场快线' },
  { from: 'moscow-belorussky', to: 'moscow-tverskaya', minutes: 8, fare: 120, method: '地铁2号线' },
  { from: 'moscow-tverskaya', to: 'moscow-historical-museum', minutes: 10, fare: 120, method: '地铁2号线 / 步行' },
  { from: 'moscow-historical-museum', to: 'moscow-red-square', minutes: 4, fare: 0, method: '步行' },
];

// The canteen's hours govern food service, never the station or a return trip.
export const moscowVenueHours: readonly RegionalVenueHours[] = [
  { locationId: 'moscow-svo', label: '机场到达大厅', hoursLabel: '全天开放', opens: null, closes: null, outdoor: false,
    description: '往机场快线走的连廊边有一排长椅。' },
  { locationId: 'moscow-belorussky', label: '白俄罗斯站食堂', hoursLabel: '站内食堂 06:00–23:00', opens: 6 * 60, closes: 23 * 60, outdoor: false,
    description: '取餐窗口里，肉饺在大锅里打着滚。墙边一排窄桌，够放一份托盘和一杯茶。' },
  { locationId: 'moscow-tverskaya', label: '普希金广场', hoursLabel: '全天开放', opens: null, closes: null, outdoor: true,
    description: '铸铁路灯围着铜像，长椅背朝车道。' },
  { locationId: 'moscow-historical-museum', label: '历史博物馆门前', hoursLabel: '馆外广场全天开放', opens: null, closes: null, outdoor: true,
    description: '隔着一段空地，刚好能把红砖外墙和两座尖塔一同画下来。' },
  { locationId: 'moscow-red-square', label: '红场', hoursLabel: '全天开放', opens: null, closes: null, outdoor: true,
    description: '斯帕斯克钟塔的钟面朝向广场，每过一刻就能听见一阵钟声。' },
];

export const moscowServices: readonly LocationService[] = [
  { id: 'moscow-arrivals-rest', locationIds: ['moscow-svo'], label: '坐下歇脚',
    description: '靠在快线连廊边的长椅上，伸伸腿，等刚下飞机的这拨人先走。',
    completionDescription: '连廊里行李箱的轮子声渐渐稀了，广播又报了一遍快线的发车时间。',
    minutes: 25, price: 0, effects: regionalEffects({ energy: 6, stress: -5 }) },
  { id: 'moscow-pelmeni', locationIds: ['moscow-belorussky'], label: '吃俄式肉饺配酸奶油',
    description: '要一碗刚出锅的小肉饺，拌进一勺酸奶油和切碎的莳萝，再配一杯柠檬红茶。',
    completionDescription: '最后一只肉饺裹满了碗底的酸奶油。喝完茶，柠檬片贴住了杯沿。',
    minutes: 15, price: 580, effects: regionalEffects({ energy: 13, morale: 4, satiety: 31, foodEnergy: 450 }) },
  { id: 'moscow-pushkin-verse', locationIds: ['moscow-tverskaya'], label: '对照译文读碑上的诗',
    description: '在铜像前翻出普希金《纪念碑》的译文，从基座两侧找出对应的诗行。',
    completionDescription: '绕到基座另一侧，先前藏在转角后的那几行字也连成了诗。',
    minutes: 18, price: 0, effects: regionalEffects({ morale: 6, stress: -5 }) },
  { id: 'moscow-museum-sketch', locationIds: ['moscow-historical-museum'], label: '速写红砖尖塔',
    description: '从馆前广场退后几步，先勾出两座尖塔，再给窗拱添上层层砖纹。',
    completionDescription: '纸上的尖塔之间留了一小片白。几笔深线压下去，窗拱上沿的阴影也有了。',
    minutes: 30, price: 0, effects: regionalEffects({ energy: -3, morale: 9, stress: -7 }) },
  { id: 'moscow-spasskaya-chimes', locationIds: ['moscow-red-square'], label: '听斯帕斯克钟塔报时',
    description: '在红墙外停一刻钟，把钟声的节奏和身边的脚步声合在一起，轻轻打拍子。',
    completionDescription: '最后一声钟响拖出长长的尾音。方石路上，一双皮鞋又踩进了刚才的节拍。',
    minutes: 15, price: 0, effects: regionalEffects({ morale: 6, stress: -6 }) },
  { id: 'moscow-square-circuit', locationIds: ['moscow-red-square'], label: '绕红场走一圈',
    description: '沿古姆百货的拱窗走到能看清彩色穹顶的地方，转身从红墙一侧绕回来。',
    completionDescription: '绕了一圈，脚下又是出发时那几块高低不平的方石。',
    minutes: 24, price: 0, effects: regionalEffects({ energy: -5, morale: 7, health: 1, stress: -8, foodEnergy: -40 }) },
];
