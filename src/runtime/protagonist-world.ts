import { coastalTransfer } from './shikine';
import { isBeijingLocation } from './beijing';
import { isInternationalLocation } from './california';
import { getAcademicTimetable } from './academics';
import { universityTeachingDay } from './university-term';
import { agendaTargetProtagonist, agreedMinute } from './social-agenda';
import { parseParcelOpening, type ParcelOpeningState } from './parcel-opening-state';
import { freshTalents } from './talent-state';
import { eventVenueLocation, createPhoneEvents, parsePhoneEventCommand, parsePhoneEvents, applyPhoneEvent, settlePhoneEvents, phoneEventCalendar, PHONE_EVENT_LISTINGS, type PhoneEventState, type PhoneEventCommand } from './phone-events';
import { parseOfferBook, offerId, discountFor, spendOffer, claimOffer, type OfferBook, type OfferId } from './phone-offers';
import { createPhoneFinance, validatePhoneFinanceLedger, financeSavingsPrincipalCents, financeTransferableGeminiCents, parsePhoneFinance, parseFinanceCommand, applyFinanceCommand, openShopInstallment, refundShopInstallment, settlePhoneFinance, type FinanceCommand, type PhoneFinanceState, type FinanceResult } from './phone-finance';
import { CONTACT_PROFILE_LIMITS } from './characters';
import { HOTELS } from './hotels';
import { hotelCheckoutLabel, isPrivateHotelRoom } from './lodging';
import { gameMinute } from './game-calendar';
import { streetOrigin } from './residential-doors';
import { isSmsPhoneNotice, phoneNoticeInbox, type PhoneNoticeInbox } from './phone-notifications';
import { bandRehearsalCalendar, dueBandRehearsalNotices } from './ring-venue';
import { normalizeCustomProtagonistProfile, type CustomProtagonistProfile } from './custom-protagonist-profile';
import { newCustomPersonalState, CUSTOM_PROTAGONIST_START_YEN } from './custom-protagonist-start';
import { adjustEnergy } from './energy';
import { AFTER_RAIN_SPIRIT_ID, AFTER_RAIN_SPIRIT_TITLE, advanceBookReading, getBook, MYGO_RAIN_BOOK_ID } from './book-reading';
import { answerChatGpt, CHATGPT_HISTORY_LIMIT, CHATGPT_QUESTION_LIMIT, CHATGPT_THREAD_LIMIT, CHATGPT_TOPICS, historyFromChat, type ChatGptCommand, type ChatGptHistory, type ChatGptExchange } from './chatgpt-client';
import { resolveWeather, weatherForDay, weatherNarrative } from './weather';
import { applyHygieneRecovery } from './hygiene';
import { applyTrainingRecovery } from './neighborhood-gym';
import { savedOutingLocation } from './legacy-outing-places';
import { ensurePersonalBelongings } from './equipment';
import { parseBandInviteCommand, sendBandInvitation, musicPersonId, performanceMemberIds, type BandInviteCommand } from './livehouse';
import { appendPeekChat, applyNpcPhoneCommand, parseNpcPhone, parseNpcPhoneCommand, retireControlledNpcThreads, type NpcPhoneCommand, type NpcPhoneState } from './npc-phone';
import type { StoryAction, WorldState, WorldAction } from '../frontend/types';
import {NETWORK_UPDATE_LIMIT, appendNetworkPosts, parseNetworkDrafts, postText, type NetworkDraft} from './network-feed';
import {networkPhoto, type NetworkPhotoId} from './network-media';
import { changeNetworkFollow, networkOwnerId, parseInternetState, registerNetworkGuests, type InternetState } from './network-identities';
import { appiePayBalance, applyCardTransaction, isProtagonistId, EMMA_START_CENTS, FICTIONAL_CARDS, makeDualLedger, PROTAGONISTS, PROTAGONIST_PERSON_IDS, PROTAGONIST_PERSON_ID_LIST, protagonistForPerson, recordPhoneAccess, RENAKO_START_CENTS, type DualProtagonistLedger, type FictionalCardId, type ProtagonistId } from './dual-protagonists';
import { initialPlayerNeeds, INVENTORY_ITEM_LIMIT, type StoreItem } from './convenience-store';
import { atOrderAddress, DELIVERY_MINUTES, deliveryStoreStatus, phoneOrderItem, shopArrivalMinute } from './phone-commerce';
import { legacyCookingIngredientPrices } from './cooking-catalog';
import { emmaInitialFriendContacts, knownProtagonistContact, renakoInitialFriendContacts, sakikoInitialBandContacts, sakikoInitialFamilyContacts } from './initial-contacts';
import { protagonistOpening, protagonistOpeningJournal } from './viewpoint-openings';
import { getCampusInterior } from './campus-interiors';
import { sceneLandmarks, sceneAreas } from '../frontend/scene-layout';
import { sceneLocationId } from './scene-context';
import { TOKYO_DELIVERY_FEE, TOKYO_MONEY_FACTOR } from './tokyo-world';
import { initializeBackgroundLife, parseBackgroundLife, settleBackgroundLife, suspendBackgroundActivity, type BackgroundLife } from './background-life';
import { residentById } from './npc-cast';
import { captureNewJournalEvidence, createWeeklyMemory, parseWeeklyMemory, settleWeeklyMemory, type WeeklyMemory } from './weekly-memory';
import { createSocialSkills, parseSocialSkills, type SocialSkillState } from './social-skills';
import { parseSocialInvitations, protagonistHomeRooms, type SocialInvitation } from './natural-interactions';
import { settleSocialAgendas } from './social-agenda';
import { createGameStrategyState, parseStrategyState, SPIRIT_CATALOG, formatStrategyModifier, type StrategyState } from './strategy';
import { projectReadingSpirits, settleStrategyWorld } from './strategy-world';
import { settleSocietyWorld } from './society-world';
import { createSocietyState, parseSocietyState, type SocietyState } from './society';
import { applyStockCommand, parseStockAccounts, reviewStockEvent, settleStockWorld, STOCK_CALENDAR_LOCATION, STOCK_MAX_MINUTE, stockName, type StockAccounts, type StockCommand } from './stock-world';
import { settleStockDividends } from './stock-market/intelligence';
import { GAME_DAY_LIMIT, gameWeekday } from './game-calendar';
import { isTikTokClip, TIKTOK_CLIPS, RECOMMENDATION_LIMIT, isSnapScene, PHOTO_LIMIT, type AlbumPhoto, type TikTokInstall } from './handset-store';
import { fitsMarketSession, INSTRUMENTS } from './stock-market/market.mjs';

export const protagonistNames = { soyo: '长崎素世', sakiko: '丰川祥子', emma: '樱羽艾玛', renako: '甘织玲奈子', custom: '自定义主角' } as const;
/** Game configuration, not a claim about the original work. Awarded only once. */
export const SAKIKO_START_CENTS = 2_400_000;
export const personalKeys = ['locationId', 'scene', 'interior', 'transit', 'player', 'inventory', 'storyItems', 'bookReading', 'talents', 'academics', 'phone', 'contacts', 'schedule', 'journal', 'story'] as const;
export type PersonalState = Pick<WorldState, typeof personalKeys[number]>;
export interface CalendarEvent { id: string; title: string; locationId: string; start: number; duration: number; reminded: boolean; stockCode?: string; reviewed?: boolean }
export interface PhoneNotification { id: string; text: string; at: number; read: boolean }
export interface PhoneAppearance { wallpaper: 'signature' | 'plain'; theme: 'light' | 'dark' | 'system'; layout: 'daily' | 'focus'; lockOnOpen?: boolean }
export const defaultPhoneAppearance = (owner: ProtagonistId): PhoneAppearance => ({wallpaper:'signature',theme:owner==='soyo'||owner==='renako'?'light':'dark',layout:'daily'});
export function parsePhoneAppearance(raw: unknown): PhoneAppearance {
  const hasLock = !!raw && typeof raw === 'object' && Object.hasOwn(raw, 'lockOnOpen');
  const a=exact(raw,['wallpaper','theme','layout',...(hasLock?['lockOnOpen']:[])]);
  if(!['signature','plain'].includes(a.wallpaper as string)||!['light','dark','system'].includes(a.theme as string)||!['daily','focus'].includes(a.layout as string))return invalid('手机外观无效');
  return {wallpaper:a.wallpaper as PhoneAppearance['wallpaper'],theme:a.theme as PhoneAppearance['theme'],layout:a.layout as PhoneAppearance['layout'],...(hasLock?{lockOnOpen:boolean(a.lockOnOpen)}:{})};
}
export interface DeviceState { offers?: OfferBook; radio?: true; snapbook?: {photos: AlbumPhoto[]}; chatGpt?: ChatGptHistory; tiktok?: TikTokInstall; appearance?: PhoneAppearance; stockWatchlist?: string[]; locked: boolean; share: 'none' | 'read' | 'write'; calendar: CalendarEvent[]; notifications: PhoneNotification[] }
export interface ProtagonistTextMessage {
  id: string;
  from: ProtagonistId;
  to: ProtagonistId;
  at: number;
  text: string;
  replyTo: string | null;
  /** Only player-originated messages require a model response. */
  expectsReply: boolean;
}
export interface PhoneOrder { id: string; owner: ProtagonistId; actor: ProtagonistId; kind: 'shop' | 'delivery'; storeId: string; itemId: string; quantity: number; card: FictionalCardId; totalCents: number; offer?: OfferId; payInThree?: true; address: string; due: number; status: 'paid' | 'delivered' | 'received' | 'cancelled' }
export interface ProtagonistWorld {
  /** The once-only courier and enrollment journey, shared across this save. */
  parcelOpening?: ParcelOpeningState;
  revision: number;
  npcPhone?: NpcPhoneState;
  inactive: PersonalState;
  /** The second non-active protagonist; `inactive` remains the primary one. */
  third: PersonalState;
  /** The third non-active protagonist. */
  fourth: PersonalState;
  fifth?: PersonalState;
  customProfile?: CustomProtagonistProfile;
  accounts: DualProtagonistLedger;
  devices: Record<ProtagonistId, DeviceState>;
  orders: PhoneOrder[];
  operations: { id: string; actor: ProtagonistId; owner: ProtagonistId; command: string }[];
  /** Optional shared contact wallets keyed by NPC person ID; protagonist balances live in accounts. */
  npcWallets?: Record<string, number>;
  /** Shared canonical chat; both phones project the same thread. Absent in old 1.12 saves. */
  conversations?: ProtagonistTextMessage[];
  /** Incremented only by saved foreground narrative turns, not by reading or switching. */
  narrativeTurn?: number;
  /** Idempotent committed off-screen events, capped per day and per game-minute cooldown. */
  otherSideHistory?: { id: string; at: number; turn: number; protagonists: ProtagonistId[]; payloadHash?: string }[];
  /** Short-lived, explicit NPC locations and activity labels. Only authored resident IDs. */
  otherSideNpc?: Record<string, { locationId: string; at: number; until: number; status: string }>;
  /** Older 1.12 saves receive this lazily at their current world clock. */
  backgroundLife?: BackgroundLife;
  /** Seven-game-day extractive memories, never a replacement for live state. */
  weeklyMemory?: WeeklyMemory;
  /** Four independent skill tracks, kept outside the legacy personal-save projection. */
  socialSkills?: SocialSkillState;
  /** Shared invitation history, scoped by sender and message identity. */
  socialInvitations?: SocialInvitation[];
  /** Decisions, traits, spirits and trading controls, persisted on the shared game clock. */
  strategy?: StrategyState;
  /** Optional local circles, coalitions, and formal band advisors; no duplicate band roster. */
  society?: SocietyState;
  /** Shared public graph; stable identities live in the authored network registry. */
  internet?: InternetState;
  stockAccounts?: StockAccounts;
  finance?: PhoneFinanceState;
  phoneEvents?: PhoneEventState;
}
export type PhoneCommand = PhoneEventCommand | FinanceCommand | {type:'claim_offer';offer:OfferId} | NpcPhoneCommand | BandInviteCommand | StockCommand
  | (ChatGptCommand & { baseRevision?: number })
  | { type: 'stock_watch'; code: string; following: boolean }
  | { type: 'network_follow'; accountId: string; following: boolean }
  | {type:'network_publish'; text:string; parent:string|null; photo?:NetworkPhotoId}
  | {type:'network_update'; items:NetworkDraft[]; parent:string|null}
  | {type:'network_like'; id:string; liked:boolean}
  | { type: 'network_register'; nicknames: string[] }
  | { type: 'inspect'; section: 'messages' | 'calendar' | 'orders' | 'wallet' | 'chatgpt' }
  | { type: 'appearance'; appearance: PhoneAppearance }
  | { type: 'device'; locked: boolean; share: DeviceState['share'] }
  | { type: 'transfer'; from: FictionalCardId; to: FictionalCardId; cents: number }
  | { type: 'send_transfer'; to: string; from: FictionalCardId; cents: number }
  | { type: 'order'; kind: PhoneOrder['kind']; storeId: string; itemId: string; quantity: number; card: FictionalCardId; address: string; offer?:OfferId; payInThree?:true }
  | { type: 'cancel_order'; id: string }
  | { type: 'receive_order'; id: string }
  | { type: 'calendar_save'; id: string; title: string; locationId: string; start: number; duration: number; stockCode?: string; repeat?: 'daily' | 'weekly' }
  | { type: 'calendar_delete'; id: string }
  | { type: 'send_message'; to?: ProtagonistId; text: string }
  | { type: 'peek_chat_append'; npcId: string; lines: { speaker: 'protagonist' | 'npc'; text: string }[] }
  | { type: 'read_notifications'; id?: string; inbox?: PhoneNoticeInbox };

