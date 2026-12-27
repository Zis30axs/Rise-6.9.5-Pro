/**
 * 学生证与 Live House 出演通行证。证件上的内容全部来自存档与世界书：
 * - 学生证：四位主角都在星见丘大学（秋季招生，2025年9月1日报到）；专业取自各自存档的 academics，
 *   未选专业时不印制空白学部栏。报到日前（含当天）证件未启用；报到日之后与课表一样视为在读。
 *   配角以世界书学籍为准；同批大一新生走报到日，已在读的高年级不重复报到。
 * - 通行证：Live House 乐队登记记录（state.livehouse）。在团才发放，退团后不再显示为有效。
 */
import type { WorldState } from './types';
import { registeredIdentityEducation, type ResidentIdentityCard } from './identity-card';
import { residentById, allResidentCast } from '../runtime/npc-cast';
import { campusIndividuals } from '../runtime/campus-originals';
import { schoolResidentIdentity } from '../runtime/high-school-routines';
import { highSchools } from '../runtime/high-schools';
import { academicMajors, getAcademicMajor } from '../runtime/academics';
import { isProtagonistId, protagonistForPerson, type ProtagonistId } from '../runtime/dual-protagonists';
import { gameMinute, personState } from '../runtime/protagonist-world';
import { FRESHMAN_REGISTRATION_DAY, formatGameDate, gameCalendar, gameDayFromISO } from '../runtime/game-calendar';
import { bandLeaderName, bandLeaderPersonId, musicPersonId, musicRolesLabel } from '../runtime/livehouse';

export const STUDENT_CARD_ISSUE_DATE = '2025.09.01';
export const STUDENT_CARD_VALID_UNTIL = '2029.08.31';
/** 世界书“星见丘大学”及校园条目里写到的校内场所。 */
export const STUDENT_CARD_ACCESS = ['校园南门', '教学楼', '图书馆', '运动场'] as const;

export type StudentCardStatus = 'enrolled' | 'awaiting' | 'registration-day' | 'none';

export interface StudentCredential {
  status: StudentCardStatus;
  schoolKind: 'university' | 'high-school' | null;
  schoolName: string;
  schoolEnglish: string;
  sealLabel: string;
  officeLabel: string;
  departmentLabel: string;
  holderName: string;
  nativeName: string;
  /** 大学例如“法学部”，高中例如“高等部 · 羽毛球部部员”；没有时为 null。 */
  faculty: string | null;
  /** 大学例如“法学”；没有存档专业时为 null。 */
  major: string | null;
  grade: string | null;
  cohort: string | null;
  /** 报到后或在籍发证时编号。 */
  studentNo: string | null;
  issueDate: string | null;
  validUntil: string | null;
  statusLabel: string;
  statusNote: string;
  formerSchool: string | null;
  access: readonly string[];
}

