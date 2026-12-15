import type { InteriorInteraction } from './campus-interiors';
import type { HomeRoom } from './home-floor-plan';

type Routine = Pick<InteriorInteraction, 'label' | 'minutes' | 'energyDelta' | 'moraleDelta' | 'stressDelta' | 'result'>;

const routines = {
  breeze: { label: '坐下透透气', minutes: 10, energyDelta: 2, stressDelta: -3, result: '在外面坐了一会儿，让风吹散了身上的闷热。' },
  lounge: { label: '坐下歇一会儿', minutes: 15, energyDelta: 4, stressDelta: -2, result: '找了个舒服的位置坐下，放松了肩膀。' },
  makeup: { label: '调试镜前灯光', minutes: 8, energyDelta: -1, moraleDelta: 2, result: '把镜前补光灯移开一点，试好了不会遮住眼睛的角度。' },
  dress: { label: '整理衣料和线轴', minutes: 12, energyDelta: -1, moraleDelta: 2, result: '把衣料按颜色叠好，收住松开的线头。' },
  notes: { label: '把收藏分盒', minutes: 12, energyDelta: -1, stressDelta: -3, result: '把石头分进盒子，在笔记本上记下了它们的颜色。' },
  score: { label: '在电脑上整理分谱', minutes: 15, energyDelta: -2, moraleDelta: 3, result: '戴上耳机，把两段谱子的换拍位置标清楚。' },
  nap: { label: '盖上薄被小睡', minutes: 25, energyDelta: 9, stressDelta: -3, result: '拉好窗帘，盖上薄被睡了一小觉。' },
  bed: { label: '换枕套、铺床', minutes: 8, energyDelta: -1, moraleDelta: 2, result: '把床单四角抻平，给枕头换上干净的枕套。' },
  bath: { label: '泡个热水澡', minutes: 20, energyDelta: 4, stressDelta: -7, result: '放了热水，泡到肩膀松下来才起身擦干。' },
  wash: { label: '洗脸梳头', minutes: 5, energyDelta: 0, moraleDelta: 2, result: '掬水洗过脸，在镜子前把头发梳顺。' },
  toilet: { label: '上厕所', minutes: 3, energyDelta: 0, result: '上了趟厕所。' },
  shower: { label: '冲个澡', minutes: 10, energyDelta: 0, stressDelta: -3, result: '冲了个热水澡，擦干身上的水。' },
  brush: { label: '刷牙', minutes: 3, energyDelta: 0, result: '刷完牙，漱了口。' },
  hands: { label: '用洗手液洗手', minutes: 2, energyDelta: 0, result: '打出泡沫，搓过指缝，把手冲净擦干。' },
  shoes: { label: '擦鞋收伞', minutes: 5, energyDelta: -1, stressDelta: -1, result: '擦净鞋边的灰，把鞋和伞放回玄关。' },
  table: { label: '摆碗筷', minutes: 6, energyDelta: -1, moraleDelta: 2, result: '擦过桌面，把碗和筷子依次摆好。' },
  strings: { label: '跟节拍器练换和弦', minutes: 25, energyDelta: -4, stressDelta: -4, result: '接上练习室的吉他，把卡住的两小节放慢，跟节拍器反复练了换和弦。' },
  cables: { label: '盘线、检查接头', minutes: 12, energyDelta: -2, moraleDelta: 2, result: '逐条检查导线的接头，把能用的线盘好挂回架上。' },
  sing: { label: '点歌唱一首', minutes: 5, energyDelta: -1, moraleDelta: 3, stressDelta: -2, result: '在点歌屏上挑了一首歌，拿起麦克风跟着伴奏唱完，把话筒放回充电座。' },
  soundcheck: { label: '检查隔音门漏音', minutes: 6, energyDelta: -1, result: '合上两道门，用手机播放一段音乐，沿门缝听了一圈。' },
  listen: { label: '靠窗听一张唱片', minutes: 18, energyDelta: 3, stressDelta: -4, result: '在起居室窗边坐下，听完了唱片的一面。' },
  show: { label: '看一段演出录像', minutes: 15, energyDelta: 2, moraleDelta: 4, result: '坐在客厅里重看了一段现场录像，跟着结尾的副歌打了几下拍子。' },
  books: { label: '翻读散文集', minutes: 18, energyDelta: 0, stressDelta: -4, result: '从书架抽出一本散文集，读完一篇才夹好书签。' },
  boxes: { label: '给收纳箱分拣贴签', minutes: 12, energyDelta: -2, moraleDelta: 3, result: '把换季杂物分进收纳箱，在箱盖上分别贴了标签。' },
  linen: { label: '叠好浴巾和床单', minutes: 10, energyDelta: -1, stressDelta: -2, result: '把晾干的浴巾叠好，和备用床单分层放回架上。' },
  outfit: { label: '搭配明天的衣服', minutes: 10, energyDelta: -1, moraleDelta: 3, result: '在衣架上比了几套颜色，把选好的衣服挂在柜门边。' },
  puzzle: { label: '打两局掌机', minutes: 12, energyDelta: -1, moraleDelta: 4, result: '靠着床头打了两局掌机，存好进度才放下。' },
  stretch: { label: '做一组拉伸', minutes: 10, energyDelta: -2, stressDelta: -3, result: '在床边铺好垫子，慢慢拉伸了小腿和肩背。' },
} satisfies Record<string, Routine>;

