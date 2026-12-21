import { FICTIONAL_CARDS, isProtagonistId, type FictionalCardId, type LedgerEntry, type ProtagonistId } from './dual-protagonists';
import { GAME_DAY_LIMIT } from './game-calendar';

export const FINANCE_WEEK_MINUTES = 7 * 1440;
export const FIXED_DEPOSIT_MIN_CENTS = 200_000;
export const FIXED_DEPOSIT_MAX_CENTS = 5_000_000;
export const FIXED_DEPOSIT_ANNUAL_RATE_PERCENT = 4;
export const GEMINI_LOAN_MIN_CENTS = 100_000;
export const GEMINI_LOAN_MAX_CENTS = 2_000_000;
export const GEMINI_LOAN_FEE_PERCENT = 2;
export const SHOP_INSTALLMENT_MIN_CENTS = 300_000;
export const SHOP_INSTALLMENT_MAX_CENTS = 5_000_000;
const MAX_WALLET_CENTS = 2_000_000_000;
const MAX_MINUTE = GAME_DAY_LIMIT * 1440 - 1;
const MAX_HISTORY = 2000;
const MAX_OPEN_INSTALLMENTS = 3;
const LOAN_DEBIT_ORDER = ['gemini', 'gpt', 'claude'] as const;

interface FinanceContract { id: string; owner: ProtagonistId; openedAt: number }
export interface FixedDeposit extends FinanceContract {
  principalCents: number;
  interestCents: number;
  dueAt: number;
  paidAt: number | null;
}
export interface ShortLoan extends FinanceContract {
  principalCents: number;
  feeCents: number;
  dueAt: number;
  paidAt: number | null;
  overdue: boolean;
}
export interface InstallmentPart {
  dueAt: number;
  cents: number;
  paidAt: number | null;
  overdue: boolean;
}
export interface ShopInstallment extends FinanceContract {
  totalCents: number;
  cancelledAt: number | null;
  parts: InstallmentPart[];
}
export interface PhoneFinanceState {
  deposits: FixedDeposit[];
  loans: ShortLoan[];
  installments: ShopInstallment[];
}
export type FinanceCommand =
  | { type: 'finance_deposit' | 'finance_loan'; cents: number }
  | { type: 'finance_repay'; id: string };
export interface FinanceContext {
  owner: ProtagonistId;
  now: number;
  cards: Readonly<Record<FictionalCardId, number>>;
  /** Optional capacity left in the authoritative ledger. Prevents time settlement throwing at the ledger cap. */
  postingLimit?: number;
}
export interface FinanceRequestContext extends FinanceContext { requestId: string }
export interface FinancePosting {
  id: string;
  owner: ProtagonistId;
  card: FictionalCardId;
  deltaCents: number;
  note: string;
}
export type FinanceEventKind = 'deposit_opened' | 'deposit_paid' |
  'loan_opened' | 'loan_paid' | 'loan_overdue' |
  'installment_opened' | 'installment_paid' | 'installment_overdue' | 'installment_refunded';
export interface FinanceEvent {
  id: string;
  owner: ProtagonistId;
  kind: FinanceEventKind;
  contractId: string;
  cents: number;
  at: number;
  /** 1-based installment number when the event concerns a specific part. */
  part?: number;
}
export interface FinanceResult {
  state: PhoneFinanceState;
  postings: FinancePosting[];
  events: FinanceEvent[];
}

