import catalog from '../../integration/home-floor-plan/catalog.json' with { type: 'json' };
import { protagonistPersonId, type ProtagonistId } from './dual-protagonists';

export const SOYO_HOME = 'soyo-house';
export const SOYO_FOYER = 'soyo-house-foyer';
export const SOYO_BEDROOM = 'soyo-house-bedroom';

type Plan = typeof catalog[number];
type Floor = Plan['floors'][number];
type Room = Floor['rooms'][number];
export interface HomeRoom { plan: Plan; floor: Floor; room: Room }
export const homeRooms = new Map<string, HomeRoom>();
const neighbors = new Map<string, Set<string>>();
function connect(a: string, b: string) {
  neighbors.get(a)!.add(b);
  neighbors.get(b)!.add(a);
}
for (const plan of catalog.filter(plan => plan.address)) {
  const byKey = new Map<string, string>();
  for (const floor of plan.floors) for (const room of floor.rooms) {
    if (!room.id || room.finish === 'void') continue;
    byKey.set(room.key, room.id);
    homeRooms.set(room.id, { plan, floor, room });
    neighbors.set(room.id, new Set());
  }
  for (const [from, to] of [...plan.floors.flatMap(floor => floor.doors), ...plan.stairs]) {
    const a = byKey.get(from), b = byKey.get(to);
    if (a && b) connect(a, b);
  }
}

export function homeRoom(id?: string | null) { return id ? homeRooms.get(id) : undefined; }
export function sameHome(from: string | null | undefined, to: string) {
  const home = homeRoom(from);
  return !!home && home.plan === homeRoom(to)?.plan;
}
export function isHiddenHomeRoom(id: string) {
  const here = homeRoom(id);
  return !!here && here.plan.address !== id;
}
export function homeFloorNeighbors(id: string): string[] {
  return Array.from(neighbors.get(id) ?? []);
}

export function canVisitHomeRoom(id: string, owner: ProtagonistId): boolean {
  const place = homeRoom(id);
  if (!place) return false;
  if (!place.room.private) return true;
  if (place.room.owner) return place.room.owner === protagonistPersonId(owner) || place.room.owner === 'protagonist-' + owner;
  return (owner === 'soyo' && place.plan.id === 'nagasaki') || (owner === 'renako' && place.plan.id === 'amaori');
}

/** A single selection can cross doors and stair landings. Closed rooms also block transit. */
export function homeFloorRoute(from: string, to: string, owner: ProtagonistId): string[] | null {
  if (!sameHome(from, to)) return null;
  const paths = [[from]];
  const seen = new Set([from]);
  for (const path of paths) {
    const last = path[path.length - 1];
    if (last === to) return path;
    for (const next of homeFloorNeighbors(last)) {
      if (seen.has(next) || !canVisitHomeRoom(next, owner)) continue;
      seen.add(next);
      paths.push([...path, next]);
    }
  }
  return null;
}
