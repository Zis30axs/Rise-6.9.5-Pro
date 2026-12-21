import { islandLegs } from './shikine';
import type { WorldState } from '../frontend/types';
import type { StoreItem } from './convenience-store';
import type { ProtagonistId } from './dual-protagonists';
import { isParisLocation, parisLocalClock, parisPlaces, parisTravelLegs } from './paris';
import { beijingLocalTime, isBeijingLocation } from './beijing';
import { isLondonLocation, londonLocalClock, londonPlaces, londonTravelLegs } from './london';
import { isMoscowLocation, moscowLocalClock, moscowPlaces, moscowTravelLegs } from './moscow';
import { gameCalendar } from './game-calendar';
import { hotelForRoom } from './hotels';

/** Small fictional overseas extension. No foreign coordinate is placed on the Tokyo 3D map. */
export const californiaPlaces = [
  { id: 'haneda-airport', name: '东京羽田国际机场', subtitle: '国际航站楼', description: '前往旧金山、北京、巴黎和伦敦的航班，以及前往莫斯科的联程航班从这里出发，可从南门交通站乘机场接驳车；在机场附近也可步行进航站楼。' },
  { id: 'sfo-airport', name: '旧金山国际机场', subtitle: '加州 · 入境大厅', description: '旧金山湾区的国际航空门户，可以搭乘机场接驳车前往市区，也可以购票返回东京。' },
  { id: 'california-openai', name: 'OpenAI 办公地点', subtitle: '加州 · 旧金山', description: '位于旧金山的人工智能研究公司 OpenAI 的办公地点。入口大厅设有访客登记柜台。' },
  { id: 'california-anthropic', name: 'Anthropic 访客中心', subtitle: '加州 · 旧金山', description: '位于旧金山的人工智能研究公司 Anthropic，设有安静的访客大厅与研究展示区。神秘研究者偶尔会在附近出现。' },
  { id: 'california-market', name: '湾区二手交易市场', subtitle: '加州 · 旧金山', description: '湾区的二手收藏品交易市场，商贩的摊位上陈列着各式纪念品、旧物和收藏券。' },
  { id: 'apple-park', name: 'Apple Park 访客中心', subtitle: '库比蒂诺 · 苹果园区', description: '玻璃展厅里摆着环形园区的模型。举起桌边的平板，屏幕上就会显出屋顶下的空间。楼上露台望得见橄榄树后的主楼。' },
  { id: 'google-canopy', name: 'Google 访客体验中心', subtitle: '山景城 · 谷歌园区 Gradient Canopy', description: '起伏的屋顶下是访客咖啡馆。广场中央，阳光穿过白色雕塑 The Orb，在步道上投下细密的光斑。' },
  { id: 'california-sacramento', name: '萨克拉门托', subtitle: '加州 · 州府', description: '从车站步行就能到老城的铁路博物馆。沿河边的木板路走，能看见塔桥旁停泊的明轮船。' },
  { id: 'california-eureka', name: '尤里卡', subtitle: '加州 · 北海岸', description: '北海岸港城，周边分布着古老的海岸红杉森林。' },
  { id: 'california-redding', name: '雷丁', subtitle: '加州 · 北部内陆', description: '北加州内陆交通节点，可前往沙斯塔山与湖区。' },
  { id: 'california-yosemite', name: '优胜美地国家公园', subtitle: '加州 · 内华达山脉', description: '谷底的两条步道都从六号站出发。一条穿过库克草甸，另一条通往下瀑布脚下的木桥。' },
  { id: 'california-fresno', name: '弗雷斯诺', subtitle: '加州 · 中央谷地', description: '中央谷地城市，通往优胜美地与塞拉山脉南段。' },
  { id: 'california-monterey', name: '蒙特雷', subtitle: '加州 · 中央海岸', description: '蒙特雷湾水族馆里长着三层楼高的巨藻。老渔人码头上，蛤蜊浓汤的香味从店铺里飘出来。' },
  { id: 'california-los-angeles', name: '洛杉矶', subtitle: '加州 · 南部都会区', description: '好莱坞山上，格里菲斯天文台的圆顶朝着洛杉矶。门前的步道上铺着按比例缩小的太阳系。' },
  { id: 'california-death-valley', name: '死亡谷国家公园', subtitle: '加州 · 莫哈韦沙漠', description: '极端干旱的沙漠盆地、盐滩与荒漠山脉。' },
  { id: 'california-san-diego', name: '圣迭戈', subtitle: '加州 · 南部海岸', description: '南加州海滨城市，靠近美墨边境。' },
] as const;

export const internationalPlaces = [...californiaPlaces, ...parisPlaces, ...londonPlaces, ...moscowPlaces];
const foreignLocationIds: ReadonlySet<string> = new Set(internationalPlaces.map(place => place.id));
export function isInternationalLocation(locationId: string): boolean {
  return foreignLocationIds.has(locationId);
}

