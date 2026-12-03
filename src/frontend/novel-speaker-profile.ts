import type { CharacterContact, WorldState } from './types';
import type { MapAvatarIdentity } from './map-character-avatar';
import { resolveIdentityCardById } from './identity-card';
import type { ProtagonistId } from '../runtime/dual-protagonists';
import { musicPersonId, musicRolesLabel, type BandRecord } from '../runtime/livehouse';
import { isProtagonistPerson, npcBagContext, npcBagOwner } from '../runtime/npc-world';
import { protagonistSceneId, type WorldScenePerson } from '../runtime/world-presence';

/** Facts about a speaker shown on the novel reader's person card. Every field is optional: absent data is not shown. */
export interface NovelSpeakerProfile {
  /** Band and part, then the relationship tag, joined with " · ". */
  subtitle?: string;
  affinity?: number;
  /** Where the speaker is now and how they are, joined with " · ". */
  presence?: string;
  items?: readonly { itemId: string; name: string; quantity: number; unit: string }[];
  /** Phone contact to open a conversation with. */
  contactId?: string;
  /** Selectable person on the relationship page. */
  relationsId?: string;
}

export interface NovelSpeakerProfileInput {
  speaker: MapAvatarIdentity;
  /** Owner of `state.contacts`. */
  activeProtagonist: ProtagonistId;
  /** The protagonist whose story the read line belongs to; null when unknown. */
  viewpoint: ProtagonistId | null;
  /** Who is actually here and the place's name; only for the latest line of the active viewpoint. */
  present?: { people: readonly WorldScenePerson[]; place: string };
}

function unique<T>(rows: readonly T[]): T | undefined {
  return rows.length === 1 ? rows[0] : undefined;
}

function speakerIds(speaker: MapAvatarIdentity): Set<string> {
  const ids = new Set<string>();
  if (speaker.personId) ids.add(speaker.personId);
  const owner = speaker.protagonistId;
  if (owner) for (const id of [owner, protagonistSceneId(owner), `protagonist-${owner}`, musicPersonId(owner)]) ids.add(id);
  return ids;
}

function findPresent(people: readonly WorldScenePerson[], speaker: MapAvatarIdentity, ids: ReadonlySet<string>): WorldScenePerson | undefined {
  const name = speaker.name.trim();
  const byId = people.filter(person => ids.has(person.id) || (!!speaker.protagonistId && person.protagonistId === speaker.protagonistId));
  if (byId.length) return unique(byId);
  return unique(people.filter(person => person.name.trim() === name || person.candidateName?.trim() === name));
}

function findContact(contacts: readonly CharacterContact[], speaker: MapAvatarIdentity, ids: ReadonlySet<string>, person?: WorldScenePerson): CharacterContact | undefined {
  const byId = contacts.filter(contact => ids.has(contact.id) || (!!contact.sourcePersonId && ids.has(contact.sourcePersonId))
    || (!!person && (contact.id === person.contactId || contact.sourcePersonId === person.id || contact.id === person.id)));
  if (byId.length) return unique(byId);
  return unique(contacts.filter(contact => contact.name.trim() === speaker.name.trim()));
}

function bandLabels(bands: readonly BandRecord[], name: string, ids: ReadonlySet<string>): string[] {
  return bands.flatMap(band => {
    const member = band.members.find(row => ids.has(row.personId) || row.name === name);
    return member && member.roles.length ? [`${band.name} ${musicRolesLabel(member.roles)}`] : [];
  });
}

/** Contact tags often repeat the band ("MyGO!!!!! · 乐队"); the band line already says that. */
function relationTagParts(tag: string, bandNames: readonly string[]): string[] {
  return tag.split(/\s*·\s*/).filter(part => part && part !== '乐队' && !bandNames.includes(part));
}

/** Keep the relationship's name and drop the bracketed explanation, so the line stays short. */
function shortRelationNote(note: string | undefined): string {
  return note?.split(/[（(]/)[0]?.trim() ?? '';
}

function relationsTarget(state: WorldState, active: ProtagonistId, candidates: readonly (string | null | undefined)[]): string | undefined {
  for (const raw of candidates) {
    const target = raw?.trim();
    if (!target) continue;
    // The relationship page falls back to the viewer's own card when nobody matches; only accept a real match.
    const card = resolveIdentityCardById(target, state, active);
    if (card.id === target || card.personId === target || card.name === target) return target;
  }
  return undefined;
}

/** Collect what the person card shows. Relationship facts come from the active protagonist's contacts, so other viewpoints omit them. */
export function novelSpeakerProfile(state: WorldState, input: NovelSpeakerProfileInput): NovelSpeakerProfile {
  const { speaker, activeProtagonist, viewpoint, present } = input;
  const name = speaker.name.trim();
  const self = !!speaker.protagonistId && speaker.protagonistId === viewpoint;
  const ownView = viewpoint === activeProtagonist;
  const ids = speakerIds(speaker);
  const person = present ? findPresent(present.people, speaker, ids) : undefined;
  if (person) { ids.add(person.id); if (person.contactId) ids.add(person.contactId); }
  const contact = self ? undefined : findContact(state.contacts, speaker, ids, person);
  if (contact) { ids.add(contact.id); if (contact.sourcePersonId) ids.add(contact.sourcePersonId); }
  const related = ownView ? contact : undefined;

  const bands = (state.livehouse?.bands ?? []).filter(band => band.members.some(row => ids.has(row.personId) || row.name === name));
  const relation = related
    ? [...relationTagParts(related.tag, bands.map(band => band.name)), shortRelationNote(related.relationNote)]
    : !contact && !self && person && !person.protagonistId ? [person.identity] : [];
  const tags = [...bandLabels(bands, name, ids), ...relation]
    .map(text => text.trim()).filter((text, index, all) => text && all.indexOf(text) === index);

  const presence = self ? [] : [person && present ? present.place : '', related ? related.status : '']
    .map(text => text.trim()).filter(Boolean);

  const bagOwner = self || speaker.protagonistId ? null
    : contact ? npcBagOwner(contact)
    : person && !person.protagonistId && !isProtagonistPerson(person.id) ? person.id
    : speaker.personId && !isProtagonistPerson(speaker.personId) ? speaker.personId : null;
  const items = bagOwner ? npcBagContext(state, [bagOwner])[0]?.items ?? [] : [];

  const relationsId = relationsTarget(state, activeProtagonist, [contact?.id, speaker.protagonistId, person?.id, speaker.personId, name]);

  return {
    ...(tags.length ? { subtitle: tags.join(' · ') } : {}),
    ...(related ? { affinity: related.affinity } : {}),
    ...(presence.length ? { presence: presence.join(' · ') } : {}),
    ...(items.length ? { items } : {}),
    ...(related ? { contactId: related.id } : {}),
    ...(relationsId ? { relationsId } : {}),
  };
}
