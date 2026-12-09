import type { LocationServiceEffects } from './location-services';

export const MANGO_JUICE_ITEM_ID = 'drink-mango-juice';

interface MargoCounterOffering {
  id: string;
  name: string;
  category: 'drink' | 'snack';
  unit: '杯' | '瓶' | '份';
  description: string;
  minutes: number;
  price: number;
  effects: Partial<LocationServiceEffects>;
  stockedItemId?: string;
}

/** One menu listing defines both the dine-in service and the corresponding takeaway. */
export const margoCounterMenu: readonly MargoCounterOffering[] = [
  { id: 'margo-mango-juice', name: '芒果汁', category: 'drink', unit: '瓶', stockedItemId: MANGO_JUICE_ITEM_ID,
    description: '冰镇的小瓶芒果汁，果香浓，尾味带一点酸。', minutes: 8, price: 260,
    effects: { energy: 9, morale: 4, stress: -4, satiety: 4, foodEnergy: 125 } },
  { id: 'margo-yuzu-soda', name: '蜂蜜柚子苏打', category: 'drink', unit: '杯',
    description: '柚子果酱兑上带冰的苏打水，加一勺蜂蜜。', minutes: 10, price: 390,
    effects: { energy: 8, morale: 5, stress: -5, satiety: 2, foodEnergy: 100 } },
  { id: 'margo-peach-oolong', name: '白桃乌龙', category: 'drink', unit: '杯',
    description: '茶汤清亮，先闻见白桃香，回味是淡淡的乌龙。', minutes: 10, price: 420,
    effects: { energy: 9, morale: 5, stress: -6, satiety: 2, foodEnergy: 45 } },
  { id: 'margo-caramel-pudding', name: '焦糖布丁', category: 'snack', unit: '份',
    description: '蛋奶布丁配微苦的焦糖，勺子一碰就轻轻晃。', minutes: 12, price: 430,
    effects: { energy: 10, morale: 7, stress: -5, satiety: 9, foodEnergy: 210 } },
  { id: 'margo-basque-cheesecake', name: '巴斯克芝士蛋糕', category: 'snack', unit: '份',
    description: '表面烤成深褐色，切开是绵密的芝士内馅。', minutes: 15, price: 560,
    effects: { energy: 13, morale: 8, stress: -6, satiety: 15, foodEnergy: 340 } },
  { id: 'margo-butter-scone', name: '黄油司康', category: 'snack', unit: '份',
    description: '温热的黄油司康，外壳酥脆，掰开有麦香。', minutes: 12, price: 340,
    effects: { energy: 10, morale: 5, stress: -4, satiety: 12, foodEnergy: 260 } },
];
