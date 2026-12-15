import { characterForPerson } from './character-appearance';
import type { WorldState } from './types';
import { PROTAGONIST_PERSON_ID_LIST } from '../runtime/dual-protagonists';
import { getCampusInterior } from '../runtime/campus-interiors';
import { schoolRoomById } from '../runtime/high-schools';
import { universityRoomIndex } from '../runtime/university-campus';
import { housingForPerson } from '../runtime/majo-housing';
import { allResidentCast } from '../runtime/npc-cast';
import { residentialDoor } from '../runtime/residential-doors';
import { scenePersonLabel } from '../runtime/scene-context';
import { publicResidentSchedule, worldMapRadarPeople } from '../runtime/world-presence';

type Radar = ReturnType<typeof worldMapRadarPeople>;
type ResolveLocation = (id: string) => string | undefined;
type MapDirectoryEntry = {
  id: string;
  name: string;
  aliases: readonly string[];
  locationId?: string;
  place?: string;
  activity?: string;
  status?: string;
};

type DirectoryState = Pick<WorldState, 'contacts' | 'protagonists'>;
const residentById = new Map(allResidentCast.map(row => [row.id, row]));
const isPlayable = (id: string) => PROTAGONIST_PERSON_ID_LIST.includes(id) || id.startsWith('protagonist-');

function residentContact(state: DirectoryState, id: string) {
  return state.contacts.find(row => row.sourcePersonId === id || row.id === id);
}

// A street pin can serve an entire school building. Keep the actual room in
// the label even when the user can only navigate to the building entrance.
export function campusRoomLabel(id: string) {
  if (schoolRoomById.has(id) || universityRoomIndex.has(id)) return getCampusInterior(id)?.label;
}

function mapDestination(roomId: string, parentId: string | undefined, resolve: ResolveLocation) {
  const direct = resolve(roomId);
  const place = direct ?? (parentId && resolve(parentId));
  if (!place) return { status: '不在当前地图' };
  return { locationId: direct ? roomId : parentId, place: campusRoomLabel(roomId) ?? place };
}

type MapListing = Pick<MapDirectoryEntry, 'locationId' | 'place' | 'activity' | 'status'>;
function residentListing(state: WorldState, id: string, row: Radar[number] | undefined, resolve: ResolveLocation): MapListing {
  if (row) {
    const listing = mapDestination(row.locationId, row.placeId, resolve);
    return { ...listing, activity: row.activity,
      ...(row.atDoor && listing.locationId === row.locationId && listing.place ? { place: listing.place + ' · 门口' } : {}) };
  }
  const known = residentContact(state, id);
  // Only a published campus or work slot can supply a lead for a stranger.
  // Never substitute a registered home for a missing position.
  const slot = !known && publicResidentSchedule(state, id);
  if (slot) return {
    ...mapDestination(slot.locationId, getCampusInterior(slot.locationId)?.parentLocationId, resolve),
    activity: '日程 · ' + slot.activity,
  };
  return { status: '暂无位置消息' };
}

/** Keep an explicitly selected timetable visible after the search closes.
 * Recheck the slot on clock changes, and retire it once there is a radar row. */
export function selectedPublicSchedule(state: WorldState, id: string, radar: Radar, resolve: ResolveLocation): MapDirectoryEntry | undefined {
  const resident = residentById.get(id);
  if (!resident || radar.some(row => row.person.id === id)) return;
  const listing = residentListing(state, id, undefined, resolve);
  if (!listing.locationId) return;
  return { id, name: resident.name, aliases: resident.aliases, ...listing };
}

/** The directory may list a name even when the radar cannot share a position. */
export function mapPersonDirectory(state: WorldState, radar: Radar, resolveLocation: ResolveLocation) {
  const rows = new Map<string, MapDirectoryEntry>();
  for (const row of radar) {
    const { person } = row;
    const registered = residentById.get(person.id);
    rows.set(person.id, { id: person.id, name: scenePersonLabel(person),
      aliases: registered ? [registered.name, ...registered.aliases] : [],
      ...residentListing(state, person.id, row, resolveLocation) });
  }
  for (const resident of residentById.values()) {
    if (rows.has(resident.id) || (state.protagonists && isPlayable(resident.id))) continue;
    rows.set(resident.id, { id: resident.id, name: residentContact(state, resident.id)?.name ?? resident.name,
      aliases: [resident.name, ...resident.aliases], ...residentListing(state, resident.id, undefined, resolveLocation) });
  }
  for (const contact of state.contacts) {
    const id = contact.sourcePersonId ?? contact.id;
    if (rows.has(id) || (state.protagonists && isPlayable(id))) continue;
    rows.set(id, { id, name: contact.name, aliases: [], status: '暂无位置消息' });
  }
  return [...rows.values()];
}

const normalizePersonQuery = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '');

function mapPersonMatchRank(row: MapDirectoryEntry, term: string) {
  const names = [row.name, ...row.aliases].map(normalizePersonQuery);
  if (names.includes(term)) return 0;
  if (names.some(name => name.startsWith(term))) return 1;
  return names.some(name => name.includes(term)) ? 2 : Infinity;
}

export const mapPersonMatches = (row: MapDirectoryEntry, query: string) =>
  Number.isFinite(mapPersonMatchRank(row, normalizePersonQuery(query)));

/** Start with a short local/known list; a name query searches the entire directory. */
export function mapPersonResults(state: DirectoryState, radar: Radar, rows: readonly MapDirectoryEntry[], query: string) {
  const term = normalizePersonQuery(query);
  if (term) {
    return rows.map(row => ({ row, rank: mapPersonMatchRank(row, term) }))
      .filter(({ rank }) => Number.isFinite(rank))
      .sort((a, b) => a.rank - b.rank)
      .map(({ row }) => row);
  }

  const byId = new Map(rows.map(row => [row.id, row]));
  const ids = new Set([
    ...radar.filter(row => row.atCurrentPlace && row.kind === 'person')
      .sort((a, b) => a.distance - b.distance)
      .map(row => row.person.id),
    ...rows.filter(row => row.locationId && residentContact(state, row.id)).map(row => row.id),
    ...state.contacts.flatMap(contact => [contact.sourcePersonId ?? contact.id, contact.id]),
  ]);
  return [...ids].flatMap(id => byId.has(id) ? [byId.get(id)!] : []).slice(0, 10);
}

/** A resident of this address is not necessarily present. Never use these rows in the scene or radar. */
export function householdElsewhere(state: WorldState, locationId: string, radar: Radar, resolve: ResolveLocation) {
  if (!residentialDoor(locationId)) return [];
  return [...residentById.values()].flatMap(resident => {
    if (state.protagonists && isPlayable(resident.id)) return [];
    if ((housingForPerson(resident.id)?.interiorId ?? resident.home) !== locationId) return [];
    const row = radar.find(item => item.person.id === resident.id);
    if (row?.locationId === locationId) return [];
    const contact = residentContact(state, resident.id);
    return [{ id: resident.id, name: contact?.name ?? resident.name,
      ...residentListing(state, resident.id, row, resolve),
      portraitId: contact?.portraitId ?? characterForPerson(resident.id) }];
  });
}
