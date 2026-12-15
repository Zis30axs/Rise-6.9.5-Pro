import { RETIRED_CAMPUS_ID } from './legacy-campus';
import { campusIndividuals } from './campus-originals';
import type { CharacterContact, ScenePresence, WorldState } from '../frontend/types';
import { characterForPerson, TSUKINOMORI_STUDENT_TYPE, TSUKINOMORI_STUDENT_LABEL, isAppearanceNpcType, type AppearanceNpcType } from '../frontend/character-appearance';
import { getStoreItem, INVENTORY_ITEM_LIMIT, type StoreItem } from './convenience-store';
import { isProtagonistPerson as isPlayableResident } from './dual-protagonists';
import { sceneLocationId } from './scene-context';
import { parseStoryItemCatalog, type RegisteredStoryItem } from './story-items';
import type { WorldScenePerson } from './world-presence';

/** A story-created person. The model writes the words; the program owns the ID, place and time. */
export interface StoryNpcDetails { name: string; identity: string; description: string; npcType?: AppearanceNpcType }
export interface StoryNpcPresence { locationId: string; x: number; z: number; until: number }
export interface StoryNpc { npcId: string; definition: StoryNpcDetails; presence: StoryNpcPresence | null }
export interface NpcBagEntry { itemId: string; quantity: number }
/** Shared by every viewpoint: people and their belongings exist once in the world. */
export interface CampusBondChange { from: string; to: string; label: string; affinity: number; reason: string }
export interface NpcWorldState {
  campusBonds?: CampusBondChange[];
  npcs: StoryNpc[];
  /** Keyed by the person's stable ID (contact.sourcePersonId, or the contact ID when it has none). */
  bags: Record<string, NpcBagEntry[]>;
  /** Definitions of original story items currently or previously held by NPCs. */
  items: RegisteredStoryItem[];
}

export const MAX_STORY_NPCS = 256;
export const MAX_NPC_BAGS = 400;
export const NPC_BAG_SLOTS = 48;
export const STORY_NPC_PRESENCE_MINUTES = 180;

const minuteOf = (state: Pick<WorldState, 'clock'>) => (state.clock.day - 1) * 1440 + state.clock.hour * 60 + state.clock.minute;
function fail(message: string): never { throw new Error(`人物与持有物存档：${message}`); }
function fields(raw: unknown, allowed: readonly string[], message: string): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).some(key => !allowed.includes(key))) throw new Error(message);
  return raw as Record<string, unknown>;
}
function label(value: unknown, max: number, message: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max || /[\u0000-\u001f]/u.test(value)) throw new Error(message);
  return value.trim();
}
function integer(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) return fail('数值超出范围');
  return value;
}
function coordinate(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 100000) return fail('人物坐标无效');
  return value;
}

