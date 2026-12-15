import { getCampusInterior } from '../runtime/campus-interiors';
import { diningMenu, teaRoomDishes, type Course, type DishPhoto } from '../runtime/dining';
import { atMargoCafe, getCafeMenu, type CafeMenuEntry } from '../runtime/margo-cafe-menu';
import { getCounterServices, getLocationServiceQuote, getLocationStatus, getTakeawayQuote } from '../runtime/location-services';
import { activeProtagonist, gameMinute } from '../runtime/protagonist-world';
import { isInteriorInteractionAvailable } from '../runtime/world-presence';
import { buildActivityReceipt, moneyChip, playerStatDeltas, type ReceiptContent } from './activity-receipt';
import { completeLocationService, packageLocationService, serviceEffects } from './location-service-action';
import { runInteraction } from './interaction-action';
import type { ShellActions, ShellModel, WorldState } from './types';

export interface TableRow {
  id: string;
  name: string;
  course: Course | '杯装';
  description: string;
  minutes: number;
  price: number;
  blockedReason: string | null;
  effects: ReturnType<typeof serviceEffects>;
  takeaway?: ReturnType<typeof getTakeawayQuote>;
  cup?: CafeMenuEntry;
}
export type OrderMethod = 'dine' | 'pack' | 'cup';
/** Ephemeral, never persisted. A photo detour can change the phone revision, but not the seat or game minute. */
export interface TableOrder {
  seat: string;
  id: string;
  method: OrderMethod;
  price: number;
  minutes: number;
  item?: string;
  photo?: DishPhoto;
  /** Local plate only. The published phone photo still represents its on-arrival serving. */
  eaten?: number;
}
export function tableSeat(model: Pick<ShellModel,'state'|'memoryScope'>) {
  const {state} = model;
  return JSON.stringify([model.memoryScope,activeProtagonist(state),state.locationId,state.interior?.roomId,gameMinute(state)]);
}
export function hasDiningCounter(state: WorldState): boolean {
  return state.interior?.roomId === 'takao-teahouse' || atMargoCafe(state) || !!getCounterServices(state).length;
}
export function tableRows(state: WorldState): TableRow[] {
  const rows: TableRow[] = getCounterServices(state).map(service => {
    const quote = getLocationServiceQuote(state,service.id);
    const takeaway = getTakeawayQuote(state,service.id);
    const dish = diningMenu.get(service.id);
    return { id:service.id, name:dish?.name ?? service.label, course:dish?.course ?? '主食',
      description:service.description, minutes:quote.minutes, price:quote.price, effects:serviceEffects(quote),
      blockedReason:quote.blockedReason, takeaway:takeaway.item ? takeaway : undefined };
  });
  if (state.interior?.roomId === 'takao-teahouse') {
    const room = getCampusInterior(state.interior.roomId);
    const status = getLocationStatus(state.locationId,state.clock);
    for (const item of room?.interactions ?? []) {
      const dish = diningMenu.get(item.id);
      if (!dish || !teaRoomDishes(item.id) || !isInteriorInteractionAvailable(state,item.id)) continue;
      const price = -(item.balanceDelta ?? 0);
      const closed = status && (!status.isOpen || (status.minutesUntilClose !== null && status.minutesUntilClose < item.minutes));
      rows.push({id:item.id,...dish, description:item.description.split('（')[0]+'。', minutes:item.minutes,price, effects:[],
        blockedReason: closed ? '茶屋即将打烊。' : state.player.balance < price ? '余额不足。' : null });
    }
  }
  if (atMargoCafe(state)) {
    for (const cup of getCafeMenu(state)) rows.push({ id:cup.purchaseId, name:cup.name, course:'杯装',
      description:cup.description, minutes:0, price:cup.price, blockedReason:cup.soldOut?'今日特调已经卖完了。':cup.blockedReason, effects:[], cup });
  }
  return rows;
}
export function makeOrder(model: ShellModel, row: TableRow, method: OrderMethod): TableOrder | null {
  if (model.busy || model.switchingProtagonist || model.interaction || !!row.cup !== (method === 'cup')) return null;
  if (method === 'pack' ? !row.takeaway?.item || !!row.takeaway.blockedReason : !!row.blockedReason) return null;
  return {seat:tableSeat(model),id:row.id,method,
    price:method==='pack'?row.takeaway!.totalPrice:row.price,minutes:method==='dine'?row.minutes:0,
    item:method==='pack'?row.takeaway!.item!.id:row.cup?.itemId};
}
export function recheckOrder(model: ShellModel, order: TableOrder): TableRow | null {
  if (order.seat !== tableSeat(model)) return null;
  const row = tableRows(model.state).find(item=>item.id===order.id);
  if (!row) return null;
  const live = makeOrder(model,row,order.method);
  return live && order.item===live.item && order.price===live.price && order.minutes===live.minutes ? row : null;
}
export async function settleTableOrder(model: ShellModel, actions: ShellActions, order: TableOrder): Promise<ReceiptContent|null> {
  const row = recheckOrder(model,order);
  if (!row) return null;
  if (row.cup) {
    if (!await runInteraction(model,actions,{type:'buy_item',itemId:row.cup.purchaseId,quantity:1})) return null;
    return row.cup.kind === 'emma'
      ? '粉樱热可可已放入背包。玛格说：菜单上没有这杯。甜度我压过了，别告诉别人我偏心。'
      : row.cup.kind === 'daily' ? `今日特调「${row.name}」已放入背包。` : `${row.name}已放入背包。`;
  }
  if (order.method === 'pack') return packageLocationService(model,actions,row.id);
  if (!teaRoomDishes(row.id)) return completeLocationService(model,actions,row.id,true);
  const before = model.state;
  if (!await runInteraction(model,actions,{type:'interior_interact',interactionId:row.id},{presentation:'table-settlement'})) return null;
  return buildActivityReceipt({
    title:row.name+'已享用', minutes:gameMinute(model.state)-gameMinute(before),
    highlights:[moneyChip('余额',model.state.player.balance-before.player.balance)],
    stats:playerStatDeltas(before.player,model.state.player),
  });
}
