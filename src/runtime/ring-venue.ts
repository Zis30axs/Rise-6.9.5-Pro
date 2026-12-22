import type { ProtagonistId } from './dual-protagonists';
import { GAME_DAY_LIMIT, gameWeekday } from './game-calendar';
import { enabledBandEntries } from './band-members';

/** RiNG is CiRCLE's second house: same posted hours and prices, its own bill. */
export const RING_ENTRANCE_ID = 'ring-entrance';
export const RING_DESK_ID = 'ring-desk';
export const RING_STUDIO_ID = 'ring-studio';
export const RING_TICKET_LOCATION_IDS = [RING_ENTRANCE_ID, RING_DESK_ID] as const;
export const RING_PRACTICE_LOCATION_IDS = [RING_DESK_ID, RING_STUDIO_ID] as const;

export function isRingRoom(roomId: string | null | undefined): boolean {
  return roomId === RING_ENTRANCE_ID || roomId === RING_DESK_ID || roomId === RING_STUDIO_ID;
}

export function ringVisitServiceId(serviceId: string): string | null {
  return serviceId.startsWith('livehouse-watch-') || serviceId.startsWith('livehouse-practice-')
    ? serviceId.replace('livehouse-', 'ring-') : null;
}

export function ringServiceLocationIds(serviceId: string): readonly string[] {
  return serviceId.startsWith('ring-watch-') ? RING_TICKET_LOCATION_IDS : RING_PRACTICE_LOCATION_IDS;
}

export const mygoRingLineup = [
  { id: 'bang-tomori', activity: '在 RiNG 排练室对着立麦试唱新词，手指紧紧攥着歌词本' },
  { id: 'bang-anon', activity: '在 RiNG 排练室调着粉色吉他效果器，顺手给乐队合练拍打卡照' },
  { id: 'bang-taki', activity: '趁着合练时段坐回 RiNG 排练室鼓组给 MyGO!!!!! 敲拍子，顺手盯紧节奏' },
  { id: 'bang-rana', activity: '盘腿坐在 RiNG 排练室音箱旁随手拨出即兴吉他乐句，等下一段合奏' },
] as const;

export const mujicaRingLineup = [
  { id: 'bang-uika', activity: '在 RiNG 排练室调试吉他与主唱麦克风，低声核对下一段副歌和声' },
  { id: 'bang-mutsumi', activity: '安静站在 RiNG 排练室角落拨动七弦吉他，一丝不苟地核对低音段落' },
  { id: 'bang-umiri', activity: '在 RiNG 排练室架好贝斯并核对节拍器，干脆利落地把控全团律动' },
  { id: 'bang-nyamu', activity: '在 RiNG 排练室踩着双踩热身，顺手把手机架在角落录一段鼓手视角花絮' },
] as const;

const RING_GUEST_SHIFTS = [
  { id: 'poppin-saya', locationId: RING_DESK_ID, activity: '临时来 RiNG 前台替班，顺手帮忙清点饮料库存并擦拭台面' },
  { id: 'poppin-tae', locationId: RING_ENTRANCE_ID, activity: '来 RiNG 帮忙整理乐器借用登记，顺便在入口处试拨寄放的吉他' },
  { id: 'poppin-kasumi', locationId: RING_ENTRANCE_ID, activity: '兴冲冲来 RiNG 帮忙贴新演出海报，顺便热情招呼每一位推门进来的客人' },
  { id: 'poppin-arisa', locationId: RING_DESK_ID, activity: '嘴上念叨着“怎么连 RiNG 都要我来核对排班表”，手里却把预约单整理得井井有条' },
  { id: 'bang-aya', locationId: RING_DESK_ID, activity: '趁着通告空档来 RiNG 帮忙分发传单和接待客人，还不忘确认大厅镜子里的刘海' },
  { id: 'bang-rokka', locationId: RING_DESK_ID, activity: '从 Galaxy 过来支援 RiNG 前台替班，一边推着眼镜核对预约单，一边认真记下乐队器材需求' },
  { id: 'bang-himari', locationId: RING_ENTRANCE_ID, activity: '热心来 RiNG 帮忙布置前台和整理点心柜，逢人就元气满满地打招呼' },
] as const;

interface BandRehearsalRule {
  readonly owner: ProtagonistId;
  readonly lineup: readonly { id: string; activity: string }[];
  readonly key: string;
  readonly title: string;
  readonly weekdays: readonly number[];
  readonly minuteOfDay: number;
  readonly duration: number;
  readonly reminderText: string;
}