export const activeProtagonist = (s: WorldState): ProtagonistId => s.protagonists?.accounts.active ?? 'soyo';
/** Read-only projections stay out of the editable device calendar and its save quota. */
export function personalCalendar(s: WorldState, owner: ProtagonistId): CalendarEvent[] {
  const p = s.protagonists, now = gameMinute(s);
  return [
    ...(p?.devices[owner]?.calendar ?? []),
    ...phoneEventCalendar(p?.phoneEvents, owner, now).map(e => ({ ...e, reminded: now >= e.start })),
    ...bandRehearsalCalendar(owner, now),
  ];
}

/** Canonical order of the protagonists that are not currently controlled. */
export const enabledProtagonists = (s: Pick<WorldState, 'protagonists'>): readonly ProtagonistId[] =>
  s.protagonists?.customProfile ? [...PROTAGONISTS, 'custom'] : PROTAGONISTS;
export const otherProtagonists = (id: ProtagonistId, state?: Pick<WorldState, 'protagonists'>): ProtagonistId[] =>
  (state ? enabledProtagonists(state) : PROTAGONISTS).filter(x => x !== id);
export const protagonistName = (state: Pick<WorldState, 'protagonists'>, id: ProtagonistId): string =>
  id === 'custom' ? state.protagonists?.customProfile?.name ?? protagonistNames.custom : protagonistNames[id];
export function protagonistSlots(ids: readonly ProtagonistId[], read: (id: ProtagonistId) => PersonalState) {
  return { inactive: read(ids[0]!), third: read(ids[1]!), fourth: read(ids[2]!),
    ...(ids[3] ? { fifth: read(ids[3]) } : {}) };
}
/** Primary correspondent retained for two-person phone and background flows. */
export const otherProtagonist = (id: ProtagonistId): ProtagonistId => otherProtagonists(id)[0]!;
export { gameMinute };
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
export function personalState(s: PersonalState): PersonalState {
  const withCatalog = { ...s, storyItems: s.storyItems ?? [], bookReading: s.bookReading ?? {}, talents: s.talents ?? freshTalents() };
  return Object.fromEntries(personalKeys.map(key => [key, clone(withCatalog[key])])) as unknown as PersonalState;
}
export function legacyView(s: WorldState): WorldState { const { protagonists: _p, ...base } = s; return { ...base, schema_version: '1.11.0' }; }
export function personState(s: WorldState, owner: ProtagonistId): PersonalState {
  const p = s.protagonists;
  if (!p) invalid('尚未启用主角世界');
  if (owner === p.accounts.active) return s;
  const others = otherProtagonists(p.accounts.active, s);
  if (owner === others[0]) return p.inactive;
  if (owner === others[1]) return p.third;
  if (owner === others[2]) return p.fourth;
  if (owner === others[3] && p.fifth) return p.fifth;
  return invalid('主角状态缺失');
}
/** A rule the player can act on: the message is shown as is. */
function fail(message: string): never { throw new Error(message); }
/** Internal data checks: players see one plain sentence, the technical detail stays on `cause`. */
function invalid(detail: string): never { throw new Error('手机里的记录对不上，这次操作没有完成。', { cause: detail }); }
const exact = (x: unknown, fields: string[]): Record<string, unknown> => {
  if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).length !== fields.length || Object.keys(x).some(k => !fields.includes(k))) return invalid('字段无效');
  return x as Record<string, unknown>;
};
const integer = (x: unknown, max = 2000000000, min = 0): number => typeof x === 'number' && Number.isSafeInteger(x) && x >= min && x <= max ? x : invalid('数值无效');
const string = (x: unknown, max = 240): string => typeof x === 'string' && x.trim() && x.length <= max && !/[\u0000-\u001f]/.test(x) ? x : invalid('文本无效');
const messageText = (x: unknown): string => typeof x === 'string' && x.trim() && x.length <= 1000 && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x) ? x : fail('短信内容不能为空，也不能超过 1000 字');
const identifier = (x: unknown): string => typeof x === 'string' && /^[A-Za-z0-9][\w:.-]{0,79}$/.test(x) ? x : invalid('ID 无效');
function knownStockCode(value: unknown): string {
  const code = identifier(value);
  return stockName(code) ? code : fail('找不到这只股票');
}
function parseStockWatchlist(value: unknown): string[] {
  const codes = array(value, INSTRUMENTS.length, knownStockCode);
  return new Set(codes).size === codes.length ? codes : fail('关注列表中有重复股票');
}
const actor = (x: unknown): ProtagonistId => isProtagonistId(x) ? x : invalid('主角无效');
const card = (x: unknown): FictionalCardId => FICTIONAL_CARDS.includes(x as FictionalCardId) ? x as FictionalCardId : invalid('卡片无效');
const boolean = (x: unknown): boolean => typeof x === 'boolean' ? x : invalid('开关无效');
const array = <T>(x: unknown, max: number, parse: (x: unknown) => T): T[] => Array.isArray(x) && x.length <= max ? x.map(parse) : invalid('列表无效');
const distinct = <T extends {id: string}>(rows: T[]): T[] => new Set(rows.map(x => x.id)).size === rows.length ? rows : invalid('重复 ID');
const share = (x: unknown): DeviceState['share'] => x === 'none' || x === 'read' || x === 'write' ? x : invalid('共享范围无效');
const money = (x: number) => { const result = Math.round(x * 100); if (Math.abs(result / 100 - x) > 1e-7) fail('金额最多两位小数'); return integer(result); };

function orderPackSize(item: StoreItem, order: Pick<PhoneOrder, 'quantity' | 'kind' | 'totalCents' | 'offer'>, legacyMoney = false): number {
  const fee = order.kind === 'delivery' ? TOKYO_DELIVERY_FEE : 0;
  const divisor = legacyMoney ? TOKYO_MONEY_FACTOR : 1;
  const totalAt = (price: number) => money((price * order.quantity + fee) / divisor);
  if (order.offer) {
    const discount = discountFor(order.offer,order.kind,money(item.price*order.quantity));
    if (order.totalCents !== totalAt(item.price)-discount) return invalid('优惠订单金额无效');
    return item.packSize;
  }
  if (order.totalCents === totalAt(item.price)) return item.packSize;
  const legacyPrice = legacyCookingIngredientPrices.get(item.id);
  if (legacyPrice !== undefined && order.totalCents === totalAt(legacyPrice)) return 1;
  return invalid('订单金额无效');
}

function parseChatHistory(raw: unknown): ChatGptHistory {
  const turns = (value: unknown) => array<ChatGptExchange>(value, CHATGPT_HISTORY_LIMIT, item => {
    const hasTopic = !!item && typeof item === 'object' && Object.hasOwn(item, 'topic');
    const row = exact(item, ['question', 'answer', 'link', ...(hasTopic ? ['topic'] : [])]);
    if (row.link !== null && row.link !== 'appie' && row.link !== 'worldcalendar') return invalid('聊天入口无效');
    const topic = CHATGPT_TOPICS.find(t => t === row.topic);
    if (hasTopic && !topic) return invalid('对话话题无效');
    return { question: string(row.question, CHATGPT_QUESTION_LIMIT), answer: messageText(row.answer), link: row.link, ...(topic ? {topic} : {}) };
  });
  if (Array.isArray(raw)) return historyFromChat(turns(raw));
  const box = exact(raw, ['activeId', 'threads']);
  const threads = distinct(array(box.threads, CHATGPT_THREAD_LIMIT, item => {
    const thread = exact(item, ['id','title','turns']);
    const saved = turns(thread.turns);
    if (!saved.length) return invalid('空对话记录');
    return {id: identifier(thread.id), title: string(thread.title, 60), turns: saved};
  }));
  const activeId = box.activeId === null ? null : identifier(box.activeId);
  if (activeId !== null && !threads.some(t => t.id === activeId)) return invalid('找不到当前对话');
  return {activeId, threads};
}

/** Keep replay protection after deletion, without retaining the player's deleted questions. */
function forgetChatQuestions(p: ProtagonistWorld, owner: ProtagonistId, removed: string | null) {
  for (const receipt of p.operations) {
    if (receipt.owner !== owner || !receipt.command.startsWith('{"type":"chatgpt_ask",')) continue;
    if (removed === null) {
      receipt.command = 'deleted-chat-question';
      continue;
    }
    let ask: Extract<ChatGptCommand, {type:'chatgpt_ask'}>;
    try { ask = JSON.parse(receipt.command); } catch { continue; }
    const id = ask.threadId === undefined ? 'legacy' : ask.threadId ?? receipt.id;
    if (id === removed) receipt.command = 'deleted-chat-question';
  }
}

function defaultDevice(): DeviceState { return { locked: false, share: 'none', calendar: [], notifications: [] }; }
function emmaPersonalState(s: Pick<WorldState, 'scene' | 'clock'>): PersonalState {
  return {
    locationId: 'home', scene: { x: -190, z: 130, yaw: 0, areaId: 'home', seed: s.scene?.seed ?? 'dual-world-v1', encounterId: null },
    interior: null, transit: { sequence: 0, lastRide: null },
    player: { energy: 80, balance: EMMA_START_CENTS / 100, ...initialPlayerNeeds }, inventory: [], storyItems: [], academics: null,
    contacts: emmaInitialFriendContacts(), phone: [], schedule: [], journal: [protagonistOpeningJournal('emma', s.clock)],
    story: [{ id: 'emma-opening', role: 'assistant', text: protagonistOpening('emma', s.clock) }],
  };
}
function renakoPersonalState(s: Pick<WorldState, 'scene' | 'clock'>): PersonalState {
  return {
    locationId: 'home', scene: { x: -176, z: 130, yaw: 0, areaId: 'home', seed: s.scene?.seed ?? 'dual-world-v1', encounterId: null },
    interior: null, transit: { sequence: 0, lastRide: null },
    player: { energy: 80, balance: RENAKO_START_CENTS / 100, ...initialPlayerNeeds }, inventory: [], storyItems: [], academics: null,
    contacts: renakoInitialFriendContacts(), phone: [], schedule: [], journal: [protagonistOpeningJournal('renako', s.clock)],
    story: [{ id: 'renako-opening', role: 'assistant', text: protagonistOpening('renako', s.clock) }],
  };
}
export function enableProtagonists(s: WorldState): WorldState {
  if (s.protagonists) {
    const next = clone(s);
    const p = next.protagonists!;
    if (!p.third) {
      p.third = personalState(emmaPersonalState(next));
      p.accounts.people.emma ??= { id: 'emma', deviceId: 'unread-city-phone-emma', theme: 'emma-soft', cards: { gpt: EMMA_START_CENTS, claude: 0, gemini: 0 } };
      p.devices.emma ??= defaultDevice();
    }
    if (!p.fourth) {
      p.fourth = personalState(renakoPersonalState(next));
      p.accounts.people.renako ??= { id: 'renako', deviceId: 'unread-city-phone-renako', theme: 'renako-soft', cards: { gpt: RENAKO_START_CENTS, claude: 0, gemini: 0 } };
      p.devices.renako ??= defaultDevice();
    }
    if (p.backgroundLife && (!Object.hasOwn(p.backgroundLife.people, 'emma') || !Object.hasOwn(p.backgroundLife.people, 'renako'))) {
      p.backgroundLife = initializeBackgroundLife(next);
    }
    p.backgroundLife ??= initializeBackgroundLife(next);
    p.weeklyMemory ??= createWeeklyMemory(gameMinute(next));
    p.socialSkills ??= createSocialSkills();
    for (const owner of enabledProtagonists(next)) {
      const device = p.devices[owner];
      if (Array.isArray(device.chatGpt)) device.chatGpt = parseChatHistory(device.chatGpt);
      ensurePersonalBelongings(personState(next, owner), owner);
    }
    p.strategy ??= createGameStrategyState(gameMinute(next));
    p.society ??= createSocietyState();
    return next;
  }
  const point = sceneLandmarks.find(x => x.id === 'downtown')!;
  const room = getCampusInterior('toyokawa-house')!;
  const x = room.entrance.x, z = room.entrance.z;
  const inactive: PersonalState = {
    locationId: 'downtown', scene: { x: point?.x ?? x, z: point?.z ?? z, yaw: 0, areaId: 'downtown', seed: s.scene?.seed ?? 'dual-world-v1', encounterId: null },
    interior: null, transit: { sequence: 0, lastRide: null },
    player: { energy: 80, balance: SAKIKO_START_CENTS / 100, ...initialPlayerNeeds }, inventory: [], storyItems: [], academics: null,
    contacts: [knownProtagonistContact('soyo', protagonistNames.soyo), ...sakikoInitialBandContacts(), ...sakikoInitialFamilyContacts()], phone: [], schedule: [], journal: [protagonistOpeningJournal('sakiko', s.clock)],
    story: [{ id: 'sakiko-opening', role: 'assistant', text: protagonistOpening('sakiko', s.clock) }],
  };
  const next: WorldState = { ...clone(s), schema_version: '1.13.0', protagonists: { revision: 0, inactive, third: emmaPersonalState(s), fourth: renakoPersonalState(s), socialSkills: createSocialSkills(),
    accounts: makeDualLedger(money(s.player.balance), SAKIKO_START_CENTS, EMMA_START_CENTS, RENAKO_START_CENTS),
    devices: { soyo: defaultDevice(), sakiko: defaultDevice(), emma: defaultDevice(), renako: defaultDevice() } as ProtagonistWorld['devices'], orders: [], operations: [], conversations: [] } };
  next.protagonists!.backgroundLife = initializeBackgroundLife(next);
  next.protagonists!.weeklyMemory = createWeeklyMemory(gameMinute(next));
  for (const owner of PROTAGONISTS) {
    const person = personState(next, owner);
    person.talents ??= freshTalents();
    ensurePersonalBelongings(person, owner);
  }
  next.protagonists!.strategy = createGameStrategyState(gameMinute(next));
  next.protagonists!.society = createSocietyState();
  // Other viewpoints start unassigned, even when the first protagonist has a major.
  return next;
}

