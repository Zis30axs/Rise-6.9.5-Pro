import { EDOGAWA, fittedStoreItem, musicShelf, soyoBassItem } from './edogawa';
import type { PlayerState, WorldState } from '../frontend/types';
import { bookCatalog } from './book-reading';
import { cookingDishItems, cookingIngredientItems } from './cooking-catalog';
import { adjustEnergy, energyDifference } from './energy';
import { getLocationStatus, locationServiceCatalog } from './location-services';
import { cafeInventoryItems } from './margo-cafe-menu';
import { MANGO_JUICE_ITEM_ID, margoCounterMenu } from './margo-counter-menu';
import { pro200GameItem } from './california';
import { mysteryVisitorItems, secondMysteryVisitorItems } from './mystery-visitor';
import { BICYCLE_ITEM_ID, GUITAR_ITEM_IDS, onlineShopGoods } from './online-shop';

import { storyInventoryItem } from './story-items';

export interface StoreItem {
  readonly description?: string;
  readonly id: string;
  readonly name: string;
  readonly brand: string;
  readonly tier: 'basic' | 'standard' | 'premium';
  readonly category: 'meal' | 'snack' | 'drink' | 'cigarette' | 'medicine' | 'ingredient' | 'stationery' | 'book' | 'collectible' | 'tool' | 'supply';
  readonly equipmentKind?: 'permanent' | 'special';
  readonly price: number;
  readonly packSize: number;
  readonly purchaseUnit: string;
  readonly useUnit: string;
  readonly kcal: number;
  readonly useMinutes: number;
  readonly effects: Readonly<{ energy: number; satiety: number; stress: number; health: number; morale?: number }>;
}

export { MANGO_JUICE_ITEM_ID } from './margo-counter-menu';

