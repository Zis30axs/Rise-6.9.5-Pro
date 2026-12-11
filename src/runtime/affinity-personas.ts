import campusAffinity from '../worldbook/campus-affinity.json' with { type: 'json' };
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

const personaEntries: readonly PersonaEntry[] = [...book.entries, ...campusAffinity.entries];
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
  if (characterId === 'bang-mutsumi' && state.interior?.roomId === 'residential-mutsumi-bal'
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

/** Shared narrative settlement guidance, independent of individual persona entries. */
export const AFFINITY_CHANGE_INSTRUCTION = [
  '【关系变化】好感记录该联系人对当前主角的信任、亲近或反感。每轮生成正文后，主动判断参与本轮交流的已有联系人是否产生关系变化；有变化就提交 {"type":"relationship","npcId":"联系人ID","delta":2,"reason":"本轮具体互动及对方反应"}。有意义的日常交谈也可以增加或降低好感，不要求玩家明确提出加分。仅评价已发生的交流，不为历史事件重复计分。',
  '幅度参考（整数 -20 至 20，结合人物性格、当前关系与互动质量灵活判断）：普通寒暄、单纯同处或例行事务且感受未变为 0；愉快聊天、默契玩笑、真诚问候 +1～2；共同学习、排练、游玩或贴心的小举动 +1～3；被理解、得到切实帮助、认真道歉并修复矛盾 +3～6；重要的信任、支持或情感交流 +5～10；罕见的深刻转折可达 +11～20。轻微冒犯或失望 -1～3；明显失信、争执或伤害 -4～8；严重背叛、羞辱或信任破裂 -9～20。具体反应比行为名称、耗时或价格更重要。',
  '同一联系人本轮的普通关系变化以一项净值为宜。送礼通过 gift.affinityDelta 记录该礼物的正向收益，结合投其所好与对方感受判断（通常 0～5，特别有意义时更高）；同一份心意不再用 relationship 重复加分。没有变化则省略行动。关系变化不是任务奖励，正文保持自然。',
  '普通正向变化最多到达当前档上限，负向变化可跨档。到达上限后，下一轮起可通过独立的剧情晋级行动突破；无需为了增加数值而制造额外事件。'
].join('\n');

/** Per-transition narrative examples; actual breakthrough depends on the scene and character. */
const PROMOTION_GUIDANCE: Readonly<Record<string, string>> = {
  dislike: '敌意缓和，开始愿意在不敌对的情况下接触。',
  guarded: '明确的误解得到澄清，或一次可信的行动减轻敌意。',
  distant: '戒心减弱，能够平静相处或重新建立基本礼貌。',
  acquainted: '双方实际认识彼此，并形成可以再次交流的印象。',
  regular: '建立稳定的往来，对方愿意再次联系或接续共同话题。',
  familiar: '在反复接触中形成熟悉感，开始自然分享近况或互相帮忙。',
  in_sync: '共同兴趣、合作或理解令双方找到相处节奏。',
  casual_friend: '对方开始主动将主角纳入日常安排，愿意在事务之外相处。',
  friend: '出现明确的朋友式关心、主动帮助或持续的相互信任。',
  confidant: '一次坦诚的交流、认真倾听或共同经历，使对方愿意谈及真实顾虑。',
  close: '出现超出一般知心交流的深度信任，如关键时刻可靠地支持彼此、主动托付重要心事、共同化解关系中的困难。',
  bond: '多次重要经历形成难以替代的信赖，或实际承担重要责任、修复深刻矛盾。',
  lasting: '经过长期相处或重要考验，双方体现出稳定、可持续的信任与陪伴。'
};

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
    if (nextTier) offers.push(`${contact.name}（${contact.id}） ${affinityTier(contact.affinity).label} → ${nextTier.label}（${contact.affinity}→${nextTier.min}）：${PROMOTION_GUIDANCE[nextTier.id]}`);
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
    '以上是本轮开始时已达档位上限的晋级候选。继续自然承接关系发展，人物可以主动谈心、邀请、关心或解决矛盾，为关系创造合适的机会。若本轮实际发生符合下一档含义的具体进展，应提交 {"type":"promote_relationship","npcId":"上列联系人ID","reason":"本轮发生的具体事件及信任如何变化"}，进入下一档起点；晋级不要求告白、恋爱或固定仪式，家人、朋友、队友均可按各自关系突破。日常小互动尚不足以晋级时保持原档。候选不代表在场；只评价实际交流。每名联系人每轮最多晋级一次，本轮才达到上限的联系人从下一轮开始判断晋级；本轮发生实际降分时不晋级。',
  );
  return sections.join('\n\n');
}

export const CONFESSION_INSTRUCTION = '好感和交往分别记录。知心档及以上，本轮真实表明心意时提交 {"type":"confession","npcId":"联系人ID","outcome":"pending","quote":"该角色告白原话"}。玩家明确答复待回应的告白时 outcome 为 dating 或 declined，quote 使用玩家本轮完整输入；犹豫、推迟或未答复保持 pending。按人物实际关系与双方意愿发展。';
