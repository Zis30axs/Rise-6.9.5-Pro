import { describe, expect, it } from 'vitest';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { createNewGameState, parseState, reduceState } from '../src/runtime/model';
import type { PhoneCommand } from '../src/runtime/protagonist-world';
import { appiePayBalance, applyCardTransaction, makeDualLedger, type ProtagonistId } from '../src/runtime/dual-protagonists';
import {
  applyFinanceCommand, createPhoneFinance, financeSavingsPrincipalCents, financeTransferableGeminiCents, financeView,
  FINANCE_WEEK_MINUTES as WEEK, fixedInterestCents, installmentPartsCents, loanFeeCents, openShopInstallment,
  parseFinanceCommand, parsePhoneFinance, refundShopInstallment, settlePhoneFinance,
  type FinanceContext, type FinanceResult, type PhoneFinanceState, validatePhoneFinanceLedger,
} from '../src/runtime/phone-finance';

const ctx = (now = 100, cards = { gpt: 0, claude: 0, gemini: 0 }, owner: ProtagonistId = 'soyo'): FinanceContext =>
  ({ owner, now, cards });
const req = (requestId: string, now = 100, cards = { gpt: 0, claude: 0, gemini: 0 }, owner: ProtagonistId = 'soyo') =>
  ({ ...ctx(now, cards, owner), requestId });
const shop = (orderId: string, totalCents: number) => ({ orderId, totalCents, kind: 'shop' as const });
const load = (source: PhoneFinanceState, now: number) =>
  parsePhoneFinance(JSON.parse(JSON.stringify(source)), ['soyo', 'sakiko', 'emma', 'renako'], now);
const debitAmounts = (result: FinanceResult) => result.postings.map(row => [row.card, row.deltaCents]);

function commitLedger(state: ReturnType<typeof makeDualLedger>, update: FinanceResult) {
  return update.postings.reduce((ledger, { id, owner, card, deltaCents, note }) =>
    applyCardTransaction(ledger, { id, actor: owner, card, deltaCents, note }), state);
}