export function addCustomProtagonist(state: WorldState, raw: CustomProtagonistProfile): WorldState {
  const profile = normalizeCustomProtagonistProfile(raw);
  if (!profile) return fail('请先在酒馆选择有名字的 Persona。');
  if ([...Object.values(protagonistNames), '素世','祥子','艾玛','艾瑪','玲奈子','玲奈酱',
    '長崎素世','長崎そよ','長崎 そよ','そよ','豊川祥子','豊川 祥子','櫻羽艾瑪','桜羽エマ','桜羽 エマ',
    '甘織玲奈子','甘織れな子','甘織 れな子','soyo','sakiko','emma','renako','custom'].some(
    name => name.toLowerCase() === profile.name.toLowerCase())) return fail('请为自定义角色选择不同于原主角的名字。');
  const next = enableProtagonists(state), p = next.protagonists!;
  if (p.customProfile) return fail('这个存档已经有一位自定义主角。');
  p.customProfile = profile;
  p.internet = { ...(p.internet ?? { follows: [], guests: [] }), customName: profile.name };
  p.fifth = personalState(newCustomPersonalState(next));
  p.accounts.people.custom = { id: 'custom', deviceId: 'unread-city-phone-custom', theme: 'renako-soft',
    cards: { gpt: CUSTOM_PROTAGONIST_START_YEN * 100, claude: 0, gemini: 0 } };
  if (next.courtroom?.careers) next.courtroom.careers.custom = { enrolled: false, qualification: 'unqualified', experience: 0, earnedYen: 0, assistedCases: 0 };
  if (next.courtroom?.observationKnowledge) next.courtroom.observationKnowledge.custom = 0;
  p.devices.custom = { ...defaultDevice(), appearance: { wallpaper: 'plain', theme: 'system', layout: 'daily' } };
  p.backgroundLife!.people.custom = { nextDecisionAt: gameMinute(next), pending: null, calendarSeen: [], lastMessageDay: 0, events: [] };
  p.socialSkills!.people.custom = createSocialSkills(true).people.custom;
  p.strategy!.people.custom = { controller: 'manual', traits: [], spirits: [], decisionUsedAt: {} };
  return reduceProtagonistAction(next, { type: 'switch_protagonist', target: 'custom' });
}

export function parseProtagonists(value: unknown, base: WorldState, parseLegacy: (x: unknown) => WorldState, legacyMoney = false): ProtagonistWorld {
  const source = value as Record<string, unknown>;
  const hasThird = !!source && typeof source === 'object' && !Array.isArray(source) && Object.hasOwn(source, 'third');
  const hasFourth = !!source && typeof source === 'object' && !Array.isArray(source) && Object.hasOwn(source, 'fourth');
  const optional = (key: string) => source && typeof source === 'object' && Object.hasOwn(source, key) ? [key] : [];
  const p = exact(value, ['revision','inactive',...(hasThird?['third']:[]),...(hasFourth?['fourth']:[]),'accounts','devices','orders','operations',
    ...optional('phoneEvents'),...optional('finance'),...optional('npcWallets'),...optional('npcPhone'),...optional('backgroundLife'),...optional('weeklyMemory'),...optional('conversations'),
    ...optional('parcelOpening'),...optional('narrativeTurn'),...optional('otherSideHistory'),...optional('otherSideNpc'),...optional('socialSkills'),...optional('socialInvitations'),...optional('strategy'),...optional('society'),...optional('internet'),...optional('stockAccounts'),...optional('customProfile'),...optional('fifth')]);
  const profile = Object.hasOwn(p, 'customProfile') ? normalizeCustomProtagonistProfile(p.customProfile) : null;
  if (!!profile !== Object.hasOwn(p, 'fifth') || (Object.hasOwn(p, 'customProfile') && !profile)
    || (profile && (!hasThird || !hasFourth))) invalid('自定义主角存档不完整');
  const cast: readonly ProtagonistId[] = profile ? [...PROTAGONISTS, 'custom'] : PROTAGONISTS;
  const actorInSave = (x: unknown): ProtagonistId => isProtagonistId(x) && cast.includes(x) ? x : invalid('该主角尚未建立');
  const a = exact(p.accounts, ['active','people','ledger','phoneAccess']);
  const who = actorInSave(a.active), others = cast.filter(id => id !== who);
  const accountKeys = ['soyo','sakiko',...(hasThird?['emma']:[]),...(hasFourth?['renako']:[]),...(profile?['custom']:[])];
  const rawPeople = exact(a.people, accountKeys);
  const accounts = makeDualLedger(0, 0, 0, 0); accounts.active = who;
  if (profile) accounts.people.custom = { id: 'custom', deviceId: 'unread-city-phone-custom', theme: 'renako-soft',
    cards: { gpt: 0, claude: 0, gemini: 0 } };
  for (const owner of accountKeys as ProtagonistId[]) {
    const row = exact(rawPeople[owner], ['id','deviceId','theme','cards']), cards = exact(row.cards, ['gpt','claude','gemini']);
    if (row.id !== owner || row.deviceId !== accounts.people[owner].deviceId || row.theme !== accounts.people[owner].theme) invalid('设备身份无效');
    for (const name of FICTIONAL_CARDS) accounts.people[owner].cards[name] = integer(cards[name]);
    if (appiePayBalance(accounts, owner) > 2000000000) fail('余额超过上限');
  }
  accounts.ledger = distinct(array(a.ledger, 10000, raw => {
    const e = exact(raw, ['id','actor','card','deltaCents','note']);
    return {id: string(e.id,120), actor: actorInSave(e.actor), card: card(e.card), deltaCents: integer(e.deltaCents,2000000000,-2000000000), note: string(e.note)};
  }));
  accounts.phoneAccess = distinct(array(a.phoneAccess, 10000, raw => {
    const e = exact(raw, ['id','actor','owner','operation','authorized','detail','at']);
    if (!['inspect','send_message','change_calendar','order_delivery','buy'].includes(String(e.operation))) return invalid('手机审计操作无效');
    return {id:identifier(e.id),actor:actorInSave(e.actor),owner:actorInSave(e.owner),operation:e.operation as 'inspect'|'send_message'|'change_calendar'|'order_delivery'|'buy',authorized:boolean(e.authorized),detail:string(e.detail),at:string(e.at,80)};
  }));
  function readPersonal(value: unknown): PersonalState {
    const hasCatalog = !!value && typeof value === 'object' && Object.hasOwn(value, 'storyItems');
    const hasBooks = !!value && typeof value === 'object' && Object.hasOwn(value, 'bookReading');
    const row = exact(value, personalKeys.filter(key => (key !== 'storyItems' || hasCatalog) && (key !== 'bookReading' || hasBooks)));
    return personalState(parseLegacy({ ...base, storyItems: [], bookReading: {}, ...row, schema_version: '1.11.0' }));
  }
  const inactive = readPersonal(p.inactive);
  let third: PersonalState;
  if (hasThird) {
    third = readPersonal(p.third);
  } else {
    // 1.12 dual saves keep their exact `inactive` state and receive one
    // deterministic third protagonist at the current world seed/clock.
    third = personalState(emmaPersonalState(base));
    if (legacyMoney) third.player.balance /= TOKYO_MONEY_FACTOR;
  }
  if (!accountKeys.includes('emma')) {
    accounts.people.emma.cards.gpt = money(third.player.balance);
    if (appiePayBalance(accounts, 'emma') > 2000000000) fail('余额超过上限');
  }
  let fourth: PersonalState;
  if (hasFourth) {
    fourth = readPersonal(p.fourth);
  } else {
    fourth = personalState(renakoPersonalState(base));
    if (legacyMoney) fourth.player.balance /= TOKYO_MONEY_FACTOR;
  }
  if (!accountKeys.includes('renako')) {
    accounts.people.renako.cards.gpt = money(fourth.player.balance);
    if (appiePayBalance(accounts, 'renako') > 2000000000) fail('余额超过上限');
  }
  const fifth = profile ? readPersonal(p.fifth) : undefined;
  if (money(base.player.balance) !== appiePayBalance(accounts, who)
    || money(inactive.player.balance) !== appiePayBalance(accounts, others[0])
    || money(third.player.balance) !== appiePayBalance(accounts, others[1])
    || money(fourth.player.balance) !== appiePayBalance(accounts, others[2])
    || (fifth && money(fifth.player.balance) !== appiePayBalance(accounts, others[3]))) invalid('余额投影与 Appie Pay 不一致');
  const deviceKeys = ['soyo','sakiko',...(hasThird?['emma']:[]),...(hasFourth?['renako']:[]),...(profile?['custom']:[])];
  const rawDevices = exact(p.devices, deviceKeys);
  const parseDevice = (x: unknown): DeviceState => {
    const optional = ['offers','appearance', 'stockWatchlist', 'chatGpt', 'tiktok', 'radio', 'snapbook'].filter(key => x && typeof x === 'object' && Object.hasOwn(x,key));
    const d = exact(x, ['locked','share','calendar','notifications',...optional]);
    const hasFeed = d.tiktok && typeof d.tiktok === 'object' && Object.hasOwn(d.tiktok, 'feed');
    const tiktok = Object.hasOwn(d,'tiktok') ? exact(d.tiktok,hasFeed ? ['liked','feed'] : ['liked']) : null;
    const feed = tiktok && hasFeed ? array(tiktok.feed, RECOMMENDATION_LIMIT, raw => {
      const clip = exact(raw, ['id','author','title','text','imageSearch','footage']);
      if (!isTikTokClip(clip.footage)) return invalid('短片画面无效');
      return {id:identifier(clip.id), author:string(clip.author,48), title:string(clip.title,96),
        text:clip.text === '' ? '' : string(clip.text,300), imageSearch:clip.imageSearch === '' ? '' : string(clip.imageSearch,100), footage:clip.footage};
    }) : undefined;
    const extras: Pick<DeviceState, 'radio' | 'snapbook' | 'tiktok'> = {};
    if (tiktok) {
      const liked = array(tiktok.liked, TIKTOK_CLIPS.length + (feed?.length ?? 0), id => {
        if (isTikTokClip(id) || (typeof id === 'string' && feed?.some(row => row.id === id))) return id;
        return invalid('短视频编号无效');
      });
      extras.tiktok = {liked:[...new Set(liked)], ...(feed ? {feed} : {})};
    }
    if (Object.hasOwn(d, 'radio')) {
      if (d.radio !== true) invalid('电台安装状态无效');
      extras.radio = true;
    }
    if (Object.hasOwn(d, 'snapbook')) {
      const album = exact(d.snapbook, ['photos']);
      extras.snapbook = { photos: array(album.photos, PHOTO_LIMIT, raw => {
        const photo = exact(raw, ['scene', 'at', 'note']);
        if (!isSnapScene(photo.scene)) return invalid('照片不存在');
        return {scene: photo.scene, at: integer(photo.at, 525600000), note: photo.note === '' ? '' : string(photo.note, 120)};
      }) };
    }
    const chatGpt = Object.hasOwn(d, 'chatGpt') ? parseChatHistory(d.chatGpt) : undefined;
    return { ...extras, ...(Object.hasOwn(d,'offers')?{offers:parseOfferBook(d.offers,gameMinute(base))}:{}), ...(chatGpt ? {chatGpt} : {}),
      ...(Object.hasOwn(d,'stockWatchlist') ? { stockWatchlist: parseStockWatchlist(d.stockWatchlist) } : {}),
      ...(Object.hasOwn(d,'appearance')?{appearance:parsePhoneAppearance(d.appearance)}:{}), locked: boolean(d.locked), share: share(d.share), calendar: distinct(array(d.calendar,100,raw => {
      const isStock = !!raw && typeof raw === 'object' && Object.hasOwn(raw,'stockCode');
      const e = exact(raw, ['id','title','locationId','start','duration','reminded',...(isStock?['stockCode','reviewed']:[])]);
      const locationId = savedOutingLocation(string(e.locationId,80));
      const event = {id: identifier(e.id), title: string(e.title,100), locationId, start: integer(e.start,525600000), duration: integer(e.duration,1440,1), reminded: boolean(e.reminded)};
      if (isStock) {
        const stockCode = identifier(e.stockCode);
        validateStockCalendar(event, stockCode);
        return { ...event, stockCode, reviewed: boolean(e.reviewed) };
      }
      if (!isCalendarLocation(locationId)) invalid('日历地点无效');
      return event;
    })), notifications: distinct(array(d.notifications,200,raw => {
      const n = exact(raw, ['id','text','at','read']), id = string(n.id,128);
      return {id,text:string(n.text),at:integer(n.at,525600000),read:boolean(n.read) || isSmsPhoneNotice(id)};
    })) };
  };
  const devices = { soyo: defaultDevice(), sakiko: defaultDevice(), emma: defaultDevice(), renako: defaultDevice() } as ProtagonistWorld['devices'];
  for (const owner of deviceKeys as ProtagonistId[]) devices[owner] = parseDevice(rawDevices[owner]);
  const orders = distinct(array(p.orders,500,raw => {
    const opt = (k:string) => raw && typeof raw==='object' && Object.hasOwn(raw,k) ? [k] : [];
    const o = exact(raw,['id','owner','actor','kind','storeId','itemId','quantity','card','totalCents','address','due','status',...opt('offer'),...opt('payInThree')]);
    const item = (o.kind === 'shop' || o.kind === 'delivery') ? phoneOrderItem(o.kind, string(o.itemId,80), string(o.storeId,80)) : null;
    if (!item || !['paid','delivered','received','cancelled'].includes(String(o.status))) return invalid('订单无效');
    const quantity = integer(o.quantity,20,1), totalCents = integer(o.totalCents);
    const kind = o.kind as PhoneOrder['kind'];
    const details = {...(Object.hasOwn(o,'offer')?{offer:offerId(o.offer)}:{}), ...(Object.hasOwn(o,'payInThree')?{payInThree:true as const}:{})};
    if(details.payInThree&&(o.payInThree!==true||kind!=='shop'||o.card!=='gemini'))return invalid('分期订单无效');
    orderPackSize(item, { kind, quantity, totalCents,...details }, legacyMoney);
    return {...details,id:identifier(o.id),owner:actorInSave(o.owner),actor:actorInSave(o.actor),kind,storeId:identifier(o.storeId),itemId:item.id,quantity,card:card(o.card),totalCents,address:savedOutingLocation(string(o.address,80)),due:integer(o.due,525600000),status:o.status as PhoneOrder['status']};
  }));
  const operations = distinct(array(p.operations,2000,raw => {
    const r=exact(raw,['id','actor','owner','command']); return {id:identifier(r.id),actor:actorInSave(r.actor),owner:actorInSave(r.owner),command:string(r.command,typeof r.command==='string' && r.command.startsWith('{"type":"network_update",') ? NETWORK_UPDATE_LIMIT : 2000)};
  }));
  const conversations: ProtagonistTextMessage[] = Object.hasOwn(p,'conversations') ? distinct(array(p.conversations,10000,raw => {
    const item=exact(raw,['id','from','to','at','text','replyTo','expectsReply']);
    const from=actorInSave(item.from),to=actorInSave(item.to);
    if(from===to) invalid('短信双方不能是同一主角');
    const replyTo=item.replyTo===null?null:identifier(item.replyTo);
    const expectsReply=boolean(item.expectsReply);
    if(replyTo!==null&&expectsReply) invalid('自动回复不能再触发自动回复');
    return {id:identifier(item.id),from,to,at:integer(item.at,525600000),text:messageText(item.text),replyTo,expectsReply};
  })) : [];
  if(conversations.some(row => row.replyTo!==null && !conversations.some(parent =>
    parent.id===row.replyTo && parent.from===row.to && parent.to===row.from && parent.expectsReply))) invalid('短信回复来源无效');
  const narrativeTurn = Object.hasOwn(p, 'narrativeTurn') ? integer(p.narrativeTurn, Number.MAX_SAFE_INTEGER) : 0;
  const now = gameMinute(base);
  const otherSideHistory = Object.hasOwn(p, 'otherSideHistory') ? distinct(array(p.otherSideHistory, 100, raw => {
    const hasHash = !!raw && typeof raw === 'object' && Object.hasOwn(raw, 'payloadHash');
    const row = exact(raw, ['id', 'at', 'turn', 'protagonists', ...(hasHash ? ['payloadHash'] : [])]);
    const at = integer(row.at, now), turn = integer(row.turn, narrativeTurn);
    const protagonists = array(row.protagonists, 4, actorInSave);
    if (!protagonists.length || new Set(protagonists).size !== protagonists.length) invalid('旁线主角集合无效');
    return { id: identifier(row.id), at, turn, protagonists,
      ...(hasHash ? { payloadHash: string(row.payloadHash, 16) } : {}) };
  })) : [];
  if (otherSideHistory.some((row, index) => index > 0 && (row.at < otherSideHistory[index - 1]!.at || row.turn < otherSideHistory[index - 1]!.turn)))
    invalid('旁线事件记录顺序无效');
  const otherSideNpc: NonNullable<ProtagonistWorld['otherSideNpc']> = {};
  if (Object.hasOwn(p, 'otherSideNpc')) {
    if (!p.otherSideNpc || typeof p.otherSideNpc !== 'object' || Array.isArray(p.otherSideNpc)
      || Object.keys(p.otherSideNpc).length > 40) invalid('NPC旁线变量列表无效');
    for (const [id, raw] of Object.entries(p.otherSideNpc)) {
      if (!id.startsWith('majo-') && !id.startsWith('watanare-') && !id.startsWith('bang-')) invalid('NPC旁线身份无效');
      if (PROTAGONIST_PERSON_ID_LIST.includes(id) || !residentById(id)) invalid('NPC旁线身份无效');
      const row = exact(raw, ['locationId', 'at', 'until', 'status']);
      const locationId = savedOutingLocation(string(row.locationId, 80)), at = integer(row.at, now), until = integer(row.until, 525599999);
      if (!(isKnownLocation(locationId) || sceneAreas.some(area => sceneLocationId(area.id) === locationId))
        || until <= at || until > at + 1440) invalid('NPC旁线地点或有效期无效');
      otherSideNpc[id] = { locationId, at, until, status: string(row.status, 120) };
    }
  }
  const result: ProtagonistWorld = {revision:integer(p.revision,Number.MAX_SAFE_INTEGER),inactive,third,fourth,accounts,devices,orders,operations,conversations,
    narrativeTurn, otherSideHistory, otherSideNpc, ...(profile && fifth ? { customProfile: profile, fifth } : {})};
  if (Object.hasOwn(p,'phoneEvents'))result.phoneEvents=parsePhoneEvents(p.phoneEvents,cast,now);
  if (Object.hasOwn(p,'finance')) result.finance = parsePhoneFinance(p.finance,cast,now);
  if(result.finance)validatePhoneFinanceLedger(result.finance,accounts.ledger);
  const plans=result.finance?.installments??[], financed=orders.filter(o=>o.payInThree);
  if(financed.length!==plans.length||plans.some(plan=>!financed.some(order=>order.id===plan.id&&order.owner===plan.owner&&order.totalCents===plan.totalCents&&(order.status==='cancelled')===(plan.cancelledAt!==null))))invalid('购物订单与分期记录不一致');
  if (Object.hasOwn(p, 'parcelOpening')) {
    result.parcelOpening = parseParcelOpening(p.parcelOpening);
    if (result.parcelOpening.recipient === 'custom' && !profile) invalid('新生包裹缺少收件人');
  }
  if (Object.hasOwn(p,'npcWallets')) result.npcWallets = parseNpcWallets(p.npcWallets);
  if (Object.hasOwn(p, 'npcPhone')) result.npcPhone = parseNpcPhone(p.npcPhone, {...base, schema_version:'1.13.0', protagonists:result});
  result.backgroundLife = Object.hasOwn(p,'backgroundLife') ? parseBackgroundLife(p.backgroundLife,base,parseLegacy,!hasThird||!hasFourth,!!profile) : initializeBackgroundLife({...base,schema_version:'1.13.0',protagonists:result});
  result.weeklyMemory = Object.hasOwn(p,'weeklyMemory') ? parseWeeklyMemory(p.weeklyMemory,base.clock) : createWeeklyMemory(gameMinute(base));
  result.socialSkills = Object.hasOwn(p,'socialSkills') ? parseSocialSkills(p.socialSkills, !!profile) : createSocialSkills(!!profile);
  if (Object.hasOwn(p, 'socialInvitations')) result.socialInvitations = parseSocialInvitations(p.socialInvitations, gameMinute(base));
  result.strategy = Object.hasOwn(p, 'strategy') ? parseStrategyState(p.strategy, gameMinute(base)) : createGameStrategyState(gameMinute(base));
  if (!!profile !== Object.hasOwn(result.strategy.people, 'custom')) invalid('个人状态与自定义主角不一致');
  result.society = Object.hasOwn(p, 'society') ? parseSocietyState(p.society, gameMinute(base)) : createSocietyState();
  if (Object.hasOwn(p, 'internet')) {
    const internet = parseInternetState(p.internet);
    if (internet.customName && internet.customName !== profile?.name) invalid('网络账号与自定义身份不一致');
    result.internet = profile ? { ...internet, customName: profile.name } : internet;
  }
  if (Object.hasOwn(p, 'stockAccounts')) result.stockAccounts = parseStockAccounts(p.stockAccounts,gameMinute(base));
  return result;
}
function validateStockCalendar(event: Pick<CalendarEvent,'title'|'locationId'|'start'|'duration'>, code: string) {
  const name = stockName(code);
  if (!name || event.locationId !== STOCK_CALENDAR_LOCATION || event.title !== `回顾${name}行情`) invalid('行情回顾日程无效');
  if (!fitsMarketSession(event.start,event.duration)) fail('请选择交易时段内的回顾时间');
}
export function isCalendarLocation(id:string) {
  return isKnownLocation(id) || isInternationalLocation(id) || isBeijingLocation(id);
}

