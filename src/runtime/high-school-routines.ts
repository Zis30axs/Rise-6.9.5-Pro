import { gameCalendar, gameDayFromISO } from './game-calendar';
import { highSchoolWorkday, isHighSchoolRoutineTime } from './high-schools';

type SchoolId = 'tsukinomori' | 'hanasakigawa' | 'haneoka';
type Clock = { day?: number; hour: number; minute: number };
type SchoolStop = 'arrival' | 'court' | 'library' | 'music' | 'council' | 'gym' | 'field' | 'clinic' | 'club' | 'garden' | 'observatory';
type Stop = readonly [from: number, until: number, place: SchoolStop, activity: string, weekdays?: readonly number[]];
type SchoolResident = { school: SchoolId; role: string; student?: true; until?: number; stops: readonly Stop[] };

const schoolYard: Record<SchoolId, string> = {
  tsukinomori: 'tsukinomori-campus',
  hanasakigawa: 'hanasakigawa-gate',
  haneoka: 'haneoka-gate',
};
const schoolUniform: Record<SchoolId, string> = {
  tsukinomori: '月之森深色长款水手校服',
  hanasakigawa: '花咲川高等部水手领校服与格纹裙',
  haneoka: '羽丘西装外套与格纹裙校服',
};

const lowerClassGraduation = gameDayFromISO('2028-04-01');
const ranaGraduation = gameDayFromISO('2026-04-01');
const student = (school: SchoolId, role: string, stops: readonly Stop[], until = lowerClassGraduation): SchoolResident => ({
  school, role, student: true, until, stops,
});
const faculty = (school: SchoolId, role: string, stops: readonly Stop[]): SchoolResident => ({ school, role, stops });
const nurse = (school: SchoolId): SchoolResident => faculty(school, '保健室老师', [
  [495, 735, 'clinic', '在保健室接待来访学生、登记不适情况'],
  [735, 810, 'clinic', '在保健室留意午休时来歇息的学生'],
  [810, 990, 'clinic', '在保健室补充冰袋和纱布、照看歇息的学生'],
]);
const classDay = (arrival: string, morning: string, lunch: string, afternoon: string): readonly Stop[] => [
  [480, 515, 'arrival', arrival],
  [515, 735, 'court', morning],
  [735, 780, 'court', lunch],
  [780, 920, 'court', afternoon],
];

// An open building does not imply a teaching day. Use the same civil calendar
// for the opening week and subsequent summers, independently of university terms.
function summerBreak({ month, date }: ReturnType<typeof gameCalendar>) {
  return (month === 7 && date >= 21) || month === 8;
}

const summerStops: Readonly<Partial<Record<string, readonly Stop[]>>> = {
  'watanare-haruna': [
    [540, 690, 'gym', '在月之森体育馆参加暑期羽毛球训练，和部员轮换双打', [1, 2, 4, 5]],
  ],
  'hs-tsukinomori-ayaka': [[540, 630, 'garden', '趁早上还凉快，给庭院里的幼苗浇水', [2, 4]]],
  'hs-tsukinomori-shiori': [[840, 1020, 'club', '和吹奏乐部的同伴排练暑期曲目', [1, 3, 5]]],
  'hs-tsukinomori-mizuki': [[585, 720, 'library', '替新学期的读书会选书', [2, 4]]],
  'bang-rana': [[810, 900, 'music', '趁音乐教室空着，背着吉他来弹一会儿', [2, 4]]],
  'hs-hanasakigawa-makoto': [[810, 960, 'club', '给轻音部暑期合奏的新曲试音', [2, 4]]],
  'hs-hanasakigawa-riko': [[555, 660, 'gym', '在体育馆清点暑期外借的球筐和跳绳', [1, 3, 5]]],
  'hs-hanasakigawa-yuki': [[780, 945, 'music', '整理合奏谱，陪来练习的学生试几个和弦', [2, 4]]],
  'hs-haneoka-ayano': [[900, 1035, 'observatory', '核对夏夜的星图，调试天文望远镜', [2, 4]]],
  'hs-haneoka-natsumi': [[510, 630, 'field', '在操场参加跑步社的暑期晨练', [1, 3, 5]]],
  'hs-haneoka-ritsuko': [[900, 1020, 'observatory', '帮天文部检查观测器材', [2, 4]]],
};
const summerClinic: readonly Stop[] = [
  [510, 720, 'clinic', '给晨练的社团准备冰袋和补水用品'],
  [780, 1020, 'clinic', '在保健室值班，照看暑期返校活动的学生'],
];

