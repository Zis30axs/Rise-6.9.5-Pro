import { highSchoolBuildings } from './high-schools';
import { hotelPlans } from './hotel-floor-plans';
import { hotelForRoom } from './hotels';
import { universityBuildings, universityRoomIndex, roomIds } from './university-campus';
import catalog from '../../integration/home-floor-plan/catalog.json' with { type: 'json' };
import { protagonistPersonId, type ProtagonistId } from './dual-protagonists';

export const SOYO_HOME = 'soyo-house';
export const SOYO_FOYER = 'soyo-house-foyer';
export const SOYO_BEDROOM = 'soyo-house-bedroom';

/** Per-room live decisions for the current household. null = welcome, missing = no guest access.
 * Never persisted as ownership, transit rights or a bed entitlement. */
export type HostedHomeVisit = ReadonlyMap<string, string | null>;

type Plan = typeof catalog[number];
type Floor = Plan['floors'][number];
type Room = Floor['rooms'][number];
export interface HomeRoom { plan: Plan; floor: Floor; room: Room }
export const homeRooms = new Map<string, HomeRoom>();
const floorRooms = new Map<string, HomeRoom>();
const neighbors = new Map<string, Set<string>>();
function connect(a: string, b: string) {
  neighbors.get(a)!.add(b);
  neighbors.get(b)!.add(a);
}
const campusPlans: Plan[] = universityBuildings.map(building => {
  const ids = roomIds(building);
  const keys = ['entry', 'desk', 'studio', 'seminar'];
  const split = building.id === 'uni-gym' ? 224 : building.major ? 192 : 158;
  const longWing = ['faculty-biology','faculty-music','faculty-design','uni-library','uni-dining'].includes(building.id);
  return { id: building.id, name: building.name, address: building.address, extent: [320, 150],
    floors: [0, 1].map(level => ({
      id: level ? '2F' : '1F', title: building.rooms[level * 2][0],
      rooms: building.rooms.slice(level * 2, level * 2 + 2).map(([name, detail], side) => {
        const index = level * 2 + side;
        return { key: keys[index], id: ids[index], name, detail, art: '', fallbackArt: '', finish: 'wood',
          private: false, owner: '', rect: longWing && level === 1
            ? (side ? [0,88,320,62] : [0,0,320,88])
            : (side ? [split, 0, 320 - split, 150] : [0, 0, split, 150]) };
      }), doors: [[keys[level * 2], keys[level * 2 + 1]]],
    })), stairs: [['desk', 'seminar']] };
});
const highSchoolPlans: Plan[] = highSchoolBuildings.map(b => {
  const floors = [b.rooms.slice(0,2), b.rooms.slice(2)].filter(rooms => rooms.length);
  return { id:b.address, name:b.school.name+' · '+b.name, address:b.address, extent:[320,150],
    floors:floors.map((rooms,i) => {
      const hall = 'hall-'+(i+1);
      const key = (r:typeof rooms[number],j:number) => !i && !j ? 'entry' : r.key;
      const transverse = b.school.id==='haneoka' && i===1;
      return {id:i ? '2F' : '1F', title:i ? '教学与活动层' : '入口与活动层',
        rooms:[...rooms.map((r,j)=>({
          ...r,key:key(r,j),art:'',fallbackArt:'',finish:r.key==='field'||r.key==='garden'?'stone':'wood',private:false,owner:'',
          rect:transverse ? (rooms.length===1 ? [0,0,240,150] : [0,j*75,240,75])
            : rooms.length===1 ? [0,0,320,116] : j ? [b.split,0,320-b.split,116] : [0,0,b.split,116],
        })), { key:hall,id:b.address+'-'+hall,name:i?'楼梯厅':'走廊',detail:'走廊连接每间教室，楼梯底下留着一块活动公告板。',art:'',fallbackArt:'',finish:'stone',private:false,owner:'',
          rect:transverse ? [240,0,80,150] : [0,116,320,34] }],
        doors:rooms.map((r,j)=>[hall,key(r,j)]) };
    }),
    stairs:b.rooms.length<3 ? [] : [['hall-1','hall-2']] };
});
const dorm = catalog.find(p => p.address === 'dorm-room')!;
const dormExtension = campusPlans.find(p => p.address === dorm.address)!;
const upperRooms = dormExtension.floors.flatMap(f => f.rooms).slice(1).map((room,i) => ({
  ...room, rect: i === 0 ? [0,0,104,230] : [104,(i-1)*115,144,115],
}));
const extendedDorm = { ...dorm, floors: [...dorm.floors, { id:'2F', title:'公共生活层', rooms:upperRooms,
  doors:[['desk','studio'],['desk','seminar']] }], stairs:[['hall','desk']] };
const residentialIds = new Set(catalog.flatMap(p => p.floors.flatMap(f => f.rooms.map(r => r.id))));
for (const plan of [...catalog.filter(p => p.address && p !== dorm), extendedDorm, ...campusPlans.filter(p => p !== dormExtension), ...highSchoolPlans, ...hotelPlans]) {
  const byKey = new Map<string, string>();
  for (const floor of plan.floors) for (const room of floor.rooms) {
    if (!room.id || room.finish === 'void') continue;
    byKey.set(room.key, room.id);
    const place = { plan, floor, room };
    floorRooms.set(room.id,place);
    if (residentialIds.has(room.id)) homeRooms.set(room.id,place);
    neighbors.set(room.id, new Set());
  }
  for (const [from, to] of [...plan.floors.flatMap(floor => floor.doors), ...plan.stairs]) {
    const a = byKey.get(from), b = byKey.get(to);
    if (a && b) connect(a, b);
  }
}

export function homeRoom(id?: string | null) { return id ? floorRooms.get(id) : undefined; }
export function sameHome(from: string | null | undefined, to: string) {
  const home = homeRoom(from);
  return !!home && home.plan === homeRoom(to)?.plan;
}
export function isHiddenHomeRoom(id: string) {
  const here = homeRoom(id);
  return !!here && here.plan.address !== id && !universityRoomIndex.has(id);
}
export function homeFloorNeighbors(id: string): string[] {
  return Array.from(neighbors.get(id) ?? []);
}

export function canVisitHomeRoom(id: string, owner: ProtagonistId, authorizedHotelId?: string, visit?: HostedHomeVisit): boolean {
  const place = homeRoom(id);
  if (!place) return false;
  if (!place.room.private) return true;
  const hotel = hotelForRoom(id);
  if (hotel) return hotel.id === authorizedHotelId;
  const occupant = place.room.owner;
  return !!occupant && (occupant === protagonistPersonId(owner) || occupant === 'protagonist-' + owner || visit?.get(id) === null);
}

// The custom protagonist's studio has one shared living / sleeping space.
export function canUseHomeBed(id: string, owner: ProtagonistId): boolean {
  return id === 'majo-studio' ? owner === 'custom' : canVisitHomeRoom(id, owner);
}

/** A single selection can cross doors and stair landings. Closed rooms also block transit. */
export function homeFloorRoute(from: string, to: string, owner: ProtagonistId, authorizedHotelId?: string, visit?: HostedHomeVisit): string[] | null {
  if (!sameHome(from, to)) return null;
  const paths = [[from]];
  const seen = new Set([from]);
  for (const path of paths) {
    const last = path[path.length - 1];
    if (last === to) return path;
    for (const next of homeFloorNeighbors(last)) {
      if (seen.has(next) || !canVisitHomeRoom(next, owner, authorizedHotelId, next === to ? visit : undefined)) continue;
      seen.add(next);
      paths.push([...path, next]);
    }
  }
  return null;
}