export function createPhoneFinance(): PhoneFinanceState {
  return { deposits: [], loans: [], installments: [] };
}
export function financeView(state: PhoneFinanceState | undefined, owner: ProtagonistId): PhoneFinanceState {
  return {
    deposits: state?.deposits.filter(row => row.owner === owner).map(row => ({ ...row })) ?? [],
    loans: state?.loans.filter(row => row.owner === owner).map(row => ({ ...row })) ?? [],
    installments: state?.installments.filter(row => row.owner === owner)
      .map(row => ({ ...row, parts: row.parts.map(part => ({ ...part })) })) ?? [],
  };
}
function validInteger(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}
function validWholeYen(cents: unknown, min: number, max: number): cents is number {
  return validInteger(cents, min, max) && cents % 100 === 0;
}
function invalid(detail: string): never {
  throw new Error('金融记录有误，这次操作没有完成。', { cause: detail });
}
function exact(value: unknown, fields: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
    Object.keys(value).length !== fields.length || !fields.every(key => Object.hasOwn(value, key))) invalid('字段不符');
  return value as Record<string, unknown>;
}
function identifier(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9][\w:.-]{0,79}$/.test(value)) invalid('ID 无效');
  return value;
}
function minute(value: unknown, min = 0, max = MAX_MINUTE): number {
  if (!validInteger(value, min, max)) invalid('游戏时间无效');
  return value;
}
function list<T>(input: unknown, parse: (row: unknown) => T): T[] {
  if (!Array.isArray(input) || input.length > MAX_HISTORY) invalid('合同列表无效');
  return Array.from(input, parse);
}

/** Product quotes are integer cents; deposit interest floors, and the loan fee rounds up to whole yen. */
export function fixedInterestCents(cents: number): number {
  if (!validWholeYen(cents, FIXED_DEPOSIT_MIN_CENTS, FIXED_DEPOSIT_MAX_CENTS)) throw new Error('定存金额须为 ¥2,000 至 ¥50,000 的整数日元。');
  return Math.floor(cents * FIXED_DEPOSIT_ANNUAL_RATE_PERCENT / (100 * 100 * 52)) * 100;
}
export function loanFeeCents(cents: number): number {
  if (!validWholeYen(cents, GEMINI_LOAN_MIN_CENTS, GEMINI_LOAN_MAX_CENTS)) throw new Error('借款金额须为 ¥1,000 至 ¥20,000 的整数日元。');
  return Math.ceil(cents * GEMINI_LOAN_FEE_PERCENT / (100 * 100)) * 100;
}
export function installmentPartsCents(totalCents: number): number[] {
  if (!validInteger(totalCents, SHOP_INSTALLMENT_MIN_CENTS, SHOP_INSTALLMENT_MAX_CENTS)) {
    throw new Error('这笔购物金额不在 ¥3,000 至 ¥50,000 的分期范围内。');
  }
  const first = Math.floor(totalCents / 3);
  return [first, first, totalCents - 2 * first];
}

export function parseFinanceCommand(raw: unknown): FinanceCommand | null {
  const type = (raw as { type?: unknown } | null)?.type;
  if (type === 'finance_deposit' || type === 'finance_loan') {
    const { cents } = exact(raw, ['type', 'cents']);
    if (typeof cents !== 'number') invalid('金额无效');
    if (type === 'finance_deposit') fixedInterestCents(cents);
    else loanFeeCents(cents);
    return { type, cents };
  }
  if (type === 'finance_repay') {
    return { type, id: identifier(exact(raw, ['type', 'id']).id) };
  }
  return null;
}

