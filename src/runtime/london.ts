import type { InternationalLeg } from './california';
import type { LocationService } from './location-services';
import { regionalClock } from './regional-clock';
import { regionalEffects, type RegionalVenueHours } from './regional-service-effects';

// Only these four atlas pins are stops. The route north to Suffolk remains a map preview.
export const londonPlaces = [
  {
    id: 'london-heathrow', name: '伦敦希思罗国际机场', subtitle: '伦敦西郊 · Heathrow Airport · LHR',
    description: '从东京羽田飞来的航班在这里降落。抵达大厅里，举着接机牌的人沿栏杆排成两行。顺着铁路标志下楼，希思罗快线直达帕丁顿站。',
  },
  {
    id: 'london-paddington', name: '伦敦帕丁顿车站', subtitle: '西伦敦 · London Paddington',
    description: '铁架拱顶一跨接一跨，列车进站的声音在玻璃底下转了一圈。去丹麦街可以在这里换乘伊丽莎白线，回机场则搭希思罗快线。',
  },
  {
    id: 'london-denmark-street', name: '丹麦街乐器坊（英伦吉他街）', subtitle: '伦敦西区 · Denmark Street',
    description: '从托特纳姆法院路站出来，拐进一条满是琴行的窄街。橱窗里的吉他挨得太近，价签只好一高一低地挂在琴头上。穿过七晷区就到了科芬园。',
  },
  {
    id: 'london-covent-garden', name: '科芬园市集与剧院街', subtitle: '伦敦西区 · Covent Garden',
    description: '老市场的玻璃拱廊下，南厅的栏杆围出一方下沉庭院，常有弦乐手在这里演奏。转角的海报写着西区几家剧院的晚场时间。',
  },
] as const;

const ids: ReadonlySet<string> = new Set(londonPlaces.map(place => place.id));
export const isLondonLocation = (id: string) => ids.has(id);
export const londonLocalClock = regionalClock('Europe/London');

// Authored, reversible game legs. Prices are in JPY, time in game minutes.
export const londonTravelLegs: readonly InternationalLeg[] = [
  { from: 'haneda-airport', to: 'london-heathrow', minutes: 895, fare: 88000, method: '羽田－希思罗国际航班' },
  { from: 'london-heathrow', to: 'london-paddington', minutes: 15, fare: 4800, method: '希思罗快线' },
  { from: 'london-paddington', to: 'london-denmark-street', minutes: 9, fare: 560, method: '伊丽莎白线及托特纳姆法院路站步行接驳' },
  { from: 'london-denmark-street', to: 'london-covent-garden', minutes: 7, fare: 0, method: '经七晷区步行' },
];

// Hours apply to the services inside each stop, not to walking back to the station.
export const londonVenueHours: readonly RegionalVenueHours[] = [
  {
    locationId: 'london-heathrow', label: '希思罗机场抵达大厅', outdoor: false,
    hoursLabel: '全天开放', opens: null, closes: null,
    description: '靠窗那排座椅还空着几个位子。跟着旅馆的指示牌走，穿过连廊就能到前台。',
  },
  {
    locationId: 'london-paddington', label: '帕丁顿站', outdoor: false,
    hoursLabel: '站内烘焙铺 06:00–22:00', opens: 6 * 60, closes: 22 * 60,
    description: '列车时刻表对面的烘焙铺卖半月形的康沃尔馅饼，也有热焗豆吐司，橱窗上贴着手写的价目表。',
  },
  {
    locationId: 'london-denmark-street', label: '丹麦街琴行', outdoor: false,
    hoursLabel: '琴行 10:00–18:00', opens: 10 * 60, closes: 18 * 60,
    description: '一只小音箱、两把短弦长贝斯，试音凳底下还藏着一块接满踏板的效果器板。',
  },
  {
    locationId: 'london-covent-garden', label: '科芬园市集', outdoor: false,
    hoursLabel: '南厅演出与茶座 11:00–19:00', opens: 11 * 60, closes: 19 * 60,
    description: '从南厅栏杆旁正好能看到楼下乐手们的演出。沿着栏杆走到另一端就是茶座，菜单上除了司康，还有一款鱼头露在酥皮外的康沃尔派。',
  },
];