/** Fictional products and game effects, per single use. Prices are per package. */
export const storeCatalog: readonly StoreItem[] = Object.freeze([
  { id: 'meal-basic', name: '家常饭团', brand: '晨巷', tier: 'basic', category: 'meal', price: 160, packSize: 1, purchaseUnit: '份', useUnit: '份', kcal: 350, useMinutes: 10, effects: { energy: 18, satiety: 25, stress: -3, health: 0 } },
  { id: 'meal-standard', name: '鸡肉便当', brand: '晴盒', tier: 'standard', category: 'meal', price: 360, packSize: 1, purchaseUnit: '份', useUnit: '份', kcal: 650, useMinutes: 15, effects: { energy: 30, satiety: 45, stress: -6, health: 2 } },
  { id: 'meal-premium', name: '鲜蔬双拼饭', brand: '禾序', tier: 'premium', category: 'meal', price: 640, packSize: 1, purchaseUnit: '份', useUnit: '份', kcal: 720, useMinutes: 20, effects: { energy: 38, satiety: 55, stress: -10, health: 4 } },
  { id: 'snack-basic', name: '脆盐饼干', brand: '小咔', description: '薄脆的小饼干，表面撒着盐粒。撕开一包就可以吃，口味偏咸。', tier: 'basic', category: 'snack', price: 80, packSize: 1, purchaseUnit: '包', useUnit: '包', kcal: 180, useMinutes: 3, effects: { energy: 8, satiety: 10, stress: -3, health: -1 } },
  { id: 'snack-standard', name: '可可夹心棒', brand: '可谷', description: '咬开酥脆的外层，里面是浓郁的可可夹心。一包刚好当午后点心。', tier: 'standard', category: 'snack', price: 180, packSize: 1, purchaseUnit: '包', useUnit: '包', kcal: 240, useMinutes: 4, effects: { energy: 14, satiety: 15, stress: -7, health: 0 } },
  { id: 'snack-premium', name: '混合坚果', brand: '林拾', description: '一包混合坚果，几种果仁的脆度各不相同，适合慢慢嚼。', tier: 'premium', category: 'snack', price: 320, packSize: 1, purchaseUnit: '包', useUnit: '包', kcal: 300, useMinutes: 5, effects: { energy: 20, satiety: 20, stress: -8, health: 2 } },
  { id: 'drink-basic', name: '柠檬汽水', brand: '泡晴', description: '拧开瓶盖就能闻到柠檬香，细密的气泡带一点酸甜。', tier: 'basic', category: 'drink', price: 150, packSize: 1, purchaseUnit: '瓶', useUnit: '瓶', kcal: 120, useMinutes: 2, effects: { energy: 8, satiety: 2, stress: -4, health: -1 } },
  { id: 'drink-standard', name: '原味酸奶', brand: '白牧', description: '原味酸奶，入口微酸，质地比牛奶浓稠。一瓶适合配早餐。', tier: 'standard', category: 'drink', price: 160, packSize: 1, purchaseUnit: '瓶', useUnit: '瓶', kcal: 180, useMinutes: 3, effects: { energy: 15, satiety: 8, stress: -5, health: 1 } },
  { id: 'drink-premium', name: '谷物鲜乳', brand: '禾沐', description: '鲜乳带着谷物的香气，比原味鲜奶更有口感。', tier: 'premium', category: 'drink', price: 280, packSize: 1, purchaseUnit: '瓶', useUnit: '瓶', kcal: 240, useMinutes: 4, effects: { energy: 22, satiety: 12, stress: -7, health: 2 } },
  { id: MANGO_JUICE_ITEM_ID, name: '芒果汁', brand: '果屿', description: '冰柜里的小瓶芒果汁，颜色橙黄，入口酸甜。可以买一瓶留着，也可以带去给朋友。', tier: 'standard', category: 'drink', price: 180, packSize: 1, purchaseUnit: '瓶', useUnit: '瓶', kcal: 125, useMinutes: 2, effects: { energy: 9, satiety: 4, stress: -4, health: 0 } },
  { id: 'cigarette-basic', name: '灰桥香烟', brand: '灰桥', tier: 'basic', category: 'cigarette', price: 500, packSize: 20, purchaseUnit: '盒', useUnit: '支', kcal: 0, useMinutes: 5, effects: { energy: 25, satiety: 0, stress: -20, health: -8 } },
  { id: 'cigarette-standard', name: '夜渡香烟', brand: '夜渡', tier: 'standard', category: 'cigarette', price: 600, packSize: 20, purchaseUnit: '盒', useUnit: '支', kcal: 0, useMinutes: 5, effects: { energy: 35, satiety: 0, stress: -30, health: -6 } },
  { id: 'cigarette-premium', name: '青屿香烟', brand: '青屿', tier: 'premium', category: 'cigarette', price: 700, packSize: 20, purchaseUnit: '盒', useUnit: '支', kcal: 0, useMinutes: 5, effects: { energy: 40, satiety: 0, stress: -35, health: -8 } },
  { id: 'medicine-cold', name: '感冒退热颗粒', brand: '仁和堂', description: '盒内有三袋独立包装的颗粒，撕开小袋即可冲调。', tier: 'standard', category: 'medicine', price: 480, packSize: 3, purchaseUnit: '盒', useUnit: '袋', kcal: 15, useMinutes: 3, effects: { energy: 12, health: 25, stress: -5, satiety: 0, morale: 5 } },
  { id: 'medicine-gastro', name: '温和健胃整肠片', brand: '健宁', description: '健宁的盒装整肠片，每盒四片，适合放在家里的常备药箱。', tier: 'standard', category: 'medicine', price: 420, packSize: 4, purchaseUnit: '盒', useUnit: '片', kcal: 20, useMinutes: 3, effects: { energy: 10, health: 20, satiety: 15, stress: -6, morale: 4 } },
  { id: 'medicine-soothe', name: '草本安神舒压水', brand: '清心堂', description: '清心堂出品的小瓶草本饮品，开瓶时有淡淡的草本香气。', tier: 'standard', category: 'medicine', price: 560, packSize: 1, purchaseUnit: '瓶', useUnit: '瓶', kcal: 25, useMinutes: 4, effects: { energy: 8, health: 10, stress: -35, satiety: 0, morale: 25 } },
  { id: 'medicine-vitality', name: '医用营养机能饮', brand: '力维他', description: '力维他的单瓶装营养饮，瓶身小巧，适合随身带上。', tier: 'standard', category: 'medicine', price: 320, packSize: 1, purchaseUnit: '瓶', useUnit: '瓶', kcal: 150, useMinutes: 2, effects: { energy: 28, health: 15, stress: -8, satiety: 8, morale: 6 } },
  ...cookingIngredientItems,
].map(item => Object.freeze({ ...item, effects: Object.freeze(item.effects) })) as StoreItem[]);

