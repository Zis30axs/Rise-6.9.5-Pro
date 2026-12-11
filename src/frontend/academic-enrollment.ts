import { getAcademicMajor, getAcademicSubjectById } from '../runtime/academics';
import { getLocationStatus, locationServiceCatalog } from '../runtime/location-services';
import { universityBuildings } from '../runtime/university-campus';
import { majorApps, majorAppFor } from './phone/major-tools';
import type { WorldState } from './types';

type FacultyPresentation = { en: string; accent: string; icon: string; line: string; tools: string };
export const facultyPresentation: Readonly<Record<keyof typeof majorApps, FacultyPresentation>> = {
  'computer-science': { en:'Computer Science', accent:'#78b6df', icon:'M8 6 2 12l6 6M16 6l6 6-6 6M14 3l-4 18', line:'从一行代码开始，把想法变成可以运行的作品。', tools:'代码终端、课程与接单信息' },
  mathematics: { en:'Mathematics', accent:'#a9b9ec', icon:'M5 3h14L10 12l9 9H5M4 3v3M4 18v3', line:'在看似无关的数字之间，找到真正的规律。', tools:'科学计算器' },
  biology: { en:'Biology', accent:'#8cc6a1', icon:'M6 3c0 9 12 9 12 18M18 3c0 9-12 9-12 18M8 6h8M9 12h6M8 18h8', line:'从细胞到森林，观察生命如何相互联系。', tools:'今日观察、生态观察地点' },
  psychology: { en:'Psychology', accent:'#d3a3c7', icon:'M12 4a4 4 0 0 0-7 3 4 4 0 0 0-2 7 4 4 0 0 0 3 6c2 2 6 0 6-3V4Zm0 0a4 4 0 0 1 7 3 4 4 0 0 1 2 7 4 4 0 0 1-3 6c-2 2-6 0-6-3M6 9l3 2M18 9l-3 2', line:'理解情绪、行为，以及人与人相遇时发生的变化。', tools:'状态自检、呼吸练习' },
  economics: { en:'Economics', accent:'#d6be7d', icon:'M3 3v18h18M6 17l5-6 4 3 6-9M17 5h4v4', line:'在选择、价格与资源之间，理解城市的运转。', tools:'个人账本、复利计算' },
  law: { en:'Law', accent:'#d5a17f', icon:'M12 3v18M5 21h14M3 7h18M5 7l-3 7h6L5 7ZM19 7l-3 7h6l-3-7Z', line:'以事实与证据为起点，为不同的立场寻找论证。', tools:'律所实务、案件相关信息' },
  'chinese-literature': { en:'Chinese Literature', accent:'#dbb0a0', icon:'M12 5v16M3 4c4-1 6 0 9 2 3-2 5-3 9-2v16c-4-1-6 0-9 2-3-2-5-3-9-2V4Z', line:'阅读、理解与写作，让文字成为观察世界的方式。', tools:'写作稿纸、文字统计' },
  design: { en:'Design', accent:'#b5a1e2', icon:'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-4c-1-1 0-2 2-2h2a3 3 0 0 0 3-3 9 9 0 0 0-9-9ZM7 11h.01M10 7h.01M15 7h.01M18 11h.01', line:'让色彩、空间与界面服务于真正的使用体验。', tools:'配色助手' },
  music: { en:'Music', accent:'#ddc18b', icon:'M9 18V5l12-2v13M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0ZM21 16a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0ZM9 9l12-2', line:'在旋律、和声与创作之间，找到属于自己的声音。', tools:'速度换算、乐队管理' },
};
export function presentationFor(id: string): FacultyPresentation {
  return facultyPresentation[id as keyof typeof facultyPresentation];
}
export function enrollmentPreview(majorId: string, clock: WorldState['clock']) {
  const major = getAcademicMajor(majorId);
  const faculty = universityBuildings.find(row => row.major === majorId);
  const app = majorAppFor(majorId);
  if (!major || !faculty || !app) return null;
  const jobs = locationServiceCatalog.filter(row => row.majorId === majorId && row.payout).map(row => ({
    id: row.id, label: row.label, minutes: row.minutes, payout: row.payout!,
    place: getLocationStatus(row.locationIds[0]!, clock)?.label ?? '',
    requirement: row.requiredSubject ? (getAcademicSubjectById(row.requiredSubject.id)?.name ?? row.requiredSubject.id) + ' ' + row.requiredSubject.points + ' 点' : '',
  }));
  return { faculty, major, app, jobs, presentation: presentationFor(majorId) };
}