export function parsePhoneFinance(raw: unknown, owners: readonly ProtagonistId[], now: number): PhoneFinanceState {
  minute(now);
  if (raw === undefined) return createPhoneFinance();
  const box = exact(raw, ['deposits', 'loans', 'installments']);
  const contract = (row: Record<string, unknown>, length: number): FinanceContract => {
    if (!isProtagonistId(row.owner) || !owners.includes(row.owner)) invalid('合同持有人无效');
    return { id: identifier(row.id), owner: row.owner, openedAt: minute(row.openedAt, 0, Math.min(now, MAX_MINUTE - length)) };
  };
  const marker = (value: unknown, dueAt: number, paidAt: number | null): boolean => {
    if (typeof value !== 'boolean' || value && (now < dueAt || paidAt !== null && paidAt <= dueAt)) invalid('逾期记录无效');
    return value;
  };
  const deposits = list(box.deposits, input => {
    const row = exact(input, ['id', 'owner', 'openedAt', 'principalCents', 'interestCents', 'dueAt', 'paidAt']);
    const entry = contract(row, FINANCE_WEEK_MINUTES);
    const principalCents = row.principalCents;
    if (!validWholeYen(principalCents, FIXED_DEPOSIT_MIN_CENTS, FIXED_DEPOSIT_MAX_CENTS)) invalid('定存本金无效');
    const dueAt = entry.openedAt + FINANCE_WEEK_MINUTES, interestCents = fixedInterestCents(principalCents);
    if (row.dueAt !== dueAt || row.interestCents !== interestCents) invalid('定存条款无效');
    return { ...entry, principalCents, dueAt, interestCents, paidAt: row.paidAt === null ? null : minute(row.paidAt, dueAt, now) };
  });
  const loans = list(box.loans, input => {
    const row = exact(input, ['id', 'owner', 'openedAt', 'principalCents', 'feeCents', 'dueAt', 'paidAt', 'overdue']);
    const entry = contract(row, FINANCE_WEEK_MINUTES);
    const principalCents = row.principalCents;
    if (!validWholeYen(principalCents, GEMINI_LOAN_MIN_CENTS, GEMINI_LOAN_MAX_CENTS)) invalid('借款本金无效');
    const dueAt = entry.openedAt + FINANCE_WEEK_MINUTES, feeCents = loanFeeCents(principalCents);
    if (row.dueAt !== dueAt || row.feeCents !== feeCents) invalid('借款条款无效');
    const paidAt = row.paidAt === null ? null : minute(row.paidAt, entry.openedAt, now);
    return { ...entry, principalCents, dueAt, feeCents, paidAt, overdue: marker(row.overdue, dueAt, paidAt) };
  });
  const installments = list(box.installments, input => {
    const row = exact(input, ['id', 'owner', 'openedAt', 'totalCents', 'cancelledAt', 'parts']);
    const entry = contract(row, 2 * FINANCE_WEEK_MINUTES);
    const totalCents = row.totalCents;
    if (!validInteger(totalCents, SHOP_INSTALLMENT_MIN_CENTS, SHOP_INSTALLMENT_MAX_CENTS)) invalid('购物分期金额无效');
    const quotes = installmentPartsCents(totalCents);
    const cancelledAt = row.cancelledAt === null ? null : minute(row.cancelledAt, entry.openedAt, now);
    if (!Array.isArray(row.parts) || row.parts.length !== quotes.length) invalid('购物分期期数无效');
    const parts = Array.from(row.parts, (input, index) => {
      const part = exact(input, ['dueAt', 'cents', 'paidAt', 'overdue']);
      const dueAt = entry.openedAt + index * FINANCE_WEEK_MINUTES, cents = quotes[index]!;
      if (part.dueAt !== dueAt || part.cents !== cents) invalid('购物分期条款无效');
      const paidAt = part.paidAt === null ? null : minute(part.paidAt, dueAt, cancelledAt ?? now);
      if (index === 0 && paidAt !== entry.openedAt) invalid('首期记录无效');
      if (cancelledAt !== null && cancelledAt < dueAt && part.overdue) invalid('取消后仍有逾期记录');
      return { dueAt, cents, paidAt, overdue: marker(part.overdue, dueAt, paidAt) };
    });
    if (parts.some((part, index) => part.paidAt !== null && index > 0 &&
      (parts[index - 1]!.paidAt === null || parts[index - 1]!.paidAt! > part.paidAt))) invalid('分期付款顺序无效');
    return { ...entry, totalCents, cancelledAt, parts };
  });
  const state = { deposits, loans, installments };
  const ids = [...deposits, ...loans, ...installments].map(row => row.id);
  if (ids.length > MAX_HISTORY || new Set(ids).size !== ids.length) invalid('重复或过多的金融合同');
  for (const owner of owners) {
    const d = deposits.filter(row => row.owner === owner && row.paidAt === null);
    const l = loans.filter(row => row.owner === owner && row.paidAt === null);
    const plans = installments.filter(row => row.owner === owner && row.cancelledAt === null && row.parts.some(p => p.paidAt === null));
    if (d.length > 1 || l.length > 1 || d.length && l.length || plans.length > MAX_OPEN_INSTALLMENTS ||
      plans.reduce((sum, row) => sum + installmentRemaining(row), 0) > SHOP_INSTALLMENT_MAX_CENTS) invalid('金融额度记录无效');
  }
  return state;
}

