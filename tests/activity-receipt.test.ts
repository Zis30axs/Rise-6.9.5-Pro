import { describe, expect, it } from 'vitest';
import { buildActivityReceipt, MAX_RECEIPT_CHIPS, moneyChip, playerStatDeltas, receiptText } from '../src/frontend/activity-receipt';

describe('活动完成提示格式', () => {
  it('慢跑示例：标题只写活动和时长，主行按绝对值排序，小数值和热量进详情', () => {
    const receipt = buildActivityReceipt({
      title: '慢跑完成',
      minutes: 20,
      stats: { energy: -13, morale: 8, health: 2, stress: -8, satiety: -1, foodEnergy: -40 },
      details: ['结束于第 1 天 19:20'],
    });
    expect(receipt.title).toBe('慢跑完成 · 20 分钟');
    expect(receipt.chips).toEqual([
      { label: '精力', text: '−13', tone: 'bad' },
      { label: '精神', text: '+8', tone: 'good' },
      { label: '压力', text: '−8', tone: 'good' },
      { label: '健康', text: '+2', tone: 'good' },
    ]);
    expect(receipt.details).toEqual(['饱腹 −1', '食物能量储备 −40 kcal', '结束于第 1 天 19:20']);
    expect(receiptText(receipt)).not.toMatch(/已保存|后续事件/);
  });

  it('绝对值相同时保持精力、精神、健康、压力、饱腹的固定顺序', () => {
    const receipt = buildActivityReceipt({ title: '整理书桌完成', stats: { stress: -4, morale: 4, energy: -4 } });
    expect(receipt.chips.map(chip => chip.label)).toEqual(['精力', '精神', '压力']);
  });

  it(`主行最多 ${MAX_RECEIPT_CHIPS} 个标签，超出的变化按原顺序进详情`, () => {
    const receipt = buildActivityReceipt({
      title: '打工完成',
      minutes: 240,
      highlights: [moneyChip('工资', 1200)],
      stats: { energy: -30, morale: -6, health: -3, stress: 12, satiety: -16 },
    });
    expect(receipt.chips.map(chip => `${chip.label} ${chip.text}`)).toEqual(['工资 +¥1200', '精力 −30', '饱腹 −16', '压力 +12']);
    expect(receipt.chips.find(chip => chip.label === '压力')?.tone).toBe('bad');
    expect(receipt.details).toEqual(['精神 −6', '健康 −3']);
  });

  it('关键结果超过上限时也只截断到上限，多余的进详情', () => {
    const highlights = Array.from({ length: 6 }, (_, index) => ({ label: `项${index}`, text: '+1', tone: 'good' as const }));
    const receipt = buildActivityReceipt({ title: '测试完成', highlights, stats: { energy: -10 } });
    expect(receipt.chips).toHaveLength(MAX_RECEIPT_CHIPS);
    expect(receipt.details).toEqual(['项4 +1', '项5 +1', '精力 −10']);
  });

  it('不足 2 点的变化不上主行，没有变化的项不出现，小数去掉浮点尾巴', () => {
    const receipt = buildActivityReceipt({ title: '短休完成', minutes: 0, stats: { energy: 6.000000001, morale: 1.5, stress: 0, health: -0.1 + 0.3 } });
    expect(receipt.title).toBe('短休完成');
    expect(receipt.chips).toEqual([{ label: '精力', text: '+6', tone: 'good' }]);
    expect(receipt.details).toEqual(['精神 +1.5', '健康 +0.2']);
  });

  it('没有任何变化时只有标题', () => {
    expect(buildActivityReceipt({ title: '看看衣柜完成' })).toEqual({ title: '看看衣柜完成', chips: [], details: [] });
  });

  it('金钱标签按收支着色', () => {
    expect(moneyChip('车费', -2.1)).toEqual({ label: '车费', text: '−¥2.1', tone: 'bad' });
    expect(moneyChip('交易收入', 80)).toEqual({ label: '交易收入', text: '+¥80', tone: 'good' });
  });

  it('状态差值只取六项并去掉浮点误差', () => {
    const before = { energy: 50, morale: 40, health: 70, stress: 30, satiety: 60, foodEnergy: 1000, balance: 10 };
    const after = { ...before, energy: 37, morale: 40.1 + 0.2, foodEnergy: 960, balance: 5 };
    expect(playerStatDeltas(before, after)).toEqual({ energy: -13, morale: 0.3, health: 0, stress: 0, satiety: 0, foodEnergy: -40 });
  });

  it('纯文字提示原样输出', () => {
    expect(receiptText('粉樱热可可已放入背包。')).toBe('粉樱热可可已放入背包。');
    expect(receiptText(null)).toBe('');
  });
});
