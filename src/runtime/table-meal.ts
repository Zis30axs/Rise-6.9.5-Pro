import type { WorldState } from '../frontend/types';
import { diningMenu, servingPortions } from './dining';
import { PROTAGONISTS, type ProtagonistId } from './dual-protagonists';

export interface TableMeal {
  owner: ProtagonistId;
  id: string;
  locationId: string;
  roomId: string | null;
  started: number;
  eaten: number;
  price: number;
  minutes: number;
  photographed: boolean;
}
export function parseTableMeals(value: unknown): TableMeal[] {
  const bad = () => { throw Error('无法读取未结的餐单。'); };
  if (!Array.isArray(value) || value.length > 5) return bad();
  const owners = new Set<ProtagonistId>();
  const key = (v:unknown) => typeof v==='string' && /^[a-z0-9][a-z0-9-]{0,95}$/u.test(v);
  const int = (v:unknown,min:number,max:number) => typeof v==='number' && Number.isInteger(v) && v>=min && v<=max;
  return value.map(row => {
    if (!row || typeof row!=='object' || Array.isArray(row)) return bad();
    const {owner,id,locationId,roomId,started,eaten,price,minutes,photographed} = row;
    if (!(owner==='custom' || PROTAGONISTS.includes(owner)) || owners.has(owner) || !diningMenu.has(id) ||
        !key(locationId) || !(roomId===null || key(roomId)) || !int(started,0,365001*1440) ||
        !int(eaten,1,servingPortions(id)) || !int(minutes,1,1440) || !int(price,0,20000000) ||
        typeof photographed!=='boolean') return bad();
    owners.add(owner);
    return {owner,id,locationId,roomId,started,eaten,price,minutes,photographed};
  });
}
export function currentTableMeal(state: WorldState) {
  return state.tableMeals?.find(m => m.owner===(state.protagonists?.accounts.active ?? 'soyo'));
}
export function atMealTable(state: WorldState, meal: TableMeal) {
  return state.locationId===meal.locationId && (state.interior?.roomId ?? null)===meal.roomId;
}
/** Called on a detached candidate for the normal venue action. The bridge persists the
 * removal and its actual payment/benefits together, or neither on a failed write. */
export function retireFinishedMeal(state:WorldState, dish:string, started:number|undefined): WorldState {
  const meal = currentTableMeal(state);
  if (!meal || meal.id!==dish || meal.started!==started || !atMealTable(state,meal) || meal.eaten!==servingPortions(dish))
    throw Error('这份餐单尚未吃完，或已经结过账。');
  const {tableMeals, ...rest} = state;
  const retained=tableMeals!.filter(m=>m.owner!==meal.owner);
  return retained.length ? {...rest,tableMeals:retained} : rest;
}
