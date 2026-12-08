import { characterForPerson } from './character-appearance';
import type { WorldState } from './types';
import { PROTAGONIST_PERSON_ID_LIST } from '../runtime/dual-protagonists';
import { housingForPerson } from '../runtime/majo-housing';
import { allResidentCast } from '../runtime/npc-cast';
import { residentialDoor } from '../runtime/residential-doors';
import { scenePersonLabel } from '../runtime/scene-context';
import { worldMapRadarPeople } from '../runtime/world-presence';

type Radar = ReturnType<typeof worldMapRadarPeople>;
type ResolveLocation = (id: string) => string | undefined;
type MapDirectoryEntry = {
  id: string;
  name: string;
  aliases: readonly string[];
  locationId?: string;
  place?: string;
};

type DirectoryState = Pick<WorldState, 'contacts' | 'protagonists'>;
const residentById = new Map(allResidentCast.map(row => [row.id, row]));
const isPlayable = (id: string) => PROTAGONIST_PERSON_ID_LIST.includes(id) || id.startsWith('protagonist-');

function residentContact(state: DirectoryState, id: string) {
  return state.contacts.find(row => row.sourcePersonId === id || row.id === id);
}

/** The directory may list a name even when the radar cannot share a position. */
export function mapPersonDirectory(state: DirectoryState, radar: Radar, resolveLocation: ResolveLocation) {
  const rows = new Map<string, MapDirectoryEntry>();
  for (const row of radar) {
    const { person } = row;
    const registered = residentById.get(person.id);
    for (const id of [row.locationId, row.placeId]) {
      const place = resolveLocation(id);
      if (!place) continue;
      rows.set(person.id, { id: person.id, name: scenePersonLabel(person),
        aliases: registered ? [registered.name, ...registered.aliases] : [], locationId: id, place });
      break;
    }
  }
  for (const resident of residentById.values()) {
    if (rows.has(resident.id) || (state.protagonists && isPlayable(resident.id))) continue;
    rows.set(resident.id, { id: resident.id, name: residentContact(state, resident.id)?.name ?? resident.name,
      aliases: [resident.name, ...resident.aliases] });
  }
  for (const contact of state.contacts) {
    const id = contact.sourcePersonId ?? contact.id;
    if (rows.has(id) || (state.protagonists && isPlayable(id))) continue;
    rows.set(id, { id, name: contact.name, aliases: [] });
  }
  return [...rows.values()];
}

export const mapPersonMatches = (row: MapDirectoryEntry, query: string) => {
  const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '');
  const term = normalize(query);
  return [row.name, ...row.aliases].some(name => normalize(name).includes(term));
};

/** A resident of this address is not necessarily present. Never use these rows in the scene or radar. */
export function busyHouseholdResidents(state: DirectoryState, locationId: string, seen: ReadonlySet<string>) {
  if (!residentialDoor(locationId)) return [];
  return [...residentById.values()].flatMap(resident => {
    if (seen.has(resident.id) || (state.protagonists && isPlayable(resident.id))) return [];
    if ((housingForPerson(resident.id)?.interiorId ?? resident.home) !== locationId) return [];
    const contact = residentContact(state, resident.id);
    return [{ id: resident.id, personId: resident.id, name: contact?.name ?? resident.name,
      portraitId: contact?.portraitId ?? characterForPerson(resident.id), protagonistId: undefined,
      kind: 'person' as const, far: false, busy: true, where: '繁忙中' }];
  });
}
