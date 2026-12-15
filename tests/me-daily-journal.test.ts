import { describe, expect, it } from 'vitest';
import type { WorldState } from '../src/frontend/types';
import { dailyJournalRows, filterDailyJournal, groupDailyJournal } from '../src/frontend/me-daily-journal';

const journal: WorldState['journal'] = [
  { id: 'start', text: '下午到杂司谷。', at: '第 1 天 17:20' },
  { id: 'old', text: '以前留下的手记。', at: '旧时间' },
  { id: 'ticket', text: '乘车抵达。', at: '第 3 天 08:05', bus: { from: '星见丘南门', to: '杂司谷接驳站', departureHour: 7, weather: null } },
  { id: 'noon', text: '吃过午饭，准备练习。', at: '第 3 天 12:20' },
  { id: 'noon2', text: '把忘带的雨伞放回门边。', at: '第 3 天 12:20' },
  { id: 'walk', text: '骑车去神田川。', at: '第 2 天 19:19' },
];

describe('出行与日常手记', () => {
  it('按游戏日期、时分与同分钟录入顺序排列，保留未标日期的旧记录', () => {
    const original = JSON.stringify(journal);
    const rows = dailyJournalRows(journal);
    expect(rows.map(row => row.entry.id)).toEqual(['noon2', 'noon', 'ticket', 'walk', 'start', 'old']);
    expect(groupDailyJournal(rows).map(day => [day.key, day.rows.length])).toEqual([
      ['2025-08-30', 3], ['2025-08-29', 1], ['2025-08-28', 1], ['undated', 1],
    ]);
    expect(rows.at(-1)).toMatchObject({ day: null, time: '旧时间' });
    expect(JSON.stringify(journal)).toBe(original);
  });

  it('搜索来源于正文、实际日期和实际行程，未记录出发地时不生成地点', () => {
    const rows = dailyJournalRows(journal);
    const find = (q: string) => filterDailyJournal(rows, q).map(row => row.entry.id);
    expect(find('杂司谷接驳站')).toEqual(['ticket']);
    expect(find('2025-08-29')).toEqual(['walk']);
    expect(find('2025年8月30日')).toEqual(['noon2', 'noon', 'ticket']);
    expect(find('雨 伞')).toEqual(['noon2']);
    expect(find('不存在的站点')).toEqual([]);
    expect(rows.find(row => row.entry.id === 'walk')?.route).toBeUndefined();
    expect(rows.find(row => row.entry.id === 'ticket')?.route).toBe(journal[2].bus);
  });
});
