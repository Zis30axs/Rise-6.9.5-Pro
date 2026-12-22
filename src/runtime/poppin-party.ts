import { gameCalendar } from './game-calendar';
import { CIRCLE_CAFE_ROOM_ID, CIRCLE_STUDIO_ROOM_ID } from './circle-venue';

/** One roster for the venue, chat and rehearsal. The last coordinates are room-local. */
export const POPPIN_NAME = 'Poppin’Party';
export const poppinLineup = [
  { id: 'poppin-kasumi', name: '户山香澄', roles: ['vocal', 'guitar'], x: 0, z: 1.3, activity: '抱着星形吉他凑到有咲键盘旁，一边哼着刚想到的副歌一边黏着问她好不好听' },
  { id: 'poppin-tae', name: '花园多惠', roles: ['guitar'], x: 2.5, z: -0.8, activity: '在音箱旁调试主音吉他的音色' },
  { id: 'poppin-rimi', name: '牛込里美', roles: ['bass'], x: -1.9, z: 0.5, activity: '和沙绫对一遍贝斯进来的拍子' },
  { id: 'poppin-saya', name: '山吹沙绫', roles: ['drums'], x: -0.8, z: -1.7, activity: '在鼓组前给大家数拍' },
  { id: 'poppin-arisa', name: '市谷有咲', roles: ['keyboard'], x: 0.9, z: 1.25, activity: '在键盘上替香澄配和声并做谱面记号，耳尖微红地把靠太近的她轻轻推回麦前' },
] as const;
export const sumimiLineup = [
  { id: 'bang-uika', x: -2.7, z: -0.7, activity: '和真奈对照台本，确认下次录音的分句' },
  { id: 'sumimi-mana', x: -2.4, z: 1, activity: '和初华一起试读下次采访的开场白' },
] as const;

export function circleMusicVisit(id: string, day: number, minute: number) {
  // The shop closes at 19:30. Rehearsal starts after the journey to CiRCLE.
  if (minute >= 20 * 60 + 15 && minute < 21 * 60 + 45) {
    const member = poppinLineup.find(person => person.id === id);
    if (member && [2, 6].includes(gameCalendar(day).weekday))
      return { locationId: CIRCLE_STUDIO_ROOM_ID, activity: member.activity };
  }
  if (minute >= 14 * 60 && minute < 15 * 60) {
    const member = sumimiLineup.find(person => person.id === id);
    if (member && gameCalendar(day).weekday === 7)
      return { locationId: CIRCLE_CAFE_ROOM_ID, activity: member.activity };
  }
  return null;
}