describe('Appie Pay finance contracts', () => {
  it('quotes integer yen or cents using fixed terms, with no amount fields in the repay command', () => {
    expect(fixedInterestCents(5_000_000)).toBe(3800);
    expect(loanFeeCents(100_100)).toBe(2100);
    expect(loanFeeCents(2_000_000)).toBeGreaterThan(Math.ceil(2_000_000 / 100 / 52) * 2);
    expect(installmentPartsCents(300_002)).toEqual([100_000, 100_000, 100_002]);
    expect(parseFinanceCommand({ type: 'finance_repay', id: 'loan-1' })).toEqual({ type: 'finance_repay', id: 'loan-1' });
    expect(parseFinanceCommand({ type: 'send_transfer' })).toBeNull();
    expect(() => parseFinanceCommand({ type: 'finance_loan', cents: 100_001 })).toThrow();
    expect(() => parseFinanceCommand({ type: 'finance_deposit', cents: 200_000, interestCents: 500_000 })).toThrow();
    expect(() => parseFinanceCommand({ type: 'finance_repay', id: 'loan-1', cents: 0 })).toThrow();
  });

  it('escrows GPT principal and pays fixed principal plus interest once, after reload', () => {
    const base = createPhoneFinance();
    let account = makeDualLedger(1_000_000, 1_000_000);
    const deposit = { type: 'finance_deposit' as const, cents: 200_000 };
    const opening = applyFinanceCommand(base, req('dep-1', 100, account.people.soyo.cards), deposit);
    account = commitLedger(account, opening);
    expect(appiePayBalance(account, 'soyo')).toBe(800_000);
    expect(appiePayBalance(account, 'sakiko')).toBe(1_000_000);
    expect(base.deposits).toEqual([]);
    expect(applyFinanceCommand(opening.state, req('dep-1', 100, account.people.soyo.cards), deposit).postings).toEqual([]);
    expect(settlePhoneFinance(opening.state, ctx(99 + WEEK, account.people.soyo.cards)).postings).toEqual([]);
    const matured = settlePhoneFinance(load(opening.state, 100 + WEEK), ctx(100 + WEEK, account.people.soyo.cards));
    expect(debitAmounts(matured)).toEqual([['gpt', 200_100]]);
    expect(matured.events[0]).toMatchObject({ kind: 'deposit_paid', contractId: 'dep-1', cents: 200_100, at: 100 + WEEK });
    account = commitLedger(account, matured);
    expect(appiePayBalance(account, 'soyo')).toBe(1_000_100);
    expect(commitLedger(account, matured)).toBe(account);
    expect(settlePhoneFinance(load(matured.state, 101 + WEEK), ctx(101 + WEEK, account.people.soyo.cards)).postings).toEqual([]);
  });

  it('does not let a full wallet or full ledger block the clock, retrying maturity later', () => {
    const s = applyFinanceCommand(createPhoneFinance(), req('dep-1', 100, { gpt: 400_000, gemini: 0, claude: 0 }),
      { type: 'finance_deposit', cents: 400_000 }).state;
    expect(settlePhoneFinance(s, ctx(100 + WEEK, { gpt: 2_000_000_000, claude: 0, gemini: 0 })).state).toBe(s);
    expect(settlePhoneFinance(s, { ...ctx(100 + WEEK), postingLimit: 0 }).state).toBe(s);
    const matured = settlePhoneFinance(s, ctx(110 + WEEK));
    expect(matured.state.deposits[0]?.paidAt).toBe(110 + WEEK);
    expect(debitAmounts(matured)).toEqual([['gpt', 400_300]]);
  });

  it('repays a loan once with integer cents and consumes Gemini, GPT, then Claude', () => {
    const borrow = { type: 'finance_loan' as const, cents: 100_000 };
    const opening = applyFinanceCommand(createPhoneFinance(), req('loan-1'), borrow);
    expect(debitAmounts(opening)).toEqual([['gemini', 100_000]]);
    expect(opening.state.loans[0]).toMatchObject({ feeCents: 2000, dueAt: 100 + WEEK, paidAt: null, overdue: false });
    const split = { gemini: 60_000, gpt: 30_500, claude: 12_000 };
    expect(settlePhoneFinance(opening.state, ctx(99 + WEEK, split)).postings).toEqual([]);
    const paid = settlePhoneFinance(opening.state, ctx(100 + WEEK, split));
    expect(debitAmounts(paid)).toEqual([['gemini', -60_000], ['gpt', -30_500], ['claude', -11_500]]);
    expect(paid.events).toHaveLength(1);
    const command = { type: 'finance_repay', id: 'loan-1' } as const;
    expect(applyFinanceCommand(load(paid.state, 100 + WEEK), req('repay', 100 + WEEK), command).postings).toEqual([]);
    expect(() => applyFinanceCommand(opening.state, req('repay', 100 + WEEK, split, 'sakiko'), command)).toThrow('找不到');
    expect(settlePhoneFinance(opening.state, { ...ctx(100 + WEEK, split), postingLimit: 2 }).postings).toEqual([]);
  });

  it('keeps arrears fixed, retries safely, and keeps borrowed principal out of GPT interest and Gemini transfers', () => {
    const loan = applyFinanceCommand(createPhoneFinance(), req('loan-1'), { type: 'finance_loan', cents: 200_000 }).state;
    expect(financeSavingsPrincipalCents(loan, 'soyo', 350_000)).toBe(150_000);
    expect(financeSavingsPrincipalCents(loan, 'emma', 350_000)).toBe(350_000);
    expect(financeTransferableGeminiCents(loan, 'soyo', 180_000)).toBe(0);
    expect(financeTransferableGeminiCents(loan, 'soyo', 220_000)).toBe(20_000);
    expect(() => applyFinanceCommand(loan, req('dep-1', 101, { gpt: 200_000, gemini: 0, claude: 0 }),
      { type: 'finance_deposit', cents: 200_000 })).toThrow('请先还清');
    expect(() => applyFinanceCommand(loan, req('loan-2'), { type: 'finance_loan', cents: 200_000 })).toThrow('未结清');
    const due = 100 + WEEK, cards = { gemini: 100_000, gpt: 100_000, claude: 0 };
    const overdue = settlePhoneFinance(loan, ctx(due, cards));
    expect(overdue.postings).toEqual([]);
    expect(overdue.events[0]).toMatchObject({ kind: 'loan_overdue', cents: 204_000 });
    expect(settlePhoneFinance(load(overdue.state, due + 100 * WEEK), ctx(due + 100 * WEEK, cards)).events).toEqual([]);
    const recovered = settlePhoneFinance(overdue.state, ctx(due + WEEK, { ...cards, claude: 4000 }));
    expect(recovered.events[0]).toMatchObject({ kind: 'loan_paid', cents: 204_000 });
    expect(financeSavingsPrincipalCents(recovered.state, 'soyo', 350_000)).toBe(350_000);
  });

  it('prevents loan/deposit overlap in either order and supports voluntary early payoff', () => {
    const cards = { gpt: 200_000, gemini: 0, claude: 0 };
    const dep = applyFinanceCommand(createPhoneFinance(), req('dep-1', 100, cards), { type: 'finance_deposit', cents: 200_000 }).state;
    expect(() => applyFinanceCommand(dep, req('loan-1'), { type: 'finance_loan', cents: 100_000 })).toThrow('请等待');
    const loan = applyFinanceCommand(createPhoneFinance(), req('loan-1'), { type: 'finance_loan', cents: 100_000 }).state;
    const early = applyFinanceCommand(loan, req('pay-early', 101, { gpt: 0, gemini: 102_000, claude: 0 }),
      { type: 'finance_repay', id: 'loan-1' });
    expect(early.state.loans[0]).toMatchObject({ paidAt: 101, overdue: false });
    expect(debitAmounts(early)).toEqual([['gemini', -102_000]]);
    expect(load(early.state, 101)).toEqual(early.state);
  });

  it('requires a shop order and real Gemini first payment, and collects signed cents on each of three dates', () => {
    const cards = { gpt: 400_000, gemini: 100_000, claude: 0 };
    const base = createPhoneFinance();
    expect(() => openShopInstallment(base, req('s1', 100, cards), { ...shop('s1', 300_002), kind: 'delivery' })).toThrow('仅购物');
    expect(() => openShopInstallment(base, req('s1', 100, { ...cards, gemini: 99_999 }), shop('s1', 300_002))).toThrow('首期');
    const entry = openShopInstallment(base, req('s1', 100, cards), shop('s1', 300_002));
    expect(debitAmounts(entry)).toEqual([['gemini', -100_000]]);
    expect(entry.state.installments[0]?.parts.map(p => p.dueAt)).toEqual([100, 100 + WEEK, 100 + 2 * WEEK]);
    expect(openShopInstallment(entry.state, req('s1'), shop('s1', 300_002)).postings).toEqual([]);
    expect(settlePhoneFinance(entry.state, ctx(100 + WEEK - 1, cards)).postings).toEqual([]);
    const p2 = settlePhoneFinance(entry.state, ctx(100 + WEEK, cards));
    expect(p2.events[0]).toMatchObject({ kind: 'installment_paid', cents: 100_000, part: 2 });
    const p3 = settlePhoneFinance(load(p2.state, 100 + 2 * WEEK), ctx(100 + 2 * WEEK, { ...cards, gemini: 100_002 }));
    expect(p3.events[0]).toMatchObject({ kind: 'installment_paid', cents: 100_002, part: 3 });
    expect(p3.state.installments[0]?.parts.every(p => p.paidAt !== null)).toBe(true);
  });

  it('refunds only actually settled parts and atomically waives future parts', () => {
    const cards = { gpt: 0, gemini: 400_000, claude: 0 };
    const opened = openShopInstallment(createPhoneFinance(), req('s1', 100, cards), shop('s1', 300_002)).state;
    const p2 = settlePhoneFinance(opened, ctx(100 + WEEK, cards)).state;
    expect(() => refundShopInstallment(p2, ctx(101 + WEEK, cards, 'sakiko'), 's1')).toThrow('找不到');
    expect(() => refundShopInstallment(p2, ctx(101 + WEEK, { ...cards, gpt: 1_999_600_000 }), 's1')).toThrow('未取消');
    expect(p2.installments[0]?.cancelledAt).toBeNull();
    const refund = refundShopInstallment(p2, ctx(101 + WEEK, cards), 's1');
    expect(debitAmounts(refund)).toEqual([['gemini', 200_000]]);
    expect(refundShopInstallment(load(refund.state, 101 + WEEK), ctx(101 + WEEK, cards), 's1').postings).toEqual([]);
    expect(settlePhoneFinance(refund.state, ctx(102 + 2 * WEEK, cards)).postings).toEqual([]);
  });

  it('short circuits debt collection in due order and blocks new financing until the arrears clear', () => {
    const first = openShopInstallment(createPhoneFinance(), req('s1', 100, { gemini: 170_000, gpt: 0, claude: 0 }), shop('s1', 450_000));
    const second = openShopInstallment(first.state, req('s2', 101, { gemini: 100_000, gpt: 0, claude: 0 }), shop('s2', 300_000));
    const now = 101 + WEEK, geminiOnly = { gemini: 100_000, gpt: 500_000, claude: 0 };
    const blocked = settlePhoneFinance(second.state, ctx(now, geminiOnly));
    expect(blocked.postings).toEqual([]);
    expect(blocked.events.map(e => [e.kind, e.contractId, e.part])).toEqual([
      ['installment_overdue', 's1', 2], ['installment_overdue', 's2', 2],
    ]);
    expect(settlePhoneFinance(load(blocked.state, now), ctx(now, geminiOnly)).events).toEqual([]);
    expect(() => openShopInstallment(blocked.state, req('s3', now, geminiOnly), shop('s3', 300_000))).toThrow('到期款项');
    expect(() => applyFinanceCommand(blocked.state, req('loan-1', now, geminiOnly), { type: 'finance_loan', cents: 100_000 })).toThrow('到期款项');
    const paid = settlePhoneFinance(blocked.state, ctx(now + 1, { ...geminiOnly, gemini: 250_000 }));
    expect(paid.events.map(e => e.contractId)).toEqual(['s1', 's2']);
    expect(paid.postings.map(e => e.deltaCents)).toEqual([-150_000, -100_000]);
    expect(load(paid.state, now + 1)).toEqual(paid.state);
  });

  it('reconciles contract state with the authoritative ledger after reload and rejects phantom payments', () => {
    let account = makeDualLedger(0, 0);
    const open = applyFinanceCommand(createPhoneFinance(), req('loan-1'), { type: 'finance_loan', cents: 100_000 });
    account = commitLedger(account, open);
    expect(() => validatePhoneFinanceLedger(open.state, account.ledger)).not.toThrow();
    const paid = settlePhoneFinance(open.state, ctx(100 + WEEK, { gpt: 2000, gemini: 100_000, claude: 0 }));
    expect(() => validatePhoneFinanceLedger(paid.state, account.ledger)).toThrow('金融记录');
    expect(() => validatePhoneFinanceLedger(undefined, account.ledger)).toThrow('金融记录');
    account = applyCardTransaction(account, { id: 'funding', actor: 'soyo', card: 'gpt', deltaCents: 2000, note: '生活费' });
    account = commitLedger(account, paid);
    expect(() => validatePhoneFinanceLedger(load(paid.state, 100 + WEEK), account.ledger)).not.toThrow();
    expect(() => validatePhoneFinanceLedger(open.state, account.ledger)).toThrow('金融记录');
  });

  it('rejects malformed or forged contract terms, keeps view references private, and does not resettle older blank saves', () => {
    expect(parsePhoneFinance(undefined, ['soyo'], 100)).toEqual(createPhoneFinance());
    const s = openShopInstallment(createPhoneFinance(), req('s1', 100, { gemini: 300_000, gpt: 0, claude: 0 }), shop('s1', 300_002)).state;
    expect(financeView(s, 'sakiko')).toEqual(createPhoneFinance());
    const v = financeView(s, 'soyo');
    v.installments[0]!.parts[0]!.cents = 1;
    expect(s.installments[0]!.parts[0]!.cents).toBe(100_000);
    expect(() => load(v, 100)).toThrow('金融记录');
    expect(() => parsePhoneFinance(s, ['sakiko'], 100)).toThrow('金融记录');
    expect(() => load({ ...s, installments: [s.installments[0]!, s.installments[0]!] }, 100)).toThrow('金融记录');
    expect(() => load(s, 99)).toThrow('金融记录');
  });
});