const HIGH_SCHOOL_CREDENTIAL_META = {
  tsukinomori: {
    english: "TSUKINOMORI GIRLS' ACADEMY",
    seal: '月之森学园',
    prefix: 'TSK',
    access: ['普通教室', '图书室', '音乐教室', '园艺庭院'] as const,
  },
  hanasakigawa: {
    english: "HANASAKIGAWA GIRLS' ACADEMY",
    seal: '花咲川学园',
    prefix: 'HNS',
    access: ['普通教室', '图书室', '音乐教室', '社团栋'] as const,
  },
  haneoka: {
    english: "HANEOKA GIRLS' HIGH SCHOOL",
    seal: '羽丘女学园',
    prefix: 'HNO',
    access: ['普通教室', '图书室', '天文部室', '体育馆'] as const,
  },
} as const;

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
  const isPersona = card.id === 'custom' || card.id === 'protagonist-custom';
  const protagonist = isPersona ? (state.protagonists?.customProfile ? 'custom' : null)
    : isProtagonistId(card.id) ? card.id : protagonistForPerson(card.personId);
  const academics = protagonist ? personalAcademics(state, protagonist, active) : null;
  const day = state.clock.day;
  // The roster may use a contact ID and a separate worldbook personId. Only resolve
  // full-name keys for direct directory lookups, never from an editable contact nickname.
  const resident = residentById(card.personId) ?? (card.personId === card.name
    ? allResidentCast.find(person => person.name === card.personId) : undefined);
  const id = resident?.id ?? card.personId;
  const profile = registeredIdentityEducation(id);
  const campus = campusIndividuals.get(id)?.extensions;
  const secondary = schoolResidentIdentity(id, day);
  const onCampus = campus ? campus.level === '本科' || campus.level === '研究生'
    : !!resident?.campusYear || !!profile && HOSHIMIGAOKA.test(profile.affiliation);
  const isStudent = isPersona ? !!protagonist : !!protagonist || onCampus;

  if (!isStudent && secondary?.student) {
    const school = highSchools.find(s => s.id === secondary.school)!;
    const hsMeta = HIGH_SCHOOL_CREDENTIAL_META[secondary.school];
    const entryGrade = profile && /(?:高等部|高中)([一二三])年级/.exec(profile.title + ' · ' + profile.affiliation)?.[1];
    const now = gameCalendar(day), base = gameCalendar(1);
    const aprilYear = (date: typeof now) => date.year - Number(date.month < 4);
    const gradeIdx = entryGrade ? '一二三'.indexOf(entryGrade) + aprilYear(now) - aprilYear(base) : -1;
    const currentGrade = gradeIdx >= 0 && gradeIdx < 3 ? '一二三'[gradeIdx]! : null;
    const intakeYear = currentGrade ? aprilYear(now) - gradeIdx : null;
    const hsFaculty = secondary.role === '高等部学生' ? '高等部' : `高等部 · ${secondary.role}`;
    const hsStudentNo = intakeYear
      ? `${hsMeta.prefix}-${String(intakeYear % 100).padStart(2, '0')}-${hashDigits(`hs:${id}:${card.name}`, 4)}`
      : `${hsMeta.prefix}-${hashDigits(`hs:${id}:${card.name}`, 6)}`;
    return {
      status: 'enrolled',
      schoolKind: 'high-school',
      schoolName: school.name,
      schoolEnglish: hsMeta.english,
      sealLabel: hsMeta.seal,
      officeLabel: `${school.name} 教务室`,
      departmentLabel: '所属',
      holderName: card.name,
      nativeName: card.nativeName,
      faculty: hsFaculty,
      major: null,
      grade: currentGrade ? `高${currentGrade}` : '高等部',
      cohort: intakeYear ? `${intakeYear}级` : null,
      studentNo: hsStudentNo,
      issueDate: intakeYear ? `${intakeYear}.04.01` : null,
      validUntil: `${intakeYear ? intakeYear + 3 : 2028}.03.31`,
      statusLabel: '在读',
      statusNote: '本证为本校高等部在籍学生证，出入校门、图书室与社团活动室时随身携带。',
      formerSchool: null,
      access: hsMeta.access,
    };
  }

  const numerals = '一二三四';
  const authoredYear = profile && /大([一二三四])/.exec(profile.title)?.[1];
  const year = protagonist ? 1 : resident?.campusYear || (authoredYear ? numerals.indexOf(authoredYear) + 1 : null);
  const yearLabel = year && numerals[year - 1];
  const degree = campus?.level !== '研究生' ? '大' : campus.campusRole?.includes('博士') ? '博'
    : campus.campusRole?.includes('硕士') ? '硕' : '研';
  const grade = isStudent && yearLabel ? degree + yearLabel : null;
  const freshman = isStudent && degree === '大' && year === 1;
  const ledger = state.npcProfessions?.people[id];
  const majorId = !isStudent ? null : protagonist ? academics?.majorId
    : ledger ? ledger.majorId : resident?.majorId;
  const major = majorId ? getAcademicMajor(majorId)?.name ?? null : null;
  const faculty = majorId ? facultyNameForMajor(majorId) : null;
  const status: StudentCardStatus = !isStudent ? 'none' : !freshman ? 'enrolled'
    : day < FRESHMAN_REGISTRATION_DAY ? 'awaiting'
    : day === FRESHMAN_REGISTRATION_DAY ? 'registration-day' : 'enrolled';
  const majorIndex = academicMajors.findIndex(item => item.id === majorId);
  const code = majorIndex >= 0 ? String(majorIndex + 1).padStart(2, '0') : '00';
  const existingDirectoryNumber = (profile?.hasMusicDirectoryNumber || campus?.level === '本科' || campus?.level === '研究生')
    && /^UNR-5191-\d{4}-\d{4}-\d{2}$/.test(card.studentNo) ? card.studentNo : null;
  const upperIntakePrefix = year && degree === '大' ? String(Math.max(21, 26 - year)).padStart(2, '0') : '24';
  const studentNo = status !== 'enrolled' ? null : freshman
    ? `25${code}-${hashDigits(`hmg:${id}:${card.name}`, 4)}`
    : existingDirectoryNumber ?? `${upperIntakePrefix}${code}-${hashDigits(`hmg:${id}:${card.name}`, 4)}`;
  const graduatedRana = id === 'bang-rana' && day >= gameDayFromISO('2026-04-01');
  const schoolNote = graduatedRana ? '花咲川女子学园高等部已毕业，暂无在读学籍记录。' : '暂无在读学校的学籍记录。';
  const registration = formatGameDate(FRESHMAN_REGISTRATION_DAY);
  const statusLabel = status === 'enrolled' ? '在读' : status === 'awaiting' ? '待报到' : status === 'registration-day' ? '报到日' : '无学籍';
  const statusNote = status === 'enrolled'
    ? '本证为在籍证明，进出校园与借阅时出示。'
    : status === 'awaiting'
      ? `${registration}报到后启用，学号随报到登记发放。`
      : status === 'registration-day'
        ? '今天报到，完成报到登记后启用。'
        : schoolNote;

  return {
    status,
    schoolKind: isStudent ? 'university' : null,
    schoolName: '星见丘大学',
    schoolEnglish: 'HOSHIMIGAOKA UNIVERSITY',
    sealLabel: '星见丘大学',
    officeLabel: '星见丘大学 学生课',
    departmentLabel: '学部',
    holderName: card.name,
    nativeName: card.nativeName,
    faculty,
    major,
    grade,
    cohort: freshman ? '2025级' : null,
    studentNo,
    issueDate: freshman ? STUDENT_CARD_ISSUE_DATE : null,
    validUntil: freshman ? STUDENT_CARD_VALID_UNTIL : null,
    statusLabel,
    statusNote,
    formerSchool: formerSchoolOf(card.schoolOrAffiliation),
    access: status === 'enrolled' ? STUDENT_CARD_ACCESS : []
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
