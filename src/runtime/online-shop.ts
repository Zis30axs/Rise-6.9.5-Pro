import type { StoreItem } from './convenience-store';

/** Goods only sold through the phone shop. Delivered to the owner's home the next morning. */
type Effects = StoreItem['effects'];
const none: Effects = Object.freeze({ energy: 0, satiety: 0, stress: 0, health: 0 });
const fx = (values: Partial<Effects>): Effects => Object.freeze({ ...none, ...values });

function item(id: string, name: string, brand: string, category: StoreItem['category'], price: number, purchaseUnit: string,
  description: string, use?: { packSize?: number; useUnit?: string; minutes?: number; kcal?: number; effects?: Partial<Effects> }): StoreItem {
  return Object.freeze({
    id: `online-${id}`, name, brand, tier: 'standard' as const, category, price, packSize: use?.packSize ?? 1,
    purchaseUnit, useUnit: use?.useUnit ?? purchaseUnit, kcal: use?.kcal ?? 0, useMinutes: use?.minutes ?? 0,
    description, effects: use?.effects ? fx(use.effects) : none,
  });
}

export const BICYCLE_ITEM_ID = 'online-bicycle';
export const ESP_ULTRATONE_ITEM_ID = 'online-esp-ultratone';
export const STARTER_GUITAR_ITEM_ID = 'online-starter-guitar';
/** Guitars sold by the phone shop and the Ochanomizu music street shops. */
export const GUITAR_ITEM_IDS: readonly string[] = [STARTER_GUITAR_ITEM_ID, ESP_ULTRATONE_ITEM_ID];