describe('native phone finance transaction entry point', () => {
  function nativePhone() {
    let state = createNewGameState();
    const api = createWorldPhoneApi({
      session: 'phone-finance', state: () => state, current: () => true, busy: () => false,
      commit: action => (state = reduceState(state, action)),
    });
    return {
      api,
      action: (requestId: string, command: PhoneCommand) => {
        const before = api.read();
        return api.act({ binding: before.binding, revision: before.revision, owner: before.owner, requestId, command });
      },
      game: () => state,
      reload: () => { state = parseState(JSON.parse(JSON.stringify(state))); },
      advanceSeven: () => { state = reduceState(state, { type: 'debug_update', clock: { day: state.clock.day + 7 } }); },
      switchTo: (target: ProtagonistId) => { state = reduceState(state, { type: 'switch_protagonist', target }); },
    };
  }

  it('runs a seven-day deposit through native phone, reload, other protagonist and the shared clock', async () => {
    const phone = nativePhone();
    const old = phone.api.read();
    const deposit = await phone.action('dep-e2e', { type: 'finance_deposit', cents: 200_000 });
    expect(deposit.now).toBe(old.now);
    expect(deposit.cards.gpt).toBe(old.cards.gpt - 200_000);
    expect(deposit.finance.deposits).toMatchObject([{ id: 'dep-e2e', dueAt: old.now + WEEK, paidAt: null }]);
    phone.reload();
    phone.switchTo('emma');
    expect(phone.api.read().finance.deposits).toEqual([]);
    phone.advanceSeven();
    phone.switchTo('soyo');
    expect(phone.api.read().finance.deposits).toMatchObject([{ id: 'dep-e2e', paidAt: expect.any(Number) }]);
    expect(phone.api.read().ledger.filter(row => row.id.includes('dep-e2e')).map(row => row.deltaCents)).toEqual([-200_000, 200_100]);
    phone.reload();
    expect(phone.api.read().finance.deposits).toHaveLength(1);
  });

  it('borrows and buys a coupon-discounted shop item through the same phone, then refunds only its first installment', async () => {
    const phone = nativePhone();
    const loan = await phone.action('loan-e2e', { type: 'finance_loan', cents: 200_000 });
    await expect(phone.action('move-loan', { type: 'transfer', from: 'gemini', to: 'gpt', cents: 1 })).rejects.toThrow('周转金');
    await phone.action('claim-market', { type: 'claim_offer', offer: 'market' });
    const item = loan.shop.find(row => row.id === 'online-power-bank')!;
    const order = { type: 'order', kind: 'shop', storeId: loan.shopId, itemId: item.id, quantity: 1, card: 'gemini',
      address: loan.home.id, offer: 'market', payInThree: true } as const;
    const placed = await phone.action('test-order', order);
    const totalCents = Math.round(item.price * 100) - 15_000;
    const first = installmentPartsCents(totalCents)[0]!;
    expect(placed.cards.gemini).toBe(loan.cards.gemini - first);
    expect(placed.orders.at(-1)).toMatchObject({ totalCents, payInThree: true });
    expect(placed.finance.installments[0]?.parts.map(row => row.cents)).toEqual(installmentPartsCents(totalCents));
    phone.reload();
    await phone.action('test-order', order);
    const cancelled = await phone.action('refund-e2e', { type: 'cancel_order', id: 'test-order' });
    expect(cancelled.cards.gemini).toBe(loan.cards.gemini);
    expect(cancelled.finance.installments[0]?.cancelledAt).not.toBeNull();
    expect(cancelled.orders.at(-1)?.status).toBe('cancelled');
    expect(cancelled.offers.find(row => row.id === 'market')?.status).toBe('used');
    phone.reload();
    expect(phone.game().player.balance).toBe(appiePayBalance(phone.game().protagonists!.accounts, 'soyo') / 100);
  });
});
