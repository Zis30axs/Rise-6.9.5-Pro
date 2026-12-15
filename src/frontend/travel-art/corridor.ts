import { indoorFrame, type IndoorWalk } from './indoor';

// Coordinates here describe the side elevation, not a second route planner.
// The floor inset follows the exact same rooms, doorway centers and landings.
export function corridorLayout(walk: IndoorWalk) {
  const a = walk.sheets[0], b = walk.sheets.at(-1)!;
  const stairs = a !== b;
  const leftward = stairs ? a.level === '2F' : walk.edge ? walk.edge === 'exit'
    : (a.points.at(-1)!.x - a.points[0].x || a.points.at(-1)!.y - a.points[0].y) < 0;
  const length = stairs ? 1056 : walk.edge ? 430 : 700;
  const flight = stairs ? 308 : 0, rise = stairs ? 176 : 0;
  return { length, stairs, flight, rise, leftward, left: (length - flight) / 2, right: (length + flight) / 2,
    leftLevel: leftward ? b.level : a.level, rightLevel: leftward ? a.level : b.level };
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function corridorFrame(walk: IndoorWalk, layout: ReturnType<typeof corridorLayout>, position: number) {
  const { length, leftward, stairs, flight, rise, left } = layout;
  const t = clamp((position - .036) / .885);
  const x = (leftward ? 1 - t : t) * length;
  const step = stairs ? clamp((x - left) / flight) * 11 : 0;
  const n = Math.floor(step), part = clamp((step - n - .25) * 2);
  const y = -16 * (n + part * part * (3 - 2 * part));
  const facing = leftward ? -1 : 1;
  const cameraY = -rise * step / 11;
  let fraction = t;
  if (stairs) {
    const distance = t * length;
    const [a, b] = walk.sheets;
    const at = distance < left ? a.end * distance / left : distance < left + flight
      ? a.end + (b.start - a.end) * (distance - left) / flight
      : b.start + (b.end - b.start) * (distance - left - flight) / left;
    fraction = at / walk.length;
  }
  // Feet, floor position and the camera all seek against one playback position.
  return { x, y, cameraY, facing, front: t === 0 || t === 1, step, phase: t * length * .00858,
    plan: indoorFrame(walk, t === 1 ? 1 : fraction) };
}