const RING_REHEARSALS: readonly BandRehearsalRule[] = [
  {
    owner: 'soyo',
    lineup: mygoRingLineup,
    key: 'mygo-ring',
    title: 'MyGO!!!!! RiNG 排练',
    weekdays: [3, 5],
    minuteOfDay: 18 * 60,
    duration: 120,
    reminderText: '乐队排练提醒：18:00 MyGO!!!!! 在池袋 RiNG 排练室合练（灯、爱音、立希、乐奈正在集合）。',
  },
  {
    owner: 'sakiko',
    lineup: mujicaRingLineup,
    key: 'mujica-ring',
    title: 'Ave Mujica RiNG 排练',
    weekdays: [1, 4],
    minuteOfDay: 19 * 60 + 30,
    duration: 120,
    reminderText: '乐队排练提醒：19:30 Ave Mujica 在池袋 RiNG 排练室合练（初华、睦、海铃、若麦正在集合）。',
  },
];

const REMINDER_LEAD = 30;
const guestPool = RING_GUEST_SHIFTS.filter(person =>
  !person.id.startsWith('bang-') || enabledBandEntries.some(entry => entry.extensions.personId === person.id));

/** Possible encounters only. The scene filters these by the resident's actual shift. */
export function ringRoomGuests(roomId: string) {
  if (roomId === RING_STUDIO_ID) {
    return RING_REHEARSALS.flatMap(rule => rule.lineup.map(({ id }, index) => ({
      id, identity: rule.owner === 'soyo' ? 'MyGO!!!!! 成员' : 'Ave Mujica 成员',
      x: (index % 2 ? 1 : -1) * (index < 2 ? 1.2 : 2.4), z: index < 2 ? 1 : -1,
    })));
  }
  return guestPool.filter(guest => guest.locationId === roomId)
    .map(({ id }) => ({ id, identity: 'RiNG 临时帮手', x: 0, z: 1.6 }));
}

/** Deterministic daily pick so RiNG occasionally spawns a senior band member helping a shift. */
export function ringGuestShiftForDay(day: number) {
  const seed = Math.imul((day | 0) + 17, 2654435761) >>> 0;
  if (seed % 11 >= 6) return null;
  const pick = guestPool[(seed >>> 4) % guestPool.length];
  if (pick.id === 'bang-aya' && gameWeekday(day) === 6) return null;
  return pick;
}

/** Fixed MyGO!!!!! & Ave Mujica studio rehearsals plus occasional senior part-time shifts at RiNG. */
export function ringMusicVisit(id: string, day: number, minute: number) {
  if (minute >= 15 * 60 && minute < 17 * 60 + 30) {
    const guest = ringGuestShiftForDay(day);
    if (guest && guest.id === id) return { locationId: guest.locationId, activity: guest.activity };
  }
  for (const rule of RING_REHEARSALS) {
    if (minute < rule.minuteOfDay || minute >= rule.minuteOfDay + rule.duration) continue;
    const member = rule.lineup.find(person => person.id === id);
    if (member && rule.weekdays.includes(gameWeekday(day)))
      return { locationId: RING_STUDIO_ID, activity: member.activity };
  }
  return null;
}

function rehearsalOnDay(rule: BandRehearsalRule, day: number) {
  if (day < 1 || day > GAME_DAY_LIMIT || !rule.weekdays.includes(gameWeekday(day))) return;
  const start = (day - 1) * 1440 + rule.minuteOfDay;
  return { id: `band:${rule.key}:${day}`, title: rule.title, locationId: RING_STUDIO_ID, start, duration: rule.duration };
}

export const isBandRehearsalId = (id: string) =>
  RING_REHEARSALS.some(rule => id.startsWith(`band:${rule.key}:`));
export const bandNoticeId = (eventId: string) => eventId + ':soon';

/** Upcoming 14-day RiNG band rehearsals projected into Soyo's and Sakiko's calendars. */
export function bandRehearsalCalendar(owner: ProtagonistId, now: number) {
  const rule = RING_REHEARSALS.find(row => row.owner === owner);
  if (!rule) return [];
  const today = Math.floor(now / 1440) + 1;
  const entries = [];
  for (let day = today; day <= Math.min(today + 13, GAME_DAY_LIMIT); day++) {
    const event = rehearsalOnDay(rule, day);
    if (event && event.start + event.duration > now)
      entries.push({ ...event, reminded: now >= event.start - REMINDER_LEAD });
  }
  return entries;
}

/** 30-minute advance phone notifications for Soyo's MyGO!!!!! and Sakiko's Ave Mujica RiNG rehearsals. */
export function dueBandRehearsalNotices(owner: ProtagonistId, now: number) {
  const rule = RING_REHEARSALS.find(row => row.owner === owner);
  if (!rule) return [];
  const event = rehearsalOnDay(rule, Math.floor(now / 1440) + 1);
  if (!event || now < event.start - REMINDER_LEAD || now >= event.start + event.duration) return [];
  return [{ id: bandNoticeId(event.id), text: rule.reminderText, at: event.start - REMINDER_LEAD }];
}
