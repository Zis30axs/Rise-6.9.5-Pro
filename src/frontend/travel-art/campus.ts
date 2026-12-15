import { highSchoolAt, highSchoolWorkday, schoolCorridors, schoolRoomById } from '../../runtime/high-schools';
import { universityBuildings, universityRoomIndex } from '../../runtime/university-campus';
import { homeRoom, homeRooms } from '../../runtime/home-floor-plan';
import { dayPhase } from '../../runtime/day-phase';
import { hostedHomeVisit } from '../../runtime/world-presence';
import { resolveWeather } from '../../runtime/weather';
import type { WorldState } from '../types';
import type { IndoorWalk } from './indoor';
import { indoorWalk } from './indoor';
import type { ProtagonistId } from '../../runtime/dual-protagonists';

const plazas = new Map(universityBuildings.map(building => [building.parent, building]));
const gardens = new Map([
  ['gate', '校园南门'], ['promenade', '林荫步道'], ['sports', '运动场'], ['cafe', '校园咖啡露台'], ['campus', '星见丘大学'],
]);
const university = { school: 'university', name: '星见丘大学' };
type Kind = 'gate' | 'field' | 'garden' | 'quad' | 'building' | 'room' | 'hall';
export interface CampusPlace {
  school: string;
  name: string;
  title: string;
  kind: Kind;
  building?: string;
  address?: string;
  floor?: string;
}

// The same addresses back the map, attendance and room router. A high school
// gate is shared by several buildings; an identical parent isn't a shared hall.
export function campusPlace(id?: string): CampusPlace | undefined {
  if (!id) return;
  const school = highSchoolAt(id);
  const here = homeRoom(id);
  if (school) {
    const room = schoolRoomById.get(id), hall = schoolCorridors.get(id);
    const building = room?.building ?? hall?.building;
    const base = { school: school.id, name: school.name };
    if (!building || !here) return { ...base, kind: 'gate', title: id === 'tsukinomori-campus' ? '正门内侧' : '正门' };
    const kind = room?.key === 'field' || room?.key === 'garden' ? room.key : hall ? 'hall' : 'room';
    return { ...base, title: here.room.name, kind, address: building.address, building: building.name,
      floor: kind === 'room' || kind === 'hall' ? here.floor.id : undefined };
  }
  const plaza = plazas.get(id);
  if (plaza) return { ...university, kind: 'building', title: plaza.name + '门前', address: plaza.address, building: plaza.name };
  const building = universityRoomIndex.get(here?.plan.address ?? id)?.building;
  if (building && here) return { ...university, kind: 'room', title: here.room.name, floor: here.floor.id,
    address: building.address, building: building.name };
  const title = gardens.get(id);
  if (title) return { ...university, title, kind: id === 'gate' ? 'gate' : id === 'sports' ? 'field' : 'quad' };
}

// These are anonymous silhouettes, not additions to the social/encounter pool.
// Pick the uniforms once from the trip's actual campus and school hours.
function schoolDay(school: string, clock?: WorldState['clock']) {
  if (!clock || school === 'university' || !highSchoolWorkday(clock.day)) return;
  const m = clock.hour * 60 + clock.minute;
  if (m >= 450 && m < 1080) return clock.day;
}
export function campusPath(from: string, to: string, clock?: WorldState['clock']) {
  const a = campusPlace(from), b = campusPlace(to);
  if (a && b && a.school === b.school) return { from: a, to: b,
    minutes: clock ? clock.hour * 60 + clock.minute : 0, students: schoolDay(a.school, clock) };
}

export const openAir = (point?: CampusPlace) => point?.kind === 'field' || point?.kind === 'garden';

export interface Corridor {
  school: string;
  name: string;
  building: string;
  from: string;
  to: string;
  students?: number;
  phase: ReturnType<typeof dayPhase>;
  wet: boolean;
  snow: boolean;
  minutes: number;
}

export function inCorridor(walk: IndoorWalk, before: WorldState): IndoorWalk {
  const first = campusPlace(walk.rooms[0]), last = campusPlace(walk.rooms.at(-1));
  if (!first || !last?.building || !first.floor || !last.floor || first.address !== last.address) return walk;
  // Keep the artist-drawn private dorm rooms; its public upstairs wing still
  // uses the actual dorm floor plans, rather than the standard classroom split.
  if (homeRooms.has(walk.rooms[0]) && homeRooms.has(walk.rooms.at(-1)!)) return walk;
  const weather = resolveWeather(before).id;
  const { hour, minute } = before.clock;
  const corridor: Corridor = {
    school: last.school, name: last.name, building: last.building,
    from: walk.edge === 'entry' ? '入口' : first.title, to: walk.edge === 'exit' ? '门口' : last.title,
    phase: dayPhase(hour), wet: weather === 'rain' || weather === 'storm', snow: weather === 'snow',
    minutes: hour * 60 + minute, students: schoolDay(last.school, before.clock),
  };
  return { ...walk, corridor, durationMs: walk.sheets.length > 1 ? 6600 : walk.edge ? 2850 : 4700 };
}

// The entrance in a school with a dedicated ground-floor hall is on that
// hall, not on a classroom or a courtyard sharing the building footprint.
export function thresholdWalk(id: string | undefined, actor: ProtagonistId, state: WorldState,
  edge: 'entry' | 'exit'): IndoorWalk | undefined {
  if (!id) return;
  const place = homeRoom(id), school = campusPlace(id);
  if (!place || openAir(school) || (!school && !homeRooms.has(id))) return;
  const rooms = place.plan.floors.flatMap(floor => floor.rooms);
  const door = rooms.find(r => r.key === 'hall-1') ?? rooms.find(r => r.key === 'entry');
  if (!door) return;
  const visit = hostedHomeVisit(state);
  const walk = edge === 'entry' ? indoorWalk(door.id, id, actor, undefined, edge, visit)
    : indoorWalk(id, door.id, actor, undefined, edge, visit);
  return walk && inCorridor(walk, state);
}
