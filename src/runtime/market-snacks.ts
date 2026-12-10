import type { LocationServiceEffects } from './location-services';

export type MarketSnackKind = '咸食' | '甜点' | '饮品';
interface MarketSnack {
  readonly id: string;
  readonly kind: MarketSnackKind;
  readonly name: string;
  readonly description: string;
  readonly minutes: number;
  readonly price: number;
  readonly effects: Readonly<Partial<LocationServiceEffects>>;
}

/** Single small portions. Price and time scale with the food, not its gameplay efficiency. */
export const marketSnacks: readonly MarketSnack[] = [
  { id: 'market-takoyaki', kind: '咸食', name: '章鱼烧（三颗）', description: '现烤三颗，刷酱后撒一撮木鱼花。', price: 320, minutes: 8, effects: { energy: 5, satiety: 9, foodEnergy: 160, morale: 3 } },
  { id: 'market-yakitori', kind: '咸食', name: '盐烤鸡肉串', description: '一串盐烤鸡腿肉，搭一片柠檬。', price: 280, minutes: 8, effects: { energy: 4, satiety: 9, foodEnergy: 115, morale: 2 } },
  { id: 'market-karaage', kind: '咸食', name: '纸杯炸鸡（三块）', description: '一只小纸杯，装三块酥脆炸鸡。', price: 420, minutes: 10, effects: { energy: 6, satiety: 13, foodEnergy: 225, morale: 3 } },
  { id: 'market-yaki-onigiri', kind: '咸食', name: '酱油烤饭团', description: '一只刷了酱油的饭团，外缘烤得微脆。', price: 290, minutes: 9, effects: { energy: 5, satiety: 14, foodEnergy: 175, morale: 1 } },
  { id: 'market-edamame', kind: '咸食', name: '盐煮毛豆', description: '一小碟温毛豆，手剥着吃。', price: 240, minutes: 8, effects: { energy: 2, satiety: 7, foodEnergy: 75, stress: -2 } },
  { id: 'market-oden', kind: '咸食', name: '萝卜魔芋关东煮', description: '一块萝卜、一块魔芋，浇一勺热汤。', price: 360, minutes: 11, effects: { energy: 3, satiety: 11, foodEnergy: 85, stress: -4 } },
  { id: 'market-taiyaki', kind: '甜点', name: '红豆鲷鱼烧', description: '薄脆鱼形外壳里包着温热的红豆馅。', price: 300, minutes: 8, effects: { energy: 4, satiety: 7, foodEnergy: 165, morale: 5 } },
  { id: 'market-dango', kind: '甜点', name: '甜酱油团子', description: '三颗软糯小团子串在一起，淋上甜酱油。', price: 270, minutes: 8, effects: { energy: 3, satiety: 6, foodEnergy: 125, morale: 3, stress: -3 } },
  { id: 'market-fruit-candy', kind: '甜点', name: '草莓糖葫芦', description: '三颗草莓裹着一层薄糖，咬开能听见脆响。', price: 440, minutes: 8, effects: { energy: 2, satiety: 3, foodEnergy: 95, morale: 7 } },
  { id: 'market-castella', kind: '甜点', name: '迷你蜂蜜蛋糕', description: '小纸袋盛着几枚刚出炉的蜂蜜蛋糕。', price: 390, minutes: 9, effects: { energy: 4, satiety: 8, foodEnergy: 180, morale: 5 } },
  { id: 'market-shaved-ice', kind: '甜点', name: '柚子刨冰', description: '半杯细刨冰，只淋一小勺柚子糖浆。', price: 410, minutes: 10, effects: { energy: 1, satiety: 2, foodEnergy: 110, morale: 3, stress: -5 } },
  { id: 'market-barley-tea', kind: '饮品', name: '冰麦茶', description: '小杯无糖麦茶，有一股淡淡的烘焙香。', price: 190, minutes: 6, effects: { energy: 2, stress: -4 } },
  { id: 'market-ramune', kind: '饮品', name: '弹珠汽水', description: '摁开玻璃弹珠，瓶口冒出细细的气泡。', price: 280, minutes: 7, effects: { energy: 3, satiety: 1, foodEnergy: 80, morale: 4 } },
  { id: 'market-yuzu-soda', kind: '饮品', name: '柚子气泡水', description: '清爽的小杯柚子汽水，杯沿贴一片柚皮。', price: 350, minutes: 8, effects: { energy: 2, satiety: 1, foodEnergy: 65, morale: 3, stress: -3 } },
  { id: 'market-ginger-tea', kind: '饮品', name: '蜂蜜姜茶', description: '刚冲好的一小杯姜茶，蜂蜜压过了一点辛辣。', price: 370, minutes: 9, effects: { energy: 2, satiety: 1, foodEnergy: 75, stress: -6 } },
];
export const marketSnackKinds = new Map(marketSnacks.map(dish => [dish.id, dish.kind]));
