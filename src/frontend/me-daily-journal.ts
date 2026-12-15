import { GAME_DAY_LIMIT, gameCalendar, type GameCalendarDate } from '../runtime/game-calendar';
import type { WorldState } from './types';

type Entry = WorldState['journal'][number];
export interface DailyJournalRow {
  entry: Entry;
  day: number | null;
  time: string;
  minute: number;
  date: GameCalendarDate | null;
  route: Entry['bus'] | Entry['tram'];
  mode: string;
}
interface DailyJournalDay {
  key: string;
  date: GameCalendarDate | null;
  day: number | null;
  rows: DailyJournalRow[];
}

const fold = (text: string) => text.trim().toLocaleLowerCase().replace(/\s+/g, '');

export function dailyJournalRows(entries: readonly Entry[]): DailyJournalRow[] {
  return entries.map((entry, index) => {
    const stamp = /^第 (\d{1,6}) 天 ([01]\d|2[0-3]):([0-5]\d)$/.exec(entry.at);
    const day = stamp && Number(stamp[1]) >= 1 && Number(stamp[1]) <= GAME_DAY_LIMIT ? Number(stamp[1]) : null;
    return { entry, day, time: day === null ? entry.at : stamp![2] + ':' + stamp![3],
      minute: day === null ? -1 : Number(stamp![2]) * 60 + Number(stamp![3]),
      date: day === null ? null : gameCalendar(day),
      route: entry.tram ?? entry.bus, mode: entry.tram ? '轻轨' : entry.bus ? '乘车' : '', index };
  }).sort((a, b) => (b.day ?? 0) - (a.day ?? 0) || b.minute - a.minute || b.index - a.index);
}

export function filterDailyJournal(rows: readonly DailyJournalRow[], query: string) {
  const q = fold(query);
  if (!q) return rows;
  return rows.filter(row => {
    const d = row.date;
    return fold([row.entry.text, row.entry.at, row.time, d?.iso, d && `${d.year}年${d.month}月${d.date}日`,
      d?.weekdayLabel, row.mode, row.route?.from, row.route?.to].filter(Boolean).join(' ')).includes(q);
  });
}

export function groupDailyJournal(rows: readonly DailyJournalRow[]) {
  const days = new Map<number | null, DailyJournalDay>();
  for (const row of rows) {
    if (!days.has(row.day)) days.set(row.day, { key: row.date?.iso ?? 'undated', date: row.date, day: row.day, rows: [] });
    days.get(row.day)!.rows.push(row);
  }
  return [...days.values()];
}