export function storyNpcId(value: unknown): string {
  if (typeof value !== 'string' || value.length > 80 || !/^npc-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
    throw new Error('原创人物需要独立的 npc- 编号。');
  return value;
}
export function parseStoryNpcDetails(raw: unknown): StoryNpcDetails {
  const row = fields(raw, ['name', 'identity', 'description', 'npcType'], '原创人物的字段无效。');
  if (!['name', 'identity', 'description'].every(key => Object.hasOwn(row, key))) throw new Error('原创人物需要姓名、身份和简介。');
  const npcType = row.npcType;
  if (Object.hasOwn(row, 'npcType') && !isAppearanceNpcType(npcType)) throw new Error('原创人物的类型无效。');
  return {
    name: label(row.name, 40, '原创人物的姓名无效。'),
    identity: label(row.identity, 40, '原创人物的身份无效。'),
    description: label(row.description, 300, '原创人物的简介无效。'),
    ...(isAppearanceNpcType(npcType) ? { npcType } : {}),
  };
}

function bagEntries(raw: unknown, items: Pick<WorldState, 'storyItems'>, path: string): NpcBagEntry[] {
  if (!Array.isArray(raw) || raw.length > NPC_BAG_SLOTS) return fail(`${path} 背包无效`);
  const seen = new Set<string>();
  return raw.map(value => {
    const row = fields(value, ['itemId', 'quantity'], `${path} 背包条目无效`);
    if (typeof row.itemId !== 'string' || seen.has(row.itemId) || !getStoreItem(row.itemId, items)) return fail(`${path} 背包物品无效`);
    seen.add(row.itemId);
    return { itemId: row.itemId, quantity: integer(row.quantity, 1, INVENTORY_ITEM_LIMIT) };
  });
}

export function parseCampusBond(raw: unknown): CampusBondChange {
  const row = fields(raw, ['from','to','label','affinity','reason'], '人物关系字段无效');
  const from = label(row.from, 80, '人物编号无效'), to = label(row.to, 80, '人物编号无效');
  if (from === to || !campusIndividuals.has(from) || !campusIndividuals.has(to)) throw new Error('人物关系的双方无效');
  return { from, to, label: label(row.label, 40, '关系称谓无效'), affinity: integer(row.affinity, -100, 100), reason: label(row.reason, 200, '关系变化依据无效') };
}

export function parseNpcWorld(raw: unknown): NpcWorldState {
  const row = fields(raw, ['npcs', 'bags', 'items', 'campusBonds'], '人物与持有物存档：字段无效');
  const items = parseStoryItemCatalog(row.items);
  if (!Array.isArray(row.npcs) || row.npcs.length > MAX_STORY_NPCS) return fail('原创人物过多');
  const ids = new Set<string>();
  const npcs = row.npcs.map(value => {
    const npc = fields(value, ['npcId', 'definition', 'presence'], '原创人物记录无效');
    const npcId = storyNpcId(npc.npcId);
    if (ids.has(npcId)) return fail('原创人物编号重复');
    ids.add(npcId);
    let presence: StoryNpcPresence | null = null;
    if (npc.presence !== null) {
      const p = fields(npc.presence, ['locationId', 'x', 'z', 'until'], '原创人物位置无效');
      presence = { locationId: label(p.locationId, 100, '原创人物地点无效'), x: coordinate(p.x), z: coordinate(p.z), until: integer(p.until, 0, 365000 * 1440) };
    }
    return { npcId, definition: parseStoryNpcDetails(npc.definition), presence };
  });
  const bagRows = fields(row.bags, Object.keys(row.bags ?? {}), '人物背包无效');
  if (Object.keys(bagRows).length > MAX_NPC_BAGS) return fail('人物背包过多');
  const bags: Record<string, NpcBagEntry[]> = {};
  for (const [personId, entries] of Object.entries(bagRows)) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/.test(personId) || isProtagonistPerson(personId)) return fail('人物背包归属无效');
    const parsed = bagEntries(entries, { storyItems: items }, personId);
    if (parsed.length) bags[personId] = parsed;
  }
  if (row.campusBonds === undefined) return { npcs, bags, items };
  if (!Array.isArray(row.campusBonds)) return fail('人物关系记录无效');
  // Only legacy save records may mention a retired resident. New actions still use parseCampusBond.
  const campusBonds = row.campusBonds
    .filter(b => b?.from !== RETIRED_CAMPUS_ID && b?.to !== RETIRED_CAMPUS_ID)
    .map(parseCampusBond);
  if (new Set(campusBonds.map(b => b.from + '/' + b.to)).size !== campusBonds.length) return fail('重复的人物关系记录');
  return { npcs, bags, items, campusBonds };
}

export const emptyNpcWorld = (): NpcWorldState => ({ npcs: [], bags: {}, items: [] });

export function isProtagonistPerson(personId: string): boolean {
  return isPlayableResident(personId) || personId.startsWith('protagonist-');
}
/** The stable person behind a contact, or null for a playable protagonist (they keep their own inventory). */
export function npcBagOwner(contact: Pick<CharacterContact, 'id' | 'sourcePersonId'>): string | null {
  const personId = contact.sourcePersonId ?? contact.id;
  return isProtagonistPerson(personId) || isProtagonistPerson(contact.id) ? null : personId;
}
export function npcBag(state: Pick<WorldState, 'npcWorld'>, personId: string): readonly NpcBagEntry[] {
  return state.npcWorld?.bags[personId] ?? [];
}
/** Look up any item an NPC might hold, including story items whose definition came from another viewpoint. */
export function npcBagItem(state: Pick<WorldState, 'npcWorld' | 'storyItems'>, itemId: string): StoreItem | null {
  return getStoreItem(itemId, state) ?? getStoreItem(itemId, { storyItems: state.npcWorld?.items ?? [] });
}