function isKnownLocation(locationId: string): boolean {
  return coastalTransfer(locationId) || !!getCampusInterior(locationId) || sceneLandmarks.some(x=>x.id===locationId) || ['gate','library','cafe','dorm','teaching','sports','junction','bookshop','convenience','street-cafe','pocket-park','bus-stop'].includes(locationId);
}
function parseNpcWallets(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) invalid('联系人钱包无效');
  const rows = Object.entries(raw);
  if (rows.length > 200) invalid('联系人钱包条目超过上限');
  return Object.fromEntries(rows.map(([npcId, balance]) => [identifier(npcId), integer(balance, 2000000000)] as const));
}

/** Every protagonist receives the same living allowance each Monday at 08:00. */
export const WEEKLY_ALLOWANCE_YEN = 15_000;
/** GPT 储蓄卡 pays 1% a year, credited weekly on the balance held just before the allowance. */
export const SAVINGS_ANNUAL_RATE_PERCENT = 1;
export function weeklySavingsInterestYen(savingsCents: number): number {
  return Math.max(0, Math.floor(savingsCents * SAVINGS_ANNUAL_RATE_PERCENT / (100 * 100 * 52)));
}
const ALLOWANCE_MINUTE_OF_DAY = 8 * 60;
const yenText = (yen: number) => yen.toLocaleString('en-US');
function settleWeeklyAllowance(minuteBefore: number, next: WorldState): void {
  const p = next.protagonists!, minuteAfter = gameMinute(next);
  if (minuteAfter <= minuteBefore) return;
  const lastDay = Math.min(GAME_DAY_LIMIT, Math.floor(minuteAfter / 1440) + 1);
  for (let day = Math.floor(minuteBefore / 1440) + 1; day <= lastDay; day += 1) {
    const at = (day - 1) * 1440 + ALLOWANCE_MINUTE_OF_DAY;
    if (!(minuteBefore < at && minuteAfter >= at) || gameWeekday(day) !== 1) continue;
    for (const owner of enabledProtagonists(next)) {
      const allowanceId = `allowance:${day}:${owner}`, interestId = `interest:${day}:${owner}`;
      const lines: string[] = [], alerts: string[] = [];
      settleOwnerFinance(next,owner,at);
      const gpt=p.accounts.people[owner].cards.gpt;
      const interestYen = weeklySavingsInterestYen(p.finance?financeSavingsPrincipalCents(p.finance,owner,gpt):gpt);
      if (interestYen > 0 && !p.accounts.ledger.some(row => row.id === interestId)
        && appiePayBalance(p.accounts, owner) + interestYen * 100 <= 2000000000) {
        p.accounts = applyCardTransaction(p.accounts, { id: interestId, actor: owner, card: 'gpt', deltaCents: interestYen * 100, note: '储蓄卡本周利息' });
        lines.push(`GPT 储蓄卡本周利息 ${yenText(interestYen)} 日元已入账。`);
        alerts.push(`储蓄利息 +${yenText(interestYen)} 日元`);
      }
      const cents = WEEKLY_ALLOWANCE_YEN * 100;
      if (!p.accounts.ledger.some(row => row.id === allowanceId) && appiePayBalance(p.accounts, owner) + cents <= 2000000000) {
        p.accounts = applyCardTransaction(p.accounts, { id: allowanceId, actor: owner, card: 'gpt', deltaCents: cents, note: '本周生活费到账' });
        lines.unshift(`本周生活费 ${yenText(WEEKLY_ALLOWANCE_YEN)} 日元已到账 Appie Pay。`);
        alerts.unshift(`本周生活费到账 +${yenText(WEEKLY_ALLOWANCE_YEN)} 日元`);
      }
      settleOwnerFinance(next,owner,at);
      if (!lines.length) continue;
      const id = alerts[0]!.startsWith('本周生活费') ? allowanceId : interestId;
      const person = personState(next, owner);
      person.player.balance = appiePayBalance(p.accounts, owner) / 100;
      person.journal.push({ id, text: lines.join(''), at: `第 ${day} 天 08:00` });
      person.journal = person.journal.slice(-100);
      const d = p.devices[owner];
      if (d.notifications.length < 200 || d.notifications.some(n => n.read))
        notify(next, owner, id, alerts.join('，'), at);
    }
  }
}

