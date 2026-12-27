import { campusIndividuals, individualRoutine } from './campus-originals';
import { facultySlots, universityTeachingDay, universityTerm } from './university-term';
import { gameCalendar, FRESHMAN_REGISTRATION_DAY } from './game-calendar';

interface CampusResident {
  id: string; majorId: string | null; teaches: string; campusYear: number; campusClub: string; campusRole: string;
}
const clubSessions: Record<string,[number,string,string]> = {
  '文学社':[3,'uni-clubs-studio','和社员校对本月社刊'], '美术社':[3,'uni-clubs-studio','为社刊画插图'],
  '制作社':[2,'uni-clubs-seminar','和组员试用本周的原型'], '摄影社':[2,'uni-clubs-studio','和同伴挑选展览照片'],
  '羽球社':[4,'uni-gym','在场边轮换双打搭档'], '学生会':[4,'uni-union-studio','和委员商量下周的场地申请'],
  '戏剧社':[5,'uni-clubs-desk','与搭档排练下一场对白'], '合奏社':[3,'uni-clubs-desk','与社员对谱合奏'],
  '棋社':[4,'uni-clubs-seminar','与棋友复盘'], '推理社':[2,'uni-clubs','与同伴交换谜题手稿'],
  '园艺社':[4,'faculty-biology-seminar','与社员核对校园花坛的观察日记'],
};
const mygoLunch = new Set(['bang-tomori','bang-anon','bang-taki']);
const ashigayaLunch = new Set(['watanare-mai','watanare-ajisai','watanare-satsuki','watanare-kaho']);
export function campusRoutine(person: CampusResident, clock: { day?: number; hour: number; minute: number }, savedMajor?: string | null) {
  const day = clock.day ?? 1, minute = clock.hour * 60 + clock.minute, weekday = gameCalendar(day).weekday;
  const at = (locationId: string, activity: string) => ({ locationId, activity });
  if (person.campusRole === '教务员' && weekday <= 5 && day >= FRESHMAN_REGISTRATION_DAY && minute >= 510 && minute < 1020)
    return minute >= 735 && minute < 780 ? at('uni-dining-studio','在二楼食堂吃午饭') : at('uni-admin','在教务窗口接待学生');
  const major = person.teaches || savedMajor || person.majorId;
  const original = campusIndividuals.get(person.id);
  const attending = original ? original.extensions.level === '本科' : person.teaches || person.campusYear;
  const teachingDay = major && attending && universityTeachingDay(day);
  const slots = teachingDay ? facultySlots(major).filter(s => s.weekday === weekday) : [];
  const lesson = slots.find(s => minute >= s.startMinute - 10 && minute < s.endMinute);
  if (lesson) {
    if (person.id === 'bang-kokoro') {
      return at(lesson.locationId, universityTerm(day).exams ? '在考场边即兴哼出新旋律，想把紧张的大家都逗笑' : '兴冲冲地把课堂练习改成即兴快乐旋律');
    }
    return at(lesson.locationId, (person.teaches ? '带班' : '随班') + (universityTerm(day).exams ? '参加课程考核' : lesson.format));
  }
  if (original) {
    const routine = individualRoutine(original, weekday, minute);
    if (routine) return routine;
    if (slots.some(s => minute >= s.endMinute && minute < s.endMinute + 45))
      return at('faculty-' + major + '-seminar', '与同课的伙伴整理课堂笔记');
    return null;
  }
  if (!teachingDay) return null;
  // Friends choose their usual table. A class in progress takes precedence over lunch.
  if (minute >= 720 && minute < 770) {
    if (weekday === 3 && mygoLunch.has(person.id)) return at('uni-dining-desk','在窗边那张桌子等乐队的朋友吃午饭');
    if (weekday === 4 && ashigayaLunch.has(person.id)) return at('uni-dining-studio','上二楼找高中时就一起吃饭的朋友');
  }
  const lunchTable = ['文学社','美术社','摄影社','合奏社'].includes(person.campusClub) ? 'uni-dining-desk' : 'uni-dining-studio';
  if (minute >= 720 && minute < 770) return at(lunchTable,'在常坐的长桌吃午餐，给后到的同伴留了位置');
  if (person.teaches && minute >= 780 && minute < 835) return at('faculty-'+major+'-seminar','在研讨室答疑');
  if (person.teaches && minute >= 540 && minute < 990) return at('faculty-'+major+'-desk','在师生信箱廊批阅作业，遇到提问就停笔');
  if (!person.teaches) {
    const club = clubSessions[person.campusClub];
    if (club && weekday === club[0] && minute >= 990 && minute < 1080) {
      return at(club[1], person.id === 'bang-kokoro' ? '带着社员即兴合奏欢快的新旋律' : club[2]);
    }
    if (slots.some(s => minute >= s.endMinute && minute < s.endMinute + 65))
      return at('faculty-'+major+'-seminar', person.id === 'bang-kokoro' ? '拉着同院同学比划刚想到的街头惊喜演出企划' : '下课后带着讲义参加小组讨论');
    if (person.campusYear > 1 && weekday === 1 && minute >= 960 && minute < 1020)
      return at('uni-clubs','在活动中心值班，帮新生找教室和社团');
  }
  return null;
}
