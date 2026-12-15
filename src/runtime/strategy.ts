import { FORTUNE_SIGNS } from './fortune-kiosk-data';
/** Player decisions, traits and timed spirits share the authoritative world clock. */
import { REGULAR_TRAINING_ID, REGULAR_TRAINING_TITLE, TRAINING_DAILY_ENERGY, TRAINING_DAILY_HEALTH, TRAINING_EXPOSURE_MULTIPLIER, TRAINING_TRAVEL_MULTIPLIER } from './neighborhood-gym.ts';
import { CLEANLINESS_GUARD_ID, CLEANLINESS_GUARD_TITLE, CLEANLINESS_DAILY_HEALTH } from './hygiene';
import { AFTER_RAIN_SPIRIT_ID, AFTER_RAIN_SPIRIT_TITLE, AFTER_RAIN_WALK_MULTIPLIER } from './book-reading';

export type StrategyOwner = 'soyo' | 'sakiko' | 'emma' | 'renako' | (string & {});
const DEFAULT_OWNERS = ['soyo', 'sakiko', 'emma', 'renako'] as const;
export const PLAYABLE_STRATEGY_OWNERS = DEFAULT_OWNERS;
export function isPlayableStrategyOwner(owner: StrategyOwner): owner is (typeof DEFAULT_OWNERS)[number] | 'custom' {
  return owner === 'custom' || (DEFAULT_OWNERS as readonly string[]).includes(owner);
}
export type Condition =
  | { always: boolean }
  | { all: readonly Condition[] }
  | { any: readonly Condition[] }
  | { not: Condition }
  | { stat: string; gte?: number; lte?: number }
  | { hasSpirit: string }
  | { hasTrait: string };
export type ModifierTarget =
  | 'social_xp_rate'
  | 'practice_skill_rate'
  | 'training_daily_health'
  | 'training_daily_energy'
  | 'outdoor_health_risk'
  | 'self_powered_travel_energy'
  | 'rainy_walk_energy'
  | 'decision_energy_cost'
  | 'decision_stress_relief';
export interface StrategyModifier {
  target: ModifierTarget;
  operation: 'add' | 'multiply';
  amount: number;
  when?: Condition;
}
export interface ExternalStrategyModifierSource {
  source: string;
  modifier: StrategyModifier;
}
export type ExternalStrategyModifiers = Partial<Record<StrategyOwner, readonly ExternalStrategyModifierSource[]>>;
export const MODIFIER_TARGET_LABELS: Readonly<Record<ModifierTarget, string>> = {
  social_xp_rate: '社交经验获取',
  practice_skill_rate: '练琴熟练获取',
  training_daily_health: '每日健康',
  training_daily_energy: '每日精力',
  outdoor_health_risk: '恶劣天气损害健康概率',
  rainy_walk_energy: '雨天户外步行精力消耗',
  self_powered_travel_energy: '步行与骑行精力消耗',
  decision_energy_cost: '行动精力消耗',
  decision_stress_relief: '行动减压效果',
};
export function formatStrategyModifier(item: StrategyModifier): string {
  const value = item.operation === 'multiply' ? `× ${item.amount}` : `${item.amount >= 0 ? '+' : ''}${item.amount}`;
  return `${MODIFIER_TARGET_LABELS[item.target]} ${value}`;
}
export interface SpiritDefinition { id: string; title: string; modifiers: readonly StrategyModifier[]; activeWhen?: Condition }
export interface TraitDefinition { id: string; title: string; modifiers: readonly StrategyModifier[] }
export type StrategyEffect =
  | { type: 'add_stat'; key: string; amount: number }
  | { type: 'add_spirit'; id: string; durationMinutes?: number }
  | { type: 'remove_spirit'; id: string };
export interface DecisionDefinition {
  category?: string;
  summary?: string;
  energyCost?: number;
  instrumentDelta?: number;
  moraleDelta?: number;
  stressDelta?: number;
  id: string;
  owner: StrategyOwner;
  title: string;
  available: Condition;
  cooldownMinutes?: number;
  effects: readonly StrategyEffect[];
}
export interface SpiritInstance { id: string; grantedAt: number; expiresAt: number | null }
export interface StrategyPerson {
  controller: 'manual' | 'auto';
  traits: string[];
  spirits: SpiritInstance[];
  decisionUsedAt: Record<string, number>;
}
export interface StrategyHistory {
  id: string;
  at: number;
  owner: StrategyOwner;
  kind: 'decision' | 'spirit_expired';
  subject: string;
  note?: string;
}
export interface StrategyState {
  version: 2;
  cursor: number;
  stats: Record<string, number>;
  people: Record<StrategyOwner, StrategyPerson>;
  receipts: { id: string; command: string }[];
  history: StrategyHistory[];
}
export type StrategyCommand =
  | { type: 'set_control'; owner: StrategyOwner; controller: 'manual' | 'auto' }
  | { type: 'choose_decision'; owner: StrategyOwner; decisionId: string };

