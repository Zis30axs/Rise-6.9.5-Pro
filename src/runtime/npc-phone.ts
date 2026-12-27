import { RETIRED_CAMPUS_ID, savedPortrait } from './legacy-campus';
import type { CharacterContact, CharacterPortraitId, GeneratedStory, WorldState } from '../frontend/types';
import { parseNpcPeekPages, reservedPeekIdentity, type NpcPeekPages } from './npc-peek-pages';
import { residentEncounterCityBlock, worldSceneRoster } from './world-presence';
import { inboxMinute } from './game-calendar';
import { isProtagonistId, isProtagonistPerson, PROTAGONIST_PERSON_IDS, PROTAGONISTS, type ProtagonistId } from './dual-protagonists';
import { activeProtagonist, enableProtagonists, gameMinute, personState, protagonistName, protagonistNames } from './protagonist-world';
import { getInteriorPeople, getSceneArea, getScenePeople, hiddenProtagonistPersons, isSameScenePlace, residentEncounterPerson, sceneLocationId, scenePersonAnchors } from './scene-context';
import { parseNovelDialogue } from '../frontend/novel-dialogue';
import { pendingSmsInvitationContext } from './natural-interactions';
import { agendaTargetResident, appointmentForSms, residentSocialAgendaPresence } from './social-agenda';
import { CONTACT_PROFILE_LIMITS, isCharacterPortraitId } from './characters';
import { MAJO_GROUP_ID, MAJO_GROUP_NAME, residentById, residentCast, residentGroupById, residentGroups, residentGroupForNpc, residentPresence, WATANARE_GROUP_ID, WATANARE_GROUP_NAME, WATANARE_QUINTET_IDS } from './npc-cast';
import { contactRelationNote, affinityRelation } from './affinity-tiers';
import { storyNpcPeople } from './npc-world';
import { GROUP_STICKER_TOKENS, phoneStickerSuggestions } from './group-stickers';
import { openingPhoneGroups, openingPhoneId, openingPhoneLines } from './viewpoint-opening-messages';

export interface ContactProposal {
  kind: 'contact' | 'group';
  npcId: string;
  /** "current" means the NPC's spoken line in this same committed turn. */
  evidenceId: string;
  quote: string;
}
export interface NpcMeeting {
  id: string; owner: ProtagonistId; npcId: string; name: string;
  portraitId: CharacterPortraitId; summary: string; at: number; locationId: string;
}
interface SpokenEvidence {
  id: string; owner: ProtagonistId; npcId: string; turnId: string; at: number;
  speaker: 'player' | 'npc'; text: string;
}
interface ContactRequest {
  id: string; owner: ProtagonistId; npcId: string; kind: ContactProposal['kind'];
  evidenceId: string; quote: string; status: 'pending' | 'accepted' | 'declined'; at: number;
}
interface Relationship {
  owner: ProtagonistId; npcId: string; contactId: string; requestId: string;
}
interface PhoneGroup {
  id: string; owner: ProtagonistId; name: string; memberIds: string[]; requestId: string; joinedAt: number; joinedAfter: number;
  /** A group this protagonist created herself; members are her own NPC contacts. */
  custom?: true;
  /** Message count when she left. The record stays so earlier history and indexes remain valid. */
  leftAfter?: number;
}
export interface NpcTextMessage {
  id: string; owner: ProtagonistId;
  /** Addresses contain stable person/group IDs, never ProtagonistId. */
  channel: 'npc' | 'group'; targetId: string;
  direction: 'outgoing' | 'incoming'; speakerId: string;
  responderId: string | null; text: string; at: number; replyTo: string | null;
  status: 'pending' | 'answered' | 'silent';
  /** Per-recipient group badges. Legacy messages without this field do not acquire new unread counts. */
  unreadFor?: ProtagonistId[];
  /** Saved bounded group turn; completed decisions survive partial retries. */
  responsePlan?: { id: string; status: 'pending' | 'answered' | 'silent' }[];
}
export interface NpcPhoneState {
  version: 1; meetings: NpcMeeting[]; evidence: SpokenEvidence[]; requests: ContactRequest[];
  turns: {id: string; owner: ProtagonistId; proposals: string}[];
  relationships: Relationship[]; groups: PhoneGroup[]; messages: NpcTextMessage[];
  peeks?: { owner:ProtagonistId; npcId:string; pages:NpcPeekPages }[];
}
export type NpcPhoneCommand =
  | { type: 'resolve_contact_request'; id: string; accept: boolean }
  | { type: 'peek_pages_save'; npcId:string; pages:NpcPeekPages }
  | { type: 'send_npc_message'; npcId: string; text: string }
  | { type: 'send_group_message'; groupId: string; text: string }
  | { type: 'group_manage'; op: GroupManageOp; groupId: string | null; name: string | null; memberIds: string[] };
export type GroupManageOp = 'create' | 'rename' | 'add' | 'remove' | 'leave';
const GROUP_MANAGE_OPS: readonly GroupManageOp[] = ['create', 'rename', 'add', 'remove', 'leave'];
/** Player-created groups: other members are the creator's own NPC contacts. */
export const CUSTOM_GROUP_LIMITS = { active: 10, records: 50, members: 20, minMembers: 2, name: 20 } as const;
const CUSTOM_GROUP_ID = /^mine-(soyo|sakiko|emma|renako|custom)-(\d{1,3})$/;
export const isCustomGroupId = (id: string) => CUSTOM_GROUP_ID.test(id);

