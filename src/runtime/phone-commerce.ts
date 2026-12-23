import { SOYO_FOYER, SOYO_HOME } from './home-floor-plan';
import type { WorldState } from '../frontend/types';
import { isCaliforniaLocalLocation } from './california';
import { getServiceTakeawayItem, goodsCatalog, stationeryCatalog, storeCatalog, type StoreItem } from './convenience-store';
import { getLocationStatus, locationServiceCatalog } from './location-services';
import { onlineShopGoods } from './online-shop';

// Parcels addressed to the apartment can be collected immediately inside
// its front door. Takeout keeps the precise delivery location the buyer chose.
export function atOrderAddress(locationId: string, order: {kind: 'shop' | 'delivery'; address: string}) {
  return order.address === locationId ||
    (order.kind === 'shop' && order.address === SOYO_HOME && locationId === SOYO_FOYER);
}

/**
 * The phone's two stores. Shopping sells goods shipped to the owner's home the next
 * morning; delivery sells ready meals from open eateries, brought within half an hour.
 */
export const SHOP_AISLES = {
  clothing: '服饰', beauty: '美妆个护', digital: '数码', home: '家居', books: '书籍文具', gifts: '礼物',
  merch: '周边', pantry: '零食饮料', health: '药品', groceries: '食材', sports: '运动出行', instruments: '乐器',
} as const;
export type ShopAisle = keyof typeof SHOP_AISLES;

const onlineAisle = (id: string): ShopAisle => {
  const key = id.slice('online-'.length);
  if (key === 'bicycle') return 'sports';
  if (key === 'esp-ultratone' || key === 'starter-guitar') return 'instruments';
  if (['cardigan', 'white-shirt', 'wool-scarf', 'silk-scarf', 'tote-bag', 'knit-cap', 'sneakers', 'socks', 'earrings'].includes(key)) return 'clothing';
  if (['sheet-mask', 'bath-salt', 'steam-eye-mask', 'hand-cream', 'lipstick', 'perfume'].includes(key)) return 'beauty';
  if (['earphones', 'handheld', 'power-bank', 'instant-camera', 'keyboard'].includes(key)) return 'digital';
  if (['candle', 'yoga-mat', 'cushion', 'mug', 'plant', 'blanket', 'star-lamp'].includes(key)) return 'home';
  if (['novel', 'manga', 'photo-book', 'planner', 'fountain-pen'].includes(key)) return 'books';
  return 'gifts';
};

export interface ShopListing { readonly item: StoreItem; readonly aisle: ShopAisle }
// Built on first use: the catalog modules import each other, so nothing is read at load time.
let shopRows: readonly ShopListing[] | null = null;
export const shopListings = (): readonly ShopListing[] => shopRows ??= Object.freeze([
  ...onlineShopGoods.map(item => ({ item, aisle: onlineAisle(item.id) })),
  ...stationeryCatalog.map(item => ({ item, aisle: 'books' as const })),
  ...goodsCatalog.map(item => ({ item, aisle: 'merch' as const })),
  ...storeCatalog.flatMap((item): ShopListing[] => item.category === 'snack' || item.category === 'drink' ? [{ item, aisle: 'pantry' as const }]
    : item.category === 'medicine' ? [{ item, aisle: 'health' as const }]
      : item.category === 'ingredient' ? [{ item, aisle: 'groceries' as const }] : []),
]);

export interface DeliveryListing { readonly storeId: string; readonly item: StoreItem }
/** Tokyo eateries with a takeaway counter, plus the convenience store's ready meals and drinks. */
let deliveryRows: readonly DeliveryListing[] | null = null;
export const deliveryListings = (): readonly DeliveryListing[] => deliveryRows ??= Object.freeze([
  ...locationServiceCatalog.flatMap(service => {
    const item = getServiceTakeawayItem(service.id);
    return item ? service.locationIds.filter(id => !isCaliforniaLocalLocation(id)).map(storeId => ({ storeId, item })) : [];
  }),
  ...storeCatalog.filter(item => item.category === 'meal' || item.category === 'snack' || item.category === 'drink')
    .map(item => ({ storeId: 'convenience', item })),
]);

/** The item an order of this kind refers to, or null when that store does not sell it. */
export function phoneOrderItem(kind: 'shop' | 'delivery', itemId: string, storeId: string): StoreItem | null {
  return kind === 'shop'
    ? storeId === ONLINE_SHOP_ID ? shopListings().find(row => row.item.id === itemId)?.item ?? null : null
    : deliveryListings().find(row => row.storeId === storeId && row.item.id === itemId)?.item ?? null;
}
export const ONLINE_SHOP_ID = 'online-shop';

export function deliveryStoreStatus(storeId: string, clock: WorldState['clock']) {
  const status = getLocationStatus(storeId, clock);
  return { label: status?.label ?? storeId, hoursLabel: status?.hoursLabel ?? '', isOpen: status?.isOpen ?? true };
}

/** Shop parcels arrive at 10:00 the next game day. */
export const SHOP_ARRIVAL_HOUR = 10;
export const shopArrivalMinute = (now: number): number => (Math.floor(now / 1440) + 1) * 1440 + SHOP_ARRIVAL_HOUR * 60;
export const DELIVERY_MINUTES = 30;
