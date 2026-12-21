import { marketSnacks } from './market-snacks';
import { margoCounterMenu } from './margo-counter-menu';

export type Course = '主食' | '小食' | '甜点' | '饮品';
export interface Dish { name: string; course: Course }

/** Only menu identity lives here. Never infer a serving from nutrition (e.g. staff meals or clinic visits).
 * Prices, hours, time, takeaway support and benefits still come from the venue's actual quote. */
const menu = new Map<string, Dish>();
function list(course: Course, rows: Record<string, string>) {
  for (const [id, name] of Object.entries(rows)) menu.set(id, { name, course });
}
list('主食', {
  'uni-set-meal': '今日定食', 'eat-meal': '简餐', 'eat-noodles': '热汤面', 'eat-mall-meal': '商场快餐',
  'diner-hamburg': '汉堡排套餐', 'bookcafe-sandwich': '烤三明治',
  'beijing-qianmen-noodles': '老北京炸酱面', 'moscow-pelmeni': '俄式肉饺配酸奶油',
  'london-paddington-pasty': '康沃尔牛肉馅饼', 'london-paddington-beans': '茄汁焗豆吐司',
  'london-covent-stargazy-pie': '康沃尔仰望星空派', 'paris-notre-dame-baguette': '火腿黄油法棍',
  'fresno-burger-king-whopper': '汉堡王皇堡套餐', 'monterey-clam-chowder': '蛤蜊浓汤配酸面包',
});
list('小食', {
  'paris-notre-dame-escargots': '蒜香黄油焗蜗牛', 'paris-notre-dame-foie-gras': '鹅肝配烤布里欧修',
});
list('甜点', {
  'eat-dessert': '当日甜点', 'matcha-warabi': '抹茶蕨饼', 'matcha-parfait': '抹茶芭菲',
  'aquarium-soda': '海蓝气泡饮与甜点', 'london-covent-cream-tea': '红茶配司康',
  'takao-teahouse': '三福团子与高山煎茶', 'teahouse-snack': '现烤三福团子与煎茶',
});
list('饮品', {
  'drink-coffee': '美式咖啡', 'drink-latte': '拿铁', 'drink-tea': '热茶', 'matcha-latte': '抹茶拿铁',
  'diner-drink-bar': '饮料吧', 'bookcafe-coffee': '手冲咖啡', 'beijing-qianmen-douzhi': '豆汁儿配焦圈',
  'teahouse-tea': '山泉冷萃煎茶',
});
for (const { id, name, kind } of marketSnacks) menu.set(id, { name, course: kind === '咸食' ? '小食' : kind });
for (const { id, name, category } of margoCounterMenu) menu.set(id, { name, course: category === 'drink' ? '饮品' : '甜点' });

export const diningMenu: ReadonlyMap<string, Dish> = menu;
export const teaRoomDishes = (id: string) => id === 'teahouse-tea' || id === 'teahouse-snack';
export const opensDiningMenu = (id: string) => id === 'circle-cafe-menu' || id === 'margo-cafe-menu' || teaRoomDishes(id);

/** Stable game-only pictures, not camera files, remote URLs or encoded player data. */
export type DishPhoto = `dish:${string}`;
export function dishPhoto(id: string): DishPhoto | undefined {
  return menu.has(id) ? `dish:${id}` : undefined;
}
export const dishPhotoLabels = Object.fromEntries([...menu].map(([id, dish]) => [
  dishPhoto(id)!, `餐桌随拍 · ${dish.name}`,
])) as Record<DishPhoto, string>;

const threePieceDishes = new Set(['market-takoyaki','market-karaage','market-yakitori','market-dango','market-fruit-candy']);
export const pairedTea = new Set(['takao-teahouse','teahouse-snack','london-covent-cream-tea','matcha-warabi']);
export const braised = new Set(['eat-noodles','beijing-qianmen-noodles','moscow-pelmeni','monterey-clam-chowder','market-oden']);
export const mainCourse = new Set(['uni-set-meal','eat-meal','diner-hamburg']);
export function servingPortions(id:string): number {
  return threePieceDishes.has(id) ? 3 : mainCourse.has(id) || braised.has(id) || pairedTea.has(id) || id==='matcha-parfait' ? 5 : 4;
}