/** Timetables are fallback whereabouts; the existing encounter and story overrides remain authoritative. */
const roster: Readonly<Record<string, SchoolResident>> = {
  'hs-tsukinomori-mizuki': faculty('tsukinomori', '国语老师', [
    [475, 515, 'court', '在讲台上分好当天的古典文学讲义'],
    [515, 735, 'court', '带学生对照着两种读法朗读同一段古文'],
    [735, 780, 'library', '在图书室核对学生找来的参考书'],
    [780, 920, 'court', '听课上的小组发表，问她们为什么选这段文字'],
    [920, 1010, 'court', '在讲台边改作业，有学生上前就先搁下笔'],
  ]),
  'hs-tsukinomori-ayaka': student('tsukinomori', '学生会值日生', [
    [740, 775, 'council', '在学生会室核对各社团借用场地的时间', [2, 4]],
    ...classDay('抱着借用登记册穿过正门内的步道', '在课上整理古文讲义', '在教室里吃便当', '在教室整理课堂笔记'),
    [920, 1010, 'council', '把借场申请按社团夹好，再去看哪间教室还亮着灯', [1, 4]],
    [920, 990, 'garden', '去园艺庭院替值日搭档给幼苗浇水', [2, 5]],
    [990, 1025, 'arrival', '抱着归还的钥匙朝正门走去'],
  ]),
  'hs-tsukinomori-chihiro': nurse('tsukinomori'),
  'hs-tsukinomori-shiori': student('tsukinomori', '吹奏乐部部员', [
    ...classDay('夹着乐谱走过前庭，顺手捡起被风吹落的纸页', '在教室里读上午课的讲义', '边吃便当边给练习谱补上几个拍号', '合上课本之前在日记本上记下值日时间'),
    [920, 1020, 'club', '把合奏谱分发到各个谱架上，等还没来的部员', [1, 3, 5]],
    [920, 1010, 'music', '给低音声部的新同学慢弹了一遍起拍', [2, 4]],
    [1020, 1050, 'arrival', '收好谱夹，离校前看了一眼钟塔'],
  ]),
  'watanare-haruna': student('tsukinomori', '羽毛球部部员', [
    ...classDay('背着球拍包从正门内的步道往校舍走', '和星来一起上上午的课', '把两份便当摆在和星来常坐的窗边桌上', '在教室记下放学前公布的作业'),
    [920, 1050, 'gym', '在体育馆和部员轮换双打，拍柄缠了新的手胶', [1, 2, 4, 5]],
    [920, 980, 'field', '在操场带队做步法和耐力热身', [3]],
    [980, 1010, 'garden', '练完步法绕进园艺庭院，坐在台阶上喝水', [3]],
    [1050, 1075, 'arrival', '收好球拍走向正门，路上看一眼手机消息', [1, 2, 4, 5]],
  ]),
  'watanare-seira': student('tsukinomori', '高等部学生', [
    ...classDay('拎着刚熨好的校服袋穿过前庭', '在遥奈旁边听上午的课', '和遥奈在窗边交换便当里的小菜', '一边上课一边在页角画舞台服的剪裁草图'),
    [920, 975, 'music', '帮合奏活动的同学检查需要缝补的袖口', [2, 4]],
    [920, 975, 'library', '借走一本服装图册，想回家跟现有的纸样对一对', [3]],
    [920, 965, 'arrival', '在鞋柜边等同学说完话，准备回洗衣店帮忙', [1, 5]],
    [975, 1000, 'arrival', '提着需要拿回去缝补或清洗的衣物走出校舍', [2, 3, 4]],
  ]),

  'hs-hanasakigawa-yuki': faculty('hanasakigawa', '音乐老师', [
    [480, 515, 'music', '逐个试过琴键，再把活动室的钥匙挂回钩上'],
    [515, 735, 'court', '带学生把旋律分成几个短句，轮流拍出节奏'],
    [735, 780, 'library', '在社团旧刊里找校庆演出节目单'],
    [780, 920, 'music', '坐在钢琴旁听学生练习节拍和重音'],
    [920, 1000, 'music', '擦过琴键，给课后练习的学生留一把椅子'],
  ]),
  'hs-hanasakigawa-hiyori': nurse('hanasakigawa'),
  'hs-hanasakigawa-makoto': student('hanasakigawa', '轻音部部员', [
    ...classDay('提着装导线的小布袋进校', '在教室跟着老师读今天的篇目', '趴在桌边给社团的节目单想歌名', '把最后一道练习抄进笔记本'),
    [920, 1000, 'club', '把音箱音量拧低，等鼓手数完四拍再进', [1, 2, 4]],
    [920, 1000, 'library', '替轻音部翻旧校刊，找上届校庆借乐器的记录', [3, 5]],
    [1000, 1030, 'arrival', '把盘好的导线往包里一塞，经过正门回家'],
  ]),
  'hs-hanasakigawa-riko': student('hanasakigawa', '学生会器材委员', [
    [740, 775, 'council', '在学生会室给领走的器材钥匙做登记'],
    ...classDay('在门口提醒同班同学别漏交活动单', '坐在前排听上午的课', '把便当盒收进书包', '下课前把值日表抄好'),
    [920, 1000, 'council', '把借用登记贴在门边，问迟来的社团要用哪件器材', [1, 3, 5]],
    [920, 1000, 'gym', '去体育馆核对社团借走的跳绳和球筐', [2]],
    [920, 1000, 'field', '在操场边清点社团晨练后归还的秒表', [4]],
    [1000, 1030, 'arrival', '带着多印的钥匙登记表往校门口走'],
  ]),
  'bang-rana': student('hanasakigawa', '高等部学生', [
    [745, 775, 'music', '沿走廊追着琴声去了音乐教室，听够了才回教室', [2, 4]],
    ...classDay('把吉他盒换到另一边，沿着校门内的树荫往教室走', '在教室上课，偶尔在草稿纸上记下想到的旋律', '在窗边吃便当，给抹茶点心留到最后', '在教室等下课，指尖在桌下轻点拍子'),
    [920, 980, 'music', '借空着的音乐教室弹一段，听到有意思的和弦就多停一会儿', [2, 4]],
    [920, 960, 'arrival', '在正门内停下来看看树下的猫', [1, 3, 5]],
    [980, 1010, 'arrival', '背起吉他出校门，想去找抹茶芭菲', [2, 4]],
  ], ranaGraduation),

  'hs-haneoka-ritsuko': faculty('haneoka', '理科老师', [
    [645, 690, 'music', '借音乐教室的钢琴演示音高，用音叉让学生找同频振动', [4]],
    [470, 515, 'court', '把实验记录和课前的小纸条放上讲台'],
    [515, 735, 'court', '让学生先在纸上画出自己看见的变化，再谈原因'],
    [735, 785, 'library', '把借来上课的自然科学图册送回图书室'],
    [785, 920, 'court', '等各组汇报最后一条观察记录'],
    [920, 1000, 'observatory', '和部员检查借出的望远镜、看她们怎样读星图', [2, 4]],
    [920, 1000, 'court', '留在教室回答课上没来得及问完的问题'],
  ]),
  'hs-haneoka-haruka': nurse('haneoka'),
  'hs-haneoka-ayano': student('haneoka', '天文部部员', [
    [740, 775, 'library', '借对照星图用的旧天文年鉴', [2, 4]],
    ...classDay('抱着写了一半的观测记录经过正门', '在教室和同桌一起做理科练习', '在教室的窗边吃便当，顺便看看云', '把课后要翻的星图夹在课本里'),
    [920, 1030, 'observatory', '在部室检查星图和望远镜，把阴天也能完成的练习排在前面', [1, 2, 4]],
    [920, 1000, 'library', '用图书室的年鉴核对上一次观测的日期', [3, 5]],
    [1030, 1060, 'arrival', '把写好的观测预报贴在门口公告板上'],
  ]),
  'hs-haneoka-natsumi': student('haneoka', '跑步社部员', [
    [740, 775, 'council', '去学生会室登记下周晨练借用的秒表', [3]],
    ...classDay('从正门沿直路往教学楼走，一边把耳机收回包里', '在教室抄今天的板书', '吃过便当后翻看记了圈速的便利贴', '坐在教室等最后一节课结束'),
    [920, 1020, 'field', '沿操场内圈计时，跑完后留下来帮新队员收锥桶', [1, 3, 5]],
    [920, 1020, 'gym', '在体育馆做跑步社的拉伸与平衡训练', [2, 4]],
    [1020, 1050, 'club', '到活动室把训练名单贴到各社团共用的活动板上', [3]],
    [1020, 1050, 'arrival', '挎着运动包往门口走，停下来系松掉的鞋带'],
  ]),
};