/** Reusable stationery items equipped from the backpack. */
export const R27ET1_ITEM_ID = 'stationery-r27et1';
export const stationeryCatalog: readonly StoreItem[] = Object.freeze([
  Object.freeze({ id: R27ET1_ITEM_ID, name: 'R-27ET1', brand: '街角文具店',
    description: '街角文具店的学习文具。放进常驻道具栏后，每次学习获得的学习点增加 25%，多支同时装备也只计算一次。',
    tier: 'standard' as const, category: 'stationery' as const, equipmentKind: 'permanent' as const,
    price: 500, packSize: 1, purchaseUnit: '支', useUnit: '支', kcal: 0, useMinutes: 0,
    effects: Object.freeze({ energy: 0, satiety: 0, stress: 0, health: 0 }) }),
]);

export function getStationeryAvailability(state: Pick<WorldState, 'locationId' | 'interior' | 'clock'>) {
  const atCounter = state.locationId === 'bookshop' && !state.interior;
  const minute = state.clock.hour * 60 + state.clock.minute;
  const open = minute >= 9 * 60 && minute < 22 * 60;
  return { available: atCounter && open, blockedReason: !atCounter
    ? '请先前往街角书店旁的文具店。'
    : !open ? '文具店已打烊，营业时间 09:00–22:00。' : null };
}

export const MAX_PURCHASE_QUANTITY = 20;
export const INVENTORY_ITEM_LIMIT = 999;
export const PACKAGING_FEE = 40;
export const initialPlayerNeeds = Object.freeze({ health: 90, stress: 25, satiety: 70, foodEnergy: 1200, morale: 70 });

export function getStoreItem(itemId: string, owner?: Pick<WorldState, 'storyItems'>): StoreItem | null {
  if (itemId.startsWith('fitted-')) return fittedStoreItem(itemId);
  if (itemId.startsWith('story-')) {
    const registered = owner?.storyItems?.find(row => row.itemId === itemId);
    return registered ? storyInventoryItem(registered) : null;
  }
  return getInventoryCatalog().find(item => item.id === itemId) ?? null;
}

const takeawayProducts: readonly {
  serviceId: string; name: string; category: 'drink' | 'meal' | 'snack'; unit: string; stockedItemId?: string;
}[] = [
  { serviceId: 'drink-coffee', name: '打包美式咖啡', category: 'drink', unit: '杯' },
  { serviceId: 'drink-latte', name: '打包拿铁', category: 'drink', unit: '杯' },
  { serviceId: 'drink-tea', name: '打包热茶', category: 'drink', unit: '杯' },
  { serviceId: 'eat-dessert', name: '打包甜点', category: 'snack', unit: '份' },
  { serviceId: 'eat-meal', name: '打包简餐', category: 'meal', unit: '份' },
  { serviceId: 'eat-noodles', name: '打包热汤面', category: 'meal', unit: '份' },
  { serviceId: 'diner-hamburg', name: '打包汉堡排便当', category: 'meal', unit: '份' },
  { serviceId: 'matcha-latte', name: '打包抹茶拿铁', category: 'drink', unit: '杯' },
  { serviceId: 'matcha-warabi', name: '打包抹茶蕨饼', category: 'snack', unit: '份' },
  { serviceId: 'bookcafe-coffee', name: '打包手冲咖啡', category: 'drink', unit: '杯' },
  { serviceId: 'bookcafe-sandwich', name: '打包三明治', category: 'meal', unit: '份' },
  ...margoCounterMenu.map(({ id, name, category, unit, stockedItemId }) => ({ serviceId: id, name, category, unit, stockedItemId })),
];