/** Adapt all legacy money paths once, including nested travel legs and model actions. */
export function finishPersonalChange(before: WorldState, after: WorldState, note: string, reservedOtherSide?: ReadonlySet<ProtagonistId>, legacyOwner: ProtagonistId = 'soyo'): WorldState {
  if (!before.protagonists) {
    applyTrainingRecovery(before, after, legacyOwner, after.player);
    applyHygieneRecovery(before, after, legacyOwner, after.player);
    return after;
  }
  if (JSON.stringify(legacyView(before)) === JSON.stringify(legacyView(after))) return clone(before);
  const p = clone(before.protagonists), owner = p.accounts.active;
  const stay = after.lodging?.[owner];
  const hotel = stay && stay.checkedInAt !== before.lodging?.[owner]?.checkedInAt
    ? HOTELS.find(h => h.id === stay.hotelId) : undefined;
  if (hotel && stay) note = `${hotel.name} · ${stay.roomNumber} 号房`;
  const delta = money(after.player.balance) - money(before.player.balance);
  if (delta > 0) p.accounts=applyCardTransaction(p.accounts,{id:`world:${p.revision}:credit`,actor:owner,card:'gpt',deltaCents:delta,note});
  else if (delta < 0) {
    let remaining=-delta;
    for (const name of FICTIONAL_CARDS) {
      const debit=Math.min(remaining,p.accounts.people[owner].cards[name]); if (!debit) continue;
      p.accounts=applyCardTransaction(p.accounts,{id:`world:${p.revision}:${name}`,actor:owner,card:name,deltaCents:-debit,note}); remaining-=debit;
    }
    if (remaining) fail('余额不足');
  }
  const elapsed=gameMinute(after)-gameMinute(before);
  if (elapsed < 0) invalid('世界时钟不能倒退');
  const next={...after,schema_version:'1.13.0' as const,protagonists:p};
  // A newly exchanged number is stored on both phones. Existing relationships retain their scores.
  for (const targetOwner of otherProtagonists(owner, next)) {
    const id = 'protagonist-' + targetOwner;
    const added = next.contacts.find(c => c.id === id && c.tag === '当面结识');
    if (!added || before.contacts.some(c => c.id === id)) continue;
    const receiver = personState(next, targetOwner);
    const reciprocalId = 'protagonist-' + owner;
    if (receiver.contacts.some(c => c.id === reciprocalId || c.name === protagonistName(next, owner))) continue;
    if (receiver.contacts.length >= CONTACT_PROFILE_LIMITS.contacts) fail('对方联系人已满');
    receiver.contacts.push({ id: reciprocalId, name: protagonistName(next, owner), tag: '当面结识',
      summary: '当面交换了联系方式。', affinity: 0, status: '已交换联系方式', portraitId: 'deepseek',
      sourcePersonId: null, isMain: true });
  }
  if (hotel && stay) {
    notify(next, owner, `hotel:${hotel.id}:${owner}:${stay.checkedInAt}`,
      `${hotel.name} · ${stay.roomNumber} 号房。Appie Pay 已支付 ¥${stay.price}，当地时间 ${hotelCheckoutLabel(stay)} 退房。`, stay.checkedInAt);
  }
  settleWeeklyAllowance(gameMinute(before),next);
  settleBackgroundLife(before,next,reservedOtherSide);
  applyTrainingRecovery(before, next, owner, next.player);
  applyHygieneRecovery(before, next, owner, next.player);
  settleStrategyWorld(before,next);
  settleSocietyWorld(before,next);
  settleSocialAgendas(before,next);
  settlePhoneTime(next);
  settleStockWorld(before,next);
  settleEquippedReading(before, next);
  projectReadingSpirits(next);
  notifyNewPersonalSpirits(before, next);
  settleStockDividends({
    minuteBefore: gameMinute(before),
    minuteAfter: gameMinute(next),
    stockAccounts: p.stockAccounts,
    hasJournalId: (owner, id) => personState(next, owner).journal.some(entry => entry.id === id),
    pushJournal: (owner, entry) => {
      const target = personState(next, owner);
      target.journal.push(entry);
      target.journal = target.journal.slice(-100);
    },
    notify: (owner, id, text) => {
      const d = next.protagonists!.devices[owner];
      if (d.notifications.length < 200 || d.notifications.some(n => n.read)) notify(next, owner, id, text);
    },
  });
  captureNewJournalEvidence(before,next);
  settleWeeklyMemory(next);
  p.revision++; return next;
}

export type TransferParty = { kind: 'protagonist'; id: ProtagonistId; name: string } | { kind: 'npc'; id: string; name: string };
const NPC_WALLET_LIMIT = 2_000_000_000;
const walletOf = (p: ProtagonistWorld, npcId: string): number => p.npcWallets?.[npcId] ?? 0;

/** Transfers may name a protagonist directly, a protagonist contact, or a saved NPC contact of the viewpoint owner. */
export function resolveTransferParty(s: WorldState, who: ProtagonistId, raw: unknown): TransferParty {
  const value = identifier(raw);
  const direct = enabledProtagonists(s).find(id => id === value);
  if (direct) return { kind: 'protagonist', id: direct, name: protagonistName(s, direct) };
  if (value.startsWith('protagonist-')) {
    const target = actor(value.slice('protagonist-'.length));
    if (!enabledProtagonists(s).includes(target)) return fail('该角色尚未入住。');
    return { kind: 'protagonist', id: target, name: protagonistName(s, target) };
  }
  const person = protagonistForPerson(value);
  if (person) return { kind: 'protagonist', id: person, name: protagonistName(s, person) };
  const contact = personState(s, who).contacts.find(row => !row.id.startsWith('protagonist-') && (row.id === value || row.sourcePersonId === value));
  return contact ? { kind: 'npc', id: contact.sourcePersonId ?? contact.id, name: contact.name } : fail('转账对象必须是已保存的联系人或主角');
}

/**
 * Move money between two parties with one debit and one credit; cents are
 * conserved. Protagonist legs run through the authoritative Appie Pay ledger,
 * NPC legs through shared contact wallets. Funds are checked before any
 * mutation so a rejected transfer leaves both sides untouched; the caller
 * owns cloning and replay protection.
 */
export function applyPartyTransfer(s: WorldState, transferId: string, from: TransferParty, to: TransferParty, cents: number, reason = '', fromCard?: FictionalCardId): void {
  const p = s.protagonists!;
  if (!/^[a-zA-Z0-9][\w:.-]{0,110}$/.test(transferId)) invalid('转账记录 ID 无效');
  if (!Number.isSafeInteger(cents) || cents < 1) fail('请输入有效的转账金额');
  if (from.kind === 'protagonist' && from.id === to.id) fail('不能转给自己');
  if (from.kind === 'protagonist') {
    const cards=p.accounts.people[from.id].cards;
    const freeGemini=financeTransferableGeminiCents(p.finance,from.id,cards.gemini);
    const available=fromCard ? fromCard==='gemini'?freeGemini:cards[fromCard] : cards.gpt+cards.claude+freeGemini;
    if (available < cents) fail(`余额不足，这笔转账需要 ${(cents / 100).toFixed(2)} 日元`);
  } else if (walletOf(p, from.id) < cents) {
    fail(`${from.name}的余额不足，无法完成这笔转账`);
  }
  if (to.kind === 'npc' && walletOf(p, to.id) + cents > NPC_WALLET_LIMIT) fail('对方账户余额超过上限');
  const legNote = (text: string) => text.slice(0, 240);
  const outNote = legNote(`转账给${to.name}${reason ? `：${reason}` : ''}`);
  const inNote = legNote(`收到${from.name}的转账${reason ? `：${reason}` : ''}`);
  p.npcWallets ??= {};
  if (from.kind === 'protagonist') {
    if (fromCard) {
      p.accounts = applyCardTransaction(p.accounts, { id: `${transferId}:out`, actor: from.id, card: fromCard, deltaCents: -cents, note: outNote });
    } else {
      let remaining = cents;
      for (const card of FICTIONAL_CARDS) {
        const balance=p.accounts.people[from.id].cards[card];
        const debit=Math.min(remaining,card==='gemini'?financeTransferableGeminiCents(p.finance,from.id,balance):balance);
        if (!debit) continue;
        p.accounts = applyCardTransaction(p.accounts, { id: `${transferId}:out:${card}`, actor: from.id, card, deltaCents: -debit, note: outNote });
        remaining -= debit;
      }
    }
  } else p.npcWallets[from.id] = walletOf(p, from.id) - cents;
  if (to.kind === 'protagonist') {
    p.accounts = applyCardTransaction(p.accounts, { id: `${transferId}:in`, actor: to.id, card: 'gpt', deltaCents: cents, note: inNote });
  } else p.npcWallets[to.id] = walletOf(p, to.id) + cents;
  // Keep every involved protagonist's legacy balance projection identical to the ledger.
  for (const party of [from, to]) if (party.kind === 'protagonist') personState(s, party.id).player.balance = appiePayBalance(p.accounts, party.id) / 100;
}

/**
 * Story transfer actions are booked here, after finishPersonalChange: the
 * legacy money mirror only tracks the active protagonist, so every leg is
 * written directly against the authoritative ledger and contact wallets.
 * Stable ledger entry IDs make replayed commits idempotent.
 */
export function applyStoryTransferLegs(state: WorldState, actions: readonly StoryAction[], turnId: string): WorldState {
  const transfers = actions.flatMap((action, index) => action.type === 'transfer' ? [{ action, index }] : []);
  if (!state.protagonists || !transfers.length) return state;
  const s = clone(state), p = s.protagonists!, who = activeProtagonist(s);
  const at = `第 ${s.clock.day} 天 ${String(s.clock.hour).padStart(2, '0')}:${String(s.clock.minute).padStart(2, '0')}`;
  let booked = false;
  for (const [order, { action }] of transfers.entries()) {
    const transferId = `wa:${turnId}:t${order}`;
    if (p.accounts.ledger.some(row => row.id.startsWith(`${transferId}:out`) || row.id === `${transferId}:in`) ||
      s.journal.some(row => row.id === `${transferId}:journal`)) continue;
    const from = resolveTransferParty(s, who, action.from);
    const to = resolveTransferParty(s, who, action.to);
    applyPartyTransfer(s, transferId, from, to, action.cents, action.reason);
    s.journal.push({ id: `${transferId}:journal`, text: `${from.name}向${to.name}转账 ${(action.cents / 100).toFixed(2)} 日元：${action.reason}`.slice(0, 1000), at });
    s.journal = s.journal.slice(-100);
    booked = true;
  }
  if (booked) p.revision++;
  return s;
}
export function notify(s: WorldState, owner: ProtagonistId, id: string, text: string, at = gameMinute(s)) {
  const d=s.protagonists!.devices[owner]; if(d.notifications.some(n=>n.id===id)) return;
  if(d.notifications.length>=200){ const index=d.notifications.findIndex(n=>n.read); if(index<0) fail('未读通知已满，请先阅读');d.notifications.splice(index,1); }
  // Source times and a stable tie-break keep delayed reminders independent of step size.
  const index=d.notifications.findIndex(n=>n.at>at || n.at===at && n.id>id);
  d.notifications.splice(index<0?d.notifications.length:index,0,{id,text,at,read:isSmsPhoneNotice(id)});
}
/** Compare committed spirit ownership; loading a save never creates a notification. */
export function notifyNewPersonalSpirits(before: WorldState, after: WorldState): WorldState {
  const previous = before.protagonists?.strategy, current = after.protagonists?.strategy;
  if (!previous || !current) return after;
  for (const owner of enabledProtagonists(after)) {
    const device = after.protagonists!.devices[owner];
    if (!device) continue;
    const old = previous.people[owner]?.spirits ?? [];
    for (const spirit of current.people[owner]?.spirits ?? []) {
      if (old.some(row => row.id === spirit.id)) continue;
      if (spirit.grantedAt > gameMinute(after) || (spirit.expiresAt !== null && spirit.expiresAt <= gameMinute(after))) continue;
      if (spirit.id === AFTER_RAIN_SPIRIT_ID && device.notifications.some(row => row.id === 'book-reading:' + MYGO_RAIN_BOOK_ID && row.at === spirit.grantedAt)) continue;
      const definition = SPIRIT_CATALOG.find(row => row.id === spirit.id);
      if (!definition) continue;
      const id = 'spirit:' + spirit.id + ':' + spirit.grantedAt;
      const effect = definition.modifiers.map(formatStrategyModifier).join('、');
      const message = '获得民族精神「' + definition.title + '」' + (effect ? '：' + effect : '') + '。';
      if (device.notifications.length >= 200 && !device.notifications.some(row => row.read)) continue;
      notify(after, owner, id, message.slice(0, 240), spirit.grantedAt);
    }
  }
  return after;
}
/** Foreground time is accrued at each action; unchanged background equipment follows the same interval. */
export function settleEquippedReading(before: WorldState, next: WorldState): void {
  const active = activeProtagonist(next);
  for (const owner of enabledProtagonists(next)) {
    if (!next.protagonists!.devices[owner]) continue;
    if (owner !== active) advanceBookReading(personState(next, owner), gameMinute(before), gameMinute(next));
    flushBookReadingCompletions(next, owner);
  }
}