export const londonServices: readonly LocationService[] = [
  {
    id: 'london-heathrow-rest', locationIds: ['london-heathrow'], label: '靠窗歇一会儿',
    description: '找张空椅坐下，伸展一下发僵的膝盖，隔着玻璃看一辆辆接驳车靠站。',
    completionDescription: '起身时，刚才还挤在出口旁的接机人群已经散了大半。',
    minutes: 25, price: 0, effects: regionalEffects({ energy: 9, stress: -6 }),
  },
  {
    id: 'london-heathrow-hotel', locationIds: ['london-heathrow'], label: '到机场旅馆补觉',
    description: '从连廊走到旅馆，开一间小客房睡八小时。算上往返和退房，一共八个半小时。',
    completionDescription: '交还房卡，沿着连廊走回抵达大厅。隔音门一开，拉杆箱的轮子声又响了起来。',
    minutes: 510, price: 16800, effects: regionalEffects({ energy: 100, morale: 8, stress: -18 }),
  },
  {
    id: 'london-paddington-pasty', locationIds: ['london-paddington'], label: '吃康沃尔牛肉馅饼',
    description: '隔着纸袋捏住厚厚的卷边，先咬开一小口，等牛肉和土豆散一散热气。',
    completionDescription: '吃完最后一块酥皮，纸袋底还剩一点碎屑。拱顶下又响起一遍换乘广播。',
    minutes: 15, price: 1150, effects: regionalEffects({ energy: 16, satiety: 39, foodEnergy: 560, morale: 4 }),
  },
  {
    id: 'london-paddington-beans', locationIds: ['london-paddington'], label: '吃茄汁焗豆吐司',
    description: '点份英式早餐吐司。热腾腾的茄汁焗豆从面包边上淌到了盘里。',
    completionDescription: '拿最后一角吐司抹干净盘底。刚才还有点硬的吐司边，这会儿已经泡软了。',
    minutes: 15, price: 780, effects: regionalEffects({ energy: 12, satiety: 28, foodEnergy: 360, morale: 3 }),
  },
  {
    id: 'london-denmark-bass', locationIds: ['london-denmark-street'], label: '对比两把贝斯的音色',
    description: '请店员接好两把试奏琴，保持音箱的设置不变，在相同的位置拨响空弦。',
    completionDescription: '一把的低音收得很快，另一把还在轻轻地响。拔掉连接线，把两把琴交还给店员。',
    minutes: 25, price: 0, effects: regionalEffects({ energy: -4, morale: 10, stress: -5 }),
  },
  {
    id: 'london-denmark-delay', locationIds: ['london-denmark-street'], label: '试听磁带延迟效果器',
    description: '请店员循环播放一小段吉他和弦，慢慢转动延迟旋钮，让回声落在原来空着的半拍上。',
    completionDescription: '踩下旁通开关，刚才互相追逐的两把吉他又只剩下一把。',
    minutes: 15, price: 0, effects: regionalEffects({ energy: -2, morale: 6, stress: -4 }),
  },
  {
    id: 'london-covent-strings', locationIds: ['london-covent-garden'], label: '听一场弦乐四重奏',
    description: '倚着南厅的栏杆，跟着大提琴的低音，听旋律怎样从一把小提琴传到另一把。',
    completionDescription: '最后一弓收住，楼上先响起几下掌声，接着楼下也跟着拍了起来。',
    minutes: 30, price: 0, effects: regionalEffects({ energy: -2, morale: 13, stress: -12 }),
  },
  {
    id: 'london-covent-stargazy-pie', locationIds: ['london-covent-garden'], label: '尝康沃尔仰望星空派',
    description: '南厅茶座端来一份康沃尔鱼派，几颗沙丁鱼头探出金黄的酥皮，齐刷刷朝上。',
    completionDescription: '切开酥皮，底下是热乎乎的鱼肉和土豆。低头吃了一口，再抬头，鱼还在看天花板。',
    minutes: 25, price: 1680, effects: regionalEffects({ energy: 18, satiety: 41, foodEnergy: 590, morale: 5 }),
  },
  {
    id: 'london-covent-cream-tea', locationIds: ['london-covent-garden'], label: '喝红茶配司康',
    description: '把温热的司康掰成两半，一半先抹草莓酱，一半先抹凝脂奶油，配着红茶尝尝差别。',
    completionDescription: '茶壶刚好倒完两杯，瓷碟上叠着两个刮得干干净净的小罐。',
    minutes: 35, price: 1950, effects: regionalEffects({ energy: 14, satiety: 24, foodEnergy: 410, morale: 8, stress: -10 }),
  },
];