/** Derive packaged food from the service facts; buying it never consumes it. */
export function getServiceTakeawayItem(serviceId: string): StoreItem | null {
  const product = takeawayProducts.find(item => item.serviceId === serviceId);
  const service = product && locationServiceCatalog.find(item => item.id === serviceId);
  if (!product || !service) return null;
  if (product.stockedItemId) {
    // Keep the original backpack item (and gifts) while quoting this venue's price.
    const item = storeCatalog.find(item => item.id === product.stockedItemId);
    return item ? { ...item, price: service.price } : null;
  }
  return { id: `takeaway-${service.id}`, name: product.name, brand: '现制餐饮', tier: 'standard', category: product.category,
    price: service.price, packSize: 1, purchaseUnit: product.unit, useUnit: product.unit, kcal: service.effects.foodEnergy,
    useMinutes: service.minutes, effects: { energy: service.effects.energy, satiety: service.effects.satiety,
      stress: service.effects.stress, health: service.effects.health, morale: service.effects.morale } };
}

export const MUTSUMI_CUCUMBER_ITEM_ID = 'mutsumi-cucumber';

/** Special items obtained via NPC traits rather than retail shelves. */
export const npcTraitGiftItems: readonly StoreItem[] = Object.freeze([
  Object.freeze({
    id: MUTSUMI_CUCUMBER_ITEM_ID,
    name: '若叶睦种的小黄瓜',
    brand: '若叶家阳台',
    tier: 'standard' as const,
    category: 'snack' as const,
    price: 0,
    packSize: 1,
    purchaseUnit: '根',
    useUnit: '根',
    kcal: 45,
    useMinutes: 5,
    effects: Object.freeze({ energy: 8, satiety: 10, stress: -5, health: 4, morale: 5 }),
  }),
]);

/** Outing gifts have inventory identities even when the shop does not sell them. */
function sceneGift(id: string, name: string, brand: string, category: 'collectible' | 'drink' | 'snack',
  unit: string, kcal = 0, useMinutes = 0, satiety = 0, stress = 0): StoreItem {
  return { id, name, brand, category, tier: 'standard', price: 0, packSize: 1, purchaseUnit: unit, useUnit: unit,
    kcal, useMinutes, effects: { energy: 0, satiety, stress, health: 0 } };
}
export const sceneGiftItems = [
  sceneGift('tomori-pebble', '灯挑的扁石子', '高松灯', 'collectible', '枚'),
  sceneGift('tomori-leaf', '和灯一起捡的落叶', '高松灯', 'collectible', '片'),
  sceneGift('ring-saved-dessert', '立希留的甜点', 'RiNG', 'snack', '份', 180, 5, 10),
  sceneGift('ring-usual-drink', '立希递来的饮品', 'RiNG', 'drink', '杯', 50, 3, 3),
  sceneGift('rana-matcha-scoop', '乐奈分的抹茶冰淇淋', '要乐奈', 'snack', '口', 20, 1, 1),
  sceneGift('fengjin-herbal-tea', '风堇泡的安神花茶', '风堇', 'drink', '杯', 0, 3, 0, -3),
  sceneGift('hiro-poured-tea', '希罗斟的茶', '二阶堂希罗', 'drink', '杯', 0, 3),
] as const;