function flushBookReadingCompletions(state: WorldState, owner: ProtagonistId): void {
  const personal = personState(state, owner), device = state.protagonists!.devices[owner];
  const travelPending = state.protagonists!.backgroundLife?.people[owner]?.pending?.kind === 'travel';
  for (const [id, receipt] of Object.entries(personal.bookReading ?? {})) {
    const item = getBook(id);
    if (!item || receipt.completedAt === undefined || receipt.completedAt > gameMinute(state)) continue;
    // Keep a background trip’s recorded departure/body quote valid until that trip ends.
    if (!receipt.rewarded && !travelPending) {
      personal.player.energy = adjustEnergy(personal.player.energy, item.readingReward.energy ?? 0);
      personal.player.morale = Math.min(100, personal.player.morale + (item.readingReward.morale ?? 0) + (personal.talents?.found.includes('reader')?3:0));
      personal.player.stress = Math.max(0, personal.player.stress + (item.readingReward.stress ?? 0));
      receipt.rewarded = true;
    }
    if (!receipt.notified && (device.notifications.length < 200 || device.notifications.some(n => n.read))) {
      const extra = id === MYGO_RAIN_BOOK_ID ? `获得民族精神「${AFTER_RAIN_SPIRIT_TITLE}」，持续 3 天。` : '';
      notify(state, owner, `book-reading:${id}`, `读完${item.name}了。${extra}`, receipt.completedAt);
      receipt.notified = true;
    }
  }
}
function financeInputs(s:WorldState,owner:ProtagonistId,now:number,requestId:string){return {owner,now,requestId,cards:s.protagonists!.accounts.people[owner].cards,postingLimit:10000-s.protagonists!.accounts.ledger.length};}
const financeLabels={deposit_opened:'七日存单已开立',deposit_paid:'七日存单本息到账',loan_opened:'周转金已到账',loan_paid:'周转金已还清',loan_overdue:'周转金到期，余额不足',installment_opened:'三期账单已开立',installment_paid:'分期扣款成功',installment_overdue:'分期到期，余额不足',installment_refunded:'分期订单已退回已付款'} as const;
function applyFinanceResult(s:WorldState,owner:ProtagonistId,r:FinanceResult){
  const p=s.protagonists!;p.finance=r.state;
  for(const x of r.postings)p.accounts=applyCardTransaction(p.accounts,{id:x.id,actor:x.owner,card:x.card,deltaCents:x.deltaCents,note:x.note});
  personState(s,owner).player.balance=appiePayBalance(p.accounts,owner)/100;
  const inbox=p.devices[owner].notifications;
  for(const e of r.events)if(inbox.length<200||inbox.some(n=>n.read))
    notify(s,owner,'finance:'+e.id,financeLabels[e.kind]+' · '+(e.cents/100).toFixed(2)+' 日元。',e.at);
}
function settleOwnerFinance(s:WorldState,owner:ProtagonistId,at:number){
  const p=s.protagonists!;
  const f=p.finance;
  if(!f)return;
  const due=f.deposits.some(d=>d.owner===owner&&d.paidAt===null&&d.dueAt<=at)
    ||f.loans.some(d=>d.owner===owner&&d.paidAt===null&&d.dueAt<=at)
    ||f.installments.some(d=>d.owner===owner&&d.cancelledAt===null&&d.parts.some(i=>i.paidAt===null&&i.dueAt<=at));
  if(due)applyFinanceResult(s,owner,settlePhoneFinance(f,financeInputs(s,owner,at,'automatic')));
}
export function settlePhoneTime(s: WorldState) {
  const p=s.protagonists!;
  if(p.phoneEvents){
    const r=settlePhoneEvents(p.phoneEvents,gameMinute(s));p.phoneEvents=r.state;
    for(const n of r.notices){const box=p.devices[n.owner].notifications;if(box.length<200||box.some(x=>x.read))notify(s,n.owner,n.id,n.text,n.at);}
  }
  for(const owner of enabledProtagonists(s))settleOwnerFinance(s,owner,gameMinute(s));
  for(const o of p.orders) if(o.status==='paid'&&o.due<=gameMinute(s)){o.status='delivered';notify(s,o.owner,`order:${o.id}:arrived`,o.kind==='delivery'?'外卖已送达，请到收货地点领取。':'购物包裹已送到住处，回家后可以领取。',o.due);}
  for(const owner of enabledProtagonists(s)) for(const e of p.devices[owner].calendar) if(!e.reminded && e.start<=gameMinute(s)) {e.reminded=true;notify(s,owner,`calendar:${e.id}:${e.start}`,`日程提醒：${e.title}`,e.start);}
  for (const owner of enabledProtagonists(s)) {
    const box = p.devices[owner].notifications;
    for (const n of dueBandRehearsalNotices(owner, gameMinute(s))) {
      if (box.length < 200 || box.some(x => x.read)) notify(s, owner, n.id, n.text, n.at);
    }
  }
}
export function protagonistNearby(s: WorldState, owner: ProtagonistId): boolean {
  if (!s.protagonists || owner === activeProtagonist(s)) return false;
  const other = personState(s, owner);
  if (isPrivateHotelRoom(s.interior?.roomId)) return false;
  if (s.interior || other.interior) return !!(s.interior && other.interior && s.interior.roomId === other.interior.roomId);
  return s.locationId === other.locationId && streetOrigin(s) === streetOrigin(other);
}
export function protagonistsNearby(s: WorldState): boolean {
  if (!s.protagonists) return false;
  return otherProtagonists(activeProtagonist(s), s).some(owner => protagonistNearby(s, owner));
}
export function phoneAccess(s: WorldState, owner: ProtagonistId) {
  const active=activeProtagonist(s); if(owner===active) return {read:true,write:true,authorized:true,reason:''};
  if(!s.protagonists) return {read:false,write:false,authorized:false,reason:'尚未启用主角世界'};
  const device=s.protagonists.devices[owner];
  const near=protagonistNearby(s, owner);
  if(!near) return {read:false,write:false,authorized:false,reason:'需要和对方在同一地点才能接触这台手机'};
  const read=!device.locked || device.share!=='none', write=!device.locked || device.share==='write';
  return {read,write,authorized:device.share!=='none',reason:!read?'手机已锁定，尚未获得许可':!write?'只获得了查看许可':''};
}
function parseCommand(raw: unknown): PhoneCommand {
  const type=(raw as PhoneCommand)?.type;
  if(type==='event_reserve'||type==='event_check_in'||type==='event_cancel')return parsePhoneEventCommand(raw)!;
  if(type==='finance_deposit'||type==='finance_loan'||type==='finance_repay')return parseFinanceCommand(raw)!;
  if(type==='claim_offer'){const c=exact(raw,['type','offer']);return {type,offer:offerId(c.offer)};}
  if (type === 'stock_watch') {
    const c = exact(raw, ['type', 'code', 'following']);
    return { type, code: knownStockCode(c.code), following: boolean(c.following) };
  }
  if (type === 'stock_trade') {
    const c=exact(raw,['type','trade','minute','revision']);
    const minute=integer(c.minute,STOCK_MAX_MINUTE), revision=integer(c.revision,1e9);
    const tradeType=(c.trade as {type?:unknown})?.type;
    if (tradeType==='cancel') {
      const trade=exact(c.trade,['type','orderId']);
      return {type,minute,revision,trade:{type:'cancel',orderId:identifier(trade.orderId)}};
    }
    const trade=exact(c.trade,['type','code','side','kind','quantity','limit']);
    if (trade.type!=='submit' || (trade.side!=='buy'&&trade.side!=='sell') ||
      (trade.kind!=='limit'&&trade.kind!=='market') || (trade.kind==='market'&&trade.limit!==null)) invalid('证券委托无效');
    return {type,minute,revision,trade:{type:'submit',code:identifier(trade.code),side:trade.side,
      kind:trade.kind,quantity:integer(trade.quantity,9999,1),limit:trade.kind==='limit'?integer(trade.limit,1000000,1):null}};
  }
  if (type === 'stock_funds') {
    const c=exact(raw,['type','direction','card','yen','minute','revision']);
    if (c.direction!=='deposit'&&c.direction!=='withdraw') invalid('资金划转方向无效');
    return {type,direction:c.direction,card:card(c.card),yen:integer(c.yen,20000000,1),minute:integer(c.minute,STOCK_MAX_MINUTE),revision:integer(c.revision,1e9)};
  }
  if (type === 'stock_review') {
    const c=exact(raw,['type','id']);
    return {type,id:identifier(c.id)};
  }
  if (type === 'calendar_save') {
    const isStock = !!raw && typeof raw==='object' && Object.hasOwn(raw,'stockCode');
    const repeat=!!raw && typeof raw==='object' && Object.hasOwn(raw,'repeat');
    const c=exact(raw,['type','id','title','locationId','start','duration',...(isStock?['stockCode']:[]),...(repeat?['repeat']:[])]);
    if (repeat && (isStock || (c.repeat!=='daily' && c.repeat!=='weekly'))) return invalid('重复日程类型无效');
    return {type,id:identifier(c.id),title:string(c.title,100),locationId:identifier(c.locationId),
      ...(repeat?{repeat:c.repeat as 'daily'|'weekly'}:{}),
      start:integer(c.start,525600000),duration:integer(c.duration,1440,1),...(isStock?{stockCode:identifier(c.stockCode)}:{})};
  }
  if(type==='network_publish'){
    const withPhoto=raw!==null && typeof raw==='object' && Object.hasOwn(raw,'photo');
    const r=exact(raw,['type','text','parent',...(withPhoto?['photo']:[])]),photo=networkPhoto(r.photo);
    return {type,text:postText(r.text),parent:r.parent===null?null:identifier(r.parent),...(photo?{photo}:{})};
  }
  if(type==='network_update'){const r=exact(raw,['type','items','parent']);const items=parseNetworkDrafts(r.items), command={type:type as 'network_update',items,parent:r.parent===null?null:identifier(r.parent)};if(JSON.stringify(command).length>NETWORK_UPDATE_LIMIT)fail('单次动态内容过长');return command;}
  if(type==='network_like'){const r=exact(raw,['type','id','liked']);return {type,id:identifier(r.id),liked:boolean(r.liked)};}
  if (type === 'network_register') {
    const c = exact(raw, ['type', 'nicknames']);
    return {type, nicknames: array(c.nicknames, 120, n => string(n, 30))};
  }
  if (type === 'network_follow') {
    const c = exact(raw, ['type', 'accountId', 'following']);
    return {type, accountId: identifier(c.accountId), following: boolean(c.following)};
  }
  if (type === 'band_invite') return parseBandInviteCommand(raw);
  if (type === 'send_npc_message' || type === 'send_group_message' || type === 'group_manage' || type === 'resolve_contact_request' || type === 'peek_pages_save') return parseNpcPhoneCommand(raw);
  if (type === 'chatgpt_ask' || type === 'chatgpt_select' || type === 'chatgpt_delete' || type === 'chatgpt_clear') {
    const withRevision = Object.hasOwn(raw as object, 'baseRevision');
    const bound = type === 'chatgpt_ask' && Object.hasOwn(raw as object, 'threadId');
    const fields = type === 'chatgpt_ask' ? ['question', ...(bound ? ['threadId'] : [])] : type === 'chatgpt_clear' ? [] : ['id'];
    const row = exact(raw, ['type', ...fields, ...(withRevision ? ['baseRevision'] : [])]);
    const guard = withRevision ? {baseRevision: integer(row.baseRevision)} : {};
    if (type === 'chatgpt_ask') return {type, question:string(row.question, CHATGPT_QUESTION_LIMIT).trim(), ...(bound ? {threadId:row.threadId === null ? null : identifier(row.threadId)} : {}), ...guard};
    if (type === 'chatgpt_select') return {type, id:row.id === null ? null : identifier(row.id), ...guard};
    if (type === 'chatgpt_delete') return {type, id:identifier(row.id), ...guard};
    return {type, ...guard};
  }
  if (type === 'read_notifications') {
    const withId = Object.hasOwn(raw as object, 'id');
    const withInbox = Object.hasOwn(raw as object, 'inbox');
    const c = exact(raw, ['type', ...(withId ? ['id'] : []), ...(withInbox ? ['inbox'] : [])]);
    const inbox = c.inbox;
    if (withInbox && inbox !== 'mail' && inbox !== 'notifications') return invalid('收件箱无效');
    return { type, ...(withId ? { id: string(c.id, 128) } : {}),
      ...(inbox === 'mail' || inbox === 'notifications' ? { inbox } : {}) };
  }
  const fields: Record<Exclude<PhoneCommand['type'], PhoneEventCommand['type'] | FinanceCommand['type'] | 'claim_offer' | ChatGptCommand['type'] | NpcPhoneCommand['type'] | StockCommand['type'] | 'calendar_save' | 'send_message' | 'peek_chat_append' | 'band_invite' | 'stock_watch' | 'network_follow' | 'network_register' | 'network_publish' | 'network_update' | 'network_like' | 'read_notifications'>,string[]>={appearance:['appearance'],inspect:['section'],device:['locked','share'],transfer:['from','to','cents'],send_transfer:['to','from','cents'],order:['kind','storeId','itemId','quantity','card','address'],cancel_order:['id'],receive_order:['id'],calendar_delete:['id']};
  if(type==='peek_chat_append'){
    const c=exact(raw,['type','npcId','lines']);
    const lines=array(c.lines,6,item=>{
      const row=exact(item,['speaker','text']);
      if(row.speaker!=='protagonist'&&row.speaker!=='npc')invalid('短信发言者无效');
      const value=messageText(row.text);
      if(value.length>180)invalid('生成短信长度超限');
      return {speaker:row.speaker as 'protagonist'|'npc',text:value};
    });
    if(lines.length<2||lines.length%2!==0||lines.some((row,i)=>row.speaker!==(i%2===0?'protagonist':'npc')))
      invalid('双方短信必须轮流发言并以主角开头');
    return {type,npcId:identifier(c.npcId),lines};
  }
  if(type==='send_message'){
    const keys=Object.keys(raw as object).sort().join(',');
    if(keys==='text,type') return {type,text:messageText((raw as {text:unknown}).text)};
    if(keys==='text,to,type') return {type,to:actor((raw as {to:unknown}).to),text:messageText((raw as {text:unknown}).text)};
    return invalid('短信字段无效');
  }
  if(!Object.hasOwn(fields,type)) return invalid('手机操作无效');
  const hasOffer=type==='order'&&Object.hasOwn(raw as object,'offer'), hasPlan=type==='order'&&Object.hasOwn(raw as object,'payInThree');
  const c=exact(raw,['type',...fields[type],...(hasOffer?['offer']:[]),...(hasPlan?['payInThree']:[])]);
  switch(type){
    case 'inspect': if(!['messages','calendar','orders','wallet','chatgpt'].includes(String(c.section))) return invalid('读取范围无效');return {type,section:c.section as 'messages'};
    case 'appearance': return {type,appearance:parsePhoneAppearance(c.appearance)};
    case 'device': return {type,locked:boolean(c.locked),share:share(c.share)};
    case 'transfer': return {type,from:card(c.from),to:card(c.to),cents:integer(c.cents,2000000000,1)};
    case 'send_transfer': return {type,to:string(c.to,120),from:card(c.from),cents:integer(c.cents,2000000000,1)};
    case 'order': if(c.kind!=='shop'&&c.kind!=='delivery') return invalid('订单类型无效');return {type,kind:c.kind,storeId:identifier(c.storeId),itemId:identifier(c.itemId),quantity:integer(c.quantity,20,1),card:card(c.card),address:identifier(c.address), ...(hasOffer?{offer:offerId(c.offer)}:{}),...(hasPlan?{payInThree:c.payInThree===true?true as const:invalid('请选择有效付款方式')}:{})};
    default:return {type,id:identifier(c.id)};
  }
}
export function reduceProtagonistAction(state: WorldState, action: Extract<WorldAction,{type:'switch_protagonist'|'phone_app'}>): WorldState {
  const s=enableProtagonists(state), p=s.protagonists!, who=p.accounts.active;
  if(action.type==='switch_protagonist'){
    const target=actor(action.target); if(!enabledProtagonists(s).includes(target)) return fail('这位主角尚未创建。'); if(target===who) return s;
    suspendBackgroundActivity(s,target);
    suspendBackgroundActivity(s,who);
    const controlledPerson=(PROTAGONIST_PERSON_IDS as Record<string,string|undefined>)[target];
    if(controlledPerson&&p.npcPhone) retireControlledNpcThreads(p.npcPhone);
    const leaving=personalState(s);
    const remaining=otherProtagonists(target, s);
    const stateOf=(id:ProtagonistId)=>id===who?leaving:personalState(personState(s,id));
    const slots = protagonistSlots(remaining, stateOf);
    const arriving=personalState(personState(s,target));
    // A null major is this protagonist's own unmade choice, not a reason to inherit.
    Object.assign(s, arriving);
    Object.assign(p, slots); p.accounts.active=target; p.revision++;
    flushBookReadingCompletions(s, target);
    return s;
  }
  exact(action,['type','requestId','owner','command']);
  const requestId=identifier(action.requestId),owner=actor(action.owner),command=parseCommand(action.command),key=JSON.stringify(command);
  if (!enabledProtagonists(s).includes(owner)) return fail('这部手机尚未建立。');
  if (command.type === 'receive_order' && owner !== who) fail('请由订单所属的主角领取。');
  const previous=p.operations.find(o=>o.id===requestId);
  if(previous?.command==='deleted-chat-question') fail('这条消息所属的对话已删除。');
  if(previous){
    let priorKey=previous.command;
    // Old Xitter receipts included optional fact IDs; normalize only this legacy field for replay.
    if(command.type==='network_update'&&priorKey!==key){
      try{
        const legacy=JSON.parse(priorKey);
        if(legacy.type==='network_update'&&Array.isArray(legacy.items)){
          for(const row of legacy.items){if(row&&typeof row==='object'){delete row.fact;if(Array.isArray(row.comments))for(const comment of row.comments)if(comment&&typeof comment==='object')delete comment.fact;}}
          priorKey=JSON.stringify(legacy);
        }
      }catch{ /* Malformed receipts still fail the original comparison. */ }
    }
    if(previous.actor!==who||previous.owner!==owner||priorKey!==key) invalid('重复请求内容不一致');return s;
  }
  // Acknowledgements are monotonic, scoped to the current handset and do not
  // consume payment/order receipt slots or change SMS read receipts.
  if (command.type === 'read_notifications') {
    if (owner !== who) fail('请使用当前主角自己的手机');
    const unread = p.devices[owner].notifications.filter(n => !n.read && phoneNoticeInbox(n.id) === (command.inbox ?? 'notifications')
      && (command.id === undefined || n.id === command.id));
    unread.forEach(n => { n.read = true; });
    if (unread.length) { flushBookReadingCompletions(s, owner); p.revision++; }
    return s;
  }
  // The embedded revision prevents old chat requests from replaying even after their receipt expires.
  // Keep only the latest guarded receipt per device. Reading and chatting cannot fill the payment ledger.
  const chatRevision = 'baseRevision' in command ? command.baseRevision : undefined;
  const guardedReceipt = (receipt: ProtagonistWorld['operations'][number]) =>
    receipt.command.startsWith('{"type":"chatgpt_') && /,"baseRevision":\d+}$/.test(receipt.command);
  if (chatRevision !== undefined) {
    if (chatRevision !== p.revision) fail('对话记录已更新，请重新操作。');
    p.operations = p.operations.filter(r => r.owner !== owner || !guardedReceipt(r));
  } else if (p.operations.length >= 2000) {
    const expendable = p.operations.findIndex(guardedReceipt);
    if (expendable < 0) fail('手机操作记录已满');
    p.operations.splice(expendable, 1);
  }
  if (owner!==who && (command.type.startsWith('event_') || command.type.startsWith('finance_') || command.type==='claim_offer' || command.type==='order' && (command.offer||command.payInThree) || command.type==='cancel_order'&&p.orders.some(o=>o.owner===owner&&o.id===command.id&&o.payInThree))) fail('请使用当前主角自己的手机');
  if(p.finance){
    const restricted = (command.type==='transfer'||command.type==='send_transfer')&&command.from==='gemini' ? command.cents : command.type==='stock_funds'&&command.card==='gemini'&&command.direction==='deposit' ? command.yen*100 : 0;
    if(restricted>financeTransferableGeminiCents(p.finance,owner,p.accounts.people[owner].cards.gemini))fail('周转金可用于消费，不能转出或转入证券账户。');
  }
  if (owner!==who && (command.type==='stock_review' || command.type==='stock_watch' || command.type==='calendar_save' && command.stockCode)) fail('请使用当前主角自己的手机');
  if((command.type==='device'||command.type==='appearance')&&owner!==who) fail('只有本人能设置这台手机');
  if (['chatgpt_ask','chatgpt_select','chatgpt_delete','chatgpt_clear','send_npc_message','send_group_message','group_manage','resolve_contact_request','send_transfer','band_invite','peek_chat_append','peek_pages_save','network_follow','network_register','network_publish','network_update','network_like'].includes(command.type) && owner !== who) fail('请使用当前主角自己的手机');
  const access=phoneAccess(s,owner),read=command.type==='inspect';
  if(!(read?access.read:access.write)) fail(access.reason);
  const target=personState(s,owner),device=p.devices[owner];
  const tx=(cardId:FictionalCardId,delta:number,suffix:string,note:string)=>{
    const short=-(p.accounts.people[owner].cards[cardId]+delta);if(delta<0&&short>0) fail(`这张卡余额不足，还差 ¥${(short/100).toFixed(2)}`);
    p.accounts=applyCardTransaction(p.accounts,{id:`app:${requestId}:${suffix}`,actor:owner,card:cardId,deltaCents:delta,note});};
  switch(command.type){
    case 'event_reserve': case 'event_cancel': case 'event_check_in': {
      const info=PHONE_EVENT_LISTINGS[command.eventId], start=command.start, end=start+info.duration;
      if(command.type==='event_reserve'&&device.calendar.some(e=>e.start<end&&e.start+e.duration>start))fail('已有日程与这场活动冲突。');
      const r=applyPhoneEvent(p.phoneEvents??createPhoneEvents(),{owner,now:gameMinute(s),locationId:eventVenueLocation(s)},command);
      p.phoneEvents=r.state;
      if(r.effects){
        if(s.player.energy < -r.effects.energy)fail('精力不足以参加这场活动。');
        s.player.energy=adjustEnergy(s.player.energy,r.effects.energy);
        s.player.morale=Math.min(100,Math.max(0,s.player.morale+r.effects.morale));
        s.player.stress=Math.min(100,Math.max(0,s.player.stress+r.effects.stress));
      }
      if(r.notice)notify(s,owner,r.notice.id,r.notice.text,r.notice.at);
      break;
    }
    case 'finance_deposit': case 'finance_loan': case 'finance_repay':
      applyFinanceResult(s,owner,applyFinanceCommand(p.finance??createPhoneFinance(),financeInputs(s,owner,gameMinute(s),requestId),command));break;
    case 'claim_offer': device.offers=claimOffer(device.offers,command.offer,gameMinute(s));break;
    case 'chatgpt_select':
    case 'chatgpt_clear':
    case 'chatgpt_delete': {
      const box = device.chatGpt ??= historyFromChat();
      if (command.type === 'chatgpt_clear') {
        forgetChatQuestions(p, owner, null);
        device.chatGpt = historyFromChat();
        break;
      }
      if (command.id !== null && !box.threads.some(t => t.id === command.id)) fail('这段对话已经找不到了。');
      if (command.type === 'chatgpt_select') box.activeId = command.id;
      else {
        box.threads = box.threads.filter(t => t.id !== command.id);
        if (box.activeId === command.id) box.activeId = null;
        forgetChatQuestions(p, owner, command.id);
      }
      break;
    }
    case 'chatgpt_ask': {
      const box = device.chatGpt ??= historyFromChat();
      if (command.threadId !== undefined && command.threadId !== box.activeId) fail('当前对话已切换，请重新发送。');
      const id = command.threadId === undefined ? 'legacy' : command.threadId ?? requestId;
      let thread = box.threads.find(t => t.id === id);
      if (!thread) {
        if (box.threads.length >= CHATGPT_THREAD_LIMIT) fail('对话已满，删除一段旧对话后就能开始新的。');
        thread = {id, title:command.question.slice(0, 60), turns:[]};
        box.threads.unshift(thread);
      }
      const savingsCents = p.accounts.people[owner].cards.gpt;
      const weather = weatherNarrative(resolveWeather(s));
      const tomorrow = s.clock.day < GAME_DAY_LIMIT ? weatherNarrative(weatherForDay(s.clock.day + 1)) : undefined;
      const exchange = answerChatGpt(command.question, {
        savingsCents, walletCents: appiePayBalance(p.accounts, owner),
        interestYen: weeklySavingsInterestYen(financeSavingsPrincipalCents(p.finance,owner,savingsCents)), annualRate: SAVINGS_ANNUAL_RATE_PERCENT,
        now: gameMinute(s), weather: weather.label + '，' + weather.summary,
        tomorrowWeather: tomorrow ? tomorrow.label + '，' + tomorrow.summary : undefined, calendar: device.calendar, plans: target.schedule,
      }, thread.turns.at(-1));
      thread.turns = [...thread.turns.slice(1 - CHATGPT_HISTORY_LIMIT), exchange];
      box.threads = [thread, ...box.threads.filter(t => t.id !== id)];
      box.activeId = id;
      break;
    }
    case 'stock_watch': {
      const saved = device.stockWatchlist ?? [];
      device.stockWatchlist = command.following ? [...new Set([...saved, command.code])] : saved.filter(code => code !== command.code);
      break;
    }
    case 'stock_trade':
    case 'stock_funds': applyStockCommand(s,owner,requestId,command,tx); break;
    case 'stock_review': reviewStockEvent(s,owner,command.id,gameMinute(s)); break;
    case 'network_publish': p.internet=appendNetworkPosts(s,requestId,networkOwnerId(owner),command.parent,[{author:networkOwnerId(owner),text:command.text,photo:command.photo}],true);break;
    case 'network_update': p.internet=appendNetworkPosts(s,requestId,networkOwnerId(owner),command.parent,command.items,false);break;
    case 'network_like': {const post=p.internet?.posts?.find(p=>p.id===command.id);if(!post)throw Error('动态不存在。');const me=networkOwnerId(owner);post.likes=post.likes.filter(a=>a!==me);if(command.liked)post.likes.push(me);break;}
    case 'network_follow': p.internet = changeNetworkFollow(p.internet, networkOwnerId(owner), command.accountId, command.following); break;
    case 'network_register': p.internet = registerNetworkGuests(p.internet, command.nicknames); break;
    case 'band_invite': sendBandInvitation(s, command, requestId); break;
    case 'peek_chat_append': appendPeekChat(s, owner, command.npcId, command.lines, requestId); break;
    case 'send_npc_message':
    case 'send_group_message':
    case 'group_manage':
    case 'resolve_contact_request':
    case 'peek_pages_save':
      applyNpcPhoneCommand(s, owner, command, requestId); break;
    case 'inspect': {
      const content=command.section==='chatgpt'?'ChatGPT 聊天记录':command.section==='messages'?target.phone.slice(-8).map(m=>m.text).join('；'):command.section==='calendar'?[...target.schedule.map(e=>`${e.time} ${e.title}`),...device.calendar.map(e=>`${e.start} ${e.title}`)].join('；'):command.section==='orders'?p.orders.filter(o=>o.owner===owner).map(o=>`${o.itemId}：${o.status}`).join('；'):`Appie Pay 余额 ${appiePayBalance(p.accounts,owner)/100} 日元`;
      if(owner!==who){const at=`第 ${s.clock.day} 天 ${String(s.clock.hour).padStart(2,'0')}:${String(s.clock.minute).padStart(2,'0')}`;s.journal.push({id:`peek:${requestId}`,text:`查看${protagonistName(s, owner)}的手机：${content||'暂无记录'}`.slice(0,1000),at});s.journal=s.journal.slice(-100);}
      break;
    }
    case 'appearance':device.appearance=command.appearance;break;
    case 'device':device.locked=command.locked;device.share=command.share;break;
    case 'transfer':if(command.from===command.to) fail('请选择不同卡片');tx(command.from,-command.cents,'from','Appie Pay 卡间转出');tx(command.to,command.cents,'to','Appie Pay 卡间转入');break;
    case 'send_transfer': {
      const party = resolveTransferParty(s, owner, command.to);
      for (const box of party.kind === 'protagonist' ? [owner, party.id] : [owner]) {
        const device = p.devices[box];
        if (device.notifications.length >= 200 && device.notifications.every(n => !n.read)) fail('通知已满，请先阅读通知再转账');
      }
      applyPartyTransfer(s, `app:${requestId}`, { kind: 'protagonist', id: owner, name: protagonistName(s, owner) }, party, command.cents, '', command.from);
      const stamp = `第 ${s.clock.day} 天 ${String(s.clock.hour).padStart(2, '0')}:${String(s.clock.minute).padStart(2, '0')}`;
      target.journal.push({ id: `transfer:${requestId}`, text: `通过 Appie Pay 向${party.name}转账 ${(command.cents / 100).toFixed(2)} 日元`.slice(0, 1000), at: stamp });
      target.journal = target.journal.slice(-100);
      notify(s, owner, `transfer:${requestId}`, `已向${party.name}转账 ${(command.cents / 100).toFixed(2)} 日元。`);
      if (party.kind === 'protagonist') notify(s, party.id, `transfer:${requestId}:in`, `${protagonistName(s, owner)}向你转账 ${(command.cents / 100).toFixed(2)} 日元。`);
      break;
    }
    case 'order': {
      const delivery=command.kind==='delivery',item=phoneOrderItem(command.kind,command.itemId,command.storeId);
      if(!item) fail(delivery?'这家店不送这道菜':'购物里没有这件商品');
      // Shopping parcels go to the owner's home; delivery comes to any place the owner names.
      if(delivery?!isKnownLocation(command.address):command.address!==protagonistHomeRooms[owner]) fail(delivery?'这个地点不能收货':'购物只能送到住处');
      if(delivery){const store=deliveryStoreStatus(command.storeId,s.clock);if(!store.isOpen) fail(`${store.label}已打烊，营业时间 ${store.hoursLabel}`);}
      if(p.orders.length>=500) fail('订单数量已满');
      const subtotal=money(item.price*command.quantity);
      const discount=command.offer?discountFor(command.offer,command.kind,subtotal):0;
      if(command.offer)device.offers=spendOffer(device.offers,command.offer,gameMinute(s));
      const totalCents=subtotal+money(delivery?TOKYO_DELIVERY_FEE:0)-discount;
      if(command.payInThree){
        if(delivery||command.card!=='gemini')fail('三期仅支持使用 Gemini 零钱卡的购物订单。');
        applyFinanceResult(s,owner,openShopInstallment(p.finance??createPhoneFinance(),financeInputs(s,owner,gameMinute(s),requestId),{orderId:requestId,kind:command.kind,totalCents}));
      } else tx(command.card,-totalCents,'pay',`${delivery?'外卖':'购物'}：${item.name}`);
      const due=delivery?gameMinute(s)+DELIVERY_MINUTES:shopArrivalMinute(gameMinute(s));
      p.orders.push({id:requestId,owner,actor:who,kind:command.kind,storeId:command.storeId,itemId:item.id,quantity:command.quantity,card:command.card,totalCents,...(command.offer?{offer:command.offer}:{}),...(command.payInThree?{payInThree:true as const}:{}),address:command.address,due,status:'paid'});
      notify(s,owner,`order:${requestId}:paid`,`${command.payInThree?'已确认三期，订单总额':'已支付'} ${(totalCents/100).toFixed(2)} 日元，${delivery?'骑手正在取餐':'包裹明天上午送到住处'}。`);break;
    }
    case 'cancel_order': {
      const order=p.orders.find(x=>x.id===command.id&&x.owner===owner);if(!order) fail('订单不存在');if(order.status==='cancelled') break;
      if(order.status!=='paid') fail('订单已送达，不能取消');
      if(order.payInThree){
        if(!p.finance)fail('找不到原分期合同。');
        applyFinanceResult(s,owner,refundShopInstallment(p.finance,financeInputs(s,owner,gameMinute(s),requestId),order.id));
      }else tx(order.card,order.totalCents,'refund','订单取消退款');order.status='cancelled';notify(s,owner,`order:${order.id}:refund`,`订单已取消，已支付款原路退回。${order.offer?'已用优惠券不退回。':''}`);break;
    }
    case 'receive_order': {
      const order=p.orders.find(x=>x.id===command.id&&x.owner===owner);if(!order) fail('订单不存在');if(order.status==='received') break;
      if(order.status!=='delivered'||order.due>gameMinute(s)||!atOrderAddress(s.locationId, order)) fail('请在配送完成后到收货地点领取');
      const item=phoneOrderItem(order.kind,order.itemId,order.storeId)!,existing=s.inventory.find(x=>x.itemId===item.id),quantity=(existing?.quantity??0)+orderPackSize(item,order)*order.quantity;
      if(quantity>INVENTORY_ITEM_LIMIT) fail('背包容量不足');if(existing) existing.quantity=quantity;else s.inventory.push({itemId:item.id,quantity});
      order.status='received';notify(s,owner,`order:${order.id}:received`,`${protagonistName(s, who)}已领取订单。`);break;
    }
    case 'calendar_save': {
      if(command.id.startsWith('event:'))fail('活动时间由主办方安排，请从同城活动管理报名。');
      if(phoneEventCalendar(p.phoneEvents,owner,gameMinute(s)).some(e=>e.start<command.start+command.duration&&command.start<e.start+e.duration))fail('与已报名的同城活动冲突。');
      const performances = (s.livehouse?.bookings ?? []).filter(b => performanceMemberIds(s.livehouse, b).includes(musicPersonId(owner)));
      const performance = performances.find(b => command.id === 'live:' + b.id);
      if (performance && (command.title !== performance.title || command.locationId !== 'livehouse' || command.start !== performance.start || command.duration !== performance.duration)) fail('已确认演出不能通过编辑日历改写');
      if (performance && command.repeat) fail('已确认演出不能重复添加');
      if (command.start<gameMinute(s)) fail('不能添加已经过去的日程');
      if (command.stockCode) validateStockCalendar(command,command.stockCode);
      else if(!isCalendarLocation(command.locationId)) fail('日程地点无效');
      if (owner!==who && device.calendar.some(event=>event.id===command.id&&event.stockCode)) fail('请使用当前主角自己的手机');
      const events=device.calendar.filter(x=>x.id!==command.id);
      const {type:_t,repeat,...event}=command;
      const count=repeat==='daily'?7:repeat==='weekly'?4:1;
      if(events.length+count>100) fail('日程已满');
      const lessons=getAcademicTimetable(target.academics);
      const meetings=(s.protagonists?.socialInvitations??[]).filter(row=>row.status==='accepted' &&
        (!row.agenda || row.agenda.status==='scheduled') && (row.owner===owner || agendaTargetProtagonist(s,row)===owner));
      // Stage the whole series before committing. A conflict on any later day rolls back every copy.
      for(let i=0;i<count;i++){
        const start=event.start+i*(repeat==='weekly'?7:1)*1440, end=start+event.duration;
        if(end>GAME_DAY_LIMIT*1440)fail('日程超出游戏日期范围');
        const id=i===0?event.id:identifier(event.id+'.'+i);
        const overlaps=(a:number,b:number)=>a<end && start<b;
        if(events.some(e=>e.id===id || overlaps(e.start,e.start+e.duration))) fail('日程时间冲突');
        if(performances.some(b=>id!=='live:'+b.id && overlaps(b.start,b.start+b.duration))) fail('与已确认演出档期冲突');
        if(target.schedule.some(e=>{
          const t=(s.clock.day-1)*1440+Number(e.time.slice(0,2))*60+Number(e.time.slice(3));
          return !e.done && overlaps(t,t+30);
        })) fail('与现有日程时间冲突');
        if(!event.stockCode && !performance){
          for(let day=Math.floor(start/1440)+1;day<=Math.floor((end-1)/1440)+1;day++){
            const midnight=(day-1)*1440;
            if(universityTeachingDay(day) && lessons.some(l=>l.weekday===gameWeekday(day) &&
              overlaps(midnight+l.startMinute,midnight+l.endMinute))) fail('与当天课程冲突，请调整时间');
          }
          if(meetings.some(row=>{
            const due=agreedMinute(row);
            return overlaps(due,row.agenda?.steps.find(step=>step.kind==='leave')?.at??due+60);
          })) fail('与已确认的邀约冲突，请调整时间');
        }
        events.push({...event,id,start,reminded:false,...(event.stockCode?{reviewed:false}:{})});
      }
      device.calendar=events;
      break;
    }
    case 'calendar_delete': {
      const event=device.calendar.find(x=>x.id===command.id);
      if (!event) fail('日程不存在');
      if (event.stockCode&&owner!==who) fail('请使用当前主角自己的手机');
      device.calendar=device.calendar.filter(x=>x.id!==command.id);
      break;
    }
    case 'send_message': {
      const recipient=command.to ?? otherProtagonist(owner);
      if(recipient===owner) fail('不能给自己发短信');
      if (!enabledProtagonists(s).includes(recipient)) fail('该角色尚未入住。');
      const receiver=personState(s,recipient),npcId=`protagonist-${owner}`;
      p.conversations ??= [];
      if(p.conversations.length>=10000) fail('短信历史达到存档上限，请先导出历史');
      if(receiver.phone.length>=200) fail('对方消息已满');
      if(!receiver.contacts.some(c=>c.id===npcId)) receiver.contacts.push({id:npcId,name:protagonistName(s, owner),tag:'另一位主角',summary:'在同一世界中生活的另一位主角。',affinity:0,status:'手机联系',portraitId:'deepseek',sourcePersonId:null,isMain:true});
      const senderContactId=`protagonist-${recipient}`;
      if(!target.contacts.some(c=>c.id===senderContactId)){
        if(target.contacts.length >= CONTACT_PROFILE_LIMITS.contacts) fail('发送方联系人已满');
        target.contacts.push({id:senderContactId,name:protagonistName(s, recipient),tag:'另一位主角',summary:'在同一世界中生活的另一位主角。',affinity:0,status:'手机联系',portraitId:'deepseek',sourcePersonId:null,isMain:true});
      }
      receiver.phone.push({id:`dual:${requestId}`,npcId,text:command.text,read:false,at:`第 ${s.clock.day} 天 ${String(s.clock.hour).padStart(2,'0')}:${String(s.clock.minute).padStart(2,'0')}`});
      const at=`第 ${s.clock.day} 天 ${String(s.clock.hour).padStart(2,'0')}:${String(s.clock.minute).padStart(2,'0')}`;
      const sentText=who===owner?`向${protagonistName(s, recipient)}发消息：${command.text}`:`${protagonistName(s, who)}使用你的手机向${protagonistName(s, recipient)}发消息：${command.text}（设备操作记录，不代表你本人发言。）`;
      target.journal.push({id:`sent:dual:${requestId}`,text:sentText.slice(0,1000),at});
      const storyIds=new Set(target.story.filter(entry=>entry.role==='assistant').map(entry=>entry.id));
      while(target.journal.length>100){const index=target.journal.findIndex(entry=>{const match=/^(.*):wa:[0-9a-f]{24}$/.exec(entry.id);return !match||!storyIds.has(match[1]);});target.journal.splice(index<0?0:index,1);}
      p.conversations.push({id:`dual:${requestId}`,from:owner,to:recipient,at:gameMinute(s),text:command.text,replyTo:null,expectsReply:who===owner});
      notify(s,recipient,`message:${requestId}`,`${protagonistName(s, owner)}发来新消息。`);break;
    }
  }
  if(p.finance)for(const id of enabledProtagonists(s))settleOwnerFinance(s,id,gameMinute(s));
  if (owner === who) flushBookReadingCompletions(s, owner);
  target.player.balance=appiePayBalance(p.accounts,owner)/100;
  if(owner!==who){
    p.accounts=recordPhoneAccess(p.accounts,{id:requestId,actor:who,owner,operation:read?'inspect':command.type.startsWith('calendar')?'change_calendar':command.type==='send_message'?'send_message':command.type==='order'&&command.kind==='delivery'?'order_delivery':'buy',authorized:read?device.share!=='none':device.share==='write',detail:command.type,at:`第 ${s.clock.day} 天 ${String(s.clock.hour).padStart(2,'0')}:${String(s.clock.minute).padStart(2,'0')}`});
    if(!read) notify(s,owner,`access:${requestId}`,'手机上留下了一次由他人操作的记录。');
  }
  if (p.operations.length < 2000) p.operations.push({id:requestId,actor:who,owner,command:key});
  p.revision++;
  return s;
}

