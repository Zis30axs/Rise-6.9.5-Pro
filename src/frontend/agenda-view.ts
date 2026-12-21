import { phoneEventCalendar } from '../runtime/phone-events';
import type { CalendarEvent } from '../runtime/protagonist-world';
import { getAcademicTimetable } from '../runtime/academics';
import { getCampusInterior } from '../runtime/campus-interiors';
import { gameCalendar, GAME_DAY_LIMIT, gameMinute } from '../runtime/game-calendar';
import { locations } from '../runtime/model';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import { universityTeachingDay, universityTerm } from '../runtime/university-term';
import { invitationCards } from './invitation-book';
import type { WorldState } from './types';

export type AgendaKind = 'plan' | 'lesson' | 'meeting' | 'calendar' | 'stock' | 'performance';
export interface AgendaEntry {
  readonly key: string;
  readonly id: string;
  readonly kind: AgendaKind;
  readonly start: number;
  readonly end?: number;
  readonly title: string;
  readonly locationId: string;
  readonly place: string;
  readonly detail?: string;
  readonly status?: string;
  readonly done?: boolean;
  readonly tentative?: boolean;
  readonly canTravel?: boolean;
  readonly stockCode?: string;
}

export const AGENDA_DAY_MINUTES = 1440;
export const agendaDay = (instant: number) => Math.floor(instant / AGENDA_DAY_MINUTES) + 1;
export const agendaTime = (instant: number) => String(Math.floor(instant / 60) % 24).padStart(2, '0') + ':' + String(instant % 60).padStart(2, '0');
const timeMinute = (time: string) => +time.slice(0, 2) * 60 + +time.slice(3);
const dayStart = (day: number) => (day - 1) * AGENDA_DAY_MINUTES;
const validDay = (day: number) => day >= 1 && day <= GAME_DAY_LIMIT;
const placeName = (id: string) => getCampusInterior(id)?.label ?? locations.find(p => p.id === id)?.name ?? '约定地点';
const chronological = (a: AgendaEntry, b: AgendaEntry) => a.start - b.start || Number(!!a.tentative) - Number(!!b.tentative) || a.key.localeCompare(b.key);

export function agendaDateLabel(day: number, today: number) {
  if (day === today) return '今天';
  if (day === today + 1) return '明天';
  if (day === today - 1) return '昨天';
  const date = gameCalendar(day);
  return (date.year !== gameCalendar(today).year ? date.year + '年' : '') + date.month + '月' + date.date + '日';
}

export function agendaWeek(day: number) {
  const start = day - gameCalendar(day).weekday + 1;
  return Array.from({ length: 7 }, (_, i) => start + i).map(day => validDay(day) ? gameCalendar(day) : null);
}

/** One active viewpoint, one civil clock. No projection of another actor's private plans. */
export function agendaView(state: WorldState) {
  const owner = activeProtagonist(state), today = state.clock.day, now = gameMinute(state);
  const calendar:CalendarEvent[] = [...(state.protagonists?.devices[owner]?.calendar??[]),...phoneEventCalendar(state.protagonists?.phoneEvents,owner,now).map(e=>({...e,reminded:now>=e.start}))];
  const lessons = getAcademicTimetable(state.academics);
  const items: AgendaEntry[] = [
    // Untagged plans belong only to the current schedule page, not arbitrary dates.
    ...state.schedule.map((p): AgendaEntry => ({
      key: 'plan:' + p.id, id: p.id, kind: 'plan', start: dayStart(today) + timeMinute(p.time),
      title: p.title, locationId: p.locationId, place: placeName(p.locationId), done: p.done,
    })),
    ...invitationCards(state).map((p): AgendaEntry => ({
      key: 'meeting:' + p.id, id: p.id, kind: 'meeting', start: dayStart(p.day) + timeMinute(p.time),
      title: '和' + (p.incoming && p.protagonistId ? protagonistName(state, p.protagonistId) : p.name) + '见面', locationId: p.locationId, place: placeName(p.locationId),
      status: p.statusLabel, tentative: p.status !== 'accepted' || p.shelf === 'pending',
      canTravel: p.status === 'accepted' && p.shelf === 'upcoming',
    })),
    ...calendar.filter(p => validDay(agendaDay(p.start))).map((p): AgendaEntry => ({
      key: 'calendar:' + p.id, id: p.id, kind: p.stockCode ? 'stock' : p.id.startsWith('live:') ? 'performance' : 'calendar',
      start: p.start, end: p.start + p.duration, title: p.title, locationId: p.locationId,
      place: p.stockCode ? '东都证券' : placeName(p.locationId), detail: p.duration + ' 分钟',
      done: p.reviewed, stockCode: p.stockCode,
    })),
  ].sort(chronological);
  const byDay = new Map<number, AgendaEntry[]>();
  for (const row of items) {
    const start = agendaDay(row.start), end = agendaDay((row.end ?? row.start + 1) - 1);
    for (let day = start; day <= end && validDay(day); day++) {
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day)!.push(row);
    }
  }
  const plannedLessons = new Map<number, AgendaEntry[]>();
  function lessonsOn(day: number) {
    let result = plannedLessons.get(day);
    if (result) return result;
    result = lessons.length && validDay(day) && universityTeachingDay(day) ? lessons
      .filter(lesson => lesson.weekday === gameCalendar(day).weekday)
      .map((lesson): AgendaEntry => ({
        key: 'lesson:' + day + ':' + lesson.id, id: lesson.id, kind: 'lesson',
        start: dayStart(day) + lesson.startMinute, end: dayStart(day) + lesson.endMinute,
        title: lesson.subjectName, locationId: lesson.locationId, place: lesson.locationName,
        detail: lesson.teacher + ' · ' + (universityTerm(day).exams ? '期末考核' : lesson.format),
      })) : [];
    plannedLessons.set(day, result);
    return result;
  }
  function entries(day: number) {
    return [...(byDay.get(day) ?? []), ...lessonsOn(day)].sort(chronological);
  }
  function next(): AgendaEntry | undefined {
    const eligible = (p: AgendaEntry) => !p.done && !p.tentative && (p.end === undefined ? p.start >= now : p.end > now);
    const firstSaved = items.find(eligible);
    let firstLesson: AgendaEntry | undefined;
    // The existing spring/fall terms leave less than a season between lessons.
    // Avoid guessing a default event or scanning the full civil clock.
    for (let day = today; lessons.length && day <= Math.min(GAME_DAY_LIMIT, today + 130, firstSaved ? agendaDay(firstSaved.start) : Infinity); day++) {
      firstLesson = lessonsOn(day).find(eligible);
      if (firstLesson) break;
    }
    if (!firstLesson) return firstSaved;
    return !firstSaved || chronological(firstLesson, firstSaved) < 0 ? firstLesson : firstSaved;
  }
  return { owner, today, now, entries, next, count: (day: number) => entries(day).filter(row => !row.done && !row.tentative).length };
}
