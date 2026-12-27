import { parseLeisureAction } from './leisure';
import { validBuild } from './edogawa';
import { isConfessionStatus } from './affinity-tiers';
import { MAX_STORY_ITEM_TYPES, parseStoryItemDetails, storyItemId } from './story-items';
import { parseCampusBond, MAX_STORY_NPCS, parseStoryNpcDetails, storyNpcId, type StoryNpcDetails } from './npc-world';
import { allResidentCast } from './npc-cast';
import { ownPhoneGroups, parseNpcPhoneCommand } from './npc-phone';
import { activeProtagonist, protagonistNames } from './protagonist-world';
import { equipmentCatalog, getEquipmentItem } from './equipment';
import type { StoryAction, WorldState } from '../frontend/types';
import { sceneLandmarks } from '../frontend/scene-layout';
import { internationalPlaces } from './california';
import { beijingPlaces } from './beijing';
import { isProtagonistId } from './dual-protagonists';
import { getInteriorPeopleForValidation, sceneLocationId } from './scene-context';
import { TSUKINOMORI_GATE_ID } from '../frontend/character-appearance';
import { campusInteriors, novelScenePlaces, soyoBassPractice } from './campus-interiors';
import { getAcademicSubjectById } from './academics';
import { isSocialSkillId, type SocialDeviation } from './social-skills';
import { residentEncounterCityBlock, worldScenePeople, worldScenePosition, worldScenePresence, worldSceneRoster } from './world-presence';
import { personState } from './protagonist-world';
import { getConvenienceShelfItem, getInventoryCatalog, getServiceTakeawayItem, getStoreItem, sceneGiftItems, stationeryCatalog } from './convenience-store';
import { isEquipmentSlot, canEquipItem } from './equipment';
import { isCafeStoryItem } from './margo-cafe-menu';
import { COURT_OBSERVE_ID, COURT_OBSERVE_MAX_MINUTES, courtObservationKnowledgeCap, locationServiceCatalog } from './location-services';
import { agendaTargetProtagonist, parseAgendaDraft, socialMinute } from './social-agenda';
import { sceneGiftOffers } from './scene-gifts';
import { npcGiftOpportunity } from './npc-gift-traits';
import { validateCourtDocketOffers, validateCourtSpecial, validateCourtOpen, validateCourtFeeQuote, validateCourtStep, validateCourtAssist, validateCourtSettlement, validateCourtFulfillment, validateCourtFinish } from './courtroom';

export const STORY_ACTION_LIMITS = {
  actions: 20, minutes: 10080, studyMinMinutes: 15, studyMaxMinutes: 240,
  quantity: 20, relationshipDelta: 20, activityDelta: 100,
  balanceDelta: 100000, foodEnergyDelta: 20000, transferCents: 10_000_000,
} as const;

function invalid(path: string): never { throw new Error(`剧情行动无效：${path}。本轮正文、消息和状态均未写入。`); }
function record(value: unknown, keys: readonly string[], path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid(path);
  const own = Object.keys(value);
  if (own.length !== keys.length || own.some(key => !keys.includes(key))) return invalid(`${path} 字段`);
  return value as Record<string, unknown>;
}
function text(value: unknown, max: number, path: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max || value.includes('\u0000')) return invalid(path);
  return value.trim();
}
function number(value: unknown, min: number, max: number, path: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) return invalid(path);
  return value;
}
const destinationIds = new Set([...sceneLandmarks.map(item => sceneLocationId(item.id)), ...novelScenePlaces.map(item => item.id), ...internationalPlaces.map(place => place.id), ...beijingPlaces.map(place => place.id)]);
function destination(value: unknown, path: string): string {
  if (typeof value !== 'string' || !destinationIds.has(value)) return invalid(path);
  return value;
}

/** A previous speaker stays in this conversation only until the next move.
 * Project just that participant for the ordinary roster check without changing the UI focus. */
export function storyParticipant(state: WorldState, actions: readonly unknown[], index: number, targetId: string) {
  const personId = state.contacts.find(c => c.id === targetId)?.sourcePersonId ?? targetId;
  let view = state;
  for (let i = index - 1; i >= 0; i--) {
    const prior = actions[i] as StoryAction; // Earlier entries have already passed validation.
    if (prior.type === 'travel' || prior.type === 'go_home' || prior.type === 'enter_interior') break;
    if (prior.type !== 'talk' || prior.personId !== personId) continue;
    const scene = worldScenePresence(state);
    if (scene) view = { ...state, scene: { ...scene, encounterId: personId } };
    break;
  }
  return worldSceneRoster(view).find(row => row.canTalk &&
    (row.person.id === personId || row.person.contactId === targetId))?.person;
}