export const onlineShopGoods: readonly StoreItem[] = Object.freeze([
  // Clothing and accessories: kept or given away.
  item('cardigan', '针织开衫', '织岚', 'collectible', 4900, '件', '软糯的羊毛混纺开衫，配什么都不出错。'),
  item('white-shirt', '基础白衬衫', '织岚', 'collectible', 3900, '件', '挺括的棉质衬衫，上课和面试都能穿。'),
  item('wool-scarf', '羊毛围巾', '北巷', 'collectible', 3200, '条', '格纹羊毛围巾，冬天围上很暖和。'),
  item('silk-scarf', '印花丝巾', '北巷', 'collectible', 2800, '条', '小方巾，系在包上或脖子上都好看。'),
  item('tote-bag', '帆布托特包', '素帆', 'collectible', 2400, '个', '能装下课本和电脑的厚帆布包。'),
  item('knit-cap', '毛线帽', '北巷', 'collectible', 1800, '顶', '粗针织的毛线帽。'),
  item('sneakers', '白色运动鞋', '跃步', 'collectible', 6900, '双', '百搭的低帮运动鞋。'),
  item('socks', '袜子三双装', '素帆', 'collectible', 990, '组', '纯棉中筒袜，三种颜色。'),
  item('earrings', '珍珠耳钉', '月汐', 'collectible', 4800, '对', '小巧的淡水珍珠耳钉，装在丝绒盒里。'),
  // Beauty and personal care.
  item('sheet-mask', '保湿面膜', '水澄', 'supply', 1200, '盒', '一盒五片，敷完皮肤和心情都松下来。', { packSize: 5, useUnit: '片', minutes: 15, effects: { stress: -6, morale: 3 } }),
  item('bath-salt', '温泉入浴剂', '汤乡', 'supply', 880, '盒', '一盒六包，泡澡时倒一包。', { packSize: 6, useUnit: '包', minutes: 25, effects: { energy: 4, stress: -8, health: 2 } }),
  item('steam-eye-mask', '蒸汽眼罩', '眠舟', 'supply', 980, '盒', '一盒五片，睡前敷一片。', { packSize: 5, useUnit: '片', minutes: 15, effects: { energy: 3, stress: -5 } }),
  item('hand-cream', '护手霜', '水澄', 'collectible', 1100, '支', '淡淡的白茶香，适合随身带着或送人。'),
  item('lipstick', '丝绒口红', '绯语', 'collectible', 3500, '支', '雾面豆沙色，包装是烫金小方管。'),
  item('perfume', '淡香水', '绯语', 'collectible', 6800, '瓶', '小苍兰和白麝香的清淡香调。'),
  // Electronics.
  item('earphones', '无线耳机', '声屿', 'tool', 12800, '副', '降噪无线耳机，戴上就能听一会儿歌。', { useUnit: '次', minutes: 30, effects: { stress: -6, morale: 5 } }),
  item('handheld', '掌上游戏机', '游界', 'tool', 29800, '台', '能随身带着玩的游戏机。', { useUnit: '次', minutes: 60, effects: { energy: -3, stress: -8, morale: 8 } }),
  item('power-bank', '移动电源', '声屿', 'collectible', 3980, '个', '一万毫安的轻薄充电宝。'),
  item('instant-camera', '拍立得相机', '光盒', 'collectible', 9800, '台', '奶白色的即时成像相机。'),
  item('keyboard', '机械键盘', '游界', 'collectible', 8900, '把', '茶轴机械键盘，敲起来很有手感。'),
  // Mobility. This is equipment, not a consumable or a use-once inventory action.
  Object.freeze({
    ...item(BICYCLE_ITEM_ID.slice('online-'.length), '折叠自行车', '跃步', 'collectible', 14800, '辆',
      '轻便的折叠车。从背包的常驻道具栏装备后，可在东京地图骑行。'),
    equipmentKind: 'permanent' as const,
  }),
  // Home.
  item('candle', '香薰蜡烛', '暮栖', 'supply', 2200, '罐', '雪松香调，一罐能点好几晚。', { packSize: 4, useUnit: '次', minutes: 30, effects: { stress: -6, morale: 3 } }),
  item('yoga-mat', '瑜伽垫', '跃步', 'tool', 2900, '张', '加厚瑜伽垫，在家也能拉伸一会儿。', { useUnit: '次', minutes: 30, effects: { energy: -6, stress: -5, health: 3 } }),
  item('cushion', '抱枕', '暮栖', 'collectible', 2600, '个', '亚麻布面的方形抱枕。'),
  item('mug', '手绘马克杯', '窑丘', 'collectible', 1500, '个', '手绘小花的陶瓷马克杯。'),
  item('plant', '观叶小盆栽', '青庭', 'collectible', 1800, '盆', '放在窗台上的小绿植。'),
  item('blanket', '珊瑚绒毯', '暮栖', 'collectible', 3900, '条', '软乎乎的小毛毯，能盖在腿上。'),
  item('star-lamp', '星空投影灯', '光盒', 'collectible', 4200, '台', '关灯后能把星空投在天花板上。'),
  // Books and stationery.
  item('novel', '畅销小说', '晴读社', 'tool', 1600, '本', '最近排行榜上的长篇小说。', { useUnit: '次', minutes: 60, effects: { stress: -5, morale: 6 } }),
  item('manga', '漫画单行本', '晴读社', 'tool', 580, '本', '正在连载的漫画最新一卷。', { useUnit: '次', minutes: 30, effects: { stress: -4, morale: 5 } }),
  item('photo-book', '城市摄影集', '晴读社', 'collectible', 3800, '本', '拍东京街头四季的摄影集。'),
  item('planner', '皮面手账本', '纸鸢', 'collectible', 2200, '本', '附书签带的年度手账。'),
  item('fountain-pen', '钢笔', '纸鸢', 'collectible', 4500, '支', '细尖钢笔，装在礼盒里。'),
  // Gifts.
  item('bouquet', '小花束', '青庭', 'collectible', 3300, '束', '应季鲜花扎成的小花束。'),
  item('teddy-bear', '毛绒小熊', '绵绵', 'collectible', 2800, '只', '系着蝴蝶结的毛绒小熊。'),
  item('cookie-box', '曲奇礼盒', '麦穗', 'snack', 2400, '盒', '一盒十二块黄油曲奇。', { packSize: 12, useUnit: '块', minutes: 5, kcal: 90, effects: { energy: 4, satiety: 4, morale: 3 } }),
  item('chocolate-box', '手作巧克力礼盒', '可谷', 'snack', 3200, '盒', '一盒八颗手作巧克力。', { packSize: 8, useUnit: '颗', minutes: 3, kcal: 60, effects: { energy: 3, satiety: 2, stress: -2, morale: 4 } }),
  // Instruments. Also on the shelf in the Ochanomizu music street shops.
  item(STARTER_GUITAR_ITEM_ID.slice('online-'.length), '入门电吉他', '弦岬', 'tool', 69800, '把',
    '入门款实木电吉他，琴颈好握，接上音箱就能练一会儿。', { useUnit: '次', minutes: 60, effects: { energy: -5, stress: -6, morale: 6 } }),
  item(ESP_ULTRATONE_ITEM_ID.slice('online-'.length), 'ESP Ultratone', 'ESP', 'tool', 418000, '把',
    '日本 ESP 的 Ultratone 电吉他，琴身线条张扬，接上音箱就能练一会儿。', { useUnit: '次', minutes: 60, effects: { energy: -5, stress: -8, morale: 8 } }),
  item('tea-gift', '红茶礼盒', '茶寮翠泉', 'drink', 2800, '盒', '一盒十包大吉岭红茶。', { packSize: 10, useUnit: '包', minutes: 10, effects: { energy: 5, stress: -3, morale: 2 } }),
]);