export function getInventoryCatalog(owner?: Pick<WorldState, 'storyItems'> & Partial<Pick<WorldState, 'inventory'>>): readonly StoreItem[] {
  return [soyoBassItem, ...storeCatalog, ...goodsCatalog, ...musicShelf.filter(item => !GUITAR_ITEM_IDS.includes(item.id)), ...(owner?.inventory ?? []).flatMap(row => fittedStoreItem(row.itemId) ?? []), ...onlineShopGoods, ...stationeryCatalog, ...bookCatalog,
    ...takeawayProducts.filter(product => !product.stockedItemId).map(product => getServiceTakeawayItem(product.serviceId)!),
    ...cafeInventoryItems(), ...cookingDishItems(), pro200GameItem, ...mysteryVisitorItems, ...secondMysteryVisitorItems, ...npcTraitGiftItems, ...sceneGiftItems, ...(owner?.storyItems ?? []).map(storyInventoryItem)];
}

/** Goods sold by the street shops; kept as collectibles that can be held or given away. */
function goods(id: string, name: string, brand: string, price: number, unit: string, description: string): StoreItem {
  return Object.freeze({ id, name, brand, tier: 'standard' as const, category: 'collectible' as const, price, packSize: 1,
    purchaseUnit: unit, useUnit: unit, kcal: 0, useMinutes: 0, description,
    effects: Object.freeze({ energy: 0, satiety: 0, stress: 0, health: 0 }) });
}
export const goodsCatalog: readonly StoreItem[] = Object.freeze([
  goods('goods-retro-cartridge', '旧款掌机游戏卡带', '秋叶原中古店', 2800, '盒', '带原装说明书的中古卡带，盒角有一点磨损。'),
  goods('goods-game-controller', '复刻版游戏手柄', '秋叶原电器街', 4200, '个', '复刻老主机配色的有线手柄，按键手感很扎实。'),
  goods('goods-capsule-toy', '扭蛋小摆件', '电器街扭蛋机', 300, '个', '随机掉出的小摆件，拆开前不知道是哪一款。'),
  goods('goods-acrylic-stand', '角色亚克力立牌', '乙女路周边店', 1500, '个', '能立在书桌上的透明立牌。'),
  goods('goods-doujinshi', '同人志', '乙女路同人书店', 800, '本', '薄薄一册，封面是手绘的。'),
  goods('goods-badge-blind', '徽章盲盒', '乙女路周边店', 550, '个', '拆开前不知道是哪个角色的徽章。'),
  goods('goods-handmade-clip', '手工发夹', '表参道小店', 1800, '个', '小店手作的发夹，每只的配色都略有不同。'),
  goods('goods-print-handkerchief', '印花手帕', '原宿杂货店', 1200, '条', '棉质手帕，印着小花图案。'),
  goods('goods-photo-sticker', '大头贴', '原宿拍贴机', 500, '张', '在拍贴机里拍下的一小张贴纸，可以和同行的人一起拍。'),
]);

