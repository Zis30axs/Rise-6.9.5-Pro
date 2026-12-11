import { campusIndividuals } from '../runtime/campus-originals';
import background from '../worldbook/background-characters.json';
import { allResidentCast, WATANARE_QUINTET_IDS } from '../runtime/npc-cast';
import { enabledProtagonists, personState } from '../runtime/protagonist-world';
import { isProtagonistId, protagonistForPerson, type ProtagonistId } from '../runtime/dual-protagonists';
import { affinityTier, contactRelationNote } from '../runtime/affinity-tiers';
import { STARTING_RELATION, startingAffinity, startingRelationNote } from '../runtime/initial-contacts';
import { getCampusInterior } from '../runtime/campus-interiors';
import { createInitialLivehouse } from '../runtime/livehouse';
import { housingForPerson } from '../runtime/majo-housing';
import { buildContactIdentityCard, playableIdentityCard, resolveLocationName, type ResidentIdentityCard } from './identity-card';
import { groupLabels, personalBonds, scoredBonds, type IdentityMeshGroup, type RelationGroup } from './relationship-facts';
import type { CharacterContact, WorldState } from './types';

export function relationPersonId(id: string): string {
  if (id === 'custom') return 'protagonist-custom';
  if (id === 'mutsumi') return 'bang-mutsumi';
  if (id === 'haruna' || id === '遥奈') return 'watanare-haruna';
  if (id.startsWith('protagonist-') && isProtagonistId(id.slice(12)) && id !== 'protagonist-custom') return id.slice(12);
  return protagonistForPerson(id) ?? id.replace(/^wata-(mai|ajisai)$/, 'watanare-$1');
}

type Detail = { affinity: number | null; label: string; note: string };
type Pair = {
  a: string; b: string; groups: Set<RelationGroup>; labels: Set<string>;
  preset: Map<string, Detail>; live: Map<string, Detail>; base?: Detail;
};
const crychic = ['soyo', 'sakiko', 'bang-mutsumi', 'bang-tomori', 'bang-taki'];