/**
 * Save-time reconciliation. The ledger, contract and (for installments) order
 * must be committed together. Exact posting IDs prevent an edited contract from
 * silently producing another credit or claiming a non-existent repayment.
 */
export function validatePhoneFinanceLedger(state: PhoneFinanceState | undefined, ledger: readonly LedgerEntry[]): void {
  const deposits = state?.deposits ?? [], loans = state?.loans ?? [], installments = state?.installments ?? [];
  const all = new Map(ledger.filter(entry => entry.id.startsWith('pfin:')).map(entry => [entry.id, entry]));
  function read(owner: ProtagonistId, id: string, card: FictionalCardId, required: boolean): LedgerEntry | undefined {
    const key = 'pfin:' + owner + ':' + id, entry = all.get(key);
    if (!entry) {
      if (required) invalid('合同缺少支付流水');
      return undefined;
    }
    if (entry.actor !== owner || entry.card !== card) invalid('合同支付账户不符');
    all.delete(key);
    return entry;
  }
  function exactDelta(owner: ProtagonistId, id: string, card: FictionalCardId, delta: number) {
    if (read(owner, id, card, true)!.deltaCents !== delta) invalid('合同付款金额不符');
  }
  for (const row of deposits) {
    exactDelta(row.owner, 'do:' + row.id, 'gpt', -row.principalCents);
    if (row.paidAt !== null) exactDelta(row.owner, 'dp:' + row.id, 'gpt', row.principalCents + row.interestCents);
  }
  for (const row of loans) {
    exactDelta(row.owner, 'lo:' + row.id, 'gemini', row.principalCents);
    if (row.paidAt === null) continue;
    const due = row.principalCents + row.feeCents;
    let debited = 0;
    for (const card of LOAN_DEBIT_ORDER) {
      const entry = read(row.owner, 'lr:' + row.id + ':' + card, card, false);
      if (!entry) continue;
      if (!validInteger(entry.deltaCents, -due, -1)) invalid('借款扣款金额无效');
      debited -= entry.deltaCents;
    }
    if (debited !== due) invalid('借款扣款金额不符');
  }
  for (const row of installments) {
    let paid = 0;
    row.parts.forEach((part, index) => {
      if (part.paidAt === null) return;
      exactDelta(row.owner, 'ip:' + row.id + ':' + (index + 1), 'gemini', -part.cents);
      paid += part.cents;
    });
    if (row.cancelledAt !== null) exactDelta(row.owner, 'ir:' + row.id, 'gemini', paid);
  }
  if (all.size) invalid('支付流水没有对应的金融合同');
}

function openLoan(state: PhoneFinanceState | undefined, owner: ProtagonistId): ShortLoan | undefined {
  return state?.loans.find(row => row.owner === owner && row.paidAt === null);
}
export function financeSavingsPrincipalCents(state: PhoneFinanceState | undefined, owner: ProtagonistId, savingsCents: number): number {
  return Math.max(0, savingsCents - (openLoan(state, owner)?.principalCents ?? 0));
}
export function financeTransferableGeminiCents(state: PhoneFinanceState | undefined, owner: ProtagonistId, geminiCents: number): number {
  return Math.max(0, geminiCents - (openLoan(state, owner)?.principalCents ?? 0));
}
function installmentRemaining(row: ShopInstallment): number {
  return row.parts.reduce((sum, part) => sum + (part.paidAt === null ? part.cents : 0), 0);
}
function repayableAt(state: PhoneFinanceState, owner: ProtagonistId, now: number): boolean {
  return state.loans.some(row => row.owner === owner && row.paidAt === null && row.dueAt <= now) ||
    state.installments.some(row => row.owner === owner && row.cancelledAt === null &&
      row.parts.some(part => part.paidAt === null && part.dueAt <= now));
}
function checkCapacity(state: PhoneFinanceState) {
  if (state.deposits.length + state.loans.length + state.installments.length >= MAX_HISTORY) throw new Error('金融合同记录已满。');
}
function ensureNewId(state: PhoneFinanceState, id: string) {
  if ([...state.deposits, ...state.loans, ...state.installments].some(row => row.id === id)) invalid('合同 ID 已使用');
  checkCapacity(state);
}
function assertRoom(now: number, duration: number) {
  if (now + duration > MAX_MINUTE) throw new Error('剩余游戏日期不足以开立这笔合同。');
}
const cardTotal = (cards: FinanceContext['cards']) => FICTIONAL_CARDS.reduce((sum, card) => sum + cards[card], 0);

