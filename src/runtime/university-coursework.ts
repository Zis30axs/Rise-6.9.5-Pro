import { has } from './talent-state';
import { eligibleToday } from './talent-effects';
import { schoolActivityById } from './high-schools';
import type { AcademicState, CourseRecord, WorldState } from '../frontend/types';
import { getAcademicMajor, getAcademicSubjectById, getAcademicTimetable } from './academics';
import { gameCalendar } from './game-calendar';
import { campusActivityEffects, universityRoomIndex } from './university-campus';
import { universityTerm, universityTeachingDay } from './university-term';

const practiceSubjects: Record<string, [string,string]> = {
  'computer-science':['cs-algorithms','cs-programming'], mathematics:['math-calculus','math-probability'],
  biology:['bio-ecology','bio-ecology'], psychology:['psych-social','psych-general'],
  economics:['econ-micro','econ-statistics'], law:['law-evidence','law-advocacy'],
  'chinese-literature':['literature-modern','literature-classical'], design:['design-visual','design-interaction'],
  music:['music-theory','music-composition'],
};
export function facultyPracticeSubject(action: string): string | undefined {
  if (!action.endsWith('-practice')) return;
  const place = universityRoomIndex.get(action.slice(0, -'-practice'.length)), major = place?.building.major;
  if (!major || !place || (place.index !== 0 && place.index !== 2)) return;
  return practiceSubjects[major]?.[place.index === 2 ? 1 : 0];
}
export function campusPracticeSubject(action: string, majorId?: string): string | undefined {
  const school = schoolActivityById.get(action);
  const subject = school?.effect === 'study' ? (school.key === 'observatory' ? 'math-probability' : 'major') : campusActivityEffects[action]?.subject;
  if (subject === 'major') return majorId ? getAcademicMajor(majorId)?.subjects[0]?.id : undefined;
  return subject ?? facultyPracticeSubject(action);
}
export function isCampusStudyActivity(action: string): boolean {
  return schoolActivityById.get(action)?.effect === 'study' || !!campusActivityEffects[action]?.subject || !!facultyPracticeSubject(action);
}
export function independentStudySubject(state: WorldState, action: string) {
  if (schoolActivityById.has(action)) return schoolActivityById.get(action)?.id === state.locationId ? campusPracticeSubject(action,state.academics?.majorId) : undefined;
  if (!universityRoomIndex.has(state.locationId)) return;
  if (facultyPracticeSubject(action) && action !== state.locationId + '-practice') return;
  return campusPracticeSubject(action, state.academics?.majorId);
}
export const courseAction = (id: string) => ['uni-attend','uni-homework','uni-group'].includes(id);
const isClass = (r: CourseRecord) => r.kind === 'class' || r.kind === 'practical';
const key = (r: CourseRecord) => [r.subjectId,r.day,r.kind,r.assigned ?? ''].join('/');
export function readCoursework(raw: unknown, today: number): CourseRecord[] {
  if (!Array.isArray(raw)) throw new Error('修课记录格式无效。');
  const seen = new Set<string>();
  return raw.map(row => {
    if (!row || typeof row !== 'object' || !getAcademicSubjectById(row.subjectId) ||
        !Number.isSafeInteger(row.day) || row.day < 1 || row.day > today ||
        !['class','practical','homework','group','exam'].includes(row.kind)) throw new Error('修课记录无效。');
    const r: CourseRecord = { day: row.day, subjectId: row.subjectId, kind: row.kind };
    if (r.kind === 'group' && row.partner !== undefined) {
      const p = row.partner;
      if (!p || typeof p.id !== 'string' || !p.id.length || p.id.length > 160 ||
          typeof p.name !== 'string' || !p.name.trim() || p.name.length > 160) throw new Error('研讨搭档记录无效。');
      r.partner = { id:p.id, name:p.name };
    }
    if (r.kind === 'exam') {
      if (!Number.isInteger(row.score) || row.score < 0 || row.score > 100) throw new Error('考试成绩无效。');
      r.score = row.score;
    }
    if (r.kind === 'homework') {
      if (!Number.isInteger(row.assigned) || row.assigned < 1 || row.assigned > row.day ||
        !['class','practical'].some(kind => seen.has([r.subjectId,row.assigned,kind,''].join('/'))))
        throw new Error('作业缺少对应的课堂记录。');
      r.assigned = row.assigned;
    }
    if (seen.has(key(r))) throw new Error('同一项修课记录重复。');
    seen.add(key(r));
    return r;
  });
}
export function courseStanding(academics: AcademicState, day: number) {
  const term = universityTerm(day), all = academics.coursework ?? [];
  const rows = all.filter(r => r.day >= term.firstDay && r.day < term.firstDay + 112);
  const subjects = getAcademicMajor(academics.majorId)!.subjects.map(subject => {
    const course = rows.filter(r => r.subjectId === subject.id);
    const assigned = new Set(course.filter(r => r.kind === 'homework').map(r => r.assigned));
    const classes = course.filter(isClass);
    const scores = course.flatMap(r => r.kind === 'exam' ? [r.score!] : []);
    return { id: subject.id, name: subject.name, classes: classes.length, practicals: classes.filter(r => r.kind === 'practical').length,
      submitted: assigned.size, groups: course.filter(r => r.kind === 'group').length, pending: classes.filter(r => !assigned.has(r.day)).map(r => r.day),
      lastPartner: course.filter(r => r.kind === 'group' && r.partner).at(-1)?.partner?.name,
      score: scores.length ? Math.max(...scores) : null };
  });
  const credits = new Set(all.filter(r => r.kind === 'exam' && r.score! >= 60).map(r => r.subjectId)).size * 2;
  return { term, subjects, credits };
}
type CourseWork = { record: CourseRecord; minutes: number; label: string };
export function prepareCoursework(state: WorldState, action: string, peer?: { id: string; name: string }): CourseWork {
  const academic = state.academics;
  const place = universityRoomIndex.get(state.interior?.roomId ?? '');
  if (!academic || !place || place.building.major !== academic.majorId) throw new Error('请到本人学部办理修课。');
  const { day,hour,minute } = state.clock;
  const standing = courseStanding(academic,day);
  if (!standing.term.active) throw new Error('当前为休课期。');
  const now = hour * 60 + minute;
  if (action === 'uni-attend') {
    const lesson = getAcademicTimetable(academic).find(s => s.weekday === gameCalendar(day).weekday &&
      s.locationId === state.locationId && now >= s.startMinute && now <= s.startMinute + 15);
    if (!lesson || !universityTeachingDay(day)) throw new Error('请在课表所列教室，于开课后十五分钟内入场。');
    const subjectId = lesson.subjectId, progress = standing.subjects.find(s => s.id === subjectId)!;
    if (academic.coursework?.some(r => r.day === day && r.subjectId === subjectId && (isClass(r) || r.kind === 'exam')))
      throw new Error('这节课已经记入修课记录。');
    const minutes = lesson.endMinute - now;
    if (standing.term.exams) {
      if ((progress.score ?? 0) >= 60) throw new Error('这门课本学期已经通过。');
      const points = academic.subjects.find(s => s.subjectId === subjectId)!.points;
      const score = Math.min(100, 25 + Math.min(30,Math.floor(points / 16)) + Math.min(20,progress.classes*4)
        + Math.min(15,progress.submitted*5) + Math.min(10,progress.groups*5));
      return { minutes, label: lesson.subjectName + '课程考核，成绩 ' + score + ' 分', record: { day,subjectId,kind:'exam',score } };
    }
    return { minutes, label: lesson.subjectName + ' · ' + lesson.format,
      record: { day,subjectId,kind: place.index === 2 ? 'practical' : 'class' } };
  }
  if (action === 'uni-homework' && place.index === 1) {
    const subject = standing.subjects.filter(s => s.pending.length).sort((a,b) => a.pending[0]-b.pending[0])[0];
    if (!subject) throw new Error('本学期的课堂作业已交齐。');
    const automated=subject.id==='cs-programming' && has(state,'computer-science.project') && eligibleToday(state,'autotest');
    return { minutes:automated?20:30, label: (automated?'自测脚本 · ':'')+'提交' + subject.name + '作业：' + getAcademicSubjectById(subject.id)!.stageGoals[Math.min(2,Math.floor((subject.pending[0] - standing.term.firstDay) / 35))], record:{ day,subjectId:subject.id,kind:'homework',assigned:subject.pending[0] } };
  }
  if (action === 'uni-group' && place.index === 3) {
    if (!peer) throw new Error('等一位同组同学到研讨室再开始讨论。');
    const subject = [...(academic.coursework ?? [])].reverse().find(r => isClass(r) && r.day >= standing.term.firstDay &&
      !academic.coursework!.some(g => g.kind === 'group' && g.subjectId === r.subjectId && g.day === day));
    if (!subject) throw new Error('先带一门上过的课来，每门课每天可做一次小组研讨。');
    return { minutes:30, label:'与' + peer.name + '一起' + place.building.rooms[3][2] + '（' + getAcademicSubjectById(subject.subjectId)!.name + '）',
      record:{ day,subjectId:subject.subjectId,kind:'group',partner:{id:peer.id,name:peer.name} } };
  }
  throw new Error('这项课程活动不在当前房间。');
}
