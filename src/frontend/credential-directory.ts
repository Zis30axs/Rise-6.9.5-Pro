import { allResidentCast } from '../runtime/npc-cast';
import { RETIRED_CAMPUS_ID } from '../runtime/legacy-campus';
import { enabledProtagonists } from '../runtime/protagonist-world';
import type { ProtagonistId } from '../runtime/dual-protagonists';
import background from '../worldbook/background-characters.json';
import { relationPersonId } from './relationship-network';
import { buildContactIdentityCard, explicitResidentIdentityCard, getIdentityCardCatalog, playableIdentityCard, type ResidentIdentityCard } from './identity-card';
import type { WorldState } from './types';

/** Public names and saved band registrations, independent of who has met whom.
 * Does not simulate encounters, register friends, issue passes or switch the playable owner. */
export function credentialDirectory(state: WorldState, viewer: ProtagonistId) {
  const people = new Map<string, ResidentIdentityCard>();
  const aliases = new Map<string, string>();
  for (const owner of [viewer, ...enabledProtagonists(state).filter(id => id !== viewer)]) {
    const card = playableIdentityCard(state, owner);
    people.set(card.id, card);
  }
  function add(rawId: string, name: string) {
    const id = relationPersonId(rawId);
    if (!id || id === RETIRED_CAMPUS_ID || people.has(id) || id === 'protagonist-custom') return;
    people.set(id, buildContactIdentityCard({ id, name, sourcePersonId: id }, undefined, true));
  }
  for (const row of allResidentCast) add(row.id, row.name);
  for (const row of background.entries) if (row.extensions.personId) add(row.extensions.personId, row.name);
  for (const npc of state.npcWorld?.npcs ?? []) add(npc.npcId, npc.definition.name);
  for (const band of state.livehouse?.bands ?? []) {
    for (const member of [...band.members, ...(band.formerMembers ?? [])]) add(member.personId, member.name);
  }
  for (const contact of state.contacts) {
    const id = relationPersonId(contact.sourcePersonId ?? contact.id);
    add(id, contact.name);
    if (!people.has(contact.id)) aliases.set(contact.id, id);
  }
  const resolve = (key: string) => people.get(aliases.get(key) ?? relationPersonId(key))
    ?? [...people.values()].find(row => row.name === key);
  // The directory grants visibility, not issuance. Preserve cards already available in
  // the old view, plus explicit world records; don't show a generated dossier serial.
  const civilRecords = new Map(getIdentityCardCatalog(state, viewer).map(row => [relationPersonId(row.personId), row]));
  const civilCard = (row: ResidentIdentityCard): ResidentIdentityCard => civilRecords.get(relationPersonId(row.personId))
    ?? explicitResidentIdentityCard(row.personId)
    ?? { ...row, cardSerial: '—', issueDate: '—', expiryDate: '—' };
  return { people: [...people.values()], resolve, civilCard };
}
