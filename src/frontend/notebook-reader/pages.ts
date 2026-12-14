import type { BookSpread, PlacedScrapItem, SpreadSideContent } from '../../runtime/notebook-scrapbook';
import type { SavedScrapbook } from '../../runtime/notebook';

export type ReadingSide = 'left' | 'right';
export interface ReadingAddress { scope: string; personId: string; spreadId: string; index: number; side: ReadingSide }
export interface BookDate { year: number; month: number; day: number; iso: string; weekday: number }
export interface ReadingPage {
  key: string; index: number; side: ReadingSide; spreadId: string; paperStyle: string;
  content: SpreadSideContent; date: BookDate | null; title: string; body: string;
  annotation: string; starred: boolean; items: PlacedScrapItem[];
}
const blankTitles = new Set(['新建左页手记', '右侧拼贴留白']);
const blankBody = new Set([
  '点击这里直接写下今天发生的趣事，或者从右侧贴纸盒拖选图案妆点版面。',
  '贴一张车票存根、咖啡馆小票或和纸胶带，把零碎日常留在本子里。',
]);
const pad = (n: number) => String(n).padStart(2, '0');
export function parseBookDate(raw: string): BookDate | null {
  const m = raw.trim().match(/^(\d{4})(?:年(\d{1,2})月(\d{1,2})日|[./-](\d{1,2})[./-](\d{1,2}))(?=$|\s|[·T])/u);
  if (!m) return null;
  const year = Number(m[1]), month = Number(m[2] ?? m[4]), day = Number(m[3] ?? m[5]);
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCDate() !== day || dt.getUTCMonth() !== month - 1) return null;
  return { year, month, day, iso: `${year}-${pad(month)}-${pad(day)}`, weekday: dt.getUTCDay() };
}
export function readingPages(spreads: readonly BookSpread[]): ReadingPage[] {
  return spreads.flatMap((spread, index) => (['left', 'right'] as const).map(side => {
    const content = spread[side];
    const items = spread.items.filter(item => item.side === side);
    return {
      key: `${index}/${spread.id}/${side}`, index, side, spreadId: spread.id, paperStyle: spread.paperStyle, content,
      date: parseBookDate(content.date),
      title: blankTitles.has(content.title) ? '' : content.title,
      body: blankBody.has(content.body) ? '' : content.body,
      annotation: content.readerAnnotation ?? '', starred: content.readerStarred === true, items,
    };
  }));
}
export function resolveReadingSide(book: SavedScrapbook | null, a: ReadingAddress): SpreadSideContent | null {
  if (!book || book.scope !== a.scope || book.personId !== a.personId || (a.side !== 'left' && a.side !== 'right')) return null;
  const spread = book.spreads[a.index];
  return spread?.id === a.spreadId ? spread[a.side] : null;
}
export function matchingReadingPages(pages: readonly ReadingPage[], query: string, starred: boolean) {
  const q = query.trim().toLocaleLowerCase();
  return pages.filter(p => (!starred || p.starred) && (!q || [
    p.title, p.body, p.annotation, p.content.date, p.content.weather,
    ...p.items.flatMap(item => [item.caption, item.dataPayload?.customTitle].filter(v => typeof v === 'string')),
  ].join(' ').toLocaleLowerCase().includes(q)));
}
export function stampAppearance(page: ReadingPage) {
  const w = page.content.weather;
  if (/雨|雪/.test(w)) return { type:'street' as const, tone:'rain' as const };
  if (page.paperStyle === 'music') return { type:'room' as const, tone:'dusk' as const };
  if (page.items.some(item => /train|ticket|transit|station/.test(item.presetId))) return { type:'train' as const, tone:'sunset' as const };
  if (page.items.some(item => /receipt|shop/.test(item.type + ' ' + item.presetId))) return { type:'machine' as const, tone:'warm' as const };
  return { type:'room' as const, tone:/阴|云/.test(w) ? 'day' as const : 'warm' as const };
}
