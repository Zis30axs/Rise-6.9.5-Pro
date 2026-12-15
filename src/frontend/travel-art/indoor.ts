import centers from '../../../integration/home-floor-plan/door-centers.json' with { type: 'json' };
import { homeFloorRoute, homeRoom, type HomeRoom, type HostedHomeVisit } from '../../runtime/home-floor-plan';
import { hotelForRoom } from '../../runtime/hotels';
import type { ProtagonistId } from '../../runtime/dual-protagonists';

type Point = { x: number; y: number };
type Room = HomeRoom['room'];
type Door = Point & { horizontal: boolean };
interface Footstep extends Point { at: number }
interface Sheet {
  level: string;
  points: Footstep[];
  start: number;
  end: number;
}
export interface IndoorWalk {
  corridor?: import('./campus').Corridor;
  edge?: 'entry' | 'exit';
  actor: ProtagonistId;
  rooms: string[];
  sheets: Sheet[];
  length: number;
  durationMs: number;
}
const drawn: Record<string, Record<string, number[][]>> = centers;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Use only a real shared wall. Separate rooms never acquire a straight-line shortcut. */
export function doorways(a: Room, b: Room, planId: string): Door[] {
  const [ax, ay, aw, ah] = a.rect, [bx, by, bw, bh] = b.rect;
  const horizontal = ay + ah === by || by + bh === ay;
  if (!horizontal && ax + aw !== bx && bx + bw !== ax) return [];
  const fixed = horizontal ? Math.max(ay, by) : Math.max(ax, bx);
  const start = horizontal ? Math.max(ax, bx) : Math.max(ay, by);
  const end = horizontal ? Math.min(ax + aw, bx + bw) : Math.min(ay + ah, by + bh);
  if (end <= start) return [];
  const openings = drawn[planId]?.[[a.key, b.key].sort().join('/')];
  if (openings) return openings.flatMap(([x, y]) => {
    const along = horizontal ? x : y;
    return (horizontal ? y : x) === fixed && start < along && along < end ? [{ x, y, horizontal }] : [];
  });
  // The mirrored hotel sheets keep the same vertical door offsets.
  if (hotelForRoom(a.id)) {
    const bath = [a, b].find(room => room.key === 'bath');
    return [{ x: fixed, y: bath ? bath.rect[1] + 94 : 108, horizontal }];
  }
  // Campus sheets are drawn from room rectangles, including the dorm extension.
  // Use this exact opening for both the artwork and the footsteps.
  if (drawn[planId] && !(planId === 'dorm-room' && [a, b].some(r => r.key === 'desk'))) return [];
  const along = start + (end - start) * .68;
  return [horizontal ? { x: along, y: fixed, horizontal } : { x: fixed, y: along, horizontal }];
}

function anchor({ rect: [x, y, w, h], finish }: Room): Point {
  return { x: x + w / 2, y: y + h * (h < 50 || finish === 'hall' ? .5 : .66) };
}

/** Approach both sides of a door perpendicularly. In a corridor this keeps the
 * connecting segment off the wall even when both doors are on the same side. */
function threshold({ rect: [x, y, w, h] }: Room, d: Door): Point {
  return d.horizontal
    ? { x: d.x, y: d.y + (d.y === y ? 1 : -1) * Math.min(17, h / 2) }
    : { x: d.x + (d.x === x ? 1 : -1) * Math.min(17, w / 2), y: d.y };
}

export function staircase(room: Room) {
  const [x, y, w, h] = room.rect;
  return room.finish === 'stair' ? { x: x + w / 2, y: y + h / 2 }
    : { x: x + w - 20, y: y + h - Math.min(22, h / 2) };
}

/** Geometry is transient. The same route, private-room and hotel rules used
 * by the reducer are applied to the original owner's pre-move snapshot. */
export function indoorWalk(from: string, to: string, actor: ProtagonistId, hotelId?: string, edge?: IndoorWalk['edge'], visit?: HostedHomeVisit): IndoorWalk | undefined {
  const rooms = homeFloorRoute(from, to, actor, hotelId, visit);
  if (!rooms || (!edge && rooms.length < 2)) return;
  let here = homeRoom(from)!;
  let length = 0;
  const sheets: Sheet[] = [];
  function begin(level: string, point: Point) {
    sheets.push({ level, points: [{ ...point, at: length }], start: length, end: length });
  }
  function step({ x, y }: Point) {
    const sheet = sheets.at(-1)!;
    const span = distance(sheet.points.at(-1)!, { x, y });
    if (span < .001) return;
    length += span;
    sheet.end = length;
    sheet.points.push({ x, y, at: length });
  }
  const boundary = (place: HomeRoom) => {
    const [x, y, w, h] = place.room.rect;
    const door = drawn[place.plan.id]?.['entry/street']?.[0];
    return door ? { x: door[0], y: door[1] } : { x: x + w / 2, y: y + h };
  };
  begin(here.floor.id, edge === 'entry' ? boundary(here) : anchor(here.room));
  for (const id of rooms.slice(1)) {
    const next = homeRoom(id);
    if (!next || next.plan !== here.plan) return;
    if (next.floor !== here.floor) {
      // A stair link is a cut, never a diagonal across unrelated floor coordinates.
      const lower = staircase(here.room), upper = staircase(next.room);
      const direction = here.plan.floors.indexOf(next.floor) > here.plan.floors.indexOf(here.floor) ? -1 : 1;
      step(lower);
      step({ x: lower.x, y: lower.y + direction * 10 });
      length += 52;
      begin(next.floor.id, { x: upper.x, y: upper.y - direction * 10 });
      step(upper);
    } else {
      const current = sheets.at(-1)!.points.at(-1)!;
      const cost = (d: Door) => distance(current, d) + distance(d, anchor(next.room));
      const d = doorways(here.room, next.room, here.plan.id).sort((a, b) => cost(a) - cost(b))[0];
      if (!d) return;
      step(threshold(here.room, d));
      step(d);
      step(threshold(next.room, d));
    }
    here = next;
  }
  step(edge === 'exit' ? boundary(here) : anchor(here.room));
  if (!Number.isFinite(length) || length <= 0) return;
  return { actor, rooms, sheets, length, ...(edge ? { edge } : {}), durationMs: Math.round(Math.min(3400, Math.max(850, 400 + length * 4.5))) };
}

export function indoorFrame(walk: IndoorWalk, fraction: number) {
  const at = walk.length * Math.min(1, Math.max(0, fraction));
  // Fade at the landing, changing sheets while the traveller is fully hidden.
  const sheet = walk.sheets.find((part, i) => at < (part.end + (walk.sheets[i + 1]?.start ?? Infinity)) / 2)!;
  const t = Math.min(sheet.end, Math.max(sheet.start, at));
  const opacity = Math.max(0, 1 - Math.abs(at - t) / 26);
  const points = sheet.points;
  const i = Math.max(1, points.findIndex(p => p.at >= t));
  const a = points[i - 1], b = points[i] ?? a;
  const f = (t - a.at) / (b.at - a.at || 1);
  const point = { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y) };
  // Keep facing the previous direction on vertical stretches.
  const dx = (index: number) => points[index].x - points[index - 1].x;
  let facing = 0;
  for (let j = Math.min(i, points.length - 1); j > 0 && !facing; --j) facing = Math.sign(dx(j));
  for (let j = i + 1; j < points.length && !facing; ++j) facing = Math.sign(dx(j));
  return { sheet, point, opacity, facing: facing || 1, arrived: at === walk.length,
    walked: t - sheet.start, distance: sheet.end - sheet.start };
}

export type IndoorFrame = ReturnType<typeof indoorFrame>;