export function schoolResidentIdentity(id: string, day = 1) {
  const resident = roster[id];
  if (!resident || (resident.until !== undefined && day >= resident.until)) return null;
  return { school: resident.school, role: resident.role, student: !!resident.student };
}

export function highSchoolRoutine(id: string, clock: Clock) {
  const day = clock.day ?? 1;
  const resident = roster[id];
  if (!resident || !schoolResidentIdentity(id, day) || !highSchoolWorkday(day)) return null;
  const minute = clock.hour * 60 + clock.minute;
  const date = gameCalendar(day);
  const weekday = date.weekday;
  const summer = summerBreak(date);
  const stops = !summer ? resident.stops : summerStops[id] ?? (resident.role === '保健室老师' ? summerClinic : []);
  for (const [from, until, stop, activity, weekdays] of stops) {
    if (minute < from || minute >= until || (weekdays && !weekdays.includes(weekday))) continue;
    const locationId = stop === 'arrival' ? schoolYard[resident.school]
      : resident.school === 'haneoka' && stop === 'music' ? 'haneoka-music-room'
        : `${resident.school}-${stop}`;
    if (!isHighSchoolRoutineTime(locationId, clock)) continue;
    return {
      locationId, activity, outfit: summer && (stop === 'gym' || stop === 'field') && resident.student
        ? '夏季运动服和运动鞋' : resident.student && !summer ? schoolUniform[resident.school] : null,
      anchorId: stop === 'arrival' ? locationId : null,
    };
  }
  return null;
}

/** Original gate faces use stable IDs for existing contacts and saved encounters. */
export function tsukinomoriGateStudentsPresent(clock: Clock) {
  const minute = clock.hour * 60 + clock.minute;
  if (!isHighSchoolRoutineTime(schoolYard.tsukinomori, clock)) return false;
  if (summerBreak(gameCalendar(clock.day ?? 1))) return (minute >= 510 && minute < 540)
    || (minute >= 690 && minute < 720) || (minute >= 1020 && minute < 1060);
  return (minute >= 450 && minute < 515) || (minute >= 965 && minute < 1070);
}