const empty = (): NpcPhoneState => ({ version: 1, meetings: [], evidence: [], requests: [], turns: [], relationships: [], groups: [], messages: [] });
const controlledPerson = (s: WorldState): string | undefined => PROTAGONIST_PERSON_IDS[activeProtagonist(s)];
function fail(detail: string): never { throw new Error('联系人与短信：' + detail); }
function object(raw: unknown, fields: string[]) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length !== fields.length || fields.some(k => !Object.hasOwn(raw, k))) return fail('字段无效');
  return raw as Record<string, unknown>;
}
const text = (raw: unknown, max = 1000): string => typeof raw === 'string' && !!raw.trim() && raw.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(raw) ? raw : fail('文本无效');
const id = (raw: unknown): string => typeof raw === 'string' && /^[A-Za-z0-9][\w:.-]{0,127}$/.test(raw) ? raw : fail('人物或事件 ID 无效');
const owner = (raw: unknown): ProtagonistId => isProtagonistId(raw) ? raw : fail('手机主人无效');
const minute = (raw: unknown): number => typeof raw === 'number' && Number.isSafeInteger(raw) && raw >= 0 && raw <= 525600000 ? raw : fail('时间无效');
const flag = (raw: unknown): boolean => typeof raw === 'boolean' ? raw : fail('确认状态无效');
function list<T>(raw: unknown, max: number, parse: (row: unknown) => T): T[] {
  if (!Array.isArray(raw) || raw.length > max) return fail('记录数量超过上限');
  return raw.map(parse);
}
function unique<T>(rows: T[], key: (row: T) => string): T[] {
  if (new Set(rows.map(key)).size !== rows.length) return fail('重复记录');
  return rows;
}
function ensure(s: WorldState): NpcPhoneState { return s.protagonists!.npcPhone ??= empty(); }
const RENAKO_BUILTIN_GROUP_REQUEST_ID = 'builtin-watanare-quintet';
function isBuiltinGroup(g: PhoneGroup): boolean {
  return openingPhoneGroups[g.owner] === g.id && g.requestId === 'builtin-' + g.id && g.joinedAt === 0 && g.joinedAfter === 0;
}
function effectiveGroups(social: NpcPhoneState, who: ProtagonistId): PhoneGroup[] {
  if (who === 'renako' && !social.groups.some(g => g.owner === 'renako' && g.id === WATANARE_GROUP_ID)) {
    return [...social.groups, { id: WATANARE_GROUP_ID, owner: 'renako', name: WATANARE_GROUP_NAME, memberIds: [...WATANARE_QUINTET_IDS], requestId: RENAKO_BUILTIN_GROUP_REQUEST_ID, joinedAt: 0, joinedAfter: 0 }];
  }
  return social.groups;
}
/** Groups this protagonist is in now: left groups keep their record but drop out of every list. */
function activeGroups(social: NpcPhoneState, who: ProtagonistId): PhoneGroup[] {
  return effectiveGroups(social, who).filter(g => g.owner === who && g.leftAfter === undefined);
}
function groupRecipients(social: NpcPhoneState, groupId: string, except?: ProtagonistId) {
  return [...PROTAGONISTS, 'custom' as const].filter(who => who !== except && activeGroups(social,who).some(g => g.id === groupId && g.joinedAfter <= social.messages.length));
}
export function groupUnread(s: WorldState) {
  const who = activeProtagonist(s), social = s.protagonists?.npcPhone;
  if (!social) return [];
  const joined = new Map(activeGroups(social,who).map(g => [g.id,g.joinedAfter]));
  return social.messages.flatMap((m,i) => m.channel === 'group' && m.unreadFor?.includes(who) && i >= (joined.get(m.targetId) ?? Infinity) ? [{ id:m.id, npcId:'group:'+m.targetId }] : []);
}
function safeContact(c: CharacterContact) { return !c.id.startsWith('protagonist-'); }
export function npcIdForContact(c: CharacterContact): string { return c.sourcePersonId ?? c.id; }
function contactFor(s: WorldState, who: ProtagonistId, npcId: string) {
  return personState(s, who).contacts.find(c => safeContact(c) && npcIdForContact(c) === npcId);
}
function groupContactFor(s: WorldState, who: ProtagonistId, memberId: string) {
  return personState(s, who).contacts.find(c =>
    c.id === memberId || npcIdForContact(c) === memberId || (isProtagonistId(memberId) && c.id === 'protagonist-' + memberId));
}
function normalizeQuoteText(raw: string): string {
  return raw.normalize('NFKC').replace(/[\s"'“”‘’「」『』（）()【】\[\]，,。.！!？?、；;：:~～…—\-]/gu, '').toLowerCase();
}
function matchesSpokenQuote(line: string, quote: string): boolean {
  if (line.trim() === quote.trim()) return true;
  const a = normalizeQuoteText(line), b = normalizeQuoteText(quote);
  return b.length >= 2 && (a.includes(b) || b.includes(a));
}

export function parseNpcPhoneCommand(raw: unknown): NpcPhoneCommand {
  const type = (raw as NpcPhoneCommand)?.type;
  if (type==='peek_pages_save') {
    const row=object(raw,['type','npcId','pages']);
    return {type,npcId:id(row.npcId),pages:parseNpcPeekPages(row.pages)};
  }
  if (type === 'resolve_contact_request') {
    const row = object(raw, ['type', 'id', 'accept']);
    return { type, id: id(row.id), accept: flag(row.accept) };
  }
  if (type === 'group_manage') {
    const row = object(raw, ['type', 'op', 'groupId', 'name', 'memberIds']);
    const op = GROUP_MANAGE_OPS.includes(row.op as GroupManageOp) ? row.op as GroupManageOp : fail('群聊操作无效');
    const groupId = row.groupId === null ? null : id(row.groupId);
    const name = row.name === null ? null : text(row.name, CUSTOM_GROUP_LIMITS.name).trim();
    const memberIds = unique(list(row.memberIds, CUSTOM_GROUP_LIMITS.members, id), i => i);
    const shape = op === 'create' ? groupId === null && name !== null && memberIds.length >= CUSTOM_GROUP_LIMITS.minMembers
      : op === 'rename' ? groupId !== null && name !== null && !memberIds.length
        : op === 'add' ? groupId !== null && name === null && memberIds.length > 0
          : op === 'remove' ? groupId !== null && name === null && memberIds.length === 1
            : groupId !== null && name === null && !memberIds.length;
    if (!shape) return fail(op === 'create' && memberIds.length < CUSTOM_GROUP_LIMITS.minMembers ? `建群至少要选 ${CUSTOM_GROUP_LIMITS.minMembers} 位联系人` : '群聊操作字段无效');
    return { type, op, groupId, name, memberIds };
  }
  if (type !== 'send_npc_message' && type !== 'send_group_message') return fail('不支持的手机操作');
  const key = type === 'send_npc_message' ? 'npcId' : 'groupId';
  const row = object(raw, ['type', key, 'text']);
  return type === 'send_npc_message'
    ? { type, npcId: id(row.npcId), text: text(row.text) }
    : { type, groupId: id(row.groupId), text: text(row.text) };
}

/** Validate the transport now; encounter/quote authority is checked at commit. */
export function validateContactProposals(raw: unknown): ContactProposal[] {
  return unique(list(raw, 4, item => {
    const row = object(item, ['kind', 'npcId', 'evidenceId', 'quote']);
    if (row.kind !== 'contact' && row.kind !== 'group') return fail('申请类型无效');
    return { kind: row.kind, npcId: id(row.npcId), evidenceId: id(row.evidenceId), quote: text(row.quote, 500) };
  }), row => row.kind + ':' + row.npcId);
}

/** New optional 1.12 field: old saves keep all existing profiles/history intact. */
export function parseNpcPhone(raw: unknown, s: WorldState, options: { retireControlled?: boolean } = {}): NpcPhoneState {
  const hasPeeks=!!raw && typeof raw==='object' && Object.hasOwn(raw,'peeks');
  const root = object(raw, ['version', 'meetings', 'evidence', 'requests', 'turns', 'relationships', 'groups', 'messages',...(hasPeeks?['peeks']:[])]);
  if (root.version !== 1) return fail('不支持的联系人版本');
  const meetings = unique(list(root.meetings, 500, item => {
    const r = object(item, ['id', 'owner', 'npcId', 'name', 'portraitId', 'summary', 'at', 'locationId']);
    const portraitId = savedPortrait(r.portraitId);
    if (!isCharacterPortraitId(portraitId)) return fail('立绘无效');
    return { id: id(r.id), owner: owner(r.owner), npcId: id(r.npcId), name: text(r.name, 40), portraitId,
      summary: text(r.summary, 500), at: minute(r.at), locationId: id(r.locationId) };
  }), r => r.owner + ':' + r.npcId);
  const evidence = unique(list(root.evidence, 4000, item => {
    const r = object(item, ['id', 'owner', 'npcId', 'turnId', 'at', 'speaker', 'text']);
    if (r.speaker !== 'npc' && r.speaker !== 'player') return fail('对白来源无效');
    return { id: id(r.id), owner: owner(r.owner), npcId: id(r.npcId), turnId: id(r.turnId), at: minute(r.at), speaker: r.speaker as SpokenEvidence['speaker'], text: text(r.text, 2000) };
  }), r => r.id);
  const requests = unique(list(root.requests, 500, item => {
    const r = object(item, ['id', 'owner', 'npcId', 'kind', 'evidenceId', 'quote', 'status', 'at']);
    if (r.kind !== 'contact' && r.kind !== 'group') return fail('申请类型无效');
    if (r.status !== 'pending' && r.status !== 'accepted' && r.status !== 'declined') return fail('申请状态无效');
    return { id: id(r.id), owner: owner(r.owner), npcId: id(r.npcId), kind: r.kind as ContactProposal['kind'], evidenceId: id(r.evidenceId), quote: text(r.quote, 500), status: r.status as ContactRequest['status'], at: minute(r.at) };
  }), r => r.id);
  const turns = unique(list(root.turns, 2000, item => {
    const r = object(item, ['id','owner','proposals']);
    const proposals = typeof r.proposals === 'string' && r.proposals.length <= 8000 ? r.proposals : fail('申请回执无效');
    let parsed: unknown; try { parsed = JSON.parse(proposals); } catch { return fail('申请回执无效'); }
    if (JSON.stringify(validateContactProposals(parsed)) !== proposals) return fail('申请回执字段无效');
    return {id:id(r.id),owner:owner(r.owner),proposals};
  }), r => r.owner + ':' + r.id);
  const phoneOwners = PROTAGONISTS.length + 1; // The imported custom viewpoint also owns a phone.
  const relationships = unique(list(root.relationships, phoneOwners * CONTACT_PROFILE_LIMITS.contacts, item => {
    const r = object(item, ['owner', 'npcId', 'contactId', 'requestId']);
    return { owner: owner(r.owner), npcId: id(r.npcId), contactId: id(r.contactId), requestId: id(r.requestId) };
  }), r => r.owner + ':' + r.npcId);
  const groups = unique(list(root.groups, phoneOwners * (Object.keys(residentGroups).length + CUSTOM_GROUP_LIMITS.records), (item): PhoneGroup => {
    const isCustom = !!item && typeof item === 'object' && Object.hasOwn(item, 'custom');
    const hasLeft = !!item && typeof item === 'object' && Object.hasOwn(item, 'leftAfter');
    const r = object(item, ['id', 'owner', 'name', 'memberIds', 'requestId', 'joinedAt', 'joinedAfter', ...(isCustom ? ['custom'] : []), ...(hasLeft ? ['leftAfter'] : [])]);
    const leftAfter = hasLeft ? minute(r.leftAfter) : undefined;
    const base = { id: id(r.id), owner: owner(r.owner), requestId: id(r.requestId), joinedAt: minute(r.joinedAt), joinedAfter: minute(r.joinedAfter) };
    if (leftAfter !== undefined && leftAfter < base.joinedAfter) return fail('退群时间无效');
    if (isCustom) {
      const match = CUSTOM_GROUP_ID.exec(base.id);
      if (r.custom !== true || !match || match[1] !== base.owner || base.requestId !== 'created') return fail('自建群无效');
      const memberIds = unique(list(r.memberIds, CUSTOM_GROUP_LIMITS.members, id), r => r);
      if (!memberIds.length || memberIds.some(isProtagonistPerson)) return fail('群成员无效');
      return { ...base, name: text(r.name, CUSTOM_GROUP_LIMITS.name), memberIds, custom: true as const, ...(leftAfter !== undefined ? { leftAfter } : {}) };
    }
    const groupDef = residentGroupById(base.id);
    if (!groupDef) return fail('群成员无效');
    const memberIds = unique(list(r.memberIds, groupDef.memberIds.length, id), r => r);
    if (memberIds.length !== groupDef.memberIds.length || memberIds.some(i => !groupDef.memberIds.includes(i) || !residentById(i))) return fail('群成员无效');
    return { ...base, name: text(r.name, 40), memberIds, ...(leftAfter !== undefined ? { leftAfter } : {}) };
  }), r => r.owner + ':' + r.id);
  for (const who of PROTAGONISTS) {
    const own = groups.filter(g => g.owner === who && g.custom);
    if (own.length > CUSTOM_GROUP_LIMITS.records || own.filter(g => g.leftAfter === undefined).length > CUSTOM_GROUP_LIMITS.active) fail('自建群数量超过上限');
  }
  const messages = unique(list(root.messages, 10000, item => {
    const hasUnread = !!item && typeof item === 'object' && Object.hasOwn(item, 'unreadFor');
    const hasPlan = !!item && typeof item === 'object' && Object.hasOwn(item, 'responsePlan');
    const r = object(item, ['id', 'owner', 'channel', 'targetId', 'direction', 'speakerId', 'responderId', 'text', 'at', 'replyTo', 'status', ...(hasPlan ? ['responsePlan'] : []), ...(hasUnread ? ['unreadFor'] : [])]);
    const unreadFor = hasUnread ? unique(list(r.unreadFor,4,owner), p=>p) : undefined;
    if (unreadFor && (r.channel !== 'group' || r.direction === 'outgoing' && unreadFor.includes(owner(r.owner)))) return fail('群消息接收人无效');
    if (r.channel !== 'npc' && r.channel !== 'group' || r.direction !== 'outgoing' && r.direction !== 'incoming' || !['pending', 'answered', 'silent'].includes(String(r.status))) return fail('会话字段无效');
    const responsePlan = hasPlan ? unique(list(r.responsePlan, 3, item => {
      const p = object(item, ['id', 'status']);
      if (!['pending', 'answered', 'silent'].includes(String(p.status))) return fail('群聊发言计划无效');
      return { id: id(p.id), status: p.status as NpcTextMessage['status'] };
    }), p => p.id) : undefined;
    if (responsePlan && (r.channel !== 'group' || r.direction !== 'outgoing')) return fail('群聊发言计划来源无效');
    return { id: id(r.id), owner: owner(r.owner), channel: r.channel as NpcTextMessage['channel'], targetId: id(r.targetId), direction: r.direction as NpcTextMessage['direction'],
      // Story texts may be up to 2000 characters; phone sends and replies stay capped at 1000 where they are made.
      speakerId: id(r.speakerId), responderId: r.responderId === null ? null : id(r.responderId), text: text(r.text, 2000), at: minute(r.at),
      replyTo: r.replyTo === null ? null : id(r.replyTo), status: r.status as NpcTextMessage['status'], ...(unreadFor ? {unreadFor} : {}), ...(responsePlan ? {responsePlan} : {}) };
  }), r => r.id);
  for (const e of evidence) if (!meetings.some(m => m.owner === e.owner && m.npcId === e.npcId)) fail('对白缺少相遇记录');
  for (const r of requests) {
    if (!meetings.some(m => m.owner === r.owner && m.npcId === r.npcId) ||
      !evidence.some(e => e.owner === r.owner && e.npcId === r.npcId && e.turnId === r.evidenceId && e.speaker === 'npc' && matchesSpokenQuote(e.text, r.quote))) fail('申请缺少原始对白');
  }
  for (const r of relationships) if (!requests.some(q => q.id === r.requestId && q.owner === r.owner && q.npcId === r.npcId && q.kind === 'contact' && q.status === 'accepted') ||
    contactFor(s, r.owner, r.npcId)?.id !== r.contactId) fail('关系与联系人不一致');
  for (const g of groups) if (g.joinedAfter > messages.length || (g.leftAfter ?? 0) > messages.length || g.joinedAt > gameMinute(s) || (!g.custom && !isBuiltinGroup(g) && !requests.some(q => q.id === g.requestId && q.owner === g.owner && q.kind === 'group' && q.status === 'accepted' && residentGroupForNpc(q.npcId)?.id === g.id))) fail('缺少已接受的群邀请');
  const candidateState: NpcPhoneState = { version: 1, meetings, evidence, requests, turns, relationships, groups, messages };
  for (const [index,m] of messages.entries()) {
    if (m.unreadFor?.some(who=>!effectiveGroups(candidateState,who).some(g=>g.owner===who && g.id===m.targetId && g.joinedAfter<=index && (g.leftAfter === undefined || index < g.leftAfter)))) return fail('群消息早于收件人入群');
    // Preset groups speak only through registered residents; a player's own group may hold any saved contact.
    if (m.channel === 'group' && !isCustomGroupId(m.targetId) && [m.direction === 'incoming' ? m.speakerId : null, m.responderId, ...(m.responsePlan ?? []).map(p => p.id)].some(i => i !== null && !residentById(i))) return fail('群成员无效');
    if (m.channel === 'npc' ? !contactFor(s, m.owner, m.targetId) : !effectiveGroups(candidateState, m.owner).some(g => g.owner === m.owner && g.id === m.targetId)) fail('短信缺少联系人或群成员资格');
    if (m.direction === 'outgoing') {
      if (m.speakerId !== m.owner || m.replyTo !== null ||
        m.responderId === null && m.status !== 'silent' && !m.responsePlan ||
        m.channel === 'npc' && m.responderId !== m.targetId) fail('发信身份无效');
      const replies = messages.filter(reply => reply.replyTo === m.id);
      if (m.responsePlan) {
        const pending = m.responsePlan.find(p => p.status === 'pending');
        const expected = pending ? 'pending' : m.responsePlan.some(p => p.status === 'answered') ? 'answered' : 'silent';
        if (m.responderId !== (pending?.id ?? null) || m.status !== expected ||
          replies.length !== m.responsePlan.filter(p => p.status === 'answered').length ||
          m.responsePlan.some(p => replies.filter(r => r.speakerId === p.id).length !== (p.status === 'answered' ? 1 : 0))) fail('群聊回复计划不一致');
      } else if (replies.length !== (m.status === 'answered' ? 1 : 0)) fail('短信回复数量不一致');
    } else if (m.replyTo === null && m.status === 'answered' && m.responderId === null && isOpeningPhoneLine(m)) {
      // Authored opening messages have no earlier player send.
    } else if (m.replyTo === null && (m.id === 'auto:' + m.owner + ':' + m.at || /:phone:\d+$/.test(m.id)) && m.channel === 'npc' && m.speakerId === m.targetId && m.status === 'answered' && m.responderId === null) {
      // Strictly shaped unsolicited DM, sent on the NPC's own initiative or in a story turn: no parent send.
    } else if (m.status !== 'answered' || m.responderId !== null || !messages.some(parent => parent.id === m.replyTo && parent.owner === m.owner &&
      parent.channel === m.channel && parent.targetId === m.targetId && parent.direction === 'outgoing' &&
      (parent.responsePlan ? parent.responsePlan.some(p => p.id === m.speakerId && p.status === 'answered') && m.id === parent.id + ':reply:' + m.speakerId : parent.responderId === m.speakerId))) fail('回复来源无效');
  }
  if ([...meetings, ...evidence, ...requests, ...messages].some(row => row.at > gameMinute(s))) fail('记录时间在未来');
  const result: NpcPhoneState = candidateState;
  if(hasPeeks)result.peeks=unique(list(root.peeks,200,item=>{
    const r=object(item,['owner','npcId','pages']), npcId=id(r.npcId);
    if(reservedPeekIdentity(npcId))return fail('不能为主角另存一部手机');
    return {owner:owner(r.owner),npcId,pages:parseNpcPeekPages(r.pages)};
  }),p=>p.owner+':'+p.npcId);
  // Leave the transcript and its message indices intact, but never schedule another reply.
  for (const request of requests) {
    if (request.npcId === RETIRED_CAMPUS_ID && request.status === 'pending') request.status = 'declined';
  }
  for (const message of messages) {
    if (message.direction !== 'outgoing' || message.status !== 'pending') continue;
    if (message.channel === 'npc' && message.targetId === RETIRED_CAMPUS_ID) message.status = 'silent';
    if (message.channel === 'group' && message.responsePlan?.some(p => p.id === RETIRED_CAMPUS_ID && p.status === 'pending'))
      silencePending(result, message.owner, message.targetId, id => id === RETIRED_CAMPUS_ID);
  }
  if (options.retireControlled) retireControlledNpcThreads(result);
  return result;
}

function isOpeningPhoneLine(m: NpcTextMessage): boolean {
  const line = openingPhoneLines.find(row => openingPhoneId(row.key) === m.id);
  if (!line || m.owner !== line.owner || m.speakerId !== line.speakerId || m.text !== line.text) return false;
  return line.group
    ? m.channel === 'group' && m.targetId === openingPhoneGroups[line.owner] && (m.unreadFor ?? []).every(who => who === line.owner)
    : m.channel === 'npc' && m.targetId === line.speakerId;
}

/** Called only by new-game creation. Visiting a phone or reloading an old save never writes an opening message. */
export function seedOpeningPhone(s: WorldState): void {
  const social = ensure(s);
  const now = gameMinute(s);
  for (const who of PROTAGONISTS) {
    const groupId = openingPhoneGroups[who], group = groupId ? residentGroupById(groupId) : null;
    if (group && !social.groups.some(row => row.id === group.id && row.owner === who)) {
      social.groups.push({ id: group.id, owner: who, name: group.name, memberIds: [...group.memberIds],
        requestId: 'builtin-' + group.id, joinedAt: 0, joinedAfter: 0 });
    }
  }
  for (const line of [...openingPhoneLines].sort((a,b)=>b.ago-a.ago)) {
    const id = openingPhoneId(line.key);
    if (social.messages.some(row=>row.id===id)) continue;
    const group = line.group ? activeGroups(social,line.owner).find(g=>g.id===openingPhoneGroups[line.owner]) : undefined;
    const contact = line.group ? undefined : contactFor(s,line.owner,line.speakerId);
    if (line.group ? !group?.memberIds.includes(line.speakerId) : !contact) return fail('开场消息的联系人或群成员不一致');
    const at = Math.max(0,now-line.ago);
    social.messages.push({ id, owner:line.owner, channel:line.group?'group':'npc', targetId:group?.id??line.speakerId,
      direction:'incoming', speakerId:line.speakerId, responderId:null, text:line.text, at, replyTo:null,
      status:'answered', ...(group?{unreadFor:line.read?[]:[line.owner]}:{}) });
    if (contact) {
      const day = Math.floor(at/1440)+1, minuteOfDay=at%1440;
      const stamp = `第 ${day} 天 ${String(Math.floor(minuteOfDay/60)).padStart(2,'0')}:${String(minuteOfDay%60).padStart(2,'0')}`;
      personState(s,line.owner).phone.push({id,npcId:contact.id,text:line.text,at:stamp,read:!!line.read});
    }
  }
}

/** Called when an existing resident becomes a controllable protagonist. */
export function retireControlledNpcThreads(social: NpcPhoneState): void {
  for (const request of social.requests) {
    if (request.status === 'pending' && isProtagonistPerson(request.npcId)) request.status = 'declined';
  }
  for (const message of social.messages) {
    if (message.direction !== 'outgoing') continue;
    if (message.channel === 'npc' && isProtagonistPerson(message.targetId)) {
      message.responderId = null; message.status = 'silent'; delete message.responsePlan;
      continue;
    }
    if (message.channel === 'group' && message.responsePlan) {
      message.responsePlan = message.responsePlan.filter(row => !isProtagonistPerson(row.id));
      const pending = message.responsePlan.find(row => row.status === 'pending');
      message.responderId = pending?.id ?? null;
      message.status = pending ? 'pending' : 'silent';
      if (!message.responsePlan.length) delete message.responsePlan;
    }
  }
}

function nearbyEncounterPerson(state: WorldState, npcId: string) {
  // Playable residents use the protagonist conversation path, including when
  // an older save still carries their former NPC meeting receipt.
  if (state.protagonists && isProtagonistPerson(npcId)) return null;
  if (!state.scene || state.scene.encounterId !== npcId) return null;
  const targetLocationId = state.interior?.roomId ?? sceneLocationId(state.scene.areaId);
  const people = [...(state.interior
    ? getInteriorPeople(state.interior.roomId, state.contacts, state.clock, hiddenProtagonistPersons(state), state.npcProfessions)
    : getScenePeople(state.scene, state.contacts, state.clock, hiddenProtagonistPersons(state), state.npcProfessions)), ...storyNpcPeople(state)];
  return people.find(person => person.id === npcId && isSameScenePlace(person, targetLocationId, !!state.interior))
    ?? (residentEncounterCityBlock(state, npcId) ? null : residentEncounterPerson(npcId, state.scene, state.interior, state.contacts));
}

/** Capture the checked encounter before a later talk or trip replaces the scene. */
export function npcMeetingAtEncounter(state: WorldState, npcId: string): NpcMeeting {
  const person = nearbyEncounterPerson(state, npcId);
  if (!person) return fail('没有发生有效的相遇');
  const who = activeProtagonist(state);
  return { id: 'met:' + who + ':' + npcId, owner: who, npcId, name: person.candidateName,
    portraitId: person.portraitId, summary: residentById(npcId)?.publicProfile ?? person.description,
    at: gameMinute(state), locationId: state.locationId };
}

export function recordNpcMeetings(state: WorldState, meetings: Iterable<NpcMeeting>): WorldState {
  let s = state;
  for (const meeting of meetings) {
    if (s.protagonists?.npcPhone?.meetings.some(m => m.owner === meeting.owner && m.npcId === meeting.npcId)) continue;
    if (s === state) s = enableProtagonists(state);
    const social = ensure(s);
    if (social.meetings.length >= 500) return fail('相遇记录已满');
    social.meetings.push(meeting);
    s.protagonists!.revision++;
  }
  return s;
}

/** Save only explicit spoken dialogue, never player thoughts or omniscient prose. */
export function commitNpcDialogue(before: WorldState, after: WorldState, input: string, reply: GeneratedStory, turnId: string,
  talks: ReadonlyMap<string, NpcMeeting>): WorldState {
  const who = activeProtagonist(before), metId = before.scene?.encounterId;
  const proposals = validateContactProposals(reply.contactRequests ?? []);
  const receipt = before.protagonists?.npcPhone?.turns.find(r => r.owner === who && r.id === turnId);
  if (before.story.some(row => row.id === turnId)) {
    if (receipt ? receipt.proposals !== JSON.stringify(proposals) : proposals.length > 0) return fail('重复剧情的联系申请不一致');
    return after;
  }
  const participants = new Map(talks);
  // An ongoing button encounter does not require another talk. It must still be local.
  const stayed = before.locationId === after.locationId && before.interior?.roomId === after.interior?.roomId &&
    !reply.worldActions?.some(a => a.type === 'travel' || a.type === 'go_home' || a.type === 'enter_interior');
  if (stayed && metId && !participants.has(metId) && nearbyEncounterPerson(before, metId)) {
    const meeting = before.protagonists?.npcPhone?.meetings.find(m => m.owner === who && m.npcId === metId);
    const scene = after.scene;
    const view = talks.size && scene ? { ...after, scene: { ...scene, encounterId: metId } } : after;
    if (meeting && nearbyEncounterPerson(view, metId)) participants.set(metId, meeting);
  }
  if (!participants.size) {
    if (proposals.length) return fail('申请必须基于当面相遇及真实对白');
    return after;
  }
  const s = enableProtagonists(after), social = ensure(s);
  if (social.turns.length >= 2000) return fail('对白回执已满，请导出存档');
  social.turns.push({id:turnId,owner:who,proposals:JSON.stringify(proposals)});
  const aliases = new Map<string, string | null>();
  for (const { npcId, name } of participants.values()) {
    for (const alias of [name, contactFor(before, who, npcId)?.name, ...(residentById(npcId)?.aliases ?? [])]) {
      if (alias) aliases.set(alias, aliases.has(alias) && aliases.get(alias) !== npcId ? null : npcId);
    }
  }
  const rows: SpokenEvidence[] = [];
  function add(npcId: string, speaker: SpokenEvidence['speaker'], text: string) {
    rows.push({ id: turnId + ':said:' + rows.length, owner: who, npcId, turnId, speaker, text,
      at: talks.get(npcId)?.at ?? gameMinute(s) });
  }
  // Do not copy private player lines into every participant's phone history.
  const listener = metId ?? talks.keys().next().value;
  if (stayed && listener && participants.has(listener)) {
    for (const line of parseNovelDialogue(input)) {
      if ([who, protagonistNames[who], '我', '玩家'].includes(line.speaker)) add(listener, 'player', line.text);
    }
  }
  for (const line of parseNovelDialogue(reply.text)) {
    const npcId = participants.has(line.speaker) ? line.speaker : aliases.get(line.speaker);
    if (npcId) add(npcId, 'npc', line.text);
  }
  for (const row of rows) {
    const existing = social.evidence.find(e => e.id === row.id);
    if (existing) { if (JSON.stringify(existing) !== JSON.stringify(row)) return fail('重复对白内容不一致'); }
    else { if (social.evidence.length >= 4000) return fail('对白记录已满，请导出存档'); social.evidence.push(row); }
  }
  for (const [index, proposal] of proposals.entries()) {
    if (!participants.has(proposal.npcId)) return fail('不能代替未在场人物提出申请');
    const evidenceId = proposal.evidenceId === 'current' ? turnId : proposal.evidenceId;
    if (!social.evidence.some(e => e.owner === who && e.npcId === proposal.npcId && e.turnId === evidenceId && e.speaker === 'npc' && e.text === proposal.quote)) return fail('申请引用的对白不存在');
    if (proposal.kind === 'contact' ? !/(联系|手机|号码|好友|短信|账号|連絡|電話|contact|phone)/i.test(proposal.quote)
      : !/(群聊|群里|入群|进群|加群|group)/i.test(proposal.quote)) return fail('对白没有提出相应联系请求');
    const targetGroup = proposal.kind === 'group' ? residentGroupForNpc(proposal.npcId) : undefined;
    if (proposal.kind === 'group' && (!targetGroup || !contactFor(s, who, proposal.npcId))) return fail('邀请人须是已保存的群成员联系人');
    const requestId = turnId + ':contact:' + index;
    const duplicate = social.requests.find(q => q.id === requestId);
    if (duplicate) {
      if (duplicate.npcId !== proposal.npcId || duplicate.kind !== proposal.kind || duplicate.evidenceId !== evidenceId || duplicate.quote !== proposal.quote || duplicate.owner !== who) return fail('重复申请内容不一致');
      continue;
    }
    if (proposal.kind === 'contact' && contactFor(s, who, proposal.npcId) ||
        proposal.kind === 'group' && targetGroup && activeGroups(social, who).some(g => g.id === targetGroup.id) ||
        social.requests.some(q => q.owner === who && q.npcId === proposal.npcId && q.kind === proposal.kind && q.status === 'pending')) continue;
    if (social.requests.length >= 500) return fail('联系人申请已满');
    social.requests.push({ id: requestId, owner: who, npcId: proposal.npcId, kind: proposal.kind, evidenceId, quote: proposal.quote, status: 'pending', at: gameMinute(s) });
  }
  if (rows.length || proposals.length) s.protagonists!.revision++;
  return s;
}

function hash(value: string): number {
  let n = 2166136261;
  for (const ch of value) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return n >>> 0;
}
/** Mutates only a cloned transaction; the caller handles save-before-publish. */
export function applyNpcPhoneCommand(s: WorldState, who: ProtagonistId, raw: NpcPhoneCommand, requestId: string): void {
  const command = parseNpcPhoneCommand(raw), social = ensure(s);
  if (who !== activeProtagonist(s)) return fail('请使用当前主角自己的手机');
  if (command.type === 'peek_pages_save') {
    const person=npcPeekPeople(s).find(p=>p.id===command.npcId);
    if(!person)return fail('找不到这部手机了');
    if(command.pages.chats.some(c=>c.peer===person.name))return fail('不能把机主自己当作另一位联系人');
    const peeks=(social.peeks ??= []), previous=peeks.find(p=>p.owner===who && p.npcId===person.id);
    if(previous)previous.pages=command.pages;
    else {if(peeks.length>=200)return fail('手机记录已满');peeks.push({owner:who,npcId:person.id,pages:command.pages});}
    return;
  }
  if (command.type === 'resolve_contact_request') {
    const request = social.requests.find(q => q.id === command.id && q.owner === who);
    if (!request) return fail('申请不存在或不属于这台手机');
    if (command.accept && request.npcId === controlledPerson(s)) return fail('该人物现在由玩家控制，不能再作为 NPC 联系人加入');
    const status = command.accept ? 'accepted' : 'declined';
    if (request.status !== 'pending') { if (request.status !== status) return fail('申请已经处理'); return; }
    if (command.accept) {
      if (request.kind === 'contact') {
        let contact = contactFor(s, who, request.npcId);
        const meeting = social.meetings.find(m => m.owner === who && m.npcId === request.npcId)!;
        if (!contact) {
          if (s.contacts.length >= CONTACT_PROFILE_LIMITS.contacts) return fail('联系人已满');
          if (s.contacts.some(c => c.id === request.npcId || c.sourcePersonId === request.npcId)) return fail('人物 ID 冲突');
          if (s.contacts.some(c => c.name.trim() === meeting.name)) return fail('已有同名联系人，请先区分联系人姓名');
          contact = { id: request.npcId, sourcePersonId: request.npcId, name: meeting.name, summary: meeting.summary,
            portraitId: meeting.portraitId, isMain: true, affinity: 0, tag: '已结识的人物', status: '已交换联系方式' };
          s.contacts.push(contact);
        }
        if (!social.relationships.some(r => r.owner === who && r.npcId === request.npcId)) social.relationships.push({ owner: who, npcId: request.npcId, contactId: contact.id, requestId: request.id });
      } else {
        const targetGroup = residentGroupForNpc(request.npcId);
        if (!targetGroup) return fail('群邀请人不在固定群聊中');
        if (!activeGroups(social, who).some(g => g.id === targetGroup.id)) {
          if (!contactFor(s, who, request.npcId)) return fail('群邀请人不再是联系人');
          const joined: PhoneGroup = { id: targetGroup.id, owner: who, name: targetGroup.name, memberIds: [...targetGroup.memberIds], requestId: request.id, joinedAt: gameMinute(s), joinedAfter: social.messages.length };
          // Rejoining after leaving replaces the old record; history from before the new join stays hidden.
          const left = social.groups.findIndex(g => g.owner === who && g.id === targetGroup.id);
          if (left >= 0) social.groups[left] = joined; else social.groups.push(joined);
        }
      }
    }
    request.status = status;
    return;
  }
  if (command.type === 'group_manage') return manageGroup(s, social, who, command);
  const channel = command.type === 'send_npc_message' ? 'npc' : 'group';
  const targetId = command.type === 'send_npc_message' ? command.npcId : command.groupId;
  let responderId: string | null;
  let responsePlan: NpcTextMessage['responsePlan'];
  if (channel === 'npc') {
    if (targetId === RETIRED_CAMPUS_ID) return fail('该联系人已停用');
    if (targetId === controlledPerson(s)) return fail('该人物现在由玩家控制，请切换到她的手机或使用主角之间的短信');
    if (!contactFor(s, who, targetId)) return fail('请先认识此人并保存联系人');
    responderId = targetId;
  } else {
    let group = social.groups.find(g => g.id === targetId && g.owner === who);
    if (group?.leftAfter !== undefined) return fail('你已经退出这个群聊');
    if (!group && who === 'renako' && targetId === WATANARE_GROUP_ID) {
      group = { id: WATANARE_GROUP_ID, owner: 'renako', name: WATANARE_GROUP_NAME, memberIds: [...WATANARE_QUINTET_IDS], requestId: RENAKO_BUILTIN_GROUP_REQUEST_ID, joinedAt: 0, joinedAfter: 0 };
      social.groups.push(group);
    }
    if (!group) return fail('尚未接受这个群的邀请');
    // Residents who are controllable protagonists are not sampled as background NPCs.
    const candidates = group.custom
      // Own groups: members who are still her contacts (including other protagonists); someone with no known schedule can still read the phone.
      ? group.memberIds.filter(i => i !== RETIRED_CAMPUS_ID && i !== controlledPerson(s) && i !== who && i !== 'protagonist-' + who && groupContactFor(s, who, i) && residentPresence(i, s.clock, s.npcProfessions?.people[i]?.majorId, s.weather)?.available !== false)
      : group.memberIds.filter(i => i !== controlledPerson(s) && residentPresence(i, s.clock, s.npcProfessions?.people[i]?.majorId, s.weather)?.available);
    const mentioned = candidates.filter(i => {
      const label = residentById(i)?.name ?? groupContactFor(s, who, i)?.name ?? (i.startsWith('protagonist-') && isProtagonistId(i.slice(12)) ? protagonistName(s, i.slice(12) as ProtagonistId) : '');
      const short = label.length > 2 ? label.slice(-2) : label;
      return (!!label && command.text.includes(label)) || (short.length >= 2 && command.text.includes(short));
    });
    const maxResponders = Math.min(5, candidates.length);
    const randomCount = candidates.length ? 1 + hash(requestId + ':count') % maxResponders : 0;
    const targetCount = Math.min(maxResponders, Math.max(randomCount, mentioned.length));
    const pool = [...candidates].filter(i => !mentioned.includes(i))
      .sort((a, b) => hash(requestId + ':' + a) - hash(requestId + ':' + b) || a.localeCompare(b));
    const selected = [...mentioned, ...pool].slice(0, targetCount);
    responsePlan = selected.map(id => ({id, status: 'pending'}));
    responderId = selected[0] ?? null;
  }
  if (social.messages.length >= 10000) return fail('短信记录已满，请先导出存档');
  social.messages.push({ id: 'npc:' + requestId, owner: who, channel, targetId, direction: 'outgoing', speakerId: who,
    responderId, text: command.text, at: gameMinute(s), ...(channel==='group'?{unreadFor:groupRecipients(social,targetId,who)}:{}), replyTo: null, status: responderId ? 'pending' : 'silent', ...(responsePlan ? {responsePlan} : {}) });
}

/** Members picked for a reply but no longer in the chat stay silent; answered lines are kept. */
function silencePending(social: NpcPhoneState, who: ProtagonistId, groupId: string, drop: (personId: string) => boolean): void {
  for (const m of social.messages) {
    if (m.owner !== who || m.channel !== 'group' || m.targetId !== groupId || m.direction !== 'outgoing' || !m.responsePlan) continue;
    for (const p of m.responsePlan) if (p.status === 'pending' && drop(p.id)) p.status = 'silent';
    const pending = m.responsePlan.find(p => p.status === 'pending');
    m.responderId = pending?.id ?? null;
    m.status = pending ? 'pending' : m.responsePlan.some(p => p.status === 'answered') ? 'answered' : 'silent';
  }
}
function groupMemberCandidate(s: WorldState, who: ProtagonistId, personId: string): string {
  if (personId === RETIRED_CAMPUS_ID) return fail('该联系人已停用');
  if (personId === controlledPerson(s) || personId === who || personId === 'protagonist-' + who) return fail('你本身就在这个群聊里');
  const contact = groupContactFor(s, who, personId);
  if (!contact) return fail('只能拉已保存的联系人进群');
  return npcIdForContact(contact);
}
function manageGroup(s: WorldState, social: NpcPhoneState, who: ProtagonistId, command: Extract<NpcPhoneCommand, { type: 'group_manage' }>): void {
  if (command.op === 'create') {
    const own = social.groups.filter(g => g.owner === who && g.custom);
    if (own.filter(g => g.leftAfter === undefined).length >= CUSTOM_GROUP_LIMITS.active) return fail(`最多同时保留 ${CUSTOM_GROUP_LIMITS.active} 个自建群`);
    if (own.length >= CUSTOM_GROUP_LIMITS.records) return fail('自建群记录已满');
    const memberIds = command.memberIds.map(i => groupMemberCandidate(s, who, i));
    const next = 1 + Math.max(0, ...own.map(g => Number(CUSTOM_GROUP_ID.exec(g.id)?.[2] ?? 0)));
    social.groups.push({ id: `mine-${who}-${next}`, owner: who, name: command.name!, memberIds, requestId: 'created',
      joinedAt: gameMinute(s), joinedAfter: social.messages.length, custom: true });
    return;
  }
  const group = social.groups.find(g => g.owner === who && g.id === command.groupId);
  const active = group && activeGroups(social, who).some(g => g.id === group.id) ? group : undefined;
  if (!active && !(command.op === 'leave' && who === 'renako' && command.groupId === WATANARE_GROUP_ID && !group)) return fail('你不在这个群聊里');
  if (command.op === 'leave') {
    const at = social.messages.length;
    if (active) active.leftAfter = at;
    // The built-in quintet has no stored record until first use; leaving stores one so it stays left.
    else social.groups.push({ id: WATANARE_GROUP_ID, owner: 'renako', name: WATANARE_GROUP_NAME, memberIds: [...WATANARE_QUINTET_IDS], requestId: RENAKO_BUILTIN_GROUP_REQUEST_ID, joinedAt: 0, joinedAfter: 0, leftAfter: at });
    for (const m of social.messages) if (m.channel === 'group' && m.targetId === command.groupId && m.unreadFor?.includes(who)) m.unreadFor = m.unreadFor.filter(p => p !== who);
    silencePending(social, who, command.groupId!, () => true);
    return;
  }
  if (!active!.custom) return fail('这个群的成员和群名由群里的人决定，你只能选择退出');
  if (command.op === 'rename') { active!.name = command.name!; return; }
  if (command.op === 'add') {
    const memberIds = command.memberIds.map(i => groupMemberCandidate(s, who, i));
    if (memberIds.some(i => active!.memberIds.includes(i))) return fail('这位联系人已经在群里');
    if (active!.memberIds.length + memberIds.length > CUSTOM_GROUP_LIMITS.members) return fail(`自建群最多 ${CUSTOM_GROUP_LIMITS.members} 位联系人`);
    active!.memberIds.push(...memberIds);
    return;
  }
  const removed = command.memberIds[0]!;
  if (!active!.memberIds.includes(removed)) return fail('这位联系人不在群里');
  active!.memberIds = active!.memberIds.filter(i => i !== removed);
  silencePending(social, who, active!.id, i => i === removed);
}

export function npcReplySource(s: WorldState, messageId: string): NpcTextMessage {
  const source = s.protagonists?.npcPhone?.messages.find(m => m.id === messageId);
  if (!source || source.owner !== activeProtagonist(s) || source.direction !== 'outgoing' || source.replyTo !== null || !source.responderId && !source.responsePlan?.length) return fail('短信回复来源无效');
  if (source.responderId && source.responderId === controlledPerson(s)) return fail('该人物现在由玩家控制，不再自动回复');
  return source;
}
function npcSmsForPrompt({ channel, targetId, speakerId, direction, text, at }: NpcTextMessage) {
  return { channel, targetId, speakerId, direction, text, at };
}

export function npcPhoneReplyContext(s: WorldState, messageId: string) {
  const source = npcReplySource(s, messageId), social = s.protagonists!.npcPhone!;
  if (source.status !== 'pending') return fail('这条短信已经处理');
  const actorId = source.responderId!, resident = residentById(actorId), contact = (source.channel === 'group' ? groupContactFor : contactFor)(s, source.owner, actorId);
  const meeting = social.meetings.find(m => m.owner === source.owner && m.npcId === actorId);
  const presence = residentPresence(actorId, s.clock, s.npcProfessions?.people[actorId]?.majorId, s.weather);
  const privateAppointment = residentSocialAgendaPresence(s,actorId);
  const residentAnchor = scenePersonAnchors.find(a => a.id === presence?.anchorId);
  const residentArea = residentAnchor ? getSceneArea(residentAnchor.x, residentAnchor.z) : null;
  let promptBudget = 8000;
  const thread = social.messages.filter(m => m.id !== source.id && m.channel === source.channel && m.targetId === source.targetId && (source.channel === 'group' || m.owner === source.owner)).slice(-24).reverse().filter(m => { promptBudget -= m.text.length + 150; return promptBudget >= 0; }).reverse();
  const anchor = meeting ? residentAnchor ?? scenePersonAnchors.find(a => {
    const person = s.scene && getScenePeople(s.scene, s.contacts, s.clock, hiddenProtagonistPersons(s)).find(p => p.id === actorId);
    return person && a.locationId === person.locationId;
  }) : undefined;
  const ownBonds = s.npcWorld?.campusBonds?.filter(b => b.from === actorId);
  const ownGroup = source.channel === 'group' && isCustomGroupId(source.targetId) ? social.groups.find(g => g.owner === source.owner && g.id === source.targetId) : undefined;
  const groupDef = ownGroup ?? (source.channel === 'group' ? residentGroupById(source.targetId) : undefined);
  const baseGroupMembers = source.channel === 'group'
    ? (groupDef?.memberIds ?? residentCast.map(r => r.id)).map(memberId => ({ id: memberId, name: residentById(memberId)?.name ?? groupContactFor(s, source.owner, memberId)?.name ?? memberId }))
    : [];
  const extraGroupProtagonists = source.channel === 'group'
    ? social.groups.filter(g => g.id === source.targetId && g.leftAfter === undefined && !baseGroupMembers.some(m => m.id === PROTAGONIST_PERSON_IDS[g.owner])).map(g => ({ id: g.owner, name: protagonistNames[g.owner] }))
    : [];
  return {
    task: 'reply_to_npc_sms', actor: { id: actorId, name: resident?.name ?? contact?.name ?? meeting?.name,
      ...(ownBonds?.length ? { currentRelationships: ownBonds.map(b => ({
        person: residentById(b.to)!.name, attitude: b.label, affinity: b.affinity, reason: b.reason,
      })) } : {}),
      worldbook: resident?.profile ?? contact?.summary ?? meeting?.summary, publicProfile: resident?.publicProfile ?? null,
      bond: contact ? affinityRelation(contact.affinity, contactRelationNote(contact)) : null,
    },
    sender: { id: source.owner, name: protagonistName(s, source.owner) },
    message: npcSmsForPrompt(source), clock: s.clock, minute: gameMinute(s),
    invitation: pendingSmsInvitationContext(s, messageId),
    location: privateAppointment
      ? { locationId:privateAppointment.phase==='present'?privateAppointment.locationId:null,
        destinationId:privateAppointment.locationId,
        activity:privateAppointment.phase==='present'?'已经抵达约定地点':privateAppointment.detail,
        available:privateAppointment.phase==='present', position:null }
      : presence ? { ...presence, locationId: residentArea ? sceneLocationId(residentArea.id) : presence.locationId,
        position: residentAnchor ? { x:residentAnchor.x+.6,z:residentAnchor.z+.6 } : null }
      : { locationId: anchor?.id ?? null, activity: '未记录当前行程', available: null },
    privateAppointments:(s.protagonists?.socialInvitations??[])
      .filter(row=>agendaTargetResident(s,row)===actorId)
      .slice(-8).map(appointmentForSms),
    // Only this NPC's face-to-face words and this one thread. No global story,
    // weekly summary, player journal, other protagonist, or other NPC's DM.
    knownDialogue: social.evidence.filter(e => e.owner === source.owner && e.npcId === actorId).slice(-12)
      .map(({ speaker, text, at }) => ({ speaker, text, at })),
    priorReceivedMessages: source.channel === 'npc' && contact
      ? s.phone.filter(m => m.npcId === contact.id && !social.messages.some(row => row.id === m.id)).slice(-12)
        .map(({ text, at }) => ({ text: text.slice(0,1000), at }))
      : [],
    messages: thread.map(npcSmsForPrompt),
    ...(source.channel === 'npc' ? { stickers: phoneStickerSuggestions(resident?.name ?? contact?.name ?? meeting?.name) } : {}),
    group: source.channel === 'group' ? { id: source.targetId, name: groupDef?.name ?? MAJO_GROUP_NAME,
      members: [...baseGroupMembers, ...extraGroupProtagonists],
      stickers: GROUP_STICKER_TOKENS,
      ...(ownGroup ? { createdBy: protagonistName(s, source.owner) } : {}),
      ...(ownGroup ? { note: '成员彼此不一定相熟。' } : {}) } : null,
  };
}

export function applyNpcPhoneReply(state: WorldState, messageId: string, raw: string | null, responderId?: string): WorldState {
  const s = enableProtagonists(state), source = npcReplySource(s, messageId), social = ensure(s);
  const reply = raw === null ? null : text(raw);
  if (source.responsePlan && !responderId) return fail('群聊回复缺少人物 ID');
  const actorId = responderId ?? source.responderId!;
  const decision = source.responsePlan?.find(p => p.id === actorId);
  if (source.responsePlan && !decision || !source.responsePlan && actorId !== source.responderId) return fail('回复人物不在本轮计划中');
  const existing = social.messages.find(m => m.replyTo === messageId && m.speakerId === actorId);
  const status = decision?.status ?? source.status;
  if (status !== 'pending') {
    if (status === 'silent' ? reply !== null : existing?.text !== reply) return fail('重复短信回复内容不一致');
    return s;
  }
  if (actorId !== source.responderId) return fail('群聊回复顺序不一致');
  if (reply !== null) {
    if (social.messages.length >= 10000 || source.channel === 'npc' && s.phone.length >= 200) return fail('短信收件已满');
    social.messages.push({ id: source.id + ':reply' + (source.responsePlan ? ':' + actorId : ''), owner: source.owner, channel: source.channel, targetId: source.targetId,
      direction: 'incoming', speakerId: actorId, responderId: null, text: reply, at: gameMinute(s), replyTo: source.id, status: 'answered', ...(source.channel==='group'?{unreadFor:groupRecipients(social,source.targetId)}:{}) });
    // DMs use the personal inbox. Group history is shared; read status is not.
    if (source.channel === 'npc') s.phone.push({ id: source.id + ':reply', npcId: contactFor(s, source.owner, source.targetId)!.id, text: reply, read: false,
      at: '第 ' + s.clock.day + ' 天 ' + String(s.clock.hour).padStart(2, '0') + ':' + String(s.clock.minute).padStart(2, '0') });
  }
  if (decision) {
    decision.status = reply === null ? 'silent' : 'answered';
    source.responderId = source.responsePlan!.find(p => p.status === 'pending')?.id ?? null;
    source.status = source.responderId ? 'pending' : source.responsePlan!.some(p => p.status === 'answered') ? 'answered' : 'silent';
  } else source.status = reply === null ? 'silent' : 'answered';
  // A manual reply may cover several short consecutive messages. Avoid leaving
  // older unsent-to-model segments perpetually pending in the persisted thread.
  // For groups preserve already-answered members while silencing only decisions
  // that were never generated. All other chats and owners remain isolated.
  const index = social.messages.indexOf(source);
  for (const prior of social.messages.slice(0, index)) {
    if (s.livehouse?.invitations.some(i => i.messageId === prior.id && i.status === 'pending')) continue;
    if (prior.direction !== 'outgoing' || prior.replyTo !== null ||
        prior.owner !== source.owner || prior.channel !== source.channel ||
        prior.targetId !== source.targetId || prior.status !== 'pending') continue;
    if (prior.responsePlan) {
      for (const candidate of prior.responsePlan) if (candidate.status === 'pending') candidate.status = 'silent';
      prior.responderId = null;
      prior.status = prior.responsePlan.some(candidate => candidate.status === 'answered') ? 'answered' : 'silent';
    } else {
      // A direct NPC send must retain its stable responderId for save parsing.
      prior.status = 'silent';
    }
  }
  s.protagonists!.revision++;
  return s;
}

/**
 * A text an NPC sends during a story turn is delivered to the inbox; record it in
 * the contact's thread as well. Replies typed later in the same game minute then
 * sort after it instead of jumping above it, and the NPC's reply context sees it.
 */
export function recordStoryTexts(state: WorldState, turnId: string, texts: GeneratedStory['phoneMessages']): WorldState {
  if (!state.protagonists || !texts.length) return state;
  const who = activeProtagonist(state), person = personState(state, who);
  const known = new Set(state.protagonists.npcPhone?.messages.map(m => m.id));
  const rows = texts.flatMap((m, index) => {
    const messageId = `${turnId}:phone:${index}`, inbox = person.phone.find(r => r.id === messageId);
    const contact = person.contacts.find(c => c.id === m.npcId && safeContact(c));
    return inbox && contact && !known.has(messageId) ? [{ id: messageId, personId: npcIdForContact(contact), text: inbox.text, at: inboxMinute(inbox.at) }] : [];
  });
  if (!rows.length) return state;
  const s = enableProtagonists(state), social = ensure(s);
  if (social.messages.length + rows.length > 10000) return fail('短信历史达到存档上限');
  for (const row of rows) social.messages.push({ id: id(row.id), owner: who, channel: 'npc', targetId: id(row.personId), direction: 'incoming',
    speakerId: row.personId, responderId: null, text: row.text, at: row.at, replyTo: null, status: 'answered' });
  s.protagonists!.revision++;
  return s;
}

/**
 * Commit model-developed, two-speaker NPC SMS as real game messages in one
 * versioned phone transaction. Each pair is an outgoing protagonist message
 * with its NPC reply, so existing save validation, inboxes and story context
 * continue to use the same authoritative format.
 */
export function appendPeekChat(s: WorldState, who: ProtagonistId, npcId: string,
  turns: {speaker:'protagonist'|'npc';text:string}[], requestId: string): void {
  if (who !== activeProtagonist(s)) return fail('只能为当前主角发展手机聊天');
  const contact = contactFor(s, who, npcId);
  if (!contact) return fail('尚未和此人交换联系方式');
  if(reservedPeekIdentity(npcId)||reservedPeekIdentity(contact.name))return fail('请查看本人的实际设备');
  if (!Array.isArray(turns) || turns.length < 2 || turns.length > 6 || turns.length % 2 !== 0)
    return fail('双方短信必须为一至三轮完整对话');
  for (let i=0;i<turns.length;i++) {
    const row=turns[i]!;
    if (row.speaker !== (i%2===0?'protagonist':'npc') || row.text.length > 180) return fail('双方短信格式无效');
    text(row.text,180);
  }
  const social=ensure(s), pairs=turns.length/2;
  if (social.messages.length+turns.length > 10000) return fail('短信历史达到存档上限');
  if (s.phone.length+pairs > 200) return fail('短信收件箱已满');
  const at=gameMinute(s);
  const stamp='第 '+s.clock.day+' 天 '+String(s.clock.hour).padStart(2,'0')+':'+String(s.clock.minute).padStart(2,'0');
  // Any older pending request in this exact thread is superseded by the
  // model's completed conversation, except for an unanswered band invitation.
  for (const previous of social.messages) {
    if (previous.owner!==who || previous.channel!=='npc' || previous.targetId!==npcId
      || previous.direction!=='outgoing' || previous.status!=='pending'
      || s.livehouse?.invitations.some(invite=>invite.messageId===previous.id && invite.status==='pending')) continue;
    previous.status='silent';
  }
  for (let i=0;i<turns.length;i+=2) {
    const sent=turns[i]!,received=turns[i+1]!,sentId='npc:peek:'+requestId+':'+(i/2),replyId=sentId+':reply';
    social.messages.push({id:sentId,owner:who,channel:'npc',targetId:npcId,direction:'outgoing',
      speakerId:who,responderId:npcId,text:sent.text,at,replyTo:null,status:'answered'});
    social.messages.push({id:replyId,owner:who,channel:'npc',targetId:npcId,direction:'incoming',
      speakerId:npcId,responderId:null,text:received.text,at,replyTo:sentId,status:'answered'});
    s.phone.push({id:replyId,npcId:contact.id,text:received.text,read:false,at:stamp});
  }
}

/** Only this viewer's contacts, plus their actual ongoing encounter. Viewing is not a contact exchange. */
export function npcPeekPeople(s:WorldState) {
  const owner=activeProtagonist(s), social=s.protagonists?.npcPhone, current=s.scene?.encounterId;
  const targets=new Map<string,{id:string; name:string; about:string; contact:boolean}>(), contactIds=new Map<string,string>();
  const last=new Map<string,{at:number;order:number}>();let order=0;
  for(const c of s.contacts){
    const id=npcIdForContact(c);
    if(id===RETIRED_CAMPUS_ID||!safeContact(c)||reservedPeekIdentity(id)||reservedPeekIdentity(c.name))continue;
    targets.set(id,{id,name:c.name,about:c.summary.slice(0,500),contact:true});contactIds.set(c.id,id);
  }
  const encounter=current ? worldSceneRoster(s).find(r=>r.person.id===current && r.canTalk && r.distance<=7 && !r.person.protagonistId)?.person : undefined;
  if(encounter && !targets.has(encounter.id) && !reservedPeekIdentity(encounter.id) && !reservedPeekIdentity(encounter.name)){
    targets.set(encounter.id,{id:encounter.id,name:'眼前的人',about:encounter.identity,contact:false});
  }
  const note=(id:string|undefined,at:number)=>{if(id && targets.has(id) && at>=(last.get(id)?.at??-1))last.set(id,{at,order:++order});};
  for(const m of s.phone)note(contactIds.get(m.npcId),inboxMinute(m.at));
  for(const m of social?.messages??[])if(m.owner===owner && m.channel==='npc')note(m.targetId,m.at);
  return [...targets.values()].sort((a,b)=>Number(b.id===encounter?.id)-Number(a.id===encounter?.id)||
    (last.get(b.id)?.at??-1)-(last.get(a.id)?.at??-1)||(last.get(b.id)?.order??-1)-(last.get(a.id)?.order??-1));
}

/** Group chats the active protagonist is in now, for free-text sends and prompts. */
export function ownPhoneGroups(s: WorldState) {
  const who = activeProtagonist(s), social = s.protagonists?.npcPhone ?? empty();
  return activeGroups(social, who).map(g => ({ id: g.id, name: g.name, custom: !!g.custom,
    members: g.memberIds.map(i => ({ id: i, name: groupContactFor(s, who, i)?.name ?? residentById(i)?.name ?? i })) }));
}
export function npcPhoneView(s: WorldState, who: ProtagonistId) {
  const social = s.protagonists?.npcPhone ?? empty();
  const ownGroups = activeGroups(social, who);
  return {
    contacts: personState(s, who).contacts.filter(safeContact).map(c => ({ id: npcIdForContact(c), contactId: c.id, name: c.name })),
    groupContacts: personState(s, who).contacts
      .filter(c => npcIdForContact(c) !== RETIRED_CAMPUS_ID && npcIdForContact(c) !== controlledPerson(s) && c.id !== 'protagonist-' + who)
      .map(c => ({ id: npcIdForContact(c), contactId: c.id, name: c.name })),
    requests: social.requests.filter(q => q.owner === who).map(q => ({ ...q, name: social.meetings.find(m => m.owner === who && m.npcId === q.npcId)?.name ?? q.npcId })),
    groups: ownGroups.map(g => ({ id: g.id, name: g.name, custom: !!g.custom,
      members: g.memberIds.map(i => ({ id: i, name: residentById(i)?.name ?? groupContactFor(s, who, i)?.name ?? i })),
      memberCount: g.memberIds.length + social.groups.filter(member => member.id === g.id && member.leftAfter === undefined && !g.memberIds.includes(PROTAGONIST_PERSON_IDS[member.owner] ?? '')).length })),
    messages: social.messages.filter((m, index) => m.owner === who && m.channel === 'npc' || m.channel === 'group' && ownGroups.some(g => g.owner === who && g.id === m.targetId && g.joinedAfter <= index)).map(m => ({ ...m,
      direction: m.direction === 'outgoing' && m.owner === who ? 'outgoing' : 'incoming',
      speakerName: m.direction === 'outgoing' ? (m.owner === who ? '我' : protagonistName(s, m.owner)) : residentById(m.speakerId)?.name ?? groupContactFor(s, who, m.speakerId)?.name ?? m.speakerId })),
  };
}

export function contactProposalContext(s: WorldState) {
  const who = activeProtagonist(s), social = s.protagonists?.npcPhone;
  const meeting = social?.meetings.find(m => m.owner === who && m.npcId === s.scene?.encounterId && nearbyEncounterPerson(s, m.npcId));
  return meeting ? { npcId: meeting.npcId, name: meeting.name, worldbook: residentById(meeting.npcId)?.profile ?? meeting.summary,
    hasContact: !!contactFor(s, who, meeting.npcId), canInviteGroup: !!residentGroupForNpc(meeting.npcId) && !!contactFor(s, who, meeting.npcId),
    evidence: social!.evidence.filter(e => e.owner === who && e.npcId === meeting.npcId && e.speaker === 'npc').slice(-4).map(e => ({ evidenceId: e.turnId, quote: e.text })) } : null;
}