const activitiesByRoom: Record<string, (keyof typeof routines)[]> = {
  wc: ['toilet', 'hands'], bath: ['bath', 'shower', 'wash', 'brush', 'hands'], wash: ['wash', 'brush', 'hands'], parents: ['bed'], mother: ['bed'],
  anon: ['outfit', 'nap'], mutsumi: ['nap'], soyo: ['nap'], renako: ['puzzle', 'nap'], haruna: ['stretch', 'nap'],
  equipment: ['cables'], soundlock: ['soundcheck'], karaoke: ['sing'], studio: ['strings'], dine: ['table'], study: ['books'],
  store: ['boxes'], linen: ['linen'],
  'residential-mutsumi': ['listen'], 'residential-anon': ['show'],
  'soyo-house-foyer': ['shoes'], 'residential-mutsumi-entry': ['shoes'], 'residential-anon-entry': ['shoes'],
  'residential-anon-kitchen': ['table'],
};

const hygieneRoutines = ['toilet', 'hands', 'bath', 'shower', 'wash', 'brush'] as const;
export function isHygieneInteraction(roomId: string, interactionId: string): boolean {
  return hygieneRoutines.some(key => interactionId === roomId + '-' + key);
}

export const studioPracticeId = 'residential-mutsumi-studio-strings';

// Original observations keep their IDs and effects when the furnishing gets its own room.
export const furnishingRooms: Readonly<Record<string, string>> = {
  'residential-tomori-observe': 'residential-tomori-entry',
  'residential-rana-observe': 'residential-rana-engawa',
  'residential-nyamu-observe': 'residential-nyamu-bed2',
  'residential-marina-observe': 'residential-marina-kit',
  'residential-margo-observe': 'residential-margo-kit',
  'residential-arisa-observe': 'residential-arisa-entry',
  'residential-leia-observe': 'residential-leia-deck',
  'koko-stream-corner': 'koko-old-house-study',
  'nikaido-garden-view': 'nikaido-house-engawa',
  'nikaido-katana-observe': 'nikaido-house-tatami',
  'nikaido-kendo-practice': 'nikaido-house-tatami',
  'ouzuka-dress-observe': 'ouzuka-residence-salon',
  'sena-kitchen-help': 'sena-family-home-kit',
  'koyanagi-cos-observe': 'koyanagi-home-bed2',
};

