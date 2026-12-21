import { coastalTransfer } from '../runtime/shikine';
import { isBeijingLocation } from '../runtime/beijing';
import { isInternationalLocation } from '../runtime/california';
import { hotelForRoom } from '../runtime/hotels';
import { getNovelTravelQuote, novelDestinations, reduceState } from '../runtime/model';
import { activeProtagonist } from '../runtime/protagonist-world';
import { tokyoWalkEntrance, tokyoWalkRestriction } from '../runtime/tokyo-mobility';
import { mapDepartures, submitMapTrip } from './map-travel';
import { shortestLegs } from './route-connections';
import type { ShellActions, ShellModel, WorldState } from './types';

const places = new Map(novelDestinations.map(place => [place.id, place.name]));
const scheduled = (id: string) => coastalTransfer(id) || isInternationalLocation(id) || isBeijingLocation(id);
const here = (s: WorldState) => s.interior?.roomId ?? s.locationId;
const move = (locationId: string) => ({ type: 'novel_travel' as const, locationId });

/** Only real entrances and scheduled connections can add a stop. Never use preview pins. */
function stops(state: WorldState, destination: string) {
  const from = here(state);
  if (!places.has(destination) || from === destination || hotelForRoom(destination)) return;
  const restriction = tokyoWalkRestriction(from, destination);
  if (restriction?.canWalk) return;
  const exit = tokyoWalkEntrance(from) ?? hotelForRoom(from)?.locationId;
  const entrance = tokyoWalkEntrance(destination);
  const source = exit ?? from, target = entrance ?? destination;
  const path = [from];
  const append = (id: string) => { if (path.at(-1) !== id) path.push(id); };
  append(source);
  if (scheduled(source) || scheduled(target)) {
    // The published shuttle starts at the campus stop. A valid nearby walk
    // into Haneda is still preferred; we never create a citywide free walk.
    const first = scheduled(source) ? source
      : !coastalTransfer(target) && !exit && getNovelTravelQuote(state, 'haneda-airport').airportWalk ? 'haneda-airport' : 'bus-stop';
    const last = scheduled(target) ? target : 'bus-stop';
    const legs = shortestLegs(first, last, mapDepartures);
    if (!legs) return;
    append(first);
    for (const leg of legs) append(leg.to);
  }
  append(target);
  append(destination);
  if (path.length < 3 || new Set(path).size !== path.length) return;
  return path.slice(1);
}

export interface TransferPlan {
  ids: string[];
  via: string[];
  minutes: number;
  fare: number;
  energy: number;
  blocked: string;
}

/** Preflight every stop against a private candidate, including the actual arrival hour. */
export function mapTransfer(model: Pick<ShellModel,'state'>, destination: string): TransferPlan | undefined {
  const ids = stops(model.state, destination);
  if (!ids || !getNovelTravelQuote(model.state, destination).blockedReason) return;
  let cursor = model.state;
  const plan: TransferPlan = {
    ids, via: ids.slice(0, -1).map(id => places.get(id)!), minutes: 0, fare: 0, energy: 0, blocked: '',
  };
  for (const id of ids) {
    try {
      const quote = getNovelTravelQuote(cursor, id);
      if (quote.alreadyThere) return;
      if (quote.blockedReason) throw new Error(quote.blockedReason);
      plan.minutes += quote.minutes;
      plan.fare += quote.fare;
      plan.energy = Math.round((plan.energy + quote.energyCost) * 100) / 100;
      cursor = reduceState(cursor, move(id));
    } catch (error) {
      plan.blocked = places.get(id) + '：' + (error instanceof Error ? error.message : '无法前往。');
      break;
    }
  }
  return plan;
}

/** Each leg uses the normal pending interaction. A cancellation, detour or
 * conversation stops the chain; completed legs are never charged again. */
export async function submitMapTransfer(model: ShellModel, actions: ShellActions, destination: string) {
  if (model.busy || model.switchingProtagonist) return false;
  const plan = mapTransfer(model, destination);
  if (!plan || plan.blocked) return false;
  const owner = activeProtagonist(model.state);
  for (const id of plan.ids) {
    if (model.busy || model.switchingProtagonist || activeProtagonist(model.state) !== owner) return false;
    // Recheck after optional events: time, balance or available entrances may have changed.
    const quote = getNovelTravelQuote(model.state, id);
    if (quote.blockedReason || quote.alreadyThere) {
      model.notice = quote.blockedReason ?? '行程已变化，请重新选择目的地。';
      return false;
    }
    if (!await submitMapTrip(model, actions, id)) return false;
    if (id !== destination && (here(model.state) !== id || model.state.scene?.encounterId)) return false;
  }
  return true;
}