function planner(source: PhoneFinanceState, context: FinanceContext) {
  const { owner, now } = context;
  if (!isProtagonistId(owner)) invalid('持卡人无效');
  minute(now);
  const cards = { ...context.cards };
  if (FICTIONAL_CARDS.some(card => !validInteger(cards[card], 0, MAX_WALLET_CENTS)) ||
    cardTotal(cards) > MAX_WALLET_CENTS) return invalid('卡片余额无效');
  const limit = context.postingLimit ?? Infinity;
  if (context.postingLimit !== undefined && !validInteger(limit, 0, 10_000)) return invalid('流水余额无效');
  const state = structuredClone(source);
  const postings: FinancePosting[] = [], events: FinanceEvent[] = [];
  function post(id: string, card: FictionalCardId, deltaCents: number, note: string): boolean {
    if (cards[card] + deltaCents < 0 || cardTotal(cards) + deltaCents > MAX_WALLET_CENTS ||
      postings.length >= limit) return false;
    cards[card] += deltaCents;
    postings.push({ id: 'pfin:' + owner + ':' + id, owner, card, deltaCents, note });
    return true;
  }
  function evt(kind: FinanceEventKind, code: string, contractId: string, cents: number, part?: number) {
    events.push({ id: 'pfin:' + owner + ':' + code + ':' + contractId + (part === undefined ? '' : ':' + part),
      owner, kind, contractId, cents, at: now, ...(part === undefined ? {} : { part }) });
  }
  function payLoan(row: ShortLoan): boolean {
    const due = row.principalCents + row.feeCents;
    if (cardTotal(cards) < due) return false;
    let remaining = due;
    const debits = LOAN_DEBIT_ORDER.map(card => {
      const cents = Math.min(remaining, cards[card]); remaining -= cents; return { card, cents };
    }).filter(r => r.cents > 0);
    if (postings.length + debits.length > limit) return false;
    for (const { card, cents } of debits) post('lr:' + row.id + ':' + card, card, -cents, 'Gemini 短期借款还款');
    row.paidAt = now;
    // A failed attempt followed by funding and retry in the same game minute is not a past-day delinquency.
    if (now === row.dueAt) row.overdue = false;
    evt('loan_paid', 'lr', row.id, due);
    return true;
  }
  return { state, cards, post, evt, payLoan,
    result: (): FinanceResult => ({ state: postings.length || events.length ? state : source, postings, events }) };
}

