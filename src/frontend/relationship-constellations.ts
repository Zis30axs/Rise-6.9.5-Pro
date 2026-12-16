import type { CyanotypeMotif } from './relationship-blueprint-art';
import { affinityColor, type RelationshipNetwork } from './relationship-network';

const PRIMARY: Record<string, { title: string; motif: CyanotypeMotif; places: readonly (readonly [string, number, number])[]; traces: readonly (readonly [number, number])[]; notes: readonly number[] }> = {
  mygo: {
    title: '纸飞机座', motif: 0,
    places: [['bang-tomori', 40, 21], ['soyo', 74, 32], ['bang-rana', 70, 67], ['bang-taki', 42, 78], ['bang-anon', 22, 49]],
    traces: [[4, 0], [0, 1], [1, 3], [3, 4], [1, 2], [2, 3]], notes: [293.66, 369.99, 440, 493.88, 587.33],
  },
  crychic: {
    title: '雨伞座', motif: 1,
    places: [['sakiko', 50, 21], ['bang-tomori', 77, 46], ['soyo', 64, 73], ['bang-taki', 35, 71], ['bang-mutsumi', 22, 44]],
    traces: [[4, 0], [0, 1], [1, 2], [2, 3], [3, 4]], notes: [293.66, 349.23, 440, 392, 329.63],
  },
  'ave-mujica': {
    title: '假面座', motif: 2,
    places: [['sakiko', 50, 22], ['bang-uika', 76, 36], ['bang-nyamu', 67, 71], ['bang-umiri', 34, 73], ['bang-mutsumi', 23, 38]],
    traces: [[4, 0], [0, 1], [1, 2], [2, 3], [3, 4]], notes: [277.18, 329.63, 415.3, 493.88, 440],
  },
  'poppin-party': {
    title: '星形吉他座', motif: 3,
    places: [['poppin-kasumi', 50, 18], ['poppin-tae', 80, 41], ['poppin-rimi', 69, 77], ['poppin-saya', 31, 77], ['poppin-arisa', 20, 41]],
    traces: [[0, 2], [2, 4], [4, 1], [1, 3], [3, 0]], notes: [392, 493.88, 293.66, 329.63, 440],
  },
  sumimi: {
    title: '双星座', motif: 3,
    places: [['bang-uika', 32, 59], ['sumimi-mana', 68, 41]], traces: [[0, 1]], notes: [349.23, 523.25],
  },
};
export const personalPlateId = 'acquaintances';
const otherSlots = [[50, 19], [77, 33], [77, 64], [50, 79], [23, 64], [23, 33], [50, 49]] as const;
const otherNotes = [293.66, 329.63, 392, 440, 493.88, 587.33, 659.25];
export type AtlasPlate = { id: string; name: string; title: string; motif: CyanotypeMotif; ids: string[]; roles: ReadonlyMap<string, string> };
export type AtlasStar = { id: string; x: number; y: number; note: number; lit: boolean };
const ownAuthoredPlate = (id: string) => Object.hasOwn(PRIMARY, id);
const orderedPrimary = ['mygo', 'crychic', 'ave-mujica', 'poppin-party', 'sumimi'];

export function atlasPlates(net: RelationshipNetwork): AtlasPlate[] {
  const found = net.atlas.formations.filter(f => ownAuthoredPlate(f.id) || [...f.members.keys()].some(id => net.atlas.known.has(id)));
  const ordered = [...orderedPrimary.flatMap(id => found.filter(row => row.id === id)), ...found.filter(row => !ownAuthoredPlate(row.id))];
  const formations = ordered.map<AtlasPlate>(f => {
    const layout = ownAuthoredPlate(f.id) ? PRIMARY[f.id] : undefined;
    const knownLayout = layout?.places.map(([id]) => id).filter(id => f.members.has(id)) ?? [];
    return {
      id: f.id, name: f.name, title: layout?.title ?? f.name, motif: layout?.motif ?? 3,
      ids: [...knownLayout, ...[...f.members.keys()].filter(id => !knownLayout.includes(id))], roles: f.members,
    };
  });
  formations.splice(Math.min(3, formations.length), 0, {
    id: personalPlateId, name: '我的星空', title: '相遇底片', motif: 3, ids: [...net.atlas.known.keys()], roles: new Map(),
  });
  return formations;
}

function platePages(plate: AtlasPlate): string[][] {
  const layout = ownAuthoredPlate(plate.id) ? PRIMARY[plate.id] : undefined;
  const anchors = layout?.places.map(([id]) => id).filter(id => plate.ids.includes(id)) ?? [];
  const rest = plate.ids.filter(id => !anchors.includes(id));
  // The signature plate leaves the center free for a first new member. Overflow gets fresh plates.
  const pages = anchors.length ? [[...anchors, ...rest.splice(0, 1)]] : [];
  for (let i = 0; i < rest.length; i += otherSlots.length) pages.push(rest.slice(i, i + otherSlots.length));
  return pages.length ? pages : [[]];
}
export function atlasPageFor(plate: AtlasPlate, personId: string) {
  return Math.max(0, platePages(plate).findIndex(ids => ids.includes(personId)));
}

export function atlasChart(net: RelationshipNetwork, plate: AtlasPlate, page: number) {
  const pages = platePages(plate);
  const pageIndex = Math.max(0, Math.min(page, pages.length - 1));
  const layout = ownAuthoredPlate(plate.id) ? PRIMARY[plate.id] : undefined;
  const stars = pages[pageIndex].map<AtlasStar>((id, index) => {
    const anchorIndex = layout?.places.findIndex(anchor => anchor[0] === id) ?? -1;
    const anchor = layout?.places[anchorIndex];
    const point = anchor ? [anchor[1], anchor[2]] as const : (layout && pageIndex === 0 && pages[0].some(key => layout.places.some(([member]) => member === key)) ? [50, 48] as const : otherSlots[index]);
    return { id, x: point[0], y: point[1], lit: net.atlas.known.has(id), note: layout?.notes[anchorIndex] ?? otherNotes[index] };
  });
  const byId = new Map(stars.map(s => [s.id, s]));
  const links = [];
  for (let i = 0; i < stars.length; i++) {
    const source = stars[i];
    for (const target of stars.slice(i + 1)) {
      const id = [source.id, target.id].sort().join('|');
      const pair = net.pairs.get(id);
      if (!pair) continue;
      if (layout && pageIndex === 0) {
        const fixed = (star: AtlasStar) => layout.places.some(([id]) => id === star.id);
        if (fixed(source) && fixed(target) && !layout.traces.some(([a, b]) =>
          [layout.places[a][0], layout.places[b][0]].every(member => member === source.id || member === target.id))) continue;
        if (fixed(source) !== fixed(target)) {
          const newcomer = fixed(source) ? target : source;
          const older = fixed(source) ? source : target;
          const distance = (star: AtlasStar) => Math.hypot(star.x - newcomer.x, star.y - newcomer.y);
          const neighbors = stars.filter(star => fixed(star) && net.pairs.has([newcomer.id, star.id].sort().join('|')))
            .sort((a, b) => distance(a) - distance(b)).slice(0, 2);
          if (!neighbors.includes(older)) continue;
        }
      }
      const isViewerPair = source.id === net.viewer || target.id === net.viewer;
      const score = isViewerPair ? net.atlas.known.get(source.id === net.viewer ? target.id : source.id)?.affinity ?? null : null;
      links.push({ id, source, target, lit: source.lit && target.lit, color: score === null ? '#f8eabe' : affinityColor(score) });
    }
  }
  return { stars, byId, links, pages: pages.length, page: pageIndex };
}