/** Registered world facts, not arbitrary paths into the save file. */
export const STRATEGY_STATS = [
  'soyo_resolve',
  'sakiko_resolve',
  'emma_trust',
  'renako_confidence',
] as const;

export const TRAIT_CATALOG: readonly TraitDefinition[] = [
  { id: 'soyo_crychic_obsession', title: 'CRYCHIC 的执念', modifiers: [] },
];
export const SPIRIT_CATALOG: readonly SpiritDefinition[] = [
  ...FORTUNE_SIGNS,
  { id: CLEANLINESS_GUARD_ID, title: CLEANLINESS_GUARD_TITLE, modifiers: [
    { target: 'training_daily_health', operation: 'add', amount: CLEANLINESS_DAILY_HEALTH },
  ] },
  { id: REGULAR_TRAINING_ID, title: REGULAR_TRAINING_TITLE, modifiers: [
    { target: 'training_daily_health', operation: 'add', amount: TRAINING_DAILY_HEALTH },
    { target: 'training_daily_energy', operation: 'add', amount: TRAINING_DAILY_ENERGY },
    { target: 'outdoor_health_risk', operation: 'multiply', amount: TRAINING_EXPOSURE_MULTIPLIER },
    { target: 'self_powered_travel_energy', operation: 'multiply', amount: TRAINING_TRAVEL_MULTIPLIER },
  ] },
  { id: AFTER_RAIN_SPIRIT_ID, title: AFTER_RAIN_SPIRIT_TITLE, modifiers: [
    { target: 'rainy_walk_energy', operation: 'multiply', amount: AFTER_RAIN_WALK_MULTIPLIER },
  ] },
  { id: 'talent_skyward', title: '仰望长空', modifiers: [] },
  { id: 'fragile_resolve', title: '动摇的决心', modifiers: [] },
];
export const DECISION_CATALOG: readonly DecisionDefinition[] = [
  { id: 'soyo_practice_bass', owner: 'soyo', title: '练习贝斯', category: '基础训练',
    summary: '在排练间隙独自反复校准贝斯指法与低音律动，让指尖记住每一处切分。',
    energyCost: 25, instrumentDelta: 4, moraleDelta: 2, stressDelta: -3,
    available: { always: true }, cooldownMinutes: 360,
    effects: [{ type: 'add_stat', key: 'soyo_resolve', amount: 3 }] },
  { id: 'soyo_brew_black_tea', owner: 'soyo', title: '冲泡红茶平复心绪', category: '身心调适',
    summary: '温热茶杯与熟悉的大吉岭茶香，把紧绷的呼吸一点点放缓。',
    energyCost: 15, moraleDelta: 6, stressDelta: -8,
    available: { always: true }, cooldownMinutes: 480,
    effects: [{ type: 'add_stat', key: 'soyo_resolve', amount: 2 }, { type: 'remove_spirit', id: 'fragile_resolve' }] },
  { id: 'soyo_check_band_schedule', owner: 'soyo', title: '确认成员日程与联系', category: '乐队统筹',
    summary: '梳理大家最近的空余时间与排练安排，提前留好沟通余地。',
    energyCost: 20, moraleDelta: 3, stressDelta: -2,
    available: { always: true }, cooldownMinutes: 720,
    effects: [{ type: 'add_stat', key: 'soyo_resolve', amount: 4 }] },
  { id: 'sakiko_practice_keyboard', owner: 'sakiko', title: '练习键盘与指法', category: '基础训练',
    summary: '独自在琴键上反复推敲乐句与指法力度，保持绝不妥协的演奏水准。',
    energyCost: 25, instrumentDelta: 4, moraleDelta: 3, stressDelta: -3,
    available: { always: true }, cooldownMinutes: 360,
    effects: [{ type: 'add_stat', key: 'sakiko_resolve', amount: 3 }] },
  { id: 'sakiko_draft_arrangement', owner: 'sakiko', title: '推敲新曲编曲分谱', category: '乐队统筹',
    summary: '在谱纸上细化各声部衔接与舞台戏剧张力，明确下一阶段曲风方向。',
    energyCost: 30, instrumentDelta: 3, moraleDelta: 4, stressDelta: -2,
    available: { always: true }, cooldownMinutes: 720,
    effects: [{ type: 'add_stat', key: 'sakiko_resolve', amount: 5 }] },
  { id: 'sakiko_evening_walk', owner: 'sakiko', title: '晚风独行整理思绪', category: '身心调适',
    summary: '在忙碌的课业与工作间隙独自步行片刻，让紧绷的思绪重新沉淀。',
    energyCost: 15, moraleDelta: 5, stressDelta: -7,
    available: { always: true }, cooldownMinutes: 480,
    effects: [{ type: 'add_stat', key: 'sakiko_resolve', amount: 2 }, { type: 'remove_spirit', id: 'fragile_resolve' }] },
  { id: 'emma_review_case_notes', owner: 'emma', title: '梳理案卷与日常备忘', category: '基础准备',
    summary: '把近期记下的委托细节与朋友们的近况逐条核对清楚。',
    energyCost: 25, moraleDelta: 4, stressDelta: -4,
    available: { always: true }, cooldownMinutes: 360,
    effects: [{ type: 'add_stat', key: 'emma_trust', amount: 4 }] },
  { id: 'emma_bake_tea_snacks', owner: 'emma', title: '准备分给大家的茶点', category: '人际关怀',
    summary: '留出一点精力烤制小点心，为下一次大家的聚会添一份安心感。',
    energyCost: 20, moraleDelta: 6, stressDelta: -6,
    available: { always: true }, cooldownMinutes: 480,
    effects: [{ type: 'add_stat', key: 'emma_trust', amount: 3 }] },
  { id: 'emma_quiet_reading', owner: 'emma', title: '午后静读舒缓心情', category: '身心调适',
    summary: '找一处安静角落读几页书，恢复平稳温和的步调。',
    energyCost: 15, moraleDelta: 5, stressDelta: -7,
    available: { always: true }, cooldownMinutes: 480,
    effects: [{ type: 'add_stat', key: 'emma_trust', amount: 2 }] },
  { id: 'renako_rehearse_chat', owner: 'renako', title: '预演明日聊天话题', category: '基础准备',
    summary: '在心里把可能聊到的话题过一遍，减少临场接话时的慌乱。',
    energyCost: 20, moraleDelta: 4, stressDelta: -5,
    available: { always: true }, cooldownMinutes: 360,
    effects: [{ type: 'add_stat', key: 'renako_confidence', amount: 3 }] },
  { id: 'renako_coordination_practice', owner: 'renako', title: '练习器乐与节拍配合', category: '基础训练',
    summary: '跟着节拍器练习基础指法与节奏稳定性，一点点积累自信。',
    energyCost: 25, instrumentDelta: 3, moraleDelta: 3, stressDelta: -3,
    available: { always: true }, cooldownMinutes: 360,
    effects: [{ type: 'add_stat', key: 'renako_confidence', amount: 4 }] },
  { id: 'renako_solo_breather', owner: 'renako', title: '独处充电平复紧绷', category: '身心调适',
    summary: '留给自己一段不用勉强寒暄的独处时间，让呼吸重新变得轻快。',
    energyCost: 15, moraleDelta: 6, stressDelta: -8,
    available: { always: true }, cooldownMinutes: 480,
    effects: [{ type: 'add_stat', key: 'renako_confidence', amount: 2 }] },
];
const decisionById = new Map(DECISION_CATALOG.map(row => [row.id, row]));
const traitById = new Map(TRAIT_CATALOG.map(row => [row.id, row]));
const spiritById = new Map(SPIRIT_CATALOG.map(row => [row.id, row]));
const permittedStats = new Set<string>(STRATEGY_STATS);
const MAX_MINUTE = 525599999;
const HISTORY_LIMIT = 600;
const RECEIPT_LIMIT = 160;
function fail(message: string): never { throw new Error(`个人状态无效：${message}`); }
const record = (value: unknown, keys: readonly string[], label: string): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail(label);
  const row = value as Record<string, unknown>;
  if (Object.keys(row).some(key => !keys.includes(key)) || keys.some(key => !Object.hasOwn(row, key))) return fail(`${label} 字段`);
  return row;
};
const boundedInt = (value: unknown, min: number, max: number, label: string): number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max ? value : fail(label);
const identifier = (value: unknown, label: string): string =>
  typeof value === 'string' && /^[a-z][a-z0-9_:-]{0,79}$/.test(value) ? value : fail(label);