export function applyFinanceCommand(source: PhoneFinanceState, context: FinanceRequestContext, command: FinanceCommand): FinanceResult {
  const { owner, now } = context, id = identifier(context.requestId);
  const r = planner(source, context);
  const { state, cards } = r;
  const parsed = parseFinanceCommand(command);
  if (!parsed) return invalid('金融操作无效');
  if (parsed.type === 'finance_repay') {
    const loan = state.loans.find(row => row.id === parsed.id && row.owner === owner);
    if (!loan) throw new Error('找不到这笔借款。');
    if (loan.paidAt === null && !r.payLoan(loan)) {
      if (cardTotal(cards) < loan.principalCents + loan.feeCents) throw new Error('钱包余额不足，未扣款。');
      throw new Error('支付记录已满，未扣款。');
    }
    return r.result();
  }

  const { cents } = parsed;
  const earlier = (parsed.type === 'finance_deposit' ? state.deposits : state.loans).find(row => row.id === id);
  if (earlier) {
    if (earlier.owner !== owner || earlier.principalCents !== cents) invalid('重复合同请求与原记录不一致');
    return r.result();
  }
  ensureNewId(state, id);
  assertRoom(now, FINANCE_WEEK_MINUTES);
  const dueAt = now + FINANCE_WEEK_MINUTES;
  if (parsed.type === 'finance_deposit') {
    if (openLoan(state, owner)) throw new Error('请先还清 Gemini 短期借款。');
    if (repayableAt(state, owner, now)) throw new Error('请先结清到期款项。');
    if (state.deposits.some(row => row.owner === owner && row.paidAt === null)) throw new Error('已有一笔尚未兑付的定存。');
    if (cards.gpt < cents) throw new Error('GPT 卡余额不足。');
    if (!r.post('do:' + id, 'gpt', -cents, '七日定存存入')) throw new Error('支付记录已满，未存入。');
    state.deposits.push({ id, owner, openedAt: now, principalCents: cents, interestCents: fixedInterestCents(cents), dueAt, paidAt: null });
    r.evt('deposit_opened', 'do', id, cents);
  } else {
    if (openLoan(state, owner)) throw new Error('已有一笔未结清的借款。');
    if (repayableAt(state, owner, now)) throw new Error('请先结清到期款项。');
    if (state.deposits.some(row => row.owner === owner && row.paidAt === null)) {
      throw new Error('请等待七日定存兑付后再借款。');
    }
    if (!r.post('lo:' + id, 'gemini', cents, 'Gemini 短期借款放款')) throw new Error('钱包余额或流水已达上限，未放款。');
    state.loans.push({ id, owner, openedAt: now, principalCents: cents, feeCents: loanFeeCents(cents), dueAt, paidAt: null, overdue: false });
    r.evt('loan_opened', 'lo', id, cents);
  }
  return r.result();
}

/** Accept only a price and order ID resolved by the trusted shop checkout, never a command-supplied total. */
export function openShopInstallment(source: PhoneFinanceState, context: FinanceRequestContext,
  order: { orderId: string; totalCents: number; kind: 'shop' | 'delivery' }): FinanceResult {
  if (order.kind !== 'shop') throw new Error('仅购物订单支持分期。');
  const { owner, now } = context, id = identifier(order.orderId);
  const r = planner(source, context), { state, cards } = r;
  const quote = installmentPartsCents(order.totalCents);
  const existing = state.installments.find(row => row.id === id);
  if (existing) {
    if (existing.owner !== owner || existing.totalCents !== order.totalCents) invalid('重复购物分期的内容不一致');
    return r.result();
  }
  ensureNewId(state, id);
  assertRoom(now, 2 * FINANCE_WEEK_MINUTES);
  if (repayableAt(state, owner, now)) throw new Error('请先结清到期款项。');
  const plans = state.installments.filter(row => row.owner === owner && row.cancelledAt === null && installmentRemaining(row) > 0);
  const remaining = plans.reduce((sum, row) => sum + installmentRemaining(row), 0) + quote[1]! + quote[2]!;
  if (plans.length >= MAX_OPEN_INSTALLMENTS || remaining > SHOP_INSTALLMENT_MAX_CENTS) throw new Error('剩余分期额度不足。');
  if (cards.gemini < quote[0]!) throw new Error('Gemini 卡余额不足以支付首期。');
  if (!r.post('ip:' + id + ':1', 'gemini', -quote[0]!, '购物分期第 1 期')) throw new Error('支付记录已满，未扣款。');
  state.installments.push({ id, owner, openedAt: now, totalCents: order.totalCents, cancelledAt: null,
    parts: quote.map((cents, index) => ({ dueAt: now + index * FINANCE_WEEK_MINUTES, cents, paidAt: index === 0 ? now : null, overdue: false })) });
  r.evt('installment_opened', 'io', id, order.totalCents);
  r.evt('installment_paid', 'ip', id, quote[0]!, 1);
  return r.result();
}

