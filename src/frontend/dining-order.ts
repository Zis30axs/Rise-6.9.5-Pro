import { atMealTable, currentTableMeal, type TableMeal } from '../runtime/table-meal';
import { servingPortions } from '../runtime/dining';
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
/** Before the first bite this is only a draft. Started plates live in WorldState.tableMeals. */
export interface TableOrder {
  seat: string;
  id: string;
  method: OrderMethod;
  price: number;
  minutes: number;
  item?: string;
  photo?: DishPhoto;
  started?: number;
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
  if (currentTableMeal(model.state) || model.busy || model.switchingProtagonist || model.interaction || !!row.cup !== (method === 'cup')) return null;
  if (method === 'pack' ? !row.takeaway?.item || !!row.takeaway.blockedReason : !!row.blockedReason) return null;
  return {seat:tableSeat(model),id:row.id,method, ...(method==='dine'?{started:gameMinute(model.state)}:{}),
    price:method==='pack'?row.takeaway!.totalPrice:row.price,minutes:method==='dine'?row.minutes:0,
    item:method==='pack'?row.takeaway!.item!.id:row.cup?.itemId};
}
export function recheckOrder(model: ShellModel, order: TableOrder): TableRow | null {
  if (order.seat !== tableSeat(model)) return null;
  const row = tableRows(model.state).find(item=>item.id===order.id);
  if (!row) return null;
  const held=currentTableMeal(model.state);
  if (held) return order.method==='dine' && atMealTable(model.state,held) && held.id===order.id &&
    held.started===order.started && held.eaten===order.eaten && held.price===order.price && held.minutes===order.minutes &&
    row.price===held.price && row.minutes===held.minutes && !row.blockedReason ? row : null;
  if (order.eaten) return null;
  const live = makeOrder(model,row,order.method);
  return live && order.item===live.item && order.price===live.price && order.minutes===live.minutes ? row : null;
}
export function restoreTableOrder(model: ShellModel): TableOrder | undefined {
  const meal=currentTableMeal(model.state);
  if (!meal || !atMealTable(model.state,meal)) return;
  return {seat:tableSeat(model),id:meal.id,method:'dine',started:meal.started,eaten:meal.eaten,
    price:meal.price,minutes:meal.minutes,...(meal.photographed?{photo:`dish:${meal.id}` as DishPhoto}:{})};
}
export function afterTableBite(model:ShellModel, order:TableOrder): WorldState {
  if (order.method!=='dine' || order.started===undefined || !recheckOrder(model,order) ||
      (order.eaten ?? 0)>=servingPortions(order.id)) throw Error('这份餐单已变化，请重新打开餐桌。');
  const state=model.state, owner=activeProtagonist(state);
  const meal:TableMeal={owner,id:order.id,locationId:state.locationId,roomId:state.interior?.roomId ?? null,
    started:order.started,eaten:(order.eaten ?? 0)+1,price:order.price,minutes:order.minutes,photographed:!!order.photo};
  return {...state,tableMeals:[...(state.tableMeals ?? []).filter(m=>m.owner!==owner),meal]};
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
  if (!teaRoomDishes(row.id)) return completeLocationService(model,actions,row.id,order.started);
  const before = model.state;
  if (!await runInteraction(model,actions,{type:'interior_interact',interactionId:row.id},{presentation:'table-settlement',tableStarted:order.started})) return null;
  return buildActivityReceipt({
    title:row.name+'已享用', minutes:gameMinute(model.state)-gameMinute(before),
    highlights:[moneyChip('余额',model.state.player.balance-before.player.balance)],
    stats:playerStatDeltas(before.player,model.state.player),
  });
}
