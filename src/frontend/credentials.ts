/**
 * 学生证与 Live House 出演通行证。证件上的内容全部来自存档与世界书：
 * - 学生证：四位主角都在星见丘大学（秋季招生，2025年9月1日报到）；专业取自各自存档的 academics，
 *   未选专业就显示“专业待定”。报到日前（含当天）证件未启用；报到日之后与课表一样视为在读。
 *   配角只在身份证资料写明就读星见丘大学时才有学生证，专业没有存档就不填。
 * - 通行证：Live House 乐队登记记录（state.livehouse）。在团才发放，退团后不再显示为有效。
 */
import type { WorldState } from './types';
import type { ResidentIdentityCard } from './identity-card';
import { academicMajors, getAcademicMajor } from '../runtime/academics';
import { isProtagonistId, type ProtagonistId } from '../runtime/dual-protagonists';
import { gameMinute, personState } from '../runtime/protagonist-world';
import { FRESHMAN_REGISTRATION_DAY, formatGameDate } from '../runtime/game-calendar';
import { bandLeaderName, bandLeaderPersonId, musicPersonId, musicRolesLabel } from '../runtime/livehouse';

export const STUDENT_CARD_ISSUE_DATE = '2025.09.01';
export const STUDENT_CARD_VALID_UNTIL = '2029.08.31';
/** 世界书“星见丘大学”及校园条目里写到的校内场所。 */
export const STUDENT_CARD_ACCESS = ['校园南门', '教学楼', '图书馆', '运动场'] as const;

export type StudentCardStatus = 'enrolled' | 'awaiting' | 'registration-day' | 'none';

export interface StudentCredential {
  status: StudentCardStatus;
  holderName: string;
  nativeName: string;
  /** 例如“法学部”；没有存档专业时为 null。 */
  faculty: string | null;
  /** 例如“法学”；没有存档专业时为 null。 */
  major: string | null;
  grade: string;
  cohort: string;
  /** 报到后才编号。 */
  studentNo: string | null;
  issueDate: string;
  validUntil: string;
  statusLabel: string;
  statusNote: string;
  formerSchool: string | null;
  access: readonly string[];
}

function hashDigits(seed: string, length: number): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const span = 10 ** length;
  return String(Math.abs(hash) % span).padStart(length, '0');
}

export function facultyNameForMajor(majorId: string): string | null {
  const major = getAcademicMajor(majorId);
  if (!major) return null;
  return major.id === 'law' ? '法学部' : `${major.name}学部`;
}

const HOSHIMIGAOKA = /星见丘大学(?!城)/;

function personalAcademics(state: WorldState, owner: ProtagonistId, active: ProtagonistId) {
  if (state.protagonists) {
    try {
      return personState(state, owner).academics ?? null;
    } catch {
      return null;
    }
  }
  return owner === active ? state.academics ?? null : null;
}

function formerSchoolOf(text: string): string | null {
  const match = /([^·，,]+?毕业)/.exec(text);
  return match ? match[1]!.trim() : null;
}

export function studentCredential(
  card: ResidentIdentityCard,
  state: WorldState,
  active: ProtagonistId
): StudentCredential {
  const protagonist = card.id === 'protagonist-custom' && state.protagonists?.customProfile ? 'custom'
    : isProtagonistId(card.id) ? card.id : null;
  const academics = protagonist ? personalAcademics(state, protagonist, active) : null;
  const isStudent = (protagonist !== null && (protagonist !== 'custom' || !!academics)) || HOSHIMIGAOKA.test(card.schoolOrAffiliation);
  let faculty: string | null = null;
  let major: string | null = null;
  let majorIndex = -1;
  if (protagonist) {
    if (academics) {
      const found = getAcademicMajor(academics.majorId);
      faculty = facultyNameForMajor(academics.majorId);
      major = found?.name ?? null;
      majorIndex = academicMajors.findIndex(item => item.id === academics.majorId);
    }
  } else {
    const named = /(\S{1,4}学部)/.exec(card.schoolOrAffiliation.replace(/^.*星见丘大学\s*/, ''));
    if (named) {
      faculty = named[1]!;
      const index = academicMajors.findIndex(item => facultyNameForMajor(item.id) === faculty);
      if (index >= 0) {
        majorIndex = index;
        major = academicMajors[index]!.name;
      }
    }
  }

  const day = state.clock.day;
  const status: StudentCardStatus = !isStudent
    ? 'none'
    : day < FRESHMAN_REGISTRATION_DAY
      ? 'awaiting'
      : day === FRESHMAN_REGISTRATION_DAY
        ? 'registration-day'
        : 'enrolled';
  const code = majorIndex >= 0 ? String(majorIndex + 1).padStart(2, '0') : '00';
  const studentNo = status === 'enrolled' ? `25${code}-${hashDigits(`hmg:${card.personId}:${card.name}`, 4)}` : null;
  const registration = formatGameDate(FRESHMAN_REGISTRATION_DAY);
  const statusLabel = status === 'enrolled' ? '在读' : status === 'awaiting' ? '待报到' : status === 'registration-day' ? '报到日' : '无学籍';
  const statusNote = status === 'enrolled'
    ? '本证为在籍证明，进出校园与借阅时出示。'
    : status === 'awaiting'
      ? `${registration}报到后启用，学号随报到登记发放。`
      : status === 'registration-day'
        ? '今天报到，完成报到登记后启用。'
        : '没有星见丘大学的学籍记录。';

  return {
    status,
    holderName: card.name,
    nativeName: card.nativeName,
    faculty,
    major,
    grade: '一年级',
    cohort: '2025级',
    studentNo,
    issueDate: STUDENT_CARD_ISSUE_DATE,
    validUntil: STUDENT_CARD_VALID_UNTIL,
    statusLabel,
    statusNote,
    formerSchool: formerSchoolOf(card.schoolOrAffiliation),
    access: STUDENT_CARD_ACCESS
  };
}

