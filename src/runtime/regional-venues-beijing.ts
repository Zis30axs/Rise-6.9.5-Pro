import type { LocationService } from './location-services';
import { regionalEffects, type RegionalVenueHours } from './regional-service-effects';

// These are local service hours in the story. The streets and transfer routes stay accessible.
export const beijingVenueHours: readonly RegionalVenueHours[] = [
  {
    locationId: 'beijing-beijing-station', label: '北京站', outdoor: false,
    hoursLabel: '全天开放', opens: null, closes: null,
    description: '第二落客区有间爱心服务驿站，原来的库房里摆上了沙发和几张小桌。',
  },
  {
    locationId: 'beijing-qianmen', label: '前门大街', outdoor: false,
    hoursLabel: '面馆 10:00–21:00', opens: 10 * 60, closes: 21 * 60,
    description: '从前门大街拐进鲜鱼口，面馆门边的案板上码着一摞小碟，黄瓜丝、豆芽和青豆各装一碟。',
  },
  {
    locationId: 'beijing-shichahai', label: '什刹海', outdoor: true,
    hoursLabel: '全天开放', opens: null, closes: null,
    description: '银锭桥横在前海和后海之间。过了桥头最挤的那一段，沿岸的步道就宽起来了。',
  },
  {
    locationId: 'beijing-798-art-zone', label: '798艺术区', outdoor: false,
    hoursLabel: '画廊 10:00–18:00', opens: 10 * 60, closes: 18 * 60,
    description: '老厂房里有间版画画廊，门口贴着招短工的纸条。沿着头顶的旧管道往里走就是装裱台。',
  },
];

export const beijingServices: readonly LocationService[] = [
  {
    id: 'beijing-station-rest', locationIds: ['beijing-beijing-station'], label: '到驿站歇脚',
    description: '在靠墙的沙发上坐一会儿，松松肩膀，等落客区这拨人走过去。',
    minutes: 20, price: 0, effects: regionalEffects({ energy: 7, stress: -5 }),
  },
  {
    id: 'beijing-qianmen-noodles', locationIds: ['beijing-qianmen'], label: '吃一碗老北京炸酱面',
    description: '把小碟里的菜码都倒进碗里，挑一筷子肉丁炸酱，趁面条还没黏在一起拌开。',
    minutes: 20, price: 480, effects: regionalEffects({ energy: 16, morale: 5, satiety: 42, foodEnergy: 580 }),
  },
  {
    id: 'beijing-qianmen-douzhi', locationIds: ['beijing-qianmen'], label: '喝豆汁儿配焦圈',
    description: '点一碗温豆汁儿、一只焦圈和一小碟咸菜丝。先抿一口，尝尝发酵后的酸味，再咬一口焦圈。',
    completionDescription: '焦圈咬开时咔嚓一声。再抿一口豆汁儿，那股酸味好像没第一口那么冲了。',
    minutes: 12, price: 220, effects: regionalEffects({ energy: 7, satiety: 17, foodEnergy: 220 }),
  },
  {
    id: 'beijing-shichahai-run', locationIds: ['beijing-shichahai'], label: '沿后海慢跑',
    description: '从银锭桥边沿后海北岸往西跑，半程折返，快到桥头时放慢脚步走回来。',
    minutes: 30, price: 0, effects: regionalEffects({ energy: -12, health: 3, morale: 6, stress: -10 }),
  },
  {
    id: 'beijing-798-gallery-shift', locationIds: ['beijing-798-art-zone'], label: '帮画廊布展',
    description: '照着展墙草图排好版画，核对每张画下沿的版号，再把展签贴到对应的位置。',
    completionDescription: '最后一张展签也贴齐了。画廊里那排旧厂房的版画，正对着窗外同一排锯齿形屋顶。',
    minutes: 120, price: 0, payout: 2400, effects: regionalEffects({ energy: -16, morale: 3, stress: 4 }),
  },
];
