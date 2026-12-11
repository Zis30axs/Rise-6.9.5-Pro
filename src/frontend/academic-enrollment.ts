import { academicMajors, getAcademicSubjectById } from '../runtime/academics';
import { universityBuildings } from '../runtime/university-campus';
import { locationServiceCatalog } from '../runtime/location-services';
import { majorApps } from './phone/major-tools';

export interface EnrollmentStyle {
  english: string; accent: string; tagline: string; tools: string; icon: string;
}
export const enrollmentStyles: Record<string, EnrollmentStyle> = {
  'computer-science': {"english":"COMPUTER SCIENCE","accent":"#82b6d8","tagline":"从一段程序出发，构建能够解决实际问题的系统。","tools":"代码终端、程序调试与课程实践","icon":"M5 6h14v11H5z M8 20h8 M12 17v3 M8 9l-2 2 2 2 M16 9l2 2-2 2 M13 8l-2 6"},
  'mathematics': {"english":"MATHEMATICS","accent":"#8ebcb1","tagline":"在公式、证明和反例之间寻找世界的规律。","tools":"科学计算器、证明推演与概率模拟","icon":"M3 19h18 M5 19V4 M6 16c4-1 6-8 13-10 M11 9l3 3 M14 9l-3 3"},
  'biology': {"english":"BIOLOGY","accent":"#a4c58b","tagline":"从细胞到生态系统，观察生命如何生长与变化。","tools":"生物观察工具、校园样方与生态实践","icon":"M6 18c0-8 3-12 13-14 0 10-4 13-11 13 M5 20l10-10 M10 14V9 M13 11h5"},
  'psychology': {"english":"PSYCHOLOGY","accent":"#bcabd9","tagline":"理解人的认知、情绪与行为，在交流中认识自己和他人。","tools":"状态自检、呼吸练习与注意力实验","icon":"M12 5c-3-4-9 0-9 5 0 4 4 6 6 9h6c2-3 6-5 6-9 0-5-6-9-9-5z M12 7v9 M7 10l5 3 5-3"},
  'economics': {"english":"ECONOMICS","accent":"#d1b779","tagline":"从日常消费与市场变化中理解资源如何分配。","tools":"个人账本、复利计算与经济统计","icon":"M4 19V5 M4 19h16 M7 16v-4 M11 16V9 M15 16v-6 M19 16V5"},
  'law': {"english":"LAW","accent":"#d1a18b","tagline":"从证据和法律规则出发，练习严谨的论证。","tools":"律所实务、案件与模拟法庭","icon":"M12 3v17 M7 20h10 M4 7h16 M6 7l-4 8h8L6 7 M18 7l-4 8h8l-4-8"},
  'chinese-literature': {"english":"CHINESE LITERATURE","accent":"#c5b59a","tagline":"读懂作品中的语言、人物和时代，发展自己的表达。","tools":"写作稿纸、文本统计与文学细读","icon":"M3 5c4-1 7 0 9 3 2-3 5-4 9-3v14c-4-1-7 0-9 2-2-2-5-3-9-2z M12 8v13 M6 9l3 1 M15 10l3-1"},
  'design': {"english":"DESIGN","accent":"#e1a9bc","tagline":"让想法在色彩、版面和交互中形成清晰的作品。","tools":"配色助手、纸面原型与作品讲评","icon":"M4 5h16v14H4z M4 11h16 M11 11v8 M7 8h7 M15 15h2"},
  'music': {"english":"MUSIC","accent":"#d7c18c","tagline":"在旋律、和声与创作之间寻找自己的音乐表达。","tools":"乐队管理、速度换算与专业排练","icon":"M9 17V5l11-2v12 M9 8l11-2 M9 17c0 3-6 4-6 1s6-4 6-1z M20 15c0 3-6 4-6 1s6-4 6-1z"},
};
export function enrollmentMajor(id: string) {
  const major = academicMajors.find(row => row.id === id);
  const building = universityBuildings.find(row => row.major === id);
  const style = enrollmentStyles[id];
  if (!major || !building || !style) return null;
  return {
    major, building, style,
    app: majorApps[id as keyof typeof majorApps],
    jobs: locationServiceCatalog.filter(service => service.majorId === id && (service.payout ?? 0) > 0).map(service => ({
      id: service.id, label: service.label, payout: service.payout, minutes: service.minutes,
      requirement: service.requiredSubject ? `${getAcademicSubjectById(service.requiredSubject.id)?.name ?? service.requiredSubject.id} · ${service.requiredSubject.points} 学习点` : null,
    })),
  };
}