const unique = (items: string[], label: string) => {
  if (new Set(items).size !== items.length) fail(`${label} 重复`);
  return items;
};
function personDefault(owner: StrategyOwner): StrategyPerson {
  return { controller: 'manual',
    traits: owner === 'soyo' ? ['soyo_crychic_obsession'] : [], spirits: [], decisionUsedAt: {} };
}
export function createStrategyState(at: number): StrategyState {
  boundedInt(at, 0, MAX_MINUTE, '初始化时间');
  return { version: 2, cursor: at, stats: {},
    people: Object.fromEntries(DEFAULT_OWNERS.map(owner => [owner, personDefault(owner)])) as Record<StrategyOwner, StrategyPerson>,
    receipts: [], history: [] };
}

export const createGameStrategyState = createStrategyState;

/** Reject malformed or forged fields before they enter the authoritative save. */
export function parseStrategyState(raw: unknown, at: number): StrategyState {
  const s = record(raw, ['version','cursor','stats','people','receipts','history'], '根');
  if (s.version !== 2) fail('版本');
  const cursor = boundedInt(s.cursor, 0, at, '时钟');
  const statsRaw = s.stats && typeof s.stats === 'object' && !Array.isArray(s.stats) ? s.stats as Record<string, unknown> : fail('变量');
  const stats: Record<string, number> = {};
  for (const [key, value] of Object.entries(statsRaw)) {
    if (!permittedStats.has(key)) fail('变量名');
    stats[key] = boundedInt(value, -10000, 10000, `变量 ${key}`);
  }
  const rawPeopleObj = s.people && typeof s.people === 'object' && !Array.isArray(s.people)
    ? s.people as Record<string, unknown> : fail('人物');
  const cast: readonly string[] = Object.hasOwn(rawPeopleObj, 'custom') ? [...DEFAULT_OWNERS, 'custom'] : DEFAULT_OWNERS;
  const people = {} as Record<StrategyOwner, StrategyPerson>;
  record(rawPeopleObj, cast, '人物');
  for (const owner of cast) {
    const p = record(rawPeopleObj[owner], ['controller','traits','spirits','decisionUsedAt'], '人物 ' + owner);
    if (p.controller !== 'manual' && p.controller !== 'auto') fail('托管模式');
    const traits = Array.isArray(p.traits) && p.traits.length <= 32
      ? unique(p.traits.map(id => { const v=identifier(id,'特质'); if (!traitById.has(v)) fail('未知特质'); return v; }), '特质') : fail('人物特质');
    if (!Array.isArray(p.spirits) || p.spirits.length > 32) fail('精神');
    const spirits = p.spirits.map(rawSpirit => {
      const spirit = record(rawSpirit, ['id','grantedAt','expiresAt'], '精神条目');
      const id = identifier(spirit.id, '精神 ID'); if (!spiritById.has(id)) fail('精神不存在');
      const grantedAt = boundedInt(spirit.grantedAt, 0, cursor, '获得时间');
      const expiresAt = spirit.expiresAt === null ? null : boundedInt(spirit.expiresAt, grantedAt + 1, MAX_MINUTE, '失效时间');
      return { id, grantedAt, expiresAt };
    });
    unique(spirits.map(row => row.id), '民族精神');
    const decisionUsedRaw = p.decisionUsedAt && typeof p.decisionUsedAt === 'object' && !Array.isArray(p.decisionUsedAt)
      ? p.decisionUsedAt as Record<string, unknown> : fail('决议记录');
    if (Object.keys(decisionUsedRaw).length > 100) fail('决议数量');
    const decisionUsedAt: Record<string, number> = {};
    for (const [id,value] of Object.entries(decisionUsedRaw)) {
      if (decisionById.get(id)?.owner !== owner) fail('决议归属');
      decisionUsedAt[id] = boundedInt(value, 0, cursor, '决议时间');
    }
    people[owner] = { controller: p.controller, traits, spirits, decisionUsedAt };
  }
  if (!Array.isArray(s.receipts) || s.receipts.length > RECEIPT_LIMIT) fail('操作记录');
  const receipts = s.receipts.map(rawReceipt => {
    const receipt = record(rawReceipt, ['id','command'], '操作回执');
    const id = identifier(receipt.id,'请求 ID');
    if (typeof receipt.command !== 'string' || receipt.command.length > 500) fail('请求内容');
    return { id, command: receipt.command };
  });
  unique(receipts.map(row => row.id), '请求回执');
  if (!Array.isArray(s.history) || s.history.length > HISTORY_LIMIT) fail('历史');
  const kinds = new Set(['decision','spirit_expired']);
  const history: StrategyHistory[] = s.history.map(rawHistory => {
    const hasNote = !!rawHistory && typeof rawHistory === 'object' && Object.hasOwn(rawHistory,'note');
    const row = record(rawHistory,['id','at','owner','kind','subject',...(hasNote?['note']:[])],'历史条目');
    const id=identifier(row.id,'历史 ID'), subject=identifier(row.subject,'历史对象');
    const owner = row.owner;
    if (!cast.some(value=>value===owner) || !kinds.has(String(row.kind))) fail('历史身份');
    if (row.kind === 'decision' ? decisionById.get(subject)?.owner !== owner : !spiritById.has(subject)) fail('历史对象');
    if (hasNote && (typeof row.note !== 'string' || !row.note.trim() || row.note.length > 180)) fail('历史注记');
    return { id, at: boundedInt(row.at,0,cursor,'历史时间'), owner: owner as StrategyOwner, kind: row.kind as StrategyHistory['kind'], subject, ...(hasNote?{ note: row.note as string }: {}) };
  });
  unique(history.map(row => row.id), '历史事件');
  return { version: 2, cursor, stats, people, receipts, history };
}