export function relationshipNetwork(state: WorldState, viewer: ProtagonistId) {
  const people = new Map<string, ResidentIdentityCard>();
  const pairs = new Map<string, Pair>();
  const members: Partial<Record<RelationGroup, Set<string>>> = { crychic: new Set(crychic) };
  const aliases = new Map<string, string>();
  const canonical = (id: string) => aliases.get(id) ?? relationPersonId(id);
  const owners = [viewer, ...enabledProtagonists(state).filter(id => id !== viewer)];
  for (const owner of owners) {
    const card = playableIdentityCard(state, owner);
    people.set(card.id, card);
  }

  function addResident(id: string, name: string, summary: string, tag?: string, place?: string) {
    id = canonical(id);
    if (people.has(id)) return;
    const card = buildContactIdentityCard({ id, name, summary, tag }, state.npcWorld);
    // Contact cards also serve the identity wallet. Directory entries have no implied phone bond.
    if (card.bonds.some(b => b.personId === 'protagonist')) {
      card.bonds = [];
      card.traits = [card.gradeOrTitle];
      card.categoryBadge = '人物档案';
      card.anchorZoneId = getCampusInterior(place)?.parentLocationId ?? place ?? '';
      card.anchorZoneLabel = card.anchorZoneId ? resolveLocationName(card.anchorZoneId) : '';
    }
    people.set(id, card);
  }

  for (const person of allResidentCast) {
    const home = housingForPerson(person.id);
    addResident(person.id, person.name, person.publicProfile, undefined, home?.parentLocationId ?? person.home);
  }
  for (const { name, extensions } of background.entries) {
    if (extensions.personId) addResident(extensions.personId, name, extensions.publicProfile);
  }
  for (const npc of state.npcWorld?.npcs ?? []) {
    addResident(npc.npcId, npc.definition.name, npc.definition.description, npc.definition.identity, npc.presence?.locationId);
  }
  const knownNames = new Map([...people].map(([id, card]) => [card.name, id]));
  function contactId(c: CharacterContact) {
    const id = relationPersonId(c.sourcePersonId || c.id);
    if (c.sourcePersonId || people.has(id)) return id;
    return knownNames.get(c.name) ?? id;
  }
  const contacts = new Map<ProtagonistId, readonly CharacterContact[]>();
  for (const owner of owners) {
    const rows = state.protagonists ? personState(state, owner).contacts : owner === viewer ? state.contacts : undefined;
    if (!rows) continue;
    contacts.set(owner, rows);
    for (const c of rows) {
      const id = contactId(c);
      if (id !== c.id && !people.has(c.id) && !aliases.has(c.id)) aliases.set(c.id, id);
      addResident(id, c.name, c.summary, c.tag);
      const card = people.get(id);
      if (owner === viewer && card && !isProtagonistId(id) && id !== 'protagonist-custom') {
        const bioParagraphs = c.summary && !card.bioParagraphs.includes(c.summary)
          ? [...card.bioParagraphs, c.summary] : card.bioParagraphs;
        people.set(id, { ...card, name: c.name, bioParagraphs });
      }
    }
  }

  function pair(source: string, target: string): Pair | undefined {
    const a = canonical(source), b = canonical(target);
    if (a === b || !people.has(a) || !people.has(b)) return;
    const key = [a, b].sort().join('|');
    let row = pairs.get(key);
    if (!row) {
      row = { a, b, groups: new Set(), labels: new Set(), preset: new Map(), live: new Map() };
      pairs.set(key, row);
    }
    return row;
  }

  function fact(a: string, b: string, label: string, group: RelationGroup) {
    const row = pair(a, b);
    if (row) { row.groups.add(group); row.labels.add(label); }
  }
  function shared(ids: readonly string[], label: string, group: RelationGroup) {
    ids.forEach((a, i) => ids.slice(i + 1).forEach(b => fact(a, b, label, group)));
  }
  for (const meeting of state.protagonists?.npcPhone?.meetings ?? []) {
    addResident(meeting.npcId, meeting.name, meeting.summary);
    fact(meeting.owner, meeting.npcId, '曾经会面', 'social');
  }
  for (const receipt of state.fengjinClinic?.counselingReceipts ?? []) {
    fact(receipt.owner, 'fengjin', '在诊所面谈过', 'social');
  }
  for (const [a, b, label, group] of personalBonds) fact(a, b, label, group);
  shared(crychic, 'CRYCHIC 旧团成员', 'crychic');
  shared(WATANARE_QUINTET_IDS, '芦谷五人组', 'campus');
  for (const id of WATANARE_QUINTET_IDS) fact(id, 'watanare-michiru', '芦谷高中师生', 'campus');
  shared(['watanare-himiko', 'watanare-suzuran', 'watanare-chizuru', 'watanare-miki'], '5déesse 成员', 'campus');
  for (const band of (state.livehouse ?? createInitialLivehouse()).bands) {
    for (const m of band.members) addResident(m.personId, m.name, band.name);
    if (band.established) {
      const key = band.established === 'mygo' ? 'mygo' : 'mujica';
      members[key] = new Set(band.members.map(m => canonical(m.personId)));
    }
    shared(band.members.map(m => m.personId), band.name + ' 队友',
      band.established === 'mygo' ? 'mygo' : band.established === 'ave-mujica' ? 'mujica' : 'social');
  }
  for (const circle of state.protagonists?.society?.circles ?? []) shared(circle.memberIds, circle.title, 'social');

  // Older cards use "crychic" for both bands and for some unrelated friendships.
  function cardGroup(a: string, b: string, group?: RelationGroup): RelationGroup {
    if (group !== 'crychic') return group ?? 'social';
    if (crychic.includes(a) && crychic.includes(b)) return 'crychic';
    return pairs.get([a,b].sort().join('|'))?.groups.has('mygo') ? 'mygo' : 'social';
  }
  for (const { a, b, label, group, affinity } of scoredBonds) {
    const r = pair(a,b);
    if (r) {
      r.groups.add(cardGroup(a,b,group));
      r.base = { affinity, label, note: '' };
    }
  }
  for (const card of people.values()) {
    for (const b of card.bonds) {
      const r = pair(card.id, b.personId);
      if (!r) continue;
      r.groups.add(cardGroup(card.id, canonical(b.personId), b.group));
      r.preset.set(card.id, { affinity: b.affinity, label: b.roleLabel, note: b.note });
    }
  }
  for (const owner of owners) {
    const records = contacts.get(owner);
    if (!records && owner !== 'custom') {
      // A single-viewpoint save has no private slots for the other protagonists yet.
      for (const id of Object.keys(STARTING_RELATION[owner])) {
        const r = pair(owner, id);
        if (!r) continue;
        const affinity = startingAffinity(owner, id);
        r.preset.set(owner, { affinity, label: affinityTier(affinity).label, note: startingRelationNote(owner, id) ?? '' });
      }
    }
    for (const c of records ?? []) {
      const r = pair(owner, contactId(c));
      if (r) r.live.set(canonical(owner), { affinity: c.affinity, label: c.tag, note: contactRelationNote(c) || c.summary });
    }
  }
  return { people, pairs, members, canonical, viewer: canonical(viewer) };
}
export type RelationshipNetwork = ReturnType<typeof relationshipNetwork>;