/** Also recognize the airport and the original Silicon Valley map marker IDs. */
export function isCaliforniaLocalLocation(id: string): boolean {
  return id.startsWith('california-') || id === 'sfo-airport' || id === 'apple-park' || id === 'google-canopy';
}

export function isOverseasLocation(id: string): boolean {
  const anchor = hotelForRoom(id)?.locationId ?? id;
  return anchor !== 'haneda-airport' && (isInternationalLocation(anchor) || isBeijingLocation(anchor));
}

export interface InternationalLeg {
  from: string;
  to: string;
  minutes: number;
  fare: number;
  method: string;
  mode?: 'bus';
}
const travelLegs: readonly InternationalLeg[] = [
  ...islandLegs,
  ...parisTravelLegs,
  ...londonTravelLegs,
  ...moscowTravelLegs,
  { from: 'bus-stop', to: 'haneda-airport', minutes: 50, fare: 1200, method: '机场接驳车', mode: 'bus' },
  { from: 'haneda-airport', to: 'sfo-airport', minutes: 600, fare: 48000, method: '东京至旧金山国际航班' },
  { from: 'sfo-airport', to: 'california-openai', minutes: 65, fare: 2600, method: '湾区机场接驳车', mode: 'bus' },
  { from: 'california-openai', to: 'california-market', minutes: 25, fare: 520, method: '湾区有轨电车' },
  { from: 'california-openai', to: 'california-anthropic', minutes: 20, fare: 450, method: '湾区市内接驳车', mode: 'bus' },
  { from: 'california-anthropic', to: 'california-market', minutes: 15, fare: 350, method: '湾区市内接驳车', mode: 'bus' },
  { from: 'sfo-airport', to: 'google-canopy', minutes: 55, fare: 1450, method: '南湾接驳车', mode: 'bus' },
  { from: 'sfo-airport', to: 'apple-park', minutes: 65, fare: 1750, method: '南湾接驳车', mode: 'bus' },
  { from: 'google-canopy', to: 'apple-park', minutes: 30, fare: 550, method: '硅谷巴士', mode: 'bus' },
  { from: 'sfo-airport', to: 'california-sacramento', minutes: 125, fare: 4200, method: '城际铁路' },
  { from: 'sfo-airport', to: 'california-eureka', minutes: 300, fare: 7800, method: '沿海长途巴士', mode: 'bus' },
  { from: 'california-sacramento', to: 'california-redding', minutes: 165, fare: 3900, method: '北上城际铁路' },
  { from: 'california-sacramento', to: 'california-yosemite', minutes: 210, fare: 5200, method: '山地观光巴士', mode: 'bus' },
  { from: 'california-sacramento', to: 'california-fresno', minutes: 180, fare: 4600, method: '中央谷地城际铁路' },
  { from: 'sfo-airport', to: 'california-monterey', minutes: 145, fare: 3600, method: '海岸线巴士', mode: 'bus' },
  { from: 'california-fresno', to: 'california-yosemite', minutes: 105, fare: 2100, method: '国家公园接驳车', mode: 'bus' },
  { from: 'california-fresno', to: 'california-los-angeles', minutes: 260, fare: 6200, method: '南下城际铁路' },
  { from: 'california-los-angeles', to: 'california-death-valley', minutes: 270, fare: 6800, method: '沙漠长途巴士', mode: 'bus' },
  { from: 'california-los-angeles', to: 'california-san-diego', minutes: 150, fare: 3400, method: '太平洋沿岸城际铁路' },
];

/** Only streets next to the airport get a free approach; no citywide shortcut. */
const hanedaWalkEntrances = [
  { from:'koko-old-house', minutes:12 },
  { from:'haga-residence', minutes:13 },
] as const;
export function hanedaWalkLeg(from: string, to: string): InternationalLeg | null {
  const entrance = hanedaWalkEntrances.find(row => row.from === from);
  return entrance && to === 'haneda-airport'
    ? { from, to, minutes: entrance.minutes, fare: 0, method:'步行' } : null;
}
export const hanedaWalkApproachIds = hanedaWalkEntrances.map(entrance => entrance.from);

export function internationalLeg(from: string, to: string): InternationalLeg | null {
  const walk = hanedaWalkLeg(from,to);
  if (walk) return walk;
  const outward = travelLegs.find(leg => leg.from === from && leg.to === to);
  if (outward) return outward;
  const inward = travelLegs.find(leg => leg.from === to && leg.to === from);
  return inward ? { ...inward, from, to } : null;
}