/** A narrow action language; no dynamic keys, arbitrary object patches, or executable model data. */
export function validateStoryActions(value: unknown, state: WorldState, replayTurnId?: string): StoryAction[] {
  if (!Array.isArray(value) || value.length > STORY_ACTION_LIMITS.actions) return invalid(`每轮最多 ${STORY_ACTION_LIMITS.actions} 项行动`);
  if (value.filter(item => !!item && typeof item === 'object' && ((item as Record<string, unknown>).type === 'social_skill' || (item.type === 'leisure' && item.kind === 'reflect'))).length > 3)
    return invalid('每轮最多三次社交技能练习');
  if (value.filter(item => !!item && typeof item === 'object' && (item as Record<string, unknown>).type === 'exchange_contact').length > 5)
    return invalid('每轮最多直接交换五位新联系人的号码');
  if (value.filter(item => !!item && typeof item === 'object' && (item as Record<string, unknown>).type === 'social_invite').length > 6)
    return invalid('每轮最多六项邀约');
  if(value.filter(v=>v?.type==='talent_award').length>3)return invalid('每轮最多三次天赋奖励');
  if(value.filter(v=>v?.type==='talent_use').length>3)return invalid('每轮最多三项天赋实践');
  const storyItems = new Map(state.storyItems?.map(row => [row.itemId, row.definition]));
  const knownItem = (itemId: string) => storyItems.has(itemId) || !!getStoreItem(itemId);
  const receivedSceneItems = new Set<string>();
  const storyNpcs = new Map<string, StoryNpcDetails>(state.npcWorld?.npcs.map(row => [row.npcId, row.definition]));
  const createdThisTurn = (personId: unknown, before: number) => value.slice(0, before).some(prior => !!prior && typeof prior === 'object' &&
    (prior as Record<string, unknown>).type === 'create_npc' && (prior as Record<string, unknown>).npcId === personId);
  const takenNames = () => new Set([...Object.values(protagonistNames), ...state.contacts.map(row => row.name.trim()),
    ...allResidentCast.flatMap(row => [row.name, ...row.aliases]), ...getInteriorPeopleForValidation(TSUKINOMORI_GATE_ID).map(row => row.name),
    ...[...storyNpcs.values()].map(row => row.name)]);
  const seenNpcTraitGifts = new Set<string>();
  const courtObservations = value.filter(item => !!item && typeof item === 'object' &&
    (item as Record<string, unknown>).type === 'service' &&
    (item as Record<string, unknown>).serviceId === COURT_OBSERVE_ID);
  if (courtObservations.length > 1) return invalid('本轮法院旁听只能提交一次指定时长，程序会分段结算');

  const courtActions = value.filter(item => !!item && typeof item === 'object' &&
    /^court_(?:docket|special|open|quote|step|assist|finish|settlement|fulfill)$/.test(String((item as Record<string,unknown>).type)))
    .map(item => String((item as Record<string,unknown>).type));
  // A fresh insight or an explicit Sherry handover may be settled in the same response.
  const allowedPair = courtActions.length === 2 &&
    ((courtActions[0] === 'court_step' || courtActions[0] === 'court_assist') && courtActions[1] === 'court_finish');
  if (courtActions.length > 2 || (courtActions.length === 2 && !allowedPair))
    return invalid('同一轮仅允许单项庭审操作，或庭审进展/正式接手后立即结案');
  return value.map((raw, index) => {
    const path = `行动 ${index + 1}`;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return invalid(path);
    switch ((raw as Record<string, unknown>).type) {
      case 'equip':
      case 'unequip': {
        const hasSlot = Object.hasOwn(raw, 'slot');
        const item = record(raw, ['type', 'itemId', ...(hasSlot ? ['slot'] : [])], path);
        const itemId = text(item.itemId, 100, path + '.itemId');
        if (getEquipmentItem(itemId)) {
          if (hasSlot && item.slot !== null && item.slot !== 'special') return invalid(path + '.slot');
          return { type: item.type as 'equip' | 'unequip', itemId,
            ...(hasSlot ? { slot: item.slot as import('./equipment').EquipmentSlot | null } : {}) };
        }
        if (!getStoreItem(itemId)?.equipmentKind) return invalid(path + '.itemId');
        if (item.type === 'unequip') return { type: 'unequip', itemId };
        const slot = hasSlot ? item.slot : 'permanent-1';
        if (slot !== null && (!isEquipmentSlot(slot) || !canEquipItem(itemId, slot))) return invalid(path + '.slot');
        return { type: 'equip', itemId, slot: slot as import('./equipment').EquipmentSlot | null };
      }
      case 'enter_interior': {
        const item = record(raw, ['type', 'roomId'], path);
        return { type: 'enter_interior', roomId: destination(item.roomId, path + ' 住宅') };
      }
      case 'go_home': {
        record(raw, ['type'], path);
        return { type: 'go_home' };
      }
      case 'talk': {
        // Same check as the talk button: the person must be here and able to talk right now.
        const item = record(raw, ['type', 'personId'], path);
        const personId = text(item.personId, 100, `${path} 搭话对象`);
        // After a move in the same turn, presence is checked when the actions settle in order.
        const movedFirst = value.slice(0, index).some(prior => !!prior && typeof prior === 'object' &&
          ['travel', 'go_home', 'enter_interior', 'create_npc'].includes(String((prior as Record<string, unknown>).type)));
        if (replayTurnId || movedFirst) return { type: 'talk', personId };
        const scene = worldScenePresence(state);
        const encounterState = scene ? { ...state, scene: { ...scene, encounterId: personId } } : state;
        const person = worldSceneRoster(encounterState).find(row => row.person.id === personId && row.canTalk)?.person;
        if (!person) {
          const away = residentEncounterCityBlock(state, personId);
          return invalid(away ? `${path} ${away}` : `${path} 搭话对象必须是现场人物或同城的已登记常驻人物`);
        }
        return { type: 'talk', personId: person.id };
      }
      case 'exchange_contact': {
        const item = record(raw, ['type', 'npcId', 'consentQuote'], path);
        if (typeof item.npcId !== 'string') return invalid(`${path} 新联系人身份`);
        // The receipt checks replayed actions. New arrivals are checked at the actual exchange.
        if (replayTurnId || (createdThisTurn(item.npcId, index) && !state.contacts.some(contact => contact.id === item.npcId || contact.sourcePersonId === item.npcId)))
          return { type: 'exchange_contact', npcId: item.npcId, consentQuote: text(item.consentQuote, 300, `${path} 对方的确认`) };
        const person = storyParticipant(state, value, index, item.npcId);
        if (!person || person.protagonistId === activeProtagonist(state) || (person.id !== item.npcId && (!person.protagonistId || `protagonist-${person.protagonistId}` !== item.npcId && person.protagonistId !== item.npcId)))
          return invalid(`${path} 双方必须实际见面`);
        const contactKey = person.protagonistId ? `protagonist-${person.protagonistId}` : person.id;
        if (state.contacts.some(contact => contact.id === contactKey || contact.id === person.id || contact.sourcePersonId === person.id))
          return invalid(`${path} 已经交换过联系方式`);
        return { type: 'exchange_contact', npcId: person.id, consentQuote: text(item.consentQuote, 300, `${path} 对方的确认`) };
      }
      case 'group_chat': {
        const item = record(raw, ['type', 'op', 'groupId', 'name', 'memberIds'], path);
        try {
          const command = parseNpcPhoneCommand({ ...item, type: 'group_manage' });
          if (command.type !== 'group_manage') return invalid(`${path} 群聊操作`);
          return { type: 'group_chat', op: command.op, groupId: command.groupId, name: command.name, memberIds: command.memberIds };
        } catch (error) {
          return invalid(`${path} ${error instanceof Error ? error.message.replace(/^联系人与短信：/, '') : '群聊操作'}`);
        }
      }
      case 'send_sms': {
        const item = record(raw, ['type', 'targetId', 'text'], path);
        const justExchanged = value.slice(0, index).some(prior => !!prior && typeof prior === 'object' &&
          (prior as Record<string, unknown>).type === 'exchange_contact' && (prior as Record<string, unknown>).npcId === item.targetId);
        if (typeof item.targetId !== 'string' || !state.contacts.some(row => row.id === item.targetId || row.sourcePersonId === item.targetId) && !justExchanged &&
            !(state.protagonists && ownPhoneGroups(state).some(group => group.id === item.targetId)))
          return invalid(`${path} 短信收件人需要已有联系方式或已在群里`);
        return { type: 'send_sms', targetId: item.targetId, text: text(item.text, 1000, `${path} 短信正文`) };
      }
      case 'social_invite': {
        const hasResponse = Object.hasOwn(raw, 'responseQuote');
        const hasAgenda = Object.hasOwn(raw,'agenda');
        const item = record(raw, ['type', 'targetId', 'source', 'locationId', 'day', 'time', 'message', 'outcome', ...(hasResponse ? ['responseQuote'] : []), ...(hasAgenda ? ['agenda'] : [])], path);
        if(hasAgenda && (item.source !== 'meeting' || item.outcome !== 'accepted')) return invalid(`${path} 私人赴约日程只能随当面明确同意创建`);
        if (item.source !== 'meeting' && item.source !== 'sms') return invalid(`${path} 邀约渠道`);
        if (!['pending', 'accepted', 'declined'].includes(String(item.outcome))) return invalid(`${path} 邀约状态`);
        const targetId = typeof item.targetId === 'string' ? item.targetId : '';
        const contact = state.contacts.find(row => row.id === targetId || row.sourcePersonId === targetId);
        const justExchanged = value.slice(0, index).some(prior => !!prior && typeof prior === 'object' &&
          (prior as Record<string, unknown>).type === 'exchange_contact' && (prior as Record<string, unknown>).npcId === targetId);
        if (item.source === 'sms') {
          if ((!contact && !justExchanged) || item.outcome !== 'pending' || hasResponse) return invalid(`${path} 短信邀约先等待对方回复`);
        } else {
          const person = storyParticipant(state, value, index, targetId);
          const counterpart = person?.protagonistId ? personState(state, person.protagonistId) : null;
          if (!person || (counterpart && (counterpart.locationId !== state.locationId || counterpart.interior?.roomId !== state.interior?.roomId)))
            return invalid(`${path} 当面邀约必须双方实际在场`);
          if (item.outcome !== 'pending' && !hasResponse || item.outcome === 'pending' && hasResponse)
            return invalid(`${path} 邀约回应证据`);
        }
        if (typeof item.locationId !== 'string') return invalid(`${path} 邀约地点`);
        const date = number(item.day, state.clock.day, Math.min(365000, state.clock.day + 90), `${path} 日期`);
        const time = text(item.time, 5, `${path} 时间`);
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return invalid(`${path} 时间格式`);
        const minute = Number(time.slice(0,2)) * 60 + Number(time.slice(3));
        if (date === state.clock.day && minute <= state.clock.hour * 60 + state.clock.minute) return invalid(`${path} 约定时间已过`);
        return { type: 'social_invite', targetId: contact?.id ?? targetId,
          source: item.source, locationId: destination(item.locationId, `${path} 邀约地点`), day: date, time,
          message: text(item.message, 500, `${path} 邀约内容`), outcome: item.outcome as 'pending' | 'accepted' | 'declined',
          ...(hasResponse ? { responseQuote: text(item.responseQuote, 300, `${path} 回应原话`) } : {}),
          ...(hasAgenda ? {agenda:parseAgendaDraft(item.agenda,{day:date,time},socialMinute(state))} : {}) };
      }
      case 'social_agenda': {
        const hasAgenda=Object.hasOwn(raw,'agenda');
        const item=record(raw,['type','invitationId','decision','triggerId','reason',...(hasAgenda?['agenda']:[])],path);
        const invitationId=text(item.invitationId,128,`${path} 邀约 ID`);
        const invitation=state.protagonists?.socialInvitations?.find(row=>row.id===invitationId);
        if(!invitation||invitation.status!=='accepted') return invalid(`${path} 只允许修改真实已同意的邀约`);
        if(agendaTargetProtagonist(state,invitation)===state.protagonists?.accounts.active) return invalid(`${path} 不能替当前玩家控制的主角更改私人决定`);
        if(!['plan','revise','cancel','no_show'].includes(String(item.decision))) return invalid(`${path} 计划决定`);
        const decision=item.decision as 'plan'|'revise'|'cancel'|'no_show';
        if((decision==='plan'||decision==='revise')!==hasAgenda) return invalid(`${path} 计划字段`);
        const triggerId=text(item.triggerId,128,`${path} 变更原因 ID`);
        const reason=text(item.reason,240,`${path} 具体依据`);
        return { type:'social_agenda', invitationId, decision, triggerId, reason,
          ...(hasAgenda ? { agenda: parseAgendaDraft(item.agenda, invitation, socialMinute(state),
            decision==='revise' ? (invitation.agenda?.steps.filter(step=>step.done) ?? []) : []) } : {}) };
      }
      case 'travel': {
        const hasMode = Object.hasOwn(raw, 'mode');
        const item = record(raw, ['type', 'locationId', ...(hasMode ? ['mode'] : [])], path);
        const mode = item.mode;
        if (hasMode && mode !== 'walk' && mode !== 'bike' && mode !== 'tram' && mode !== 'taxi') return invalid(`${path} 出行方式`);
        return { type: 'travel', locationId: destination(item.locationId, `${path} 地点`), ...(mode === 'walk' || mode === 'bike' || mode === 'tram' || mode === 'taxi' ? { mode } : {}) };
      }
      case 'rest': {
        const item = record(raw, ['type', 'minutes', 'kind'], path);
        if (item.kind !== 'sleep' && item.kind !== 'rest' && item.kind !== 'wait') return invalid(`${path} 休息类型`);
        return { type: 'rest', kind: item.kind, minutes: number(item.minutes, 1, STORY_ACTION_LIMITS.minutes, `${path} 分钟`) };
      }
      case 'instrument_work': {
        const item = record(raw, ['type', 'target', 'before', 'build', 'care', 'price'], path);
        if (typeof item.target !== 'string' || typeof item.before !== 'string' || !validBuild(item.build) || typeof item.care !== 'boolean')
          return invalid('乐器工单格式无效');
        return { type: 'instrument_work', target: item.target, before: item.before, build: item.build, care: item.care, price: number(item.price, 0, 1_000_000, '工单金额') };
      }
      case 'service': {
        const hasDuration = Object.hasOwn(raw, 'minutes');
        const hasKnowledge = Object.hasOwn(raw, 'knowledgeGain');
        const item = record(raw, ['type', 'serviceId', ...(hasDuration ? ['minutes'] : []),
          ...(hasKnowledge ? ['knowledgeGain'] : [])], path);
        if (typeof item.serviceId !== 'string' ||
          !locationServiceCatalog.some(service => service.id === item.serviceId && !service.reveal))
          return invalid(`${path} 地点服务`);
        if ((hasDuration || hasKnowledge) && item.serviceId !== COURT_OBSERVE_ID)
          return invalid(`${path} 只有法院旁听支持指定服务时长和知识奖励`);
        if (hasDuration !== hasKnowledge)
          return invalid(`${path} 法院旁听指定分钟数时必须同时给出知识奖励`);
        if (!hasDuration) return { type: 'service', serviceId: item.serviceId };
        const minutes = number(item.minutes, 1, COURT_OBSERVE_MAX_MINUTES, `${path} 旁听分钟数`);
        const knowledgeGain = number(item.knowledgeGain, 0, courtObservationKnowledgeCap(minutes), `${path} 旁听知识收益`);
        return { type: 'service', serviceId: item.serviceId, minutes, knowledgeGain };
      }
      case 'buy':
      case 'pack': {
        const item = record(raw, ['type', 'itemId', 'quantity'], path);
        if (typeof item.itemId !== 'string') return invalid(`${path} 商品`);
        const elsewhere = item.type === 'buy' && (stationeryCatalog.some(product => product.id === item.itemId) || isCafeStoryItem(state, item.itemId));
        if (!getConvenienceShelfItem(item.itemId) && !elsewhere) return invalid(`${path} 商品`);
        const quantity = number(item.quantity, 1, STORY_ACTION_LIMITS.quantity, `${path} 数量`);
        return item.type === 'buy' ? { type: 'buy', itemId: item.itemId, quantity } : { type: 'pack', itemId: item.itemId, quantity };
      }
      case 'takeaway': {
        const item = record(raw, ['type', 'serviceId', 'quantity'], path);
        if (typeof item.serviceId !== 'string' || !getServiceTakeawayItem(item.serviceId)) return invalid(`${path} 打包餐点`);
        return { type: 'takeaway', serviceId: item.serviceId, quantity: number(item.quantity, 1, STORY_ACTION_LIMITS.quantity, `${path} 数量`) };
      }
      case 'gift': {
        const item = record(raw, ['type', 'itemId', 'quantity', 'npcId', 'affinityDelta', 'reason'], path);
        if (typeof item.itemId !== 'string' || !knownItem(item.itemId)) return invalid(`${path} 礼物`);
        if (typeof item.npcId !== 'string' || !state.contacts.some(contact => contact.id === item.npcId)) return invalid(`${path} 收礼人`);
        return { type: 'gift', itemId: item.itemId, npcId: item.npcId,
          quantity: number(item.quantity, 1, STORY_ACTION_LIMITS.quantity, `${path} 数量`),
          affinityDelta: number(item.affinityDelta, 0, STORY_ACTION_LIMITS.relationshipDelta, `${path} 送礼增益`),
          reason: text(item.reason, 240, `${path} 送礼依据`) };
      }
      case 'create_item': {
        const hasDefinition = Object.hasOwn(raw, 'definition');
        const row = record(raw, ['type', 'itemId', 'quantity', 'reason', ...(hasDefinition ? ['definition'] : [])], path);
        const itemId = storyItemId(row.itemId);
        const existing = storyItems.get(itemId);
        const definition = hasDefinition ? parseStoryItemDetails(row.definition) : undefined;
        if (definition) {
          if (existing && JSON.stringify(existing) !== JSON.stringify(definition)) return invalid(path + ' 不能改写已登记的物品');
          if (!existing && (storyItems.size >= MAX_STORY_ITEM_TYPES ||
              [...getInventoryCatalog(), ...equipmentCatalog].some(item => item.name === definition.name)))
            return invalid(path + ' 目录已满或与现有商品、专属物品同名');
          storyItems.set(itemId, definition);
        } else if (!existing) return invalid(path + ' 新物品需要定义');
        return { type: 'create_item', itemId, quantity: number(row.quantity, 1, STORY_ACTION_LIMITS.quantity, path),
          reason: text(row.reason, 240, path), ...(definition ? { definition } : {}) };
      }
      case 'campus_bond': {
        const { type, ...change } = raw as Record<string, unknown>;
        return { type: 'campus_bond', ...parseCampusBond(change) };
      }
      case 'create_npc': {
        const hasDefinition = Object.hasOwn(raw, 'definition');
        const row = record(raw, ['type', 'npcId', 'reason', ...(hasDefinition ? ['definition'] : [])], path);
        const npcId = storyNpcId(row.npcId);
        const existing = storyNpcs.get(npcId);
        let definition: StoryNpcDetails | undefined;
        try { definition = hasDefinition ? parseStoryNpcDetails(row.definition) : undefined; }
        catch (err) { return invalid(`${path} ${err instanceof Error ? err.message : '人物定义'}`); }
        if (definition) {
          if (existing && JSON.stringify(existing) !== JSON.stringify(definition)) return invalid(path + ' 不能改写已登记的人物');
          if (!existing && (storyNpcs.size >= MAX_STORY_NPCS || takenNames().has(definition.name)))
            return invalid(path + ' 人物已达上限，或与主角、固定角色、联系人、已登记人物同名');
          storyNpcs.set(npcId, definition);
        } else if (!existing) return invalid(path + ' 新人物需要定义');
        if (value.slice(0, index).some(prior => !!prior && typeof prior === 'object' &&
          (prior as Record<string, unknown>).type === 'create_npc' && (prior as Record<string, unknown>).npcId === npcId))
          return invalid(path + ' 同一人物每轮只出现一次');
        return { type: 'create_npc', npcId, reason: text(row.reason, 240, `${path} 出现依据`), ...(definition ? { definition } : {}) };
      }
      case 'npc_give': {
        const item = record(raw, ['type', 'npcId', 'itemId', 'quantity', 'reason'], path);
        const npcId = text(item.npcId, 100, `${path} 赠送人`);
        const itemId = text(item.itemId, 100, `${path} 物品`);
        const quantity = number(item.quantity, 1, STORY_ACTION_LIMITS.quantity, `${path} 数量`);
        const settledLater = !!replayTurnId || value.slice(0, index).some(prior => !!prior && typeof prior === 'object' &&
          ['travel', 'go_home', 'enter_interior', 'create_npc', 'gift'].includes(String((prior as Record<string, unknown>).type)));
        if (!settledLater) {
          const person = storyParticipant(state, value, index, npcId);
          if (!person || person.protagonistId || person.id !== npcId) return invalid(`${path} 赠送人必须此刻在身边`);
          const contact = state.contacts.find(row => row.id === person.id || row.sourcePersonId === person.id);
          const held = state.npcWorld?.bags[contact?.sourcePersonId ?? contact?.id ?? person.id]?.find(row => row.itemId === itemId)?.quantity ?? 0;
          if (held < quantity) return invalid(`${path} 对方没有这么多该物品`);
        }
        return { type: 'npc_give', npcId, itemId, quantity, reason: text(item.reason, 240, `${path} 赠送依据`) };
      }
      case 'receive_scene_gift': {
        const row = record(raw, ['type', 'npcId', 'itemId'], path);
        const npcId = text(row.npcId, 100, path), itemId = text(row.itemId, 100, path);
        if (!sceneGiftItems.some(item => item.id === itemId) || receivedSceneItems.has(itemId))
          return invalid(path + ' 地点礼物无效或重复');
        // Saved turns compare the complete action fingerprint before accepting a replay.
        if (!replayTurnId && !sceneGiftOffers(state).some(offer => offer.npcId === npcId && offer.itemId === itemId))
          return invalid(path + ' 当前没有这份地点礼物');
        receivedSceneItems.add(itemId);
        return { type: 'receive_scene_gift', npcId, itemId };
      }
      case 'npc_trait_gift': {
        const item = record(raw, ['type', 'npcId', 'itemId', 'quantity', 'traitId', 'reason'], path);
        if (typeof item.npcId !== 'string' || typeof item.itemId !== 'string' || typeof item.traitId !== 'string')
          return invalid(`${path} 特质赠礼`);
        const key = `${item.npcId}:${item.traitId}`;
        if (seenNpcTraitGifts.has(key)) return invalid(`${path} 重复的特质每日赠礼`);
        seenNpcTraitGifts.add(key);
        const opportunity = npcGiftOpportunity(state, replayTurnId);
        const matched = opportunity.offers.find(
          offer => offer.npcId === item.npcId && offer.itemId === item.itemId && offer.traitId === item.traitId,
        );
        if (!matched || item.quantity !== matched.quantity) return invalid(`${path} 本轮尚未触发该特质赠礼或参数不符`);
        return {
          type: 'npc_trait_gift',
          npcId: matched.npcId,
          itemId: matched.itemId,
          quantity: matched.quantity,
          traitId: matched.traitId,
          reason: text(item.reason, 240, `${path} 赠礼依据`),
        };
      }
      case 'use': {
        const item = record(raw, ['type', 'itemId'], path);
        if (typeof item.itemId !== 'string' || !knownItem(item.itemId)) return invalid(`${path} 商品`);
        return { type: 'use', itemId: item.itemId };
      }
      case 'interact': {
        const hasMode = Object.hasOwn(raw, 'practiceMode');
        const item = record(raw, ['type', 'interactionId', ...(hasMode ? ['practiceMode'] : [])], path);
        if (typeof item.interactionId !== 'string' || !campusInteriors.some(room => room.interactions.some(interaction => interaction.id === item.interactionId))) return invalid(`${path} 室内交互`);
        if (hasMode) {
          if (item.interactionId !== soyoBassPractice.id || (item.practiceMode !== 'fingering' && item.practiceMode !== 'score'))
            return invalid(`${path} 练琴方式`);
          return { type: 'interact', interactionId: item.interactionId, practiceMode: item.practiceMode };
        }
        return { type: 'interact', interactionId: item.interactionId };
      }
      case 'study': {
        const item = record(raw, ['type', 'subjectId', 'minutes'], path);
        if (typeof item.subjectId !== 'string' || !getAcademicSubjectById(item.subjectId)) return invalid(`${path} 学科`);
        return { type: 'study', subjectId: item.subjectId, minutes: number(item.minutes, STORY_ACTION_LIMITS.studyMinMinutes, STORY_ACTION_LIMITS.studyMaxMinutes, `${path} 学习分钟`) };
      }
      case 'schedule': {
        const item = record(raw, ['type', 'title', 'locationId', 'time'], path);
        const time = text(item.time, 5, `${path} 日程时间`);
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return invalid(`${path} 日程时间`);
        return { type: 'schedule', title: text(item.title, 120, `${path} 日程标题`), locationId: destination(item.locationId, `${path} 日程地点`), time };
      }
      case 'complete_schedule': {
        const item = record(raw, ['type', 'id'], path);
        if (typeof item.id !== 'string' || !state.schedule.some(entry => entry.id === item.id)) return invalid(`${path} 日程`);
        return { type: 'complete_schedule', id: item.id };
      }
      case 'promote_relationship': {
        const item = record(raw, ['type', 'npcId', 'reason'], path);
        if (typeof item.npcId !== 'string' || !state.contacts.some(contact => contact.id === item.npcId)) return invalid(`${path} 联系人`);
        return { type: 'promote_relationship', npcId: item.npcId, reason: text(item.reason, 240, `${path} 晋升依据`) };
      }
      case 'confession': {
        const item = record(raw, ['type', 'npcId', 'outcome', 'quote'], path);
        if (typeof item.npcId !== 'string' || !state.contacts.some(contact => contact.id === item.npcId)) return invalid(`${path} 联系人`);
        if (!isConfessionStatus(item.outcome)) return invalid(`${path} 告白进展`);
        return { type: 'confession', npcId: item.npcId, outcome: item.outcome, quote: text(item.quote, 2000, `${path} 当事人原话`) };
      }
      case 'relationship': {
        const item = record(raw, ['type', 'npcId', 'delta', 'reason'], path);
        if (typeof item.npcId !== 'string' || !state.contacts.some(contact => contact.id === item.npcId)) return invalid(`${path} 联系人`);
        return { type: 'relationship', npcId: item.npcId, delta: number(item.delta, -STORY_ACTION_LIMITS.relationshipDelta, STORY_ACTION_LIMITS.relationshipDelta, `${path} 关系变化`), reason: text(item.reason, 240, `${path} 关系依据`) };
      }
      case 'talent_award': {
        const item=record(raw,['type','reason'],path);
        const reason=text(item.reason,120,path+' 成长经历').trim();
        if(reason.length<4 || /[<>\u0000-\u001f]/.test(reason))return invalid('请记录具体的成长经历');
        return {type:'talent_award',reason};
      }
      case 'talent_use': {
        const item=record(raw,['type','use',...((raw as Record<string,unknown>).use==='company'?['consentQuote']:[])],path);
        const use=item.use;
        if(use!=='project'&&use!=='special'&&use!=='independent'&&use!=='stretch'&&use!=='hike'&&use!=='company')return invalid('未知天赋活动');
        return {type:'talent_use',use,...(use==='company'?{consentQuote:text(item.consentQuote,300,path+' 同意原话')}:{})};
      }
      case 'leisure': return parseLeisureAction(raw);
      case 'social_skill': {
        const hasNpcId = Object.hasOwn(raw, 'npcId');
        const item = record(raw, ['type', 'skillId', 'deviation', 'reason', ...(hasNpcId ? ['npcId'] : [])], path);
        if (!isSocialSkillId(item.skillId)) return invalid(`${path} 技能类型`);
        if (hasNpcId && (typeof item.npcId !== 'string' || !state.contacts.some(contact => contact.id === item.npcId)))
          return invalid(`${path} 联系人`);
        return { type: 'social_skill', skillId: item.skillId,
          deviation: number(item.deviation, 0, 3, `${path} 人格偏离程度`) as SocialDeviation,
          reason: text(item.reason, 240, `${path} 本轮练习依据`), ...(hasNpcId ? { npcId: item.npcId as string } : {}) };
      }
      case 'court_docket': {
        const item = record(raw, ['type','offers'],path);
        return { type:'court_docket', offers:validateCourtDocketOffers(item.offers,state) };
      }
      case 'court_special': return validateCourtSpecial(raw,state);
      case 'court_open': return validateCourtOpen(raw,state);
      case 'court_quote': return validateCourtFeeQuote(raw,state);
      case 'court_step': return validateCourtStep(raw,state);
      case 'court_assist': return validateCourtAssist(raw,state);
      case 'court_settlement': return validateCourtSettlement(raw,state);
      case 'court_fulfill': return validateCourtFulfillment(raw,state);
      case 'court_finish': return validateCourtFinish(raw,state);
      case 'transfer': {
        const item = record(raw, ['type', 'from', 'to', 'cents', 'reason'], path);
        const party = (value: unknown, label: string): string => {
          if (typeof value !== 'string' || !/^[A-Za-z0-9][\w:.-]{0,79}$/.test(value)) return invalid(`${path} ${label}`);
          if (isProtagonistId(value) || /^protagonist-(?:soyo|sakiko|emma|renako|custom)$/.test(value) ||
            state.contacts.some(contact => contact.id === value || contact.sourcePersonId === value)) return value;
          return invalid(`${path} ${label}`);
        };
        const from = party(item.from, '付款方'), to = party(item.to, '收款方');
        if (from === to) return invalid(`${path} 转账双方`);
        return { type: 'transfer', from, to, cents: number(item.cents, 1, STORY_ACTION_LIMITS.transferCents, `${path} 金额`), reason: text(item.reason, 240, `${path} 转账依据`) };
      }
      case 'activity': {
        const item = record(raw, ['type', 'label', 'minutes', 'effects'], path);
        const effects = record(item.effects, ['energy', 'morale', 'stress', 'health', 'balance', 'satiety', 'foodEnergy'], `${path} 影响`);
        return { type: 'activity', label: text(item.label, 160, `${path} 活动`), minutes: number(item.minutes, 1, STORY_ACTION_LIMITS.minutes, `${path} 分钟`), effects: {
          energy: number(effects.energy, -100, 100, `${path} 精力`),
          morale: number(effects.morale, -100, 100, `${path} 精神`),
          stress: number(effects.stress, -100, 100, `${path} 压力`),
          health: number(effects.health, -100, 100, `${path} 健康`),
          balance: number(effects.balance, -STORY_ACTION_LIMITS.balanceDelta, STORY_ACTION_LIMITS.balanceDelta, `${path} 余额`),
          satiety: number(effects.satiety, -100, 100, `${path} 饱腹`),
          foodEnergy: number(effects.foodEnergy, -STORY_ACTION_LIMITS.foodEnergyDelta, STORY_ACTION_LIMITS.foodEnergyDelta, `${path} 食物能量`),
        } };
      }
      default: return invalid(`${path} 类型`);
    }
  });
}

/** Canonical validated fields yield a stable 96-bit replay fingerprint, never an authorization token. */
export function storyActionFingerprint(actions: readonly StoryAction[]): string {
  const source = JSON.stringify(actions);
  return [2166136261, 2246822519, 3266489917].map(seed => {
    let hash = seed;
    for (let index = 0; index < source.length; index++) {
      hash ^= source.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }).join('');
}