export interface ShopFront {
  readonly locationId: string;
  readonly label: string;
  readonly tagline: string;
  /** Short entry wording used on place buttons. */
  readonly entry: string;
  readonly categories: readonly StoreItem['category'][];
  readonly items: readonly StoreItem[];
}
const groceryCategories = ['meal', 'snack', 'drink', 'ingredient'] as const;
export const shopFronts: readonly ShopFront[] = Object.freeze([
  { locationId: 'convenience', label: '便利店', tagline: '街角的一点补给', entry: '逛便利店',
    categories: ['meal', 'snack', 'drink', 'cigarette', 'medicine', 'ingredient'], items: storeCatalog },
  { locationId: 'bookshop', label: '街角书店', tagline: '新刊与随身读物', entry: '买书',
    categories: ['book'], items: bookCatalog },
  { locationId: 'jinbocho-books', label: '神保町旧书店街', tagline: '街边书摊也有好书', entry: '买书',
    categories: ['book'], items: bookCatalog },
  { locationId: 'residential-supermarket', label: '杂司谷二丁目超市', tagline: '住宅区里的日常采买', entry: '逛超市',
    categories: [...groceryCategories], items: storeCatalog.filter(item => (groceryCategories as readonly string[]).includes(item.category)) },
  { locationId: 'akihabara-games', label: '秋叶原电器街', tagline: '中古游戏与配件', entry: '逛游戏店',
    categories: ['collectible'], items: goodsCatalog.filter(item => item.brand.includes('秋叶原') || item.brand.includes('电器街')) },
  { locationId: 'otome-road', label: '池袋乙女路', tagline: '角色周边与同人作品', entry: '逛周边店',
    categories: ['collectible'], items: goodsCatalog.filter(item => item.brand.includes('乙女路')) },
  { locationId: 'harajuku-pop-up', label: '原宿·表参道', tagline: '街边小店与拍贴机', entry: '逛街边小店',
    categories: ['collectible'], items: goodsCatalog.filter(item => item.brand.includes('原宿') || item.brand.includes('表参道')) },
  { locationId: EDOGAWA, label: '江户川乐器店', tagline: '挑一件乐器送给想听的人', entry: '选购乐器', categories: ['tool'], items: musicShelf },
  { locationId: 'ochanomizu-music', label: '御茶水乐器街', tagline: '沿街琴行与吉他专卖', entry: '逛琴行',
    categories: ['tool'], items: onlineShopGoods.filter(item => GUITAR_ITEM_IDS.includes(item.id)) },
]);

/** The shop the character is standing in; rooms are counted only from inside. */
export function getShopFront(state: Pick<WorldState, 'locationId' | 'interior'>): ShopFront | null {
  const shop = shopFronts.find(entry => entry.locationId === state.locationId) ?? null;
  if (!shop) return null;
  if ((shop.locationId === EDOGAWA || shop.locationId === 'jinbocho-books') && state.interior?.roomId !== shop.locationId) return null;
  return state.interior ? (state.interior.roomId === shop.locationId ? shop : null) : shop;
}

export function getStoreAvailability(state: Pick<WorldState, 'locationId' | 'interior'> & Partial<Pick<WorldState, 'clock'>>) {
  const shop = getShopFront(state);
  if (!shop) return { available: false, shop: null, blockedReason: '请先到达商店再购买。' };
  const status = state.clock ? getLocationStatus(shop.locationId, state.clock) : null;
  if (status && !status.isOpen) return { available: false, shop, blockedReason: `${shop.label}已打烊，营业时间 ${status.hoursLabel}。` };
  return { available: true, shop, blockedReason: null };
}

/** Every item a shop shelf can sell, across all shops. */
export const retailCatalog: readonly StoreItem[] = Object.freeze([...storeCatalog, ...goodsCatalog, ...bookCatalog, ...musicShelf]);

export function getConvenienceShelfItem(itemId: string) {
  return retailCatalog.find(item => item.id === itemId);
}

function storeBlockedReason(state: WorldState, itemId: string): string | null {
  const availability = getStoreAvailability(state);
  if (!availability.shop) {
    const sellers = shopFronts.filter(shop => shop.items.some(item => item.id === itemId));
    if (sellers.length) return '请先前往' + sellers.map(shop => shop.label).join('或') + '购买。';
  }
  if (!availability.available) return availability.blockedReason;
  return availability.shop!.items.some(item => item.id === itemId) ? null : `${availability.shop!.label}不卖这件商品。`;
}