export interface ConditionContext {
  state: StrategyState;
  owner: StrategyOwner;
  at?: number;
  externalModifiers?: readonly ExternalStrategyModifierSource[];
}
export function checkCondition(condition: Condition, context: ConditionContext, depth=0): boolean {
  if (depth > 16) return false;
  if ('always' in condition) return condition.always;
  if ('all' in condition) return condition.all.every(c => checkCondition(c,context,depth+1));
  if ('any' in condition) return condition.any.some(c => checkCondition(c,context,depth+1));
  if ('not' in condition) return !checkCondition(condition.not,context,depth+1);
  if ('stat' in condition) {
    const value=context.state.stats[condition.stat] ?? 0;
    return (condition.gte===undefined || value>=condition.gte) && (condition.lte===undefined || value<=condition.lte);
  }
  if ('hasSpirit' in condition) return context.state.people[context.owner].spirits.some(x=>x.id===condition.hasSpirit && (x.expiresAt===null || x.expiresAt>(context.at??context.state.cursor)));
  return context.state.people[context.owner].traits.includes(condition.hasTrait);
}
export interface ModifierBreakdown { source: string; operation: 'add'|'multiply'; amount: number }
export function calculateModifier(context: ConditionContext, target: ModifierTarget, initial: number): { value: number; breakdown: ModifierBreakdown[] } {
  const person=context.state.people[context.owner];
  const sources = [
    ...person.traits.flatMap(id => traitById.get(id)?.modifiers.map(modifier=>({source:`trait:${id}`,modifier}))??[]),
    ...person.spirits.flatMap(item => {
      const spirit=spiritById.get(item.id);
      if (!spirit || (item.expiresAt!==null && item.expiresAt<=(context.at??context.state.cursor)) ||
          (spirit.activeWhen && !checkCondition(spirit.activeWhen,context))) return [];
      return spirit.modifiers.map(modifier=>({source:`spirit:${item.id}`,modifier}));
    }),
    ...(context.externalModifiers ?? []),
  ];
  let adds=0, multiplier=1; const breakdown: ModifierBreakdown[]=[];
  for (const {source,modifier} of sources) {
    if (modifier.target!==target ||
      (modifier.when && !checkCondition(modifier.when,context))) continue;
    breakdown.push({source,operation:modifier.operation,amount:modifier.amount});
    if (modifier.operation==='add') adds+=modifier.amount; else multiplier*=modifier.amount;
  }
  return { value: Math.max(0,Math.round((initial+adds)*multiplier*100)/100), breakdown };
}
function pushHistory(state: StrategyState, owner: StrategyOwner, kind: StrategyHistory['kind'],subject:string,at=state.cursor) {
  const id=`personal:${owner}:${at}:${kind}:${subject}`;
  if (state.history.some(e=>e.id===id)) return;
  state.history.push({id,at,owner,kind,subject});
  state.history=state.history.slice(-HISTORY_LIMIT);
}
function applyEffects(state: StrategyState,owner:StrategyOwner,effects:readonly StrategyEffect[],at:number) {
  const p=state.people[owner];
  for (const effect of effects) {
    if (effect.type==='add_stat') {
      if (!permittedStats.has(effect.key) || !Number.isSafeInteger(effect.amount) || Math.abs(effect.amount)>1000) fail('变量更改无效');
      state.stats[effect.key]=Math.max(-10000,Math.min(10000,(state.stats[effect.key]??0)+effect.amount));
    } else if (effect.type==='add_spirit') {
      if (!spiritById.has(effect.id)) fail('民族精神未注册');
      if (effect.durationMinutes!==undefined && (!Number.isSafeInteger(effect.durationMinutes)||effect.durationMinutes<1||at+effect.durationMinutes>MAX_MINUTE)) fail('民族精神时限');
      const instance:SpiritInstance={id:effect.id,grantedAt:at,expiresAt:effect.durationMinutes?at+effect.durationMinutes:null};
      p.spirits=[...p.spirits.filter(s=>s.id!==effect.id),instance];
    } else if (effect.type==='remove_spirit') p.spirits=p.spirits.filter(s=>s.id!==effect.id);
  }
}
export function applyStrategyCommand(state: StrategyState,command:StrategyCommand,requestId:string):StrategyState {
  const id=identifier(requestId,'请求 ID'), encoded=JSON.stringify(command);
  if (encoded.length>500 || !Object.hasOwn(state.people, command.owner) || !isPlayableStrategyOwner(command.owner)) fail('命令参数');
  const schema: Record<StrategyCommand['type'], string[]> = {
    set_control: ['type','owner','controller'],
    choose_decision: ['type','owner','decisionId'],
  };
  if (!Object.hasOwn(schema, command.type)) fail('命令类型');
  record(command, schema[command.type], '命令');
  const old=state.receipts.find(row=>row.id===id);
  if (old) { if (old.command!==encoded) fail('重复请求内容不一致'); return state; }
  const next:StrategyState=structuredClone(state),p=next.people[command.owner],at=next.cursor;
  if (command.type==='set_control') {
    if (!['manual','auto'].includes(command.controller)) fail('托管配置');
    p.controller=command.controller;
  } else if (command.type==='choose_decision') {
    if (p.controller!=='manual') fail('当前已暂停决议');
    const decision=decisionById.get(command.decisionId);
    if (!decision || decision.owner!==command.owner || !checkCondition(decision.available,{state:next,owner:command.owner})) fail('决议条件未满足');
    const last=p.decisionUsedAt[decision.id];
    if (last!==undefined && (!decision.cooldownMinutes || at-last<decision.cooldownMinutes)) fail('决议尚在冷却');
    applyEffects(next,command.owner,decision.effects,at);
    p.decisionUsedAt[decision.id]=at;
    pushHistory(next,command.owner,'decision',decision.id);
  } else fail('未知命令');
  next.receipts.push({id,command:encoded});next.receipts=next.receipts.slice(-RECEIPT_LIMIT);
  return next;
}

/**
 * A long skip records the same expirations, in the same order, as small steps.
 * No automatic choices or narrative work is tied to this clock.
 */
export function settleStrategyState(input: StrategyState, end: number): StrategyState {
  boundedInt(end, input.cursor, MAX_MINUTE, '结算时间');
  const state: StrategyState = structuredClone(input);
  const expired: { owner: StrategyOwner; id: string; at: number }[] = [];
  for (const [owner, person] of Object.entries(state.people)) {
    person.spirits = person.spirits.filter(({ id, expiresAt }) => {
      if (expiresAt === null || expiresAt > end) return true;
      expired.push({ owner, id, at: expiresAt });
      return false;
    });
  }
  expired.sort((a, b) => a.at - b.at || a.owner.localeCompare(b.owner) || a.id.localeCompare(b.id));
  for (const { owner, id, at } of expired) pushHistory(state, owner, 'spirit_expired', id, at);
  state.cursor = end;
  return state;
}
