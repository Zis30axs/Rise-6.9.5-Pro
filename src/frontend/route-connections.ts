/** The map supplies geometry edges; the travel planner supplies only published services. */
export function shortestLegs<T extends { from: string; to: string; minutes: number }>(
  from: string, to: string, outgoing: (id: string) => readonly T[],
): T[] | undefined {
  const queue = new Map([[from, 0]]);
  const previous = new Map<string, T>();
  const visited = new Set<string>();
  while (queue.size) {
    let current = '', best = Infinity;
    for (const [id, minutes] of queue) {
      if (minutes < best) { current = id; best = minutes; }
    }
    if (current === to) break;
    queue.delete(current);
    visited.add(current);
    for (const edge of outgoing(current)) {
      const next = best + edge.minutes;
      if (visited.has(edge.to) || next >= (queue.get(edge.to) ?? Infinity)) continue;
      queue.set(edge.to, next);
      previous.set(edge.to, edge);
    }
  }
  const legs: T[] = [];
  for (let id = to; id !== from;) {
    const edge = previous.get(id);
    if (!edge) return;
    legs.unshift(edge);
    id = edge.from;
  }
  return legs;
}
