import type { CourseRecord, WorldState } from '../frontend/types';
import type { ProtagonistId } from './dual-protagonists';
import { activeProtagonist, enabledProtagonists, notify, personState, protagonistName } from './protagonist-world';
import { worldSceneRoster, protagonistSceneId } from './world-presence';
import { getAcademicMajor, getAcademicSubjectById, academicMajors, MAX_ACADEMIC_POINTS } from './academics';
import { gameMinute, gameWeekday } from './game-calendar';
import { SOCIAL_SKILL_IDS, INITIAL_LEVELS, socialSkillLevel } from './social-skills';
import {
  quoteStudyEfficiency,
  recordStudyEfficiency,
  studyEfficiency,
  STUDY_EFFICIENCY_MIN,
  STUDY_EXHAUSTED,
} from './study-efficiency';
import { getBook } from './book-reading';
import { adjustEnergy } from './energy';
import { discoveries, achievements, choices, electives, goalProjects, type Discovery } from './talent-catalog';
import { profile, earned, has, discovered, awardWindow, milestone } from './talent-state';
import { eligibleToday, useToday } from './talent-effects';
import { getLocationStatus } from './location-services';
import { getIllnessDebuffs } from './illness';

export type Use = 'project' | 'special' | 'independent' | 'stretch' | 'hike' | 'company';
export type TalentUse = { type: 'talent_use'; use: Use; consentQuote?: string };
const ids = (s: WorldState, owner: ProtagonistId) => (s.protagonists ? enabledProtagonists(s) : [owner]);
const personal = (s: WorldState, id: ProtagonistId) => (s.protagonists ? personState(s, id) : s);
export function syncTalents(state: WorldState, owner: ProtagonistId = 'soyo') {
  for (const id of ids(state, owner)) {
    const row = personal(state, id),
      p = profile(row),
      a = row.academics,
      skills = state.protagonists?.socialSkills?.people[id];
    const done = Object.values(row.bookReading ?? {}).filter((b) => b.completedAt !== undefined).length;
    const courses = a?.coursework ?? [],
      subjects = a?.subjects ?? [];
    const faculties = academicMajors.filter((m) =>
      m.subjects.some((c) => subjects.some((x) => x.subjectId === c.id && x.points >= 360)),
    );
    const spirit = state.protagonists?.strategy?.people[id];
    if (
      spirit &&
      p.skyAt !== null &&
      p.skyAt <= gameMinute(state) &&
      !spirit.spirits.some((x) => x.id === 'talent_skyward')
    )
      spirit.spirits.push({ id: 'talent_skyward', grantedAt: p.skyAt, expiresAt: null });
    if (courses.some((c) => c.kind === 'class' || c.kind === 'practical')) milestone(p, 'course');
    if (done) milestone(p, 'book');
    if (subjects.some((x) => x.points >= 120)) milestone(p, 'study');
    if (spirit?.spirits.some((x) => x.grantedAt <= gameMinute(state) && x.id !== 'fragile_resolve'))
      milestone(p, 'spirit');
    if (skills && SOCIAL_SKILL_IDS.some((k, i) => socialSkillLevel(skills.xp[k]) > INITIAL_LEVELS[id][i]))
      milestone(p, 'skill');
    if (state.clock.day >= 4) milestone(p, 'days');
    const reveal = (key: Discovery, ready: boolean) => {
      if (ready && !p.found.includes(key)) p.found.push(key);
    };
    reveal('reader', done >= 5);
    reveal('local', p.places.length >= 15);
    reveal(
      'minor',
      !!a &&
        subjects.some(
          (x) => x.points >= 120 && !getAcademicMajor(a.majorId)?.subjects.some((c) => c.id === x.subjectId),
        ),
    );
    reveal('producer', p.collaborations >= 3 || courses.filter((x) => x.kind === 'group').length >= 3);
    reveal('owl', p.nights.length >= 3);
    reveal('crossover', faculties.length >= 2);
  }
}
export function notifyTalentChanges(before: WorldState, after: WorldState) {
  if (!after.protagonists) return;
  for (const owner of enabledProtagonists(after)) {
    if (!before.protagonists || !enabledProtagonists(before).includes(owner)) continue;
    const old = personState(before, owner).talents,
      p = personState(after, owner).talents;
    if (!old || !p) continue;
    const added = earned(p) - earned(old),
      device = after.protagonists.devices[owner];
    const send = (key: string, body: string) => {
      if (device && (device.notifications.length < 200 || device.notifications.some((n) => n.read)))
        notify(after, owner, 'talent:' + key, body);
    };
    if (added > 0) {
      const reasons = p.milestones.filter((m) => !old.milestones.includes(m)).map((m) => achievements[m]);
      if (p.awards.length > old.awards.length) reasons.push(p.awards.at(-1)!.reason);
      send('points:' + earned(p), '天赋点 +' + added + ' · ' + reasons.join('、'));
    }
    for (const key of p.found)
      if (!old.found.includes(key)) send(key, '发现隐藏天赋「' + discoveries[key][0] + '」 · ' + discoveries[key][2]);

    for (const key of p.unlocked)
      if (
        !old.unlocked.includes(key) &&
        (['company', 'introduce', 'stretch', 'excerpt', 'hike', 'subtext'].includes(key) || key.endsWith('.project'))
      )
        send('learn:' + key, '解锁「' + choices.get(key)!.title + '」 · ' + choices.get(key)!.effect);
  }
}
export function registerCampusWork(s: WorldState, id: string, course?: CourseRecord) {
  const p = profile(s);
  const club = id.startsWith('uni-clubs') || id.endsWith('-workshop');
  if (club) milestone(p, 'club');
  if (club || course?.kind === 'group') p.collaborations = Math.min(3, p.collaborations + 1);
  if (course?.kind === 'homework' && course.subjectId === 'cs-programming' && has(s, 'computer-science.project'))
    p.used.autotest = course.day;
  if (id === 'oc-aero-workshop' && has(s, 'mathematics.project')) p.used.aero = 1;
}
export function recordExcerpt(s: WorldState, id: string, text: string) {
  const book = getBook(id),
    p = profile(s);
  if (
    !has(s, 'excerpt') ||
    !book ||
    s.bookReading?.[id]?.completedAt === undefined ||
    p.notes.some((n) => n.book === id)
  )
    throw Error('请选一本还未摘录的已读书籍。');
  if (typeof text !== 'string' || !text.trim() || text.length > 200 || /[<>\u0000]/.test(text))
    throw Error('请写下 1 至 200 字的摘录。');
  p.notes.push({ book: id, text: text.trim() });
  if (eligibleToday(s, 'excerpt')) {
    s.player.stress = Math.max(0, s.player.stress - 5);
    useToday(s, 'excerpt');
  }
  return '读书笔记 · ' + book.name + '　' + text.trim();
}
export function nearbyFriends(state: WorldState) {
  return worldSceneRoster(state).filter(
    (r) =>
      r.canTalk &&
      state.contacts.some((c) => c.id === r.person.contactId || (c.sourcePersonId ?? c.id) === r.person.id),
  );
}
function companion(s: WorldState) {
  return s.scene?.encounterId && nearbyFriends(s).find((r) => r.person.id === s.scene?.encounterId);
}
export function completeCompanionship(before: WorldState, s: WorldState) {
  const p = s.talents;
  if (!p || p.used.company === before.talents?.used.company || !s.protagonists) return;
  const target = enabledProtagonists(s).find(
    (id) => p.used['shared-' + id] === p.used.company && p.used.company !== undefined,
  );
  if (!target || target === activeProtagonist(s)) return;
  const player = personState(s, target).player;
  player.stress = Math.max(0, player.stress - 4);
}
export function projectReceipt(major: string, activity: unknown) {
  if (activity === 'independent' && major === 'mathematics')
    return { subject: 'math-calculus', points: 12, cost: 8, minutes: 60 };
  if (activity !== 'project' && activity !== 'special') return null;
  const plan = (activity === 'project' ? goalProjects : electives)[major];
  if (!plan) return null;
  const weekly = activity === 'project' || major === 'computer-science';
  return { subject: plan[3], points: weekly ? 6 : 4, cost: weekly ? 4 : 3, minutes: weekly ? 30 : 20 };
}
export interface Offer {
  use: Use;
  title: string;
  key: string;
  minutes: number;
  cost: number;
  blocked: string;
  subject?: string;
  bonus?: number;
}
export function talentOffers(s: WorldState, { includeCompany = true } = {}): Offer[] {
  const offers: Offer[] = [],
    p = s.talents;
  if (!p) return offers;
  const major = s.academics?.majorId ?? '',
    now = gameMinute(s),
    room = s.interior?.roomId ?? s.locationId;
  const offer = (o: Offer) => offers.push({ ...o, blocked: o.blocked || (s.player.energy < o.cost ? '精力不足' : '') });
  if (has(s, 'stretch'))
    offer({
      use: 'stretch',
      key: 'stretch',
      title: '训练后拉伸',
      minutes: 10,
      cost: 0,
      blocked: !eligibleToday(s, 'stretch')
        ? '今天已拉伸'
        : !p.used.workout || now < p.used.workout || now - p.used.workout > 60
          ? '请在训练结束后一小时内使用'
          : '',
    });
  if (has(s, 'hike')) {
    const place = getLocationStatus(room, s.clock);
    offer({
      use: 'hike',
      key: 'hike',
      title: '长距离徒步',
      minutes: 90,
      cost: 16,
      blocked: !['takao-mountain', 'takao-summit'].includes(room)
        ? '请前往高尾山'
        : !place?.isOpen || (place.minutesUntilClose ?? 100) < 90
          ? '请在山间步道开放时段内完成'
          : getIllnessDebuffs(s.player).prohibitHeavyLabor
            ? '今天不宜长途徒步'
            : '',
    });
  }
  if (includeCompany && has(s, 'company'))
    offer({
      use: 'company',
      key: 'company',
      title: '陪对方散心',
      minutes: 20,
      cost: 2,
      blocked: !companion(s) ? '请先与身边的熟人交谈' : !eligibleToday(s, 'company') ? '今天已散过心' : '',
    });
  const week = s.clock.day - gameWeekday(s.clock.day) + 7;
  for (const use of ['project', 'special', 'independent'] as const) {
    const key = major + '.' + (use === 'independent' ? 'project' : use);
    if (!has(s, key)) continue;
    const independent = use === 'independent';
    if (independent && (major !== 'mathematics' || p.skyAt !== null)) continue;
    const plan = independent
      ? ['独立课题 · 滑翔曲线', 'faculty-mathematics-studio', '数学学部 · 计算实验室', 'math-calculus']
      : (use === 'project' ? goalProjects : electives)[major];
    if (!plan) continue;
    const [title, location, place, subject] = plan;
    const weekly = use === 'project' || major === 'computer-science';
    const terms = projectReceipt(major, use)!;
    const used = p.used[key];
    const blocked =
      independent && (!p.used.aero || p.research < 2)
        ? '先完成两次翼型试算和一次航空创新协会活动'
        : room !== location
          ? '请前往' + place
          : studyEfficiency(s) === STUDY_EFFICIENCY_MIN
            ? STUDY_EXHAUSTED
            : major === 'psychology' && use === 'special' && !p.milestones.includes('club')
              ? '请先参加社团活动'
              : !independent && used !== undefined && used >= (weekly ? week - 6 : s.clock.day)
                ? weekly
                  ? '本周已完成'
                  : '今天已完成'
                : '';
    offer({ key, use, title, subject, bonus: terms.points, minutes: terms.minutes, cost: terms.cost, blocked });
  }
  return offers;
}
export function useTalent(s: WorldState, use: Use, advance: (s: WorldState, m: number) => void, view = s) {
  const o = talentOffers(view).find((t) => t.use === use);
  if (!o || o.blocked) throw Error(o?.blocked || '当前不能使用这项天赋。');
  const p = profile(s),
    day = s.clock.day,
    hour = s.clock.hour;
  const session = o.subject ? quoteStudyEfficiency(s, o.minutes) : null;
  if (use === 'company') {
    const friend = companion(view);
    if (!friend) throw Error('对方已经离开了。');
    for (const id of ids(view, activeProtagonist(view)))
      if (friend.person.id === protagonistSceneId(id)) p.used['shared-' + id] = day;
  }
  advance(s, o.minutes);
  s.player.energy = adjustEnergy(s.player.energy, -o.cost);
  if (use === 'stretch') {
    p.used.stretch = day;
    s.player.energy = adjustEnergy(s.player.energy, 5);
  }
  if (use === 'company') {
    p.used.company = day;
    s.player.stress = Math.max(0, s.player.stress - 4);
  }
  if (use === 'hike') s.player.stress = Math.max(0, s.player.stress - 8);
  let result = o.title + ' · ' + o.minutes + ' 分钟';
  if (o.subject && s.academics && session) {
    const subject = s.academics.subjects.find((c) => c.subjectId === o.subject);
    if (!subject || !o.bonus || subject.points + o.bonus > MAX_ACADEMIC_POINTS) throw Error('无法计入本门课程。');
    recordStudyEfficiency(s.academics, session);
    subject.points += o.bonus;
    const at =
      '第 ' +
      s.clock.day +
      ' 天 ' +
      String(s.clock.hour).padStart(2, '0') +
      ':' +
      String(s.clock.minute).padStart(2, '0');
    s.academics.lastGain = {
      subjectId: o.subject,
      minutes: o.minutes,
      points: o.bonus,
      totalPoints: subject.points,
      at,
      outcome: 'normal',
      channel: 'talent',
      interactionId: use,
      energyConsumed: o.cost,
      moraleChange: 0,
      stressChange: 0,
    };
    if (s.interior) {
      s.interior.lastStudy = null;
      s.interior.lastRest = null;
      s.interior.activityId = null;
    }
    p.used[o.key] = day;
    if (s.academics.majorId === 'mathematics' && use === 'project' && p.skyAt === null) {
      p.research = Math.min(2, p.research + 1);
    }
    if (use === 'independent') {
      p.skyAt = gameMinute(s);
      p.research = 3;
      milestone(p, 'sky');
    }
    if (use !== 'special' && (hour >= 22 || hour < 4)) {
      if (!p.nights.includes(day) && p.nights.length < 3) p.nights.push(day);
      if (discovered(s, 'owl')) {
        const relief = Math.min(3, s.player.stress);
        s.player.stress -= relief;
        s.academics.lastGain.stressChange = -relief;
      }
    }
    result += ' · ' + getAcademicSubjectById(o.subject)!.name + ' +' + o.bonus;
  }
  return result;
}
export function talentPrompt(s: WorldState) {
  const name = protagonistName(s, activeProtagonist(s));
  const traits = (s.talents?.unlocked ?? []).flatMap((k) => {
    const n = choices.get(k);
    return n?.trait ? [n.title + '：' + name + n.trait] : [];
  });
  return traits.length ? { talents: traits } : {};
}
export function talentProtocol(s: WorldState) {
  const p = s.talents,
    lines: string[] = [];
  if (!p || awardWindow(p, s.clock.day))
    lines.push(
      '仅本轮确有出色成果并已提交对应实践、合作、社交、任务或案件行动时，可在 world_actions 附一项 {"type":"talent_award","reason":"具体事件"}。普通日常、重复事件不奖励。点数与分配由游戏处理。',
    );
  const options = talentOffers(s).filter((o) => !o.blocked);
  if (options.length)
    lines.push(
      '本人明确选择的天赋实践用 {"type":"talent_use","use":"活动代号"}，不重复计时扣费。' +
        options.map((o) => o.title + '=' + o.use).join('、') +
        (options.some((o) => o.use === 'company') ? '。散心须对方当面同意，并附 consentQuote 为对方同意的原话。' : ''),
    );
  return lines.join('\n');
}
