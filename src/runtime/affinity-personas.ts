import book from '../worldbook/affinity-personas.json' with { type: 'json' };
import type { StoryGenerationOptions, WorldState } from '../frontend/types';
import { affinityTier, availablePromotion, contactRelationNote } from './affinity-tiers';
import { affinityLocationNotes } from './affinity-locations';
import { PROTAGONISTS } from './dual-protagonists';
import { getCampusInterior, INTERIOR_ENTRANCE_RANGE } from './campus-interiors';
import { residentById } from './npc-cast';
import { activeProtagonist, gameMinute, personState, protagonistNames } from './protagonist-world';
import { protagonistSceneId, type worldSceneContext } from './world-presence';

interface PersonaEntry {
  name: string;
  content: string;
  extensions: { affinityPersona: { characterId: string; tier: string; viewpoint?: string } };
}

const personaEntries: readonly PersonaEntry[] = book.entries;
const entriesByCharacter = new Map<string, PersonaEntry[]>();
for (const entry of personaEntries) {
  const content = entry.content.trim();
  if (!content || content === '【待补】') continue;
  const { characterId } = entry.extensions.affinityPersona;
  const entries = entriesByCharacter.get(characterId) ?? [];
  entries.push(entry);
  entriesByCharacter.set(characterId, entries);
}

function explicitlyNamed(input: string, name: string): boolean {
  const normalized = name.normalize('NFKC').trim().toLowerCase();
  if (normalized.length < 2) return false;
  if (/[^\x00-\x7f]/.test(normalized)) return input.includes(normalized);
  const literal = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^a-z0-9_-])${literal}(?:$|[^a-z0-9_-])`).test(input);
}

function outingActivity(state: WorldState, characterId: string) {
  if (characterId === 'bang-mutsumi' && state.interior?.roomId === 'residential-mutsumi'
    && state.interior.activityId === 'wakaba-tend-vines') return 'wakaba-gardening';
  if (characterId !== 'protagonist-sakiko' || !state.protagonists) return;
  const sakiko = personState(state, 'sakiko');
  const office = getCampusInterior('mlm-office')!;
  const inOffice = sakiko.interior?.roomId === office.id;
  const outside = !sakiko.interior && sakiko.locationId === office.parentLocationId && sakiko.scene
    && Math.hypot(sakiko.scene.x - office.entrance.x, sakiko.scene.z - office.entrance.z) <= INTERIOR_ENTRANCE_RANGE;
  if (!inOffice && !outside) return;
  // Only successful paid work writes these receipts into Sakiko's personal journal.
  const paid = office.interactions.filter(item => (item.balanceDelta ?? 0) > 0);
  const now = gameMinute(state);
  const recentWork = sakiko.journal.some(entry => {
    if (!paid.some(item => entry.text.startsWith(item.result))) return false;
    const stamp = /^entry-(\d+)-(\d+)-(\d+)-/.exec(entry.id);
    if (!stamp) return false;
    const elapsed = now - ((Number(stamp[1]) - 1) * 1440 + Number(stamp[2]) * 60 + Number(stamp[3]));
    return elapsed >= 0 && elapsed <= 60;
  });
  if (recentWork) return 'sakiko-office-work';
}

export function affinityPersonaPrompt(
  state: WorldState,
  scene: ReturnType<typeof worldSceneContext>,
  input: string,
  kind?: StoryGenerationOptions['kind'],
): string {
  if (kind && kind !== 'interaction_event') return '';

  const viewpoint = activeProtagonist(state);
  const now = gameMinute(state);
  const currentEvents = state.protagonists?.devices[viewpoint].calendar
    .filter(event => event.locationId === state.locationId && event.start <= now && now < event.start + event.duration)
    .map(event => event.title) ?? [];
  const presentContacts = new Set(scene?.nearbyPeople.filter(person => person.canTalk).map(person => person.contactId));
  const action = input.normalize('NFKC').toLowerCase();
  const selected = new Map<string, string>();
  const locationNotes = new Map<string, string>();
  const offers: string[] = [];
  for (const contact of state.contacts) {
    const personId = contact.sourcePersonId ?? contact.id;
    const protagonist = PROTAGONISTS.find(id => personId === protagonistSceneId(id) || contact.id === `protagonist-${id}`);
    if (protagonist === viewpoint) continue;
    const characterId = protagonist ? protagonistSceneId(protagonist) : personId;
    const nextTier = availablePromotion(contact.affinity);
    if (nextTier) offers.push(`${contact.name}（${contact.id}） ${affinityTier(contact.affinity).label} → ${nextTier.label}`);
    const entries = entriesByCharacter.get(characterId);
    if (!entries) continue;

    const inScene = presentContacts.has(contact.id);
    if (!inScene) {
      const canonicalName = protagonist ? protagonistNames[protagonist] : '';
      const aliases = residentById(characterId)?.aliases ?? [];
      const names = [contact.name, ...aliases, canonicalName, canonicalName.slice(2), protagonist ?? ''];
      if (selected.has(characterId) || !names.some(name => explicitlyNamed(action, name))) continue;
    }

    const tier = affinityTier(contact.affinity).id;
    if (inScene && scene) {
      const notes = affinityLocationNotes(characterId, tier, scene.areaId, state.clock.hour, scene.weather.id, currentEvents, state.clock, outingActivity(state, characterId));
      if (notes.length) locationNotes.set(characterId, [contact.name + '（' + contact.id + '）', ...notes].join('\n'));
    }
    const matching = entries.filter(entry => entry.extensions.affinityPersona.tier === tier);
    const entry = matching.find(row => row.extensions.affinityPersona.viewpoint === viewpoint)
      ?? matching.find(row => row.extensions.affinityPersona.viewpoint === undefined);
    if (entry) {
      const note = contactRelationNote(contact);
      selected.set(characterId, `${entry.name}（${characterId}）\n${entry.content.trim()}${note ? `\n已存关系：${note}` : ''}`);
    }
  }
  const sections = [];
  if (selected.size) sections.push(
    '\n【本轮好感分阶段人设】',
    `以下条目描述面对${protagonistNames[viewpoint]}时的称呼、语气和相处倾向。人物情感与关系随性格、双方意愿及实际剧情发展，沿用已存关系与真实经历。正文自然呈现人物，不显示分数或机制。`,
    ...selected.values(),
  );
  if (locationNotes.size) sections.push(
    '\n【当前地点的互动】',
    '按本轮实际互动、人物性格及意愿参考以下地点反应，使用 relationship 记录好感变化，gift 记录主动赠礼，receive_scene_gift 记录实际收到的地点礼物。',
    ...locationNotes.values(),
  );
  if (offers.length) sections.push(
    '\n【当前主角可突破的关系】',
    ...offers,
    '以上联系人已在当前档上限。本轮若有符合人物性格、足以改变关系的具体进展，可在 world_actions 用 {"type":"promote_relationship","npcId":"上列联系人ID","reason":"具体进展"} 晋升一档；也可省略，留待以后。名单不表示在场，不必编造会面或告白。普通加分止于本档上限，扣分直接生效。',
  );
  return sections.join('\n\n');
}

export const CONFESSION_INSTRUCTION = '好感和交往分别记录。知心档及以上，本轮真实表明心意时提交 {"type":"confession","npcId":"联系人ID","outcome":"pending","quote":"该角色告白原话"}。玩家明确答复待回应的告白时 outcome 为 dating 或 declined，quote 使用玩家本轮完整输入；犹豫、推迟或未答复保持 pending。按人物实际关系与双方意愿发展。';
