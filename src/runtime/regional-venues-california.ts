import type { LocationService } from './location-services';
import { regionalEffects, type RegionalVenueHours } from './regional-service-effects';

// Pacific-time activity windows, not restrictions on arriving at a city or changing buses.
export const californiaVenueHours: readonly RegionalVenueHours[] = [
  {
    locationId: 'california-sacramento', label: '萨克拉门托老城', outdoor: false,
    hoursLabel: '老城游览 10:00–17:00', opens: 10 * 60, closes: 17 * 60,
    description: '从火车站走到河边，脚下的路就变成了木板。铁路博物馆在街口，沿着河岸往南走是塔桥。',
  },
  {
    locationId: 'california-fresno', label: '换乘站旁的汉堡王', outdoor: false,
    hoursLabel: '汉堡王 10:00–22:00', opens: 10 * 60, closes: 22 * 60,
    description: '出站过个路口就有家汉堡王。靠窗的座位看得见长途车进站。',
  },
  {
    locationId: 'california-yosemite', label: '优胜美地山谷', outdoor: true,
    hoursLabel: '山谷健行 07:00–18:00', opens: 7 * 60, closes: 18 * 60,
    description: '六号站的两侧各有一条环线。库克草甸那边一路平坦，往下瀑布去的路上有一小段坡。',
  },
  {
    locationId: 'california-monterey', label: '蒙特雷湾', outdoor: false,
    hoursLabel: '海湾游览 10:00–17:00', opens: 10 * 60, closes: 17 * 60,
    description: '罐头厂街尽头是水族馆。到了老渔人码头，沿街几家店都在窗边挂着自家蛤蜊汤的招牌。',
  },
  {
    locationId: 'california-los-angeles', label: '格里菲斯天文台外', outdoor: true,
    hoursLabel: '户外展区 05:00–22:30', opens: 5 * 60, closes: 22 * 60 + 30,
    description: '天文台的台阶下嵌着一颗小小的太阳。再往外，一道道铜线横过步道，延伸到草坪两侧。',
  },
];

export const californiaServices: readonly LocationService[] = [
  {
    id: 'sacramento-rail-museum', locationIds: ['california-sacramento'], label: '逛加州铁路博物馆',
    description: '买票进馆，看华工如何在内华达山脉铺设铁轨，再到老餐车上比较几家铁路公司的餐瓷。',
    completionDescription: '餐车的白桌布上摆着一套餐具。凑近去看，连小小的碟边也印着铁路公司的徽记。',
    minutes: 60, price: 1800, effects: regionalEffects({ energy: -5, morale: 14, stress: -8 }),
  },
  {
    id: 'sacramento-riverboat', locationIds: ['california-sacramento'], label: '去河边看老轮船',
    description: '沿木板路走到码头，在岸边找个地方歇脚，看看停在塔桥旁的老式明轮船。',
    completionDescription: '船尾那只大轮子一动不动。船身映在河里，倒是一直在晃。',
    minutes: 20, price: 0, effects: regionalEffects({ energy: 4, stress: -6 }),
  },
  {
    id: 'fresno-burger-king-whopper', locationIds: ['california-fresno'], label: '吃汉堡王皇堡套餐',
    description: '点一个火烤皇堡，配薯条和一小杯可乐。趁下一班车还没到，在窗边坐下吃。',
    completionDescription: '把薯条盒倒过来，最后两根掉在了托盘纸上。窗外，有一辆长途车慢慢开过路口。',
    minutes: 20, price: 1650, effects: regionalEffects({ energy: 18, morale: 4, satiety: 50, foodEnergy: 780 }),
  },
  {
    id: 'yosemite-cooks-meadow', locationIds: ['california-yosemite'], label: '走库克草甸环线',
    description: '沿木栈道穿过草甸，绕到哨兵桥上望一眼半穹顶，再走回车站。全程约 1.6 公里。',
    completionDescription: '走上哨兵桥，树丛正好让出一条缝。河道尽头，半穹顶一边圆，一边像被竖着切掉了。',
    minutes: 30, price: 0, effects: regionalEffects({ energy: -6, health: 2, morale: 7, stress: -10 }),
  },
  {
    id: 'yosemite-valley-loops', locationIds: ['california-yosemite'], label: '连走下瀑布和草甸两条环线',
    description: '先走到下瀑布脚下的木桥，再回到六号站，穿过马路绕库克草甸一圈。两段合计约 3.2 公里。',
    completionDescription: '走出林子，刚才在木桥上得仰着头看的那面岩壁，隔着草甸已经能一眼望到顶了。',
    minutes: 65, price: 0, effects: regionalEffects({ energy: -15, health: 5, morale: 13, stress: -22, foodEnergy: -100 }),
  },
  {
    id: 'monterey-kelp-forest', locationIds: ['california-monterey'], label: '去水族馆看巨藻林',
    description: '买票进蒙特雷湾水族馆，在一楼的大窗前停一会儿，找找藏在巨藻叶片间的沙丁鱼群。',
    completionDescription: '鱼群一齐转身，大片银光从巨藻间闪过。等它们游远了，长长的叶片还在往同一个方向倒。',
    minutes: 90, price: 7800, effects: regionalEffects({ energy: -4, morale: 21, stress: -28 }),
  },
  {
    id: 'monterey-clam-chowder', locationIds: ['california-monterey'], label: '吃蛤蜊浓汤配酸面包',
    description: '到老渔人码头点一碗热汤，掰开酸面包蘸着吃。',
    completionDescription: '碗底还剩几块土豆和蛤蜊肉，正好用最后一块面包把浓汤抹干净。',
    minutes: 25, price: 1650, effects: regionalEffects({ energy: 18, morale: 6, stress: -4, satiety: 38, foodEnergy: 510 }),
  },
  {
    id: 'griffith-planet-walk', locationIds: ['california-los-angeles'], label: '用脚步量一遍太阳系',
    description: '从台阶下的太阳出发，依次找到地面上的行星铜牌，数数相邻两条轨道之间要走几步。',
    completionDescription: '地球和火星挨得很近。走到海王星再回头，已经看不清台阶下那颗太阳了。',
    minutes: 25, price: 0, effects: regionalEffects({ energy: -3, morale: 10, stress: -4 }),
  },
  {
    id: 'griffith-west-terrace', locationIds: ['california-los-angeles'], label: '去西露台吹风',
    description: '找出地上标着日落和月落方向的七条线。靠着栏杆，顺着它们望向西边的地平线。',
    completionDescription: '从天文台这头看去，七条线在脚边挤在一块，到了露台边缘就远远地散开了。',
    minutes: 15, price: 0, effects: regionalEffects({ energy: 3, morale: 3, stress: -7 }),
  },
];