/** The order adapter must first confirm the order is cancellable, then commit this result atomically with cancellation. */
export function refundShopInstallment(source: PhoneFinanceState, context: FinanceContext, orderId: string): FinanceResult {
  const id = identifier(orderId), r = planner(source, context);
  const plan = r.state.installments.find(row => row.id === id && row.owner === context.owner);
  if (!plan) throw new Error('找不到这笔购物分期。');
  if (plan.cancelledAt !== null) return r.result();
  const refund = plan.parts.reduce((sum, part) => sum + (part.paidAt === null ? 0 : part.cents), 0);
  if (refund > 0 && !r.post('ir:' + id, 'gemini', refund, '取消购物分期，退回已付款项')) {
    throw new Error('钱包余额或流水已达上限，未取消订单。');
  }
  plan.cancelledAt = context.now;
  r.evt('installment_refunded', 'ir', id, refund);
  return r.result();
}

/** Called against current world time. One failed collection never blocks the clock or charges later bills out of order. */
export function settlePhoneFinance(source: PhoneFinanceState, context: FinanceContext): FinanceResult {
  const { owner, now } = context, r = planner(source, context);
  const deposits = r.state.deposits.filter(row => row.owner === owner && row.paidAt === null && row.dueAt <= now);
  const postMaturity = () => {
    for (const row of deposits) {
      if (row.paidAt !== null) continue;
      const payment = row.principalCents + row.interestCents;
      if (!r.post('dp:' + row.id, 'gpt', payment, '七日定存到期，本息入账')) continue;
      row.paidAt = now;
      r.evt('deposit_paid', 'dp', row.id, payment);
    }
  };
  postMaturity();
  const bills: ({ kind: 'loan'; dueAt: number; openedAt: number; id: string; loan: ShortLoan } |
    { kind: 'part'; dueAt: number; openedAt: number; id: string; part: InstallmentPart; number: number })[] = [];
  for (const loan of r.state.loans) {
    if (loan.owner === owner && loan.paidAt === null && loan.dueAt <= now) {
      bills.push({ kind: 'loan', dueAt: loan.dueAt, openedAt: loan.openedAt, id: loan.id, loan });
    }
  }
  for (const plan of r.state.installments) {
    if (plan.owner !== owner || plan.cancelledAt !== null) continue;
    plan.parts.forEach((part, index) => {
      if (part.paidAt === null && part.dueAt <= now) bills.push({ kind: 'part', dueAt: part.dueAt, openedAt: plan.openedAt, id: plan.id, part, number: index + 1 });
    });
  }
  bills.sort((a, b) => a.dueAt - b.dueAt || Number(a.kind === 'part') - Number(b.kind === 'part')
    || a.openedAt - b.openedAt || (a.id < b.id ? -1 : a.id === b.id ? 0 : 1));
  let blocked = false;
  for (const bill of bills) {
    if (bill.kind === 'loan') {
      if (!blocked && r.payLoan(bill.loan)) continue;
      blocked = true;
      if (bill.loan.overdue) continue;
      bill.loan.overdue = true;
      r.evt('loan_overdue', 'lx', bill.id, bill.loan.principalCents + bill.loan.feeCents);
    } else {
      if (!blocked && r.post('ip:' + bill.id + ':' + bill.number, 'gemini', -bill.part.cents, '购物分期第 ' + bill.number + ' 期')) {
        bill.part.paidAt = now;
        if (now === bill.part.dueAt) bill.part.overdue = false;
        r.evt('installment_paid', 'ip', bill.id, bill.part.cents, bill.number);
        continue;
      }
      blocked = true;
      if (bill.part.overdue) continue;
      bill.part.overdue = true;
      r.evt('installment_overdue', 'ix', bill.id, bill.part.cents, bill.number);
    }
  }
  postMaturity(); // Repayment may have freed room in an otherwise full wallet.
  return r.result();
}