export function addToNpcBag(state: WorldState, personId: string, itemId: string, quantity: number): void {
  if (isProtagonistPerson(personId)) throw new Error('主角使用自己的背包。');
  const world = state.npcWorld ??= emptyNpcWorld();
  const definition = state.storyItems?.find(row => row.itemId === itemId);
  if (itemId.startsWith('story-') && !world.items.some(row => row.itemId === itemId)) {
    if (!definition) throw new Error('这件物品没有登记。');
    world.items.push(structuredClone(definition));
  }
  const item = npcBagItem(state, itemId);
  if (!item) throw new Error('这件物品没有登记。');
  const bag = world.bags[personId] ??= [];
  if (!bag.length && Object.keys(world.bags).length > MAX_NPC_BAGS) throw new Error('人物背包已满。');
  const owned = bag.find(row => row.itemId === itemId);
  if ((owned?.quantity ?? 0) + quantity > INVENTORY_ITEM_LIMIT) throw new Error(`对方的${item.name}已经放不下了。`);
  if (owned) owned.quantity += quantity;
  else {
    if (bag.length >= NPC_BAG_SLOTS) throw new Error('对方随身带不下更多种类的东西了。');
    bag.push({ itemId, quantity });
  }
}
/** Remove up to `quantity`; returns how many actually left the bag. */
export function takeFromNpcBag(state: WorldState, personId: string, itemId: string, quantity: number): number {
  const bag = state.npcWorld?.bags[personId];
  const owned = bag?.find(row => row.itemId === itemId);
  if (!bag || !owned) return 0;
  const taken = Math.min(owned.quantity, quantity);
  owned.quantity -= taken;
  if (!owned.quantity) bag.splice(bag.indexOf(owned), 1);
  if (!bag.length) delete state.npcWorld!.bags[personId];
  return taken;
}
/** Give the recipient protagonist the definition of a story item before it enters her inventory. */
export function adoptNpcStoryItem(state: WorldState, itemId: string): void {
  if (!itemId.startsWith('story-') || state.storyItems?.some(row => row.itemId === itemId)) return;
  const definition = state.npcWorld?.items.find(row => row.itemId === itemId);
  if (!definition) throw new Error('这件物品没有登记。');
  (state.storyItems ??= []).push(structuredClone(definition));
}

function currentPlace(state: WorldState, scene: ScenePresence | null = state.scene): { locationId: string; x: number; z: number } | null {
  if (state.interior) return { locationId: state.interior.roomId, x: state.interior.x, z: state.interior.z };
  if (!scene) return null;
  return { locationId: sceneLocationId(scene.areaId), x: scene.x, z: scene.z };
}
/** Create or re-place a story NPC beside the current protagonist for a limited time. */
export function placeStoryNpc(state: WorldState, npcId: string, definition?: StoryNpcDetails): StoryNpc {
  const world = state.npcWorld ??= emptyNpcWorld();
  let npc = world.npcs.find(row => row.npcId === npcId);
  if (!npc) {
    if (!definition) throw new Error('新人物需要姓名、身份和简介。');
    if (world.npcs.length >= MAX_STORY_NPCS) throw new Error('原创人物数量已达上限。');
    npc = { npcId, definition: structuredClone(definition), presence: null };
    world.npcs.push(npc);
  } else if (definition && JSON.stringify(definition) !== JSON.stringify(npc.definition)) {
    throw new Error('不能改写已登记人物的姓名、身份或简介。');
  }
  const place = currentPlace(state);
  if (!place) throw new Error('需要先实际身处某个地点，人物才能在身边出现。');
  // A fixed small offset keeps the person within talking range without
  // standing on the protagonist; the hash spreads several new people apart.
  let hash = 0;
  for (const character of npcId) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  const angle = (hash % 360) * Math.PI / 180;
  npc.presence = { locationId: place.locationId, x: place.x + Math.cos(angle) * 1.4, z: place.z + Math.sin(angle) * 1.4,
    until: minuteOf(state) + STORY_NPC_PRESENCE_MINUTES };
  return npc;
}

