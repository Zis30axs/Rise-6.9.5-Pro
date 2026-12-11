import { gameCalendar, FRESHMAN_REGISTRATION_DAY } from './game-calendar';
import { japanPublicHoliday } from './japan-calendar-events';
import { universityBuildings } from './university-campus';

export function universityTerm(day: number) {
  const { year, month } = gameCalendar(day);
  const fall = month >= 9 || month < 3;
  const startYear = month < 3 ? year - 1 : year;
  const start = Date.UTC(startYear, fall ? 8 : 2, 1);
  const firstMonday = start + ((8 - new Date(start).getUTCDay()) % 7) * 86400000;
  const firstDay = 1 + (firstMonday - Date.UTC(2025,7,28)) / 86400000;
  const week = Math.floor((day - firstDay) / 7) + 1;
  const active = day > FRESHMAN_REGISTRATION_DAY && week >= 1 && week <= 16;
  return { id: startYear + (fall ? '-fall' : '-spring'), name: startYear + (fall ? '年秋季' : '年春季'),
    week, firstDay, active, exams: active && week >= 15 };
}
export function universityTeachingDay(day: number) {
  return universityTerm(day).active && gameCalendar(day).weekday <= 5 && !japanPublicHoliday(day);
}
const periods = [510, 630, 810, 915];
const days = [1,2,3,4,5,5];
const subjects = [0,1,2,0,1,2];
const startPeriods = [0,1,2,0,1,2];
export function facultySlots(majorId: string) {
  const variant = universityBuildings.findIndex(b => b.major === majorId);
  if (variant < 0) return [];
  const b = universityBuildings[variant];
  return days.map((weekday, i) => {
    const practice = i >= 3;
    const startMinute = periods[(startPeriods[i] + variant) % periods.length];
    return { weekday, index: i, subject: subjects[i], startMinute, endMinute: startMinute + 90,
      locationId: practice ? b.id + '-studio' : b.address, locationName: b.name + ' · ' + b.rooms[practice ? 2 : 0][0],
      format: practice ? b.rooms[2][2] : '讲授与课堂讨论', teacher: b.teacher! };
  }).sort((a,b) => a.weekday-b.weekday || a.startMinute-b.startMinute);
}