const furnishingRoutines: Record<string, (keyof typeof routines)[]> = {
  'residential-nyamu-bed2': ['makeup'], 'koyanagi-home-bed2': ['dress'],
  'residential-tomori-bed2': ['notes', 'nap'], 'residential-taki-bed1': ['score','nap'],
};
const roomUses: Record<string, (keyof typeof routines)[]> = {
  entry: ['shoes'], kit: ['table'], bed1: ['nap'], bed2: ['nap'], bed3: ['nap'], guest: ['bed', 'nap'], loft: ['nap'],
  main: ['lounge'], living: ['lounge'], garden: ['breeze'], deck: ['breeze'], engawa: ['breeze'], bal: ['breeze'],
  office: ['books'], library: ['books'], salon: ['lounge'], tatami: ['lounge'],
};
export function homeRoomActivities({ room, plan }: HomeRoom): InteriorInteraction[] {
  const extra = plan.address === plan.id;
  const keys = activitiesByRoom[room.id] ?? furnishingRoutines[room.id] ?? activitiesByRoom[room.key] ??
    (extra && room.name === '书房' ? ['books'] as const : extra ? roomUses[room.key] : undefined) ?? [];
  return keys.map((key, index) => {
    const routine: Routine = routines[key];
    const effects = [['精力', routine.energyDelta], ['精神', routine.moraleDelta], ['压力', routine.stressDelta]] as const;
    const details = effects.flatMap(([label, amount]) => amount ? [label + (amount > 0 ? ' +' : ' ') + amount] : []);
    if (key === 'strings') details.push('积累乐器熟练度');
    const base = { ...routine, id: room.id + '-' + key, x: index ? 2 : -1, z: 2,
      description: [routine.minutes + ' 分钟', ...details].join(' · '), prompt: routine.result };
    return key === 'nap' ? { ...base, bedSleep: true as const, label: '上床睡觉', description: '选定睡眠时长和起床时间。' } : base;
  });
}

export const relocatedHomeActivities: Record<string, InteriorInteraction[]> = {
  'residential-anon-entry': [{
    id: 'residential-anon-observe', label: '对着全身镜试背吉他', description: '对着玄关镜调整琴包背带，试一试肩上的松紧。',
    x: -2.5, z: .4, minutes: 5, energyDelta: -1, moraleDelta: 2,
    result: '在玄关对着全身镜调好琴包背带，两边肩膀终于一样高了。', prompt: '你在千早家玄关调整了琴包的背带。',
  }],
  'residential-mutsumi-bal': [{
    id: 'wakaba-tend-vines', label: '照料阳台的黄瓜架', description: '沿着竹架扶好藤蔓，给花箱浇水。',
    x: 0, z: -2.6, minutes: 10, energyDelta: -1, result: '给若叶家阳台的黄瓜浇了水，扶正垂下的藤蔓。',
    prompt: '照料花箱已经花去十分钟。睦是否正在身旁、是否愿意递来黄瓜，以本轮在场与赠礼记录为准。',
  }],
  'soyo-house-kitchen': [{
    id: 'soyo-brew-tea', label: '冲泡伯爵红茶', description: '在岛台泡一壶伯爵红茶，点上木质调香氛，慢慢喝完。',
    x: 3.8, z: -1.4, minutes: 20, energyDelta: 8, moraleDelta: 10, stressDelta: -12, healthDelta: 2,
    result: '在料理岛台冲泡了一壶伯爵红茶，伴着木质香氛小口慢饮，紧绷的肩膀渐渐放松下来。',
    prompt: '你在长崎家厨房泡了红茶，伴随香氛休息了二十分钟。',
  }],
  'soyo-house-terrace': [{
    id: 'soyo-window-view', label: '在露台吹风看街景', description: '在栏杆边歇一会儿，看看目白台和池袋的街景。',
    x: 0, z: -2, minutes: 10, energyDelta: 2, stressDelta: -4,
    result: '靠着露台栏杆吹了一会儿风，看着车流从街角拐过去。', prompt: '在长崎家的观景露台歇了十分钟。',
  }],
  'amaori-family-home-dining': [{
    id: 'amaori-tea-rest', label: '在餐桌旁喝茶休息', description: '靠着餐椅休息 25 分钟，恢复至多 6 点精力。',
    x: 1.5, z: -.4, minutes: 25, energyDelta: 6,
    result: '在甘织家餐桌旁喝茶休息了一会儿。', prompt: '你在甘织家餐桌旁喝茶休息了二十五分钟。',
  }],
  'amaori-family-home-entry': [{
    id: 'amaori-mirror-check', label: '对镜整理穿搭', description: '在玄关的全身镜前整理衣领和头发。',
    x: 2, z: 1, minutes: 5, energyDelta: 0, moraleDelta: 2,
    result: '在出门前对着玄关镜抚平衣领，理好了头发。', prompt: '在甘织家玄关整理好了仪容。',
  }],
};