export interface LivehousePass {
  bandId: string;
  bandName: string;
  role: string;
  joinedOn: string;
  leaderName: string;
  isLeader: boolean;
  memberNames: string[];
  passNo: string;
  nextShow: { title: string; when: string } | null;
}

export interface LivehousePassView {
  passes: LivehousePass[];
  former: { bandName: string; role: string; leftOn: string }[];
}

function minuteLabel(minute: number): string {
  const day = Math.floor(minute / 1440) + 1;
  const hour = Math.floor((minute % 1440) / 60);
  const min = minute % 60;
  return `${formatGameDate(day)} ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

function dateLabel(minute: number): string {
  return formatGameDate(Math.floor(Math.max(0, minute) / 1440) + 1);
}

export function musicIdsForCard(card: ResidentIdentityCard): string[] {
  if (isProtagonistId(card.id)) return [musicPersonId(card.id)];
  return [...new Set([card.id, card.personId])];
}

export function livehousePasses(card: ResidentIdentityCard, state: WorldState): LivehousePassView {
  const registry = state.livehouse;
  if (!registry) return { passes: [], former: [] };
  const ids = musicIdsForCard(card);
  const now = gameMinute(state);
  const passes = registry.bands.flatMap(band => {
    const member = band.members.find(m => ids.includes(m.personId));
    if (!member) return [];
    const upcoming = registry.bookings
      .filter(b => b.bandId === band.id && b.start + b.duration > now && b.memberIds.includes(member.personId))
      .sort((a, b) => a.start - b.start)[0];
    return [{
      bandId: band.id,
      bandName: band.name,
      role: musicRolesLabel(member.roles),
      joinedOn: dateLabel(member.joinedAt),
      leaderName: bandLeaderName(band),
      isLeader: bandLeaderPersonId(band) === member.personId,
      memberNames: band.members.map(m => m.name),
      passNo: `LH-${hashDigits(`${band.id}:${member.personId}`, 6)}`,
      nextShow: upcoming ? { title: upcoming.title, when: minuteLabel(upcoming.start) } : null
    }];
  });
  const former = registry.bands.flatMap(band =>
    (band.formerMembers ?? [])
      .filter(m => ids.includes(m.personId) && !band.members.some(cur => cur.personId === m.personId))
      .map(m => ({ bandName: band.name, role: musicRolesLabel(m.roles), leftOn: dateLabel(m.leftAt) }))
  );
  return { passes, former };
}

/** 简单的条码线条（宽窄交替），只用于画面，不编码真实数据。 */
export function barcodeBars(text: string, count = 46): number[] {
  const bars: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const digit = Number(hashDigits(`${text}:${i}`, 1));
    bars.push(digit < 4 ? 1 : digit < 8 ? 2 : 3);
  }
  return bars;
}

/**
 * 个人番号卡有效期：交付日后第 10 次生日，交付时未满 18 岁为第 5 次生日；电子证明书一律第 5 次生日。
 */
export function myNumberExpiry(birthDate: string, issueDate: string, birthdays: 5 | 10): string | null {
  const birth = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(birthDate);
  const issue = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(issueDate);
  if (!birth || !issue) return null;
  const bm = Number(birth[2]);
  const bd = Number(birth[3]);
  const iy = Number(issue[1]);
  const afterIssueThisYear = bm * 100 + bd > Number(issue[2]) * 100 + Number(issue[3]);
  const year = iy + birthdays - (afterIssueThisYear ? 1 : 0);
  return `${year}.${birth[2]}.${birth[3]}`;
}

export function ageOn(birthDate: string, onDate: string): number | null {
  const b = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(birthDate);
  const d = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(onDate);
  if (!b || !d) return null;
  const before = Number(d[2]) * 100 + Number(d[3]) < Number(b[2]) * 100 + Number(b[3]);
  return Number(d[1]) - Number(b[1]) - (before ? 1 : 0);
}

/** 交付机关：住所所在的区。没有写明区的住址返回 null。 */
export function wardOfAddress(address: string): string | null {
  const match = /东京都\s*([^\s·，,]{1,4}?[区市])/.exec(address);
  return match ? match[1]! : null;
}