/** Story NPCs standing at the current place right now, in the shared scene-person shape. */
export function storyNpcPeople(state: WorldState, scene: ScenePresence | null = state.scene): WorldScenePerson[] {
  const place = currentPlace(state, scene);
  if (!place) return [];
  const now = minuteOf(state);
  return (state.npcWorld?.npcs ?? []).flatMap(npc => {
    const presence = npc.presence;
    if (!presence || presence.until <= now || presence.locationId !== place.locationId) return [];
    const contact = state.contacts.find(row => row.sourcePersonId === npc.npcId || row.id === npc.npcId);
    return [{
      id: npc.npcId, name: contact?.name ?? npc.definition.name, candidateName: npc.definition.name,
      identity: npc.definition.identity, tags: npc.definition.npcType === TSUKINOMORI_STUDENT_TYPE ? ['剧情人物', TSUKINOMORI_STUDENT_LABEL] : ['剧情人物'],
      description: npc.definition.description, ...(npc.definition.npcType ? { npcType: npc.definition.npcType } : {}),
      x: presence.x, z: presence.z, locationId: presence.locationId, pinned: true, color: 0x8a7f99,
      portraitId: contact?.portraitId ?? characterForPerson(npc.npcId, npc.definition.npcType), contactId: contact?.id ?? null,
      isMain: contact?.isMain ?? false,
    }];
  });
}

/** Story NPCs the narrator may bring back: recent ones, contacts, and any named in the player's input. */
export function knownStoryNpcs(state: WorldState, input: string) {
  const npcs = state.npcWorld?.npcs ?? [];
  const recent = new Set(npcs.slice(-12));
  return npcs.filter(npc => recent.has(npc) || input.includes(npc.definition.name) || input.includes(npc.npcId)
      || state.contacts.some(row => row.sourcePersonId === npc.npcId || row.id === npc.npcId))
    .slice(-24).map(npc => ({ npcId: npc.npcId, ...npc.definition }));
}

/** Belongings of the people the narrator is likely to involve this turn. */
export function npcBagContext(state: WorldState, personIds: readonly string[]) {
  const seen = new Set<string>();
  return personIds.flatMap(personId => {
    if (seen.has(personId)) return [];
    seen.add(personId);
    const bag = npcBag(state, personId);
    if (!bag.length) return [];
    return [{ personId, items: bag.map(entry => {
      const item = npcBagItem(state, entry.itemId);
      return { itemId: entry.itemId, name: item?.name ?? entry.itemId, quantity: entry.quantity, unit: item?.useUnit ?? '' };
    }) }];
  });
}

export const STORY_NPC_INSTRUCTION =
  '【原创人物】剧情需要一位现有名单里没有的人物（新同学、店员、邻居、路上结识的人等）当面出现时，可在 <world_actions> 提交 {"type":"create_npc","npcId":"npc-night-clerk-kana","reason":"便利店夜班店员替我找零时搭了话","definition":{"name":"白石加奈","identity":"便利店夜班店员","description":"二十出头，说话很快，收银台下藏着一本翻旧的乐谱。"}}。新 ID 自拟，以 npc- 开头，后接小写英文或数字，可用短横分词，最长80位；name 不超过40字，identity 不超过40字，description 不超过300字，三项必填。新人物确为月之森女子学园在读学生时，在 definition 内加 "npcType":"tsukinomori-student"，普通路人也可选 npcType："busin" 对应西装通勤男职员，"elder" 对应散步的长者，"teene" 对应休闲装青年，"woman" 对应拎菜的成年女性居民。依据人物实际形象选一种；不匹配则省略，不要把这些编号写进正文。校门口的在场学生已有 ID 时直接沿用，不另建同一人。人物出现在当前主角此刻所在的地点或房间、就在身边，约三小时后离开现场；之后同一人物再次当面出现时复用 npcId 并省略 definition，knownStoryNpcs 可查。不能新建已有人物、主角或其他固定角色的分身，不能改写已登记人物，不改变任何主角的数值。新人物不是联系人：要交换号码仍用 exchange_contact，要搭话仍用 talk，均可在同轮 create_npc 之后提交。只是提到、远望、回忆或想象的人不要创建。';

export const NPC_BAG_INSTRUCTION =
  '【人物持有物】每位联系人和原创人物都有自己的背包，npcBags 列出本轮相关人物现在持有的物品。玩家用 gift 赠出的物品会进入收礼人的背包。人物要当面把自己背包里的东西交给当前主角时，提交 {"type":"npc_give","npcId":"在场人物稳定ID","itemId":"该人物背包中的物品ID","quantity":1,"reason":"对方递给我的原因"}；对方必须在场且确实持有，quantity 为1–20，不超过持有数。地点礼物和特质赠礼沿用原行动，对方背包里有同样物品时程序会先从中扣除。正文不能让人物拿出背包里没有、也不是剧情新得的东西当作原有持有物。';