export function getPurchaseQuote(state: WorldState, itemId: string, quantity = 1) {
  const item = getConvenienceShelfItem(itemId) ?? stationeryCatalog.find(item => item.id === itemId) ?? null;
  const owned = state.inventory.find(entry => entry.itemId === itemId)?.quantity ?? 0;
  const validQuantity = Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_PURCHASE_QUANTITY;
  const totalPrice = item && validQuantity ? item.price * quantity : 0;
  const unitsAdded = item && validQuantity ? item.packSize * quantity : 0;
  let blockedReason = !item ? '不存在的商品。' : !validQuantity ? `购买数量必须是 1–${MAX_PURCHASE_QUANTITY} 的整数。` : (item?.category === 'stationery' ? getStationeryAvailability(state).blockedReason : storeBlockedReason(state, item!.id));
  if (!blockedReason && owned + unitsAdded > INVENTORY_ITEM_LIMIT) blockedReason = `每种商品最多保存 ${INVENTORY_ITEM_LIMIT} 个使用单位。`;
  if (!blockedReason && state.player.balance < totalPrice) blockedReason = '余额不足，无法购买这些商品。';
  return { item, quantity, totalPrice, unitsAdded, owned, blockedReason };
}

/** Absolute quarter-hour boundaries make hunger independent of action splitting. */
export function advancePlayerNutrition(player: PlayerState, clock: WorldState['clock'], minutes: number): PlayerState {
  const before = clock.day * 1440 + clock.hour * 60 + clock.minute;
  const hunger = Math.floor((before + minutes) / 15) - Math.floor(before / 15);
  return { ...player, foodEnergy: Math.max(0, player.foodEnergy - minutes * 2), satiety: Math.max(0, player.satiety - hunger) };
}

export function getUseItemQuote(state: WorldState, itemId: string) {
  const item = getStoreItem(itemId, state);
  const owned = state.inventory.find(entry => entry.itemId === itemId)?.quantity ?? 0;
  const minutes = item?.useMinutes ?? 0;
  let blockedReason = !item ? '不存在的商品。' : owned < 1 ? '背包里没有这件商品。'
    : item.id === BICYCLE_ITEM_ID ? '请在背包的常驻道具栏装备自行车。'
    : item.category === 'ingredient' ? '这份食材留到下厨时使用。'
    : item.category === 'book' ? '将书装备到常驻道具栏即可阅读。'
    : item.category === 'stationery' ? '这支文具需要装备在常驻道具栏才能生效。' : item.category === 'collectible' ? item.id === 'pro200-game-voucher' ? '收藏凭证不能直接使用，请前往湾区二手交易市场出售。' : '这件珍藏可以留作纪念。' : null;
  if (!blockedReason && item && state.player.health < -item.effects.health) blockedReason = '健康不足，请先恢复健康再使用这件商品。';
  const endDay = state.clock.day + Math.floor((state.clock.hour * 60 + state.clock.minute + minutes) / 1440);
  if (!blockedReason && endDay > 365000) blockedReason = '已到达最大天数，无法继续推进。';
  const playerAfter = blockedReason ? { ...state.player } : advancePlayerNutrition(state.player, state.clock, minutes);
  if (item && !blockedReason) {
    playerAfter.energy = adjustEnergy(playerAfter.energy, item.effects.energy);
    for (const key of ['health', 'stress', 'satiety'] as const) playerAfter[key] = Math.min(100, Math.max(0, playerAfter[key] + item.effects[key]));
    playerAfter.morale = Math.min(100, Math.max(0, playerAfter.morale + (item.effects.morale ?? 0)));
    playerAfter.foodEnergy = Math.min(3000, playerAfter.foodEnergy + item.kcal);
  }
  const changes = { energy: energyDifference(playerAfter.energy, state.player.energy), health: playerAfter.health - state.player.health,
    ...(item?.effects.morale !== undefined ? { morale: playerAfter.morale - state.player.morale } : {}),
    stress: playerAfter.stress - state.player.stress, satiety: playerAfter.satiety - state.player.satiety, foodEnergy: playerAfter.foodEnergy - state.player.foodEnergy };
  return { item, owned, minutes, playerAfter, changes, blockedReason };
}
