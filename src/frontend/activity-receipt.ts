import { formatGameNumber } from './format-game-number';
import type { ConsumableEffect } from './consumable-effect';

/**
 * 活动完成提示的统一格式：
 * 1. 标题一行：活动名 + 完成 + 时长（有时长时）。
 * 2. 最多 MAX_RECEIPT_CHIPS 个变化标签：先放金钱、学习点等关键结果，再放按绝对值从大到小排序的身心变化。
 * 3. 绝对值小于 MINOR_STAT_CHANGE 的变化、食物能量储备、超出上限的标签和时间等细项都收进可展开的“详情”。
 */
export type ReceiptTone = 'good' | 'bad' | 'neutral';
export interface ReceiptChip { label: string; text: string; tone: ReceiptTone }
export interface ActivityReceipt { title: string; chips: ReceiptChip[]; details: string[]; illustration?: string; consumableEffect?: ConsumableEffect }
/** 纯文字提示（如“已放入背包”）保持字符串，渲染时原样显示。 */
export type ReceiptContent = string | ActivityReceipt;

export type ReceiptStatKey = 'energy' | 'morale' | 'health' | 'stress' | 'satiety' | 'foodEnergy';
export const RECEIPT_STAT_LABELS: Record<ReceiptStatKey, string> = {
  energy: '精力', morale: '精神', health: '健康', stress: '压力', satiety: '饱腹', foodEnergy: '食物能量储备',
};
const STAT_ORDER = Object.keys(RECEIPT_STAT_LABELS) as ReceiptStatKey[];
export const MAX_RECEIPT_CHIPS = 4;
/** 0–100 的状态值变化不到 2 点时不占主行。 */
export const MINOR_STAT_CHANGE = 2;

export function signedReceiptNumber(value: number) {
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatGameNumber(Math.abs(value))}`;
}
export function moneyChip(label: string, value: number): ReceiptChip {
  return { label, text: `${value > 0 ? '+' : value < 0 ? '−' : ''}¥${formatGameNumber(Math.abs(value))}`, tone: value > 0 ? 'good' : value < 0 ? 'bad' : 'neutral' };
}
function statTone(key: ReceiptStatKey, value: number): ReceiptTone {
  if (!value) return 'neutral';
  const better = key === 'stress' ? value < 0 : value > 0;
  return better ? 'good' : 'bad';
}
function statText(key: ReceiptStatKey, value: number) {
  return `${signedReceiptNumber(value)}${key === 'foodEnergy' ? ' kcal' : ''}`;
}

export interface ActivityReceiptInput {
  /** 完整标题，例如“慢跑完成”。 */
  title: string;
  /** 实际经过的游戏分钟；大于 0 时接在标题后。 */
  minutes?: number;
  /** 必定上主行的关键结果（金钱、学习点等），按给定顺序排在最前。 */
  highlights?: ReceiptChip[];
  /** 本次的状态变化量（之后 − 之前）。 */
  stats?: Partial<Record<ReceiptStatKey, number>>;
  /** 只放进详情的补充说明，例如结束时间、累计值。 */
  details?: string[];
  illustration?: string;
}

export function buildActivityReceipt(input: ActivityReceiptInput): ActivityReceipt {
  const title = input.minutes && input.minutes > 0 ? `${input.title} · ${formatGameNumber(input.minutes)} 分钟` : input.title;
  const chips = (input.highlights ?? []).slice(0, MAX_RECEIPT_CHIPS);
  const overflow = (input.highlights ?? []).slice(MAX_RECEIPT_CHIPS).map(chip => `${chip.label} ${chip.text}`);
  const { primary, secondary } = activityStatSummary(input.stats, MAX_RECEIPT_CHIPS - chips.length);
  return {
    title, chips: [...chips, ...primary],
    ...(input.illustration ? { illustration: input.illustration } : {}),
    details: [...overflow, ...secondary.map(chip => `${chip.label} ${chip.text}`), ...(input.details ?? [])],
  };
}

export function activityStatSummary(stats: ActivityReceiptInput['stats'], slots = MAX_RECEIPT_CHIPS) {
  const changes = STAT_ORDER
    .map(key => ({ key, value: Number((stats?.[key] ?? 0).toFixed(2)) }))
    .filter(change => change.value !== 0);
  const major = changes
    .filter(change => change.key !== 'foodEnergy' && Math.abs(change.value) >= MINOR_STAT_CHANGE)
    // sort 是稳定排序：绝对值相同时保持精力、精神、健康、压力、饱腹的固定顺序。
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const primary: ReceiptChip[] = [];
  const secondary: ReceiptChip[] = [];
  for (const change of major) {
    const chip = { label: RECEIPT_STAT_LABELS[change.key], text: statText(change.key, change.value), tone: statTone(change.key, change.value) };
    if (primary.length < slots) primary.push(chip);
    else secondary.push(chip);
  }
  for (const change of changes) {
    if (major.includes(change)) continue;
    secondary.push({ label: RECEIPT_STAT_LABELS[change.key], text: statText(change.key, change.value), tone: statTone(change.key, change.value) });
  }
  return { primary, secondary };
}

/** 两次玩家状态之间的差值，只取提示里会用到的六项。 */
export function playerStatDeltas(before: Record<ReceiptStatKey, number>, after: Record<ReceiptStatKey, number>) {
  return Object.fromEntries(STAT_ORDER.map(key => [key, Number((after[key] - before[key]).toFixed(2))])) as Record<ReceiptStatKey, number>;
}

/** 读屏、比较与测试用的一行文字。 */
export function receiptText(receipt: ReceiptContent | null | undefined): string {
  if (!receipt) return '';
  if (typeof receipt === 'string') return receipt;
  return [receipt.title, ...receipt.chips.map(chip => `${chip.label} ${chip.text}`), ...receipt.details].join(' · ');
}