export function internationalConnections(from: string): InternationalLeg[] {
  const routes = travelLegs.flatMap(leg => leg.from === from ? [leg]
    : leg.to === from ? [{ ...leg, from, to: leg.from }] : []);
  const approach = hanedaWalkLeg(from,'haneda-airport');
  return approach ? [approach,...routes] : routes;
}

/** Derived Pacific time only; the persisted world clock stays on Tokyo civil time. */
function nthSunday(year: number, month: number, nth: number): number {
  const weekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return 1 + ((7 - weekday) % 7) + 7 * (nth - 1);
}
export function californiaOffsetMinutes(clock: WorldState['clock']): number {
  const date = gameCalendar(clock.day);
  const utc = Date.UTC(date.year, date.month - 1, date.date, clock.hour, clock.minute) - 9 * 60 * 60_000;
  const spring = Date.UTC(date.year, 2, nthSunday(date.year, 3, 2), 10);
  const fall = Date.UTC(date.year, 10, nthSunday(date.year, 11, 1), 9);
  return utc >= spring && utc < fall ? -16 * 60 : -17 * 60;
}
export function californiaLocalClock(clock: WorldState['clock']) {
  const minute = clock.hour * 60 + clock.minute + californiaOffsetMinutes(clock);
  const local = ((minute % 1440) + 1440) % 1440;
  return { day: clock.day + Math.floor(minute / 1440), hour: Math.floor(local / 60), minute: local % 60 };
}

export function travelLocalClock(placeId: string, clock: WorldState['clock']): WorldState['clock'] {
  const locationId = hotelForRoom(placeId)?.locationId ?? placeId;
  if (isCaliforniaLocalLocation(locationId)) return californiaLocalClock(clock);
  if (isBeijingLocation(locationId)) {
    const local = beijingLocalTime(clock);
    return { ...local, day: local.hour > clock.hour ? clock.day - 1 : clock.day };
  }
  if (isLondonLocation(locationId)) return londonLocalClock(clock);
  if (isMoscowLocation(locationId)) return moscowLocalClock(clock);
  return isParisLocation(locationId) ? parisLocalClock(clock) : clock;
}

export const PRO200_GAME_ITEM_ID = 'pro200-game-voucher';
export const PRO200_CLAIM_SERVICE_ID = 'openai-pro200-claim';
export const PRO200_RESELL_SERVICE_ID = 'pro200-resell';
export const PRO200_RESALE_YEN = 180000;
export const PRO200_COOLDOWN_DAYS = 7;

/** A non-consumable, non-purchasable fictional item, unrelated to real OpenAI accounts. */
export const pro200GameItem: StoreItem = Object.freeze({
  id: PRO200_GAME_ITEM_ID,
  name: 'Pro200 收藏券',
  brand: '湾区收藏品',
  tier: 'premium',
  category: 'collectible',
  price: 0,
  packSize: 1,
  purchaseUnit: '张',
  useUnit: '张',
  kcal: 0,
  useMinutes: 0,
  effects: Object.freeze({ energy: 0, satiety: 0, stress: 0, health: 0, morale: 0 }),
});

export interface CaliforniaState {
  claims: Partial<Record<ProtagonistId, number>>;
}

const owners = ['soyo', 'sakiko', 'emma', 'renako', 'custom'] as const;
export function parseCaliforniaState(value: unknown): CaliforniaState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('存档格式无效：加州交易记录。');
  const row = value as Record<string, unknown>;
  if (Object.keys(row).length !== 1 || !Object.hasOwn(row, 'claims') || !row.claims
    || typeof row.claims !== 'object' || Array.isArray(row.claims)) throw new Error('存档格式无效：加州领取记录。');
  const raw = row.claims as Record<string, unknown>;
  if (Object.keys(raw).some(key => !owners.includes(key as ProtagonistId))) throw new Error('存档格式无效：加州领取角色。');
  const claims: CaliforniaState['claims'] = {};
  for (const owner of owners) {
    if (!Object.hasOwn(raw, owner)) continue;
    const day = raw[owner];
    if (!Number.isSafeInteger(day) || (day as number) < 1 || (day as number) > 365000)
      throw new Error('存档格式无效：加州领取日期。');
    claims[owner] = day as number;
  }
  return { claims };
}

export function pro200ClaimBlocked(state: Pick<WorldState, 'clock' | 'inventory' | 'california'>, owner: ProtagonistId): string | null {
  const last = state.california?.claims[owner];
  if (last !== undefined && state.clock.day - last < PRO200_COOLDOWN_DAYS) {
    const remaining = PRO200_COOLDOWN_DAYS - (state.clock.day - last);
    return '已经领取过 Pro200，请在 ' + remaining + ' 天后再来。';
  }
  if ((state.inventory.find(entry => entry.itemId === PRO200_GAME_ITEM_ID)?.quantity ?? 0) >= 999)
    return '随身背包里的 Pro200 已达到存放上限。';
  return null;
}