export function meshForPerson(net: RelationshipNetwork, id: string, group: IdentityMeshGroup = 'all', world = false) {
  const center = net.canonical(id);
  function details(r: Pair) {
    const preferred = [center, net.viewer, r.a, r.b];
    const get = (map: Map<string, Detail>) => preferred.map(k => map.get(k)).find(Boolean);
    const originalView = (center === r.a || center === r.b) && campusIndividuals.has(r.a) && campusIndividuals.has(r.b);
    const d = originalView ? r.preset.get(center) : get(r.live) ?? get(r.preset) ?? r.base;
    const labels = [...r.labels];
    if (d?.label && !labels.includes(d.label)) labels.push(d.label);
    const records = [...r.live].map(([owner, detail]) => ({ owner, affinity: detail.affinity }));
    return { records, affinity: d?.affinity ?? null, label: labels.join(' · ') || (originalView ? '态度未明' : '相识'), note: d?.note ?? '' };
  }
  const allEdges = Array.from(net.pairs, ([id, r]) => {
    const kind = r.a === center || r.b === center ? 'primary' as const : 'cross' as const;
    return { id, sourceId: r.a, targetId: r.b, kind, groups: r.groups, ...details(r) };
  });
  const direct = new Map(allEdges.filter(e => e.kind === 'primary')
    .map(e => [e.sourceId === center ? e.targetId : e.sourceId, e]));
  const membership = group === 'all' ? undefined : net.members[group];
  const matches = (e: typeof allEdges[number]) => group === 'all' || (membership
    ? [e.sourceId, e.targetId].every(id => id === center || membership.has(id))
    : e.groups.size ? e.groups.has(group) : group === 'social');
  const relevant = new Set([center]);
  for (const [id, edge] of direct) if (matches(edge)) relevant.add(id);
  if (world) {
    if (group === 'all' || membership) for (const id of membership ?? net.people.keys()) relevant.add(id);
    for (const e of allEdges) if (matches(e)) { relevant.add(e.sourceId); relevant.add(e.targetId); }
  }
  const edges = allEdges.filter(e => relevant.has(e.sourceId) && relevant.has(e.targetId) && matches(e));
  const nodes = [...relevant].map(id => {
    const card = net.people.get(id)!;
    const e = direct.get(id);
    const affinity = e?.affinity ?? null;
    const g = group === 'all' ? e?.groups.values().next().value ?? 'social' : group;
    return { id, name: card.name, isCenter: id === center, isCurrentProtagonist: id === net.viewer,
      roleLabel: e?.label ?? card.gradeOrTitle, note: e?.note ?? '', affinity,
      statusTag: affinity === null ? '' : affinityTier(affinity).label + ' · ' + affinity,
      group: g, groupLabel: groupLabels[g] };
  });
  return { nodes, edges, allEdges };
}

export function buildIdentityRelationshipMesh(card: ResidentIdentityCard, state: WorldState, viewer: ProtagonistId = 'soyo', group: IdentityMeshGroup = 'all') {
  return meshForPerson(relationshipNetwork(state, viewer), card.id, group);
}

// Interpolate over the entire saved range, including negative values and zero.
const stops: [number, number, number, number][] = [
  [-100, 230, 113, 118], [-25, 213, 147, 124], [0, 159, 172, 166],
  [40, 131, 182, 203], [65, 143, 201, 168], [85, 229, 198, 139], [100, 238, 164, 184],
];
export function affinityColor(value: number | null) {
  if (value === null) return '#85968d';
  const n = Math.min(100, Math.max(-100, value));
  const i = Math.max(1, stops.findIndex(row => row[0] >= n));
  const a = stops[i - 1], b = stops[i], t = (n - a[0]) / (b[0] - a[0]);
  return 'rgb(' + [1,2,3].map(k => Math.round(a[k] + t * (b[k] - a[k]))).join(',') + ')';
}