/**
 * Save exactly one model-generated reply to a user-originated SMS. The reply
 * is committed by the card, not by a tool call or a fabricated story action.
 * No protagonist switch, world time advance, refund, or location mutation.
 */
export function applyPhoneReply(state: WorldState, messageId: string, replyText: string): WorldState {
  const s=enableProtagonists(state),p=s.protagonists!,rows=p.conversations??[];
  const source=rows.find(row=>row.id===messageId);
  if(!source||!source.expectsReply||source.replyTo!==null||source.from!==activeProtagonist(s)||source.to===source.from) {
    invalid('短信回复来源与当前主角不一致');
  }
  const replyId=`${source.id}:reply`;
  const existing=rows.find(row=>row.replyTo===source.id||row.id===replyId);
  if(existing){
    if(existing.id!==replyId||existing.text!==replyText||existing.replyTo!==source.id) invalid('重复短信回复内容不一致');
    return s;
  }
  if(typeof replyText!=='string'||!replyText.trim()||replyText.length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(replyText)) invalid('短信回复正文无效');
  if(rows.length>=10000) fail('短信历史达到存档上限');
  const recipient=personState(s,source.from),responder=personState(s,source.to);
  if(recipient.phone.length>=200) fail('当前手机收件箱已满');
  if(p.devices[source.from].notifications.length>=200 && p.devices[source.from].notifications.every(row=>!row.read)) fail('当前手机通知已满');
  const npcId=`protagonist-${source.to}`;
  if(!recipient.contacts.some(row=>row.id===npcId)){
    if(recipient.contacts.length >= CONTACT_PROFILE_LIMITS.contacts) fail('联系人已满');
    recipient.contacts.push({id:npcId,name:protagonistName(s, source.to),tag:'另一位主角',summary:'与当前人物共享同一个世界的另一位主角。',affinity:0,status:'手机联系',portraitId:'deepseek',sourcePersonId:null,isMain:true});
  }
  const at=`第 ${s.clock.day} 天 ${String(s.clock.hour).padStart(2,'0')}:${String(s.clock.minute).padStart(2,'0')}`;
  recipient.phone.push({id:replyId,npcId,text:replyText,read:false,at});
  const sentId=`sent:${replyId}`;
  if(!responder.journal.some(row=>row.id===sentId)){
    responder.journal.push({id:sentId,text:`回复${protagonistName(s, source.from)}：${replyText}`.slice(0,1000),at});
    responder.journal=responder.journal.slice(-100);
  }
  // One explicit model turn can answer several consecutive split bubbles.
  // Close only earlier still-unanswered prompts in this exact sender/recipient thread;
  // never alter another protagonist's private conversation or an existing reply.
  const index = rows.indexOf(source);
  const alreadyAnswered = new Set(rows.filter(answer => answer.replyTo !== null).map(answer => answer.replyTo));
  for (const prior of rows.slice(0, index)) {
    if (s.livehouse?.invitations.some(i => i.messageId === prior.id && i.status === 'pending')) continue;
    if (prior.replyTo === null && prior.expectsReply &&
        prior.from === source.from && prior.to === source.to &&
        !alreadyAnswered.has(prior.id)) prior.expectsReply = false;
  }
  rows.push({id:replyId,from:source.to,to:source.from,at:gameMinute(s),text:replyText,replyTo:source.id,expectsReply:false});
  p.conversations=rows;
  notify(s,source.from,`message:${replyId}`,`${protagonistName(s, source.to)}发来回复。`);
  p.revision++;
  return s;
}

