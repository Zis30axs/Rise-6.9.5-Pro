import { campusOriginalBonds } from './campus-original-bonds';
import book from '../worldbook/campus-originals.json' with { type: 'json' };

interface WeeklySlot {
  weekdays: number[];
  start: number;
  end: number;
  locationId: string;
  anchorId?: string;
  activity: string;
}
interface CampusEntry {
  name: string;
  keys: string[];
  content: string;
  extensions: {
    personId?: string;
    gender?: string;
    organizationId?: string;
    affiliations?: string[];
    level?: string;
    specialty?: string;
    campusRole?: string;
    majorId?: string | null;
    publicProfile?: string;
    home?: string;
    routine?: WeeklySlot[];
    lunchRoom?: string;
    lunchStart?: number;
    session?: WeeklySlot;
    workshop?: { label: string; subject: string; minutes: number };
    phoneGroup?: boolean;
  };
}
const entries: readonly CampusEntry[] = book.entries;
export const campusIndividuals = new Map(entries.flatMap(e => e.extensions.personId ? [[e.extensions.personId, e] as const] : []));
export const campusOrganizations = new Map(entries.flatMap(e => e.extensions.organizationId ? [[e.extensions.organizationId, e] as const] : []));
export const campusPhoneGroups = Object.fromEntries([...campusOrganizations].filter(([,e]) => e.extensions.phoneGroup).map(([id,e]) => [
  id, { id, name: e.name, memberIds: [...campusIndividuals].filter(([,p]) => p.extensions.affiliations?.includes(id)).map(([key]) => key) },
]));
export const campusWorkshops = [...campusOrganizations].flatMap(([id, e]) => {
  const { workshop, session } = e.extensions;
  return workshop && session ? [{ ...workshop, id: id + '-workshop', roomId: session.locationId, session }] : [];
});

const clockLabel = (minute: number) => Math.floor(minute / 60) + ':' + String(minute % 60).padStart(2, '0');
export function campusRoomNotice(id: string): string {
  return [...campusOrganizations.values()].flatMap(e => {
    const s = e.extensions.session;
    if (!s || s.locationId !== id) return [];
    const days = s.weekdays.map(d => '周' + '一二三四五六日'[d - 1]).join('、');
    return [e.name + '（' + days + ' ' + clockLabel(s.start) + '–' + clockLabel(s.end) + '）'];
  }).join('、');
}

const during = (s: WeeklySlot, weekday: number, minute: number) =>
  s.weekdays.includes(weekday) && minute >= s.start && minute < s.end;

export function individualRoutine(person: CampusEntry, weekday: number, minute: number) {
  const p = person.extensions;
  const sessions = (p.affiliations ?? []).flatMap(id => campusOrganizations.get(id)?.extensions.session ?? []);
  const personal = p.routine ?? [];
  const slot = [...sessions, ...personal].find(s => during(s, weekday, minute));
  if (slot) return { locationId: slot.locationId, anchorId: slot.anchorId ?? null, activity: slot.activity };
  const onCampus = p.level === '本科' || p.level === '研究生' || [...personal, ...sessions].some(s => s.weekdays.includes(weekday));
  if (onCampus && p.lunchRoom && p.lunchStart !== undefined && minute >= p.lunchStart && minute < p.lunchStart + 35)
    return { locationId: p.lunchRoom, anchorId: null, activity: '端着当天的套餐在常去的桌边歇脚' };
  return null;
}

/** Select from the actual scene and player input, independently of the global resident directory. */
export function campusStoryFocus(input: string, nearbyIds: readonly string[], roomId: string, weekday: number, minute: number) {
  const named = (e: CampusEntry) => e.keys.some(key => input.toLowerCase().includes(key.toLowerCase()));
  const ids = new Set([...campusIndividuals].filter(([,p]) => named(p)).map(([id]) => id));
  for (const id of nearbyIds) if (campusIndividuals.has(id)) ids.add(id);
  const people = [...ids].slice(0, 6).map(id => ({ id, profile: campusIndividuals.get(id)!.content }));
  const groups = [...campusOrganizations.values()].filter(e => {
    const session = e.extensions.session;
    return named(e) || (session?.locationId === roomId && during(session, weekday, minute));
  }).map(e => ({ name: e.name, detail: e.content }));
  const selected = new Set(people.map(p => p.id));
  const bonds = campusOriginalBonds.filter(([a, b]) => selected.has(a) && selected.has(b))
    .map(([from, to, attitude, affinity, reverseAttitude, reverseAffinity]) =>
      ({ from, to, attitude, affinity, reverseAttitude, reverseAffinity }));
  return { ids, people, groups, bonds };
}
