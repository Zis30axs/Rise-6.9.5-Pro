import { estateRooms } from './tsurumaki-estate';
import { campusRoomNotice, campusWorkshops } from './campus-originals';
import { schoolCorridors, schoolRoomById } from './high-schools';
import { campusActivityEffects, universityBuildings, roomIds } from './university-campus';
import { EDOGAWA, shopDescription } from './edogawa';
import { SOYO_BEDROOM, SOYO_FOYER, SOYO_HOME, homeRoom, homeRooms } from './home-floor-plan';
import { leisureVenues } from './leisure-data';
import { HOTELS, hotelForRoom } from './hotels';
import { furnishingRooms, homeRoomActivities, relocatedHomeActivities } from './home-room-activities';
import { allHousings } from './majo-housing';
import { wakabaEntrance } from './highland';
import venues from './affinity-venues.json' with { type: 'json' };
import { sceneLandmarks } from '../frontend/scene-layout';
import type { SceneMovementWorld } from '../frontend/scene-movement';
import type { InteriorRestRecord, InteriorStudyRecord, WorldState } from '../frontend/types';
import type { ProtagonistId } from './dual-protagonists';
import { GYM_DESCRIPTION, GYM_ID, GYM_LABEL, GYM_PARENT_ID } from './neighborhood-gym';
import { MARGO_CAFE_LOCATION_ID, MARGO_CAFE_ROOM_ID } from './margo-cafe-venue';
import { budokan, budokanHall } from './budokan';
import { CIRCLE_CAFE_ROOM_ID, CIRCLE_LOCATION_ID, CIRCLE_STAFF_NAME, CIRCLE_STUDIO_ROOM_ID, attachCircleBorrowedInteractions } from './circle-venue';

export const INTERIOR_ENTRANCE_RANGE = 5;
export const INTERIOR_INTERACTION_RANGE = 3;
export interface InteriorObstacle {
  id: string;
  kind: 'bed' | 'desk' | 'shelf' | 'board' | 'wardrobe' | 'podium' | 'piano';
  minX: number; maxX: number; minZ: number; maxZ: number;
}
export const BED_SLEEP_ACTIVITY_ID = 'bed-sleep';

export interface InteriorInteraction {
  /** Player-facing sleep access, unlike collision bounds of the same name. */
  bedSleep?: true;
  id: string; label: string; description: string;
  x: number; z: number; minutes: number; energyDelta: number;
  balanceDelta?: number;
  healthDelta?: number;
  stressDelta?: number;
  moraleDelta?: number;
  result: string; prompt: string;
}
export type BassPracticeMode = 'fingering' | 'score';
export const soyoBassPractice = {
  id: 'soyo-bass-practice', label: '练习贝斯与低音提琴', description: '练 35 分钟指法或照谱弹奏，积累乐器熟练度；照谱练习也计入基础乐理。',
  x: -2.4, z: 1.4, minutes: 35, energyDelta: -6, moraleDelta: 12, stressDelta: -10,
  result: '在安静的高层公寓里抱起贝斯专注练习了三十五分钟，低沉平稳的弦音让心绪逐渐沉淀。',
  prompt: '你在长崎家高层公寓练了三十五分钟贝斯。请承接日记中本次练习的方式与实际收获。'
} as const satisfies InteriorInteraction;
export const BASS_SCORE_THEORY_POINTS = 7;

export const sakikoPianoPractice = {
  id: 'toyokawa-piano-practice', label: '弹钢琴', description: '练 25 分钟钢琴，累积乐器熟练度，放松一下。',
  x: -1.4, z: -2.8, minutes: 25, energyDelta: -4, moraleDelta: 6, stressDelta: -8,
  result: '在丰川家会客厅弹了二十五分钟钢琴。',
  prompt: '祥子在丰川家会客厅弹了二十五分钟钢琴。按日记里已结算的效果接着写。',
} as const satisfies InteriorInteraction;

export interface BedRestOption extends InteriorInteraction {
  minMinutes: number;
  maxMinutes: number;
}
export interface StudyDurationOption {
  id: string;
  label: string;
  minMinutes: number;
  maxMinutes: number;
}
export interface CampusInterior {
  /** A contained novel scene can be open to the sky. */
  outdoors?: boolean;
  privateHome?: boolean;
  doorLabel?: string;
  id: string; label: string; description: string; parentLocationId: string;
  entrance: { x: number; z: number; yaw: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawn: { x: number; z: number; yaw: number };
  obstacles: readonly InteriorObstacle[];
  interactions: readonly InteriorInteraction[];
}

const bounds = { minX: -6, maxX: 6, minZ: -5, maxZ: 5 };
const spawn = { x: 0, z: 3.8, yaw: 0 };
const bedRestAnchor = { x: -2.3, z: -1 };

/** Explicit local choices; selecting one never prepares or requests a story turn. */
export const bedRestOptions: readonly BedRestOption[] = [
  { id: 'dorm-rest-short', label: '短休', description: '随机休息 15–30 分钟，按实际时长恢复至多 6–12 点精力。', ...bedRestAnchor, minMinutes: 15, maxMinutes: 30, minutes: 15, energyDelta: 6, result: '在宿舍床上完成了短休。', prompt: '' },
  { id: 'dorm-rest-medium', label: '中休', description: '随机休息 1–2 小时，按实际时长恢复至多 24–48 点精力。', ...bedRestAnchor, minMinutes: 60, maxMinutes: 120, minutes: 60, energyDelta: 24, result: '在宿舍床上完成了中休。', prompt: '' },
  { id: 'dorm-rest-long', label: '长休', description: '随机休息 7–9 小时，精力恢复至 100。', ...bedRestAnchor, minMinutes: 420, maxMinutes: 540, minutes: 480, energyDelta: 100, result: '在宿舍床上完成了长休。', prompt: '' },
];

/** Shared by classroom revision and library study; only explicit selection samples time. */
export const studyDurationOptions: readonly StudyDurationOption[] = [
  { id: 'study-short', label: '短时学习', minMinutes: 15, maxMinutes: 30 },
  { id: 'study-medium', label: '中时学习', minMinutes: 60, maxMinutes: 120 },
  { id: 'study-long', label: '长时学习', minMinutes: 120, maxMinutes: 240 },
];
export function isStudyInteraction(id: string | null | undefined): boolean {
  return id === 'classroom-notes' || id === 'study-focus' || id === 'study-reading';
}
export function getStudyEnergyCost(minutes: number): number {
  return Math.ceil(minutes / 6);
}

/** High-pressure office work is lucrative briefly but cannot be repeated at maximum stress. */
export const MLM_WORK_STRESS_LIMIT = 70;
export function getMlmWorkBlockedReason(interaction: Pick<InteriorInteraction, 'id' | 'balanceDelta'>, stress: number): string | null {
  if (!interaction.id.startsWith('mlm-') || !interaction.balanceDelta || interaction.balanceDelta <= 0) return null;
  return stress >= MLM_WORK_STRESS_LIMIT ? `压力过高（${stress}/100），先休息到 ${MLM_WORK_STRESS_LIMIT} 以下再工作。` : null;
}

const residentialRooms: CampusInterior[] = allHousings.flatMap(home => {
  if (!home.visit) return [];
  const { x, z, feature, detail = home.description } = home.visit;
  return [{
    privateHome: true, id: home.interiorId, label: home.label, description: home.description,
    parentLocationId: home.parentLocationId, entrance: { x, z, yaw: 0 }, bounds, spawn,
    obstacles: [{ id: home.id + '-table', kind: 'desk', minX: -3.5, maxX: -1.8, minZ: -2, maxZ: -.9 }],
    interactions: home.id === 'residential-anon' ? [] : [{
      id: home.id + '-observe', label: '看看' + feature, description: detail,
      x: -2.5, z: .4, minutes: 0, energyDelta: 0, result: detail, prompt: detail,
    }],
  }];
});

/** Locations shared by movement, deterministic state and rendering. */
const campusInteriorRooms: readonly CampusInterior[] = [
  ...estateRooms.map(room => ({ ...room, bounds, spawn })),
  ...leisureVenues.map(({locationId: id, label, description}, i) => ({
    id, label, description, parentLocationId: 'commercial',
    entrance: { x: i ? 206 : 186, z: i ? 162 : 137, yaw: 0 }, bounds, spawn, obstacles: [], interactions: [],
  })),
  { id: EDOGAWA, label: '江户川乐器店', parentLocationId: 'downtown', description: shopDescription,
    entrance: { x: 78, z: 160, yaw: 0 }, bounds, spawn,
    obstacles: [{ id: 'edogawa-workbench', kind: 'desk', minX: 2.8, maxX: 5, minZ: -4, maxZ: -2 },
      { id: 'edogawa-counter', kind: 'desk', minX: -4.5, maxX: -.8, minZ: -3, maxZ: -1.8 }], interactions: [] },
  ...residentialRooms,
  {
    id: 'clinic', label: '街区全科诊所', parentLocationId: 'commercial',
    description: '风堇的门诊里设有候诊区、问诊桌和茶歇角。侧廊尽头的一扇门通往她的起居室。',
    entrance: { x: 173, z: 135, yaw: 0 }, bounds, spawn, obstacles: [], interactions: [],
  },
  {
    privateHome: true, doorLabel: '若叶家', id: 'residential-mutsumi', label: '若叶家·起居室', parentLocationId: 'highland',
    description: '沿玄关进入起居室，推拉窗外是朝南的阳台。木栏杆下的花箱搭着黄瓜架，几朵小黄花藏在叶子里。',
    entrance: wakabaEntrance, bounds, spawn,
    obstacles: [{ id: 'wakaba-planters', kind: 'shelf', minX: -2.8, maxX: 2.8, minZ: -4.6, maxZ: -3.7 }],
    interactions: [],
  },
  {
    id: MARGO_CAFE_ROOM_ID, label: '玛格咖啡馆', parentLocationId: MARGO_CAFE_LOCATION_ID,
    description: '宝生玛格经营的街边咖啡馆。柜台旁摆着咖啡器具与当日甜点，窗边有可坐下喝茶、阅读或画画的小桌；南侧店门通向露台。',
    entrance: { x: 48, z: 55.5, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'margo-cafe-counter', kind: 'desk', minX: -2.2, maxX: 2.2, minZ: -4, maxZ: -2.8 },
      { id: 'margo-cafe-window-table', kind: 'desk', minX: -5.4, maxX: -4, minZ: -1, maxZ: 1.4 },
      { id: 'margo-cafe-cup-shelf', kind: 'shelf', minX: 4.4, maxX: 5.4, minZ: -4.2, maxZ: -2.2 },
    ],
    interactions: [
      { id: 'margo-cafe-menu', label: '看看今日菜单', description: '看看玛格写下的饮品与甜点菜单，不自动点单或领取物品。',
        x: 0, z: -1.8, minutes: 0, energyDelta: 0, result: '看了看柜台上的今日菜单，没有点单或取走物品。', prompt: '你已看过玛格咖啡馆的菜单，没有点单或取走物品。若要买杯装饮品，须使用菜单中的 buy 放入背包，不能凭正文凭空获得。' },
      { id: 'margo-cafe-window-seat', label: '在窗边坐一会儿', description: '安静坐 15 分钟，恢复至多 3 点精力；不会自动获得餐点。',
        x: -3.2, z: 1, minutes: 15, energyDelta: 3, result: '在玛格咖啡馆窗边坐了一会儿，看着露台与街道。', prompt: '你已在玛格咖啡馆窗边坐了十五分钟，程序已推进时间并恢复至多三点精力；没有自动消费、领取餐点或改变人际关系。' },
      { id: 'margo-cafe-cup-display', label: '看看杯具陈列', description: '观察柜台旁的杯具与咖啡器具，不进入工作区或取用店内物品。',
        x: 3.3, z: -1.6, minutes: 0, energyDelta: 0, result: '看过杯具陈列，没有取用店内物品或进入工作区。', prompt: '你已观察玛格咖啡馆的杯具与咖啡器具，没有取用物品；玛格及来客只知道自己当面看到或听到的内容。' },
    ],
  },
  {
    id: 'dorm-room', label: '学生宿舍', parentLocationId: 'dorm',
    description: '床铺和书桌围着中央过道，门外是共用的洗面间。',
    entrance: { x: -49, z: -6.5, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'dorm-bed', kind: 'bed', minX: -5.5, maxX: -3.4, minZ: -3.8, maxZ: -0.2 },
      { id: 'dorm-desk', kind: 'desk', minX: 3, maxX: 5.4, minZ: -3.8, maxZ: -2.4 },
      { id: 'dorm-wardrobe', kind: 'wardrobe', minX: 4, maxX: 5.4, minZ: 0.5, maxZ: 2.5 },
    ],
    interactions: [
      // Retain the original completed-activity metadata for existing 1.3.0 saves.
      { id: 'dorm-rest', bedSleep: true, label: '上床睡觉', description: '选定睡眠时长和起床时间。', ...bedRestAnchor, minutes: 30, energyDelta: 12, result: '在宿舍床边休息了半小时。', prompt: '' },
      { id: 'dorm-desk', label: '整理书桌', description: '整理学习用品 20 分钟，精力 -3、压力 -4、精神 +3。', x: 2, z: -2, minutes: 20, energyDelta: -3, result: '在宿舍书桌旁整理了学习用品。', prompt: '' },
      { id: 'dorm-wardrobe', label: '收拾换季衣物', description: '把常穿的衣物留在好取的一层。', x: 3, z: 1.8, minutes: 10, energyDelta: -1, result: '整理了宿舍的换季衣物。', prompt: '' },
    ],
  },
  {
    id: 'classroom', label: '公共教室', parentLocationId: 'teaching',
    description: '黑板两侧摆着小组拼桌，窗外是教学广场。',
    entrance: { x: 0, z: -38, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'classroom-board', kind: 'board', minX: -4, maxX: 4, minZ: -4.7, maxZ: -4.5 },
      { id: 'classroom-podium', kind: 'podium', minX: -1, maxX: 1, minZ: -4, maxZ: -3.5 },
      { id: 'classroom-desk-nw', kind: 'desk', minX: -4.4, maxX: -2, minZ: -2, maxZ: -0.9 },
      { id: 'classroom-desk-ne', kind: 'desk', minX: 2, maxX: 4.4, minZ: -2, maxZ: -0.9 },
      { id: 'classroom-desk-sw', kind: 'desk', minX: -4.4, maxX: -2, minZ: 0.6, maxZ: 1.7 },
      { id: 'classroom-desk-se', kind: 'desk', minX: 2, maxX: 4.4, minZ: 0.6, maxZ: 1.7 },
    ],
    interactions: [
      { id: 'classroom-board', label: '推演板书习题', description: '留在黑板前，把没写完的推导补上。', x: 0, z: -2.9, minutes: 10, energyDelta: -1, result: '在黑板上补完了一道习题。', prompt: '' },
      { id: 'classroom-notes', label: '温习笔记', description: '在课桌旁温习 30 分钟，消耗 5 点精力。', x: 1.3, z: -1.5, minutes: 30, energyDelta: -5, result: '在公共教室温习了笔记。', prompt: '' },
      { id: 'classroom-window', label: '排练课堂发言', description: '借窗边的空位，将准备的论点试讲一遍。', x: -5, z: 2.8, minutes: 10, energyDelta: -1, result: '在窗边排练了课堂发言。', prompt: '' },
    ],
  },
  {
    id: 'study-room', label: '图书馆自习室', parentLocationId: 'library',
    description: '长桌临窗，靠墙的书架上放着各学部的参考书。',
    entrance: { x: 0, z: -9, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'study-desk-west', kind: 'desk', minX: -4.8, maxX: -1.2, minZ: -2.8, maxZ: -1.4 },
      { id: 'study-desk-east', kind: 'desk', minX: 1.2, maxX: 4.8, minZ: -2.8, maxZ: -1.4 },
      { id: 'study-shelf-west', kind: 'shelf', minX: -5.5, maxX: -4.4, minZ: 0.5, maxZ: 3 },
      { id: 'study-shelf-north', kind: 'shelf', minX: -3.5, maxX: 3.5, minZ: -4.6, maxZ: -3.8 },
    ],
    interactions: [
      { id: 'study-focus', label: '专注自习', description: '在自习桌旁学习 30 分钟，消耗 5 点精力。', x: 0, z: -2, minutes: 30, energyDelta: -5, result: '在图书馆自习室专注学习了半小时。', prompt: '' },
      { id: 'study-reading', label: '选书阅读', description: '带一本参考书到窗边，选好今天要读的科目和时长。', x: -3.4, z: 1.8, minutes: 0, energyDelta: 0, result: '在图书馆书架旁选择了阅读方向。', prompt: '' },
      { id: 'study-shelf', label: '检索参考文献', description: '沿书脊索引找出课题需要的几本参考书。', x: -3.4, z: 1.8, minutes: 10, energyDelta: -1, result: '记下了参考书的索书号。', prompt: '' },
      { id: 'study-window', label: '写文献摘要', description: '在窗边把刚读完的文章压成一页摘要。', x: 4.6, z: 2.9, minutes: 15, energyDelta: -1, result: '写完了一页文献摘要。', prompt: '' },
    ],
  },
  {
    privateHome: true, doorLabel: '长崎家', id: SOYO_HOME, label: '长崎家高层公寓', parentLocationId: 'downtown',
    description: '位于目白台与池袋交界高地的豪华高层塔楼公寓复式户。挑高宽敞的落地窗外可俯瞰都市天际线，室内设有整洁考究的开放式料理岛台与厨房、原木长餐桌、木质香氛扩香器与素世练习贝斯和低音提琴的音乐角落；忙于公司事务的母亲长崎夫人常在餐桌上留下字迹娟秀的便签与生活费，清晨或夜晚归家时也会在此饮茶小憩。',
    entrance: { x: -76, z: 158, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'soyo-sofa', kind: 'bed', minX: -5.0, maxX: -2.2, minZ: -3.6, maxZ: -1.8 },
      { id: 'soyo-kitchen', kind: 'shelf', minX: 2.6, maxX: 5.5, minZ: -4.5, maxZ: -2.6 },
      { id: 'soyo-bass-corner', kind: 'piano', minX: -5.4, maxX: -3.6, minZ: 0.4, maxZ: 2.4 },
      { id: 'soyo-dining-table', kind: 'desk', minX: 0.4, maxX: 2.8, minZ: -0.6, maxZ: 1.2 },
    ],
    interactions: [
      soyoBassPractice,
      { id: 'soyo-mother-note', label: '查看妈妈留下的便签与家计簿', description: '在原木餐桌旁查看母亲长崎夫人留下的手写便签、家用信封与花瓶插花（10 分钟），精神 +5，压力 -4。',
        x: 1.6, z: 2.2, minutes: 10, energyDelta: 0, moraleDelta: 5, stressDelta: -4,
        result: '翻看了原木餐桌上母亲留下的娟秀便签与整齐备好的生活费信封，字里行间满是忙碌却温柔的叮嘱。',
        prompt: '你在餐桌旁查看了母亲长崎夫人留下的便签与家计安排，程序已推进 10 分钟。请结合母亲当前是否在家如实描写。' },
      { id: 'soyo-mother-chat', label: '与妈妈共度居家茶歇', description: '在客餐厅与难得在家的母亲共饮热茶、聊聊近况或整理家务（25 分钟），精力 +10，精神 +14，压力 -16，健康 +3。',
        x: -0.8, z: -0.8, minutes: 25, energyDelta: 10, moraleDelta: 14, stressDelta: -16, healthDelta: 3,
        result: '在温暖柔和的客餐厅灯光下度过了宁静的茶歇时光，空旷的房间里多了一份难得的家庭温度。',
        prompt: '你在长崎家高层公寓度过了二十五分钟的居家茶歇时光，程序已恢复精力并缓解压力。请结合长崎夫人当前是否在场如实叙述母女相处或居家心境。' },
      { id: 'soyo-sofa-rest', label: '在落地窗沙发小憩', description: '靠在米白色转角沙发上安静小憩（30 分钟），恢复至多 12 点精力，精神 +6，压力 -8。',
        x: -3.4, z: -0.8, minutes: 30, energyDelta: 12, moraleDelta: 6, stressDelta: -8,
        result: '在柔软的米白色转角沙发上安静小憩了半小时，疲惫消散了不少。',
        prompt: '你在长崎家高层公寓的转角沙发上休息了半小时，程序已推进 30 分钟并恢复精力。' },
    ],
  },
  {
    id: SOYO_FOYER, label: '长崎家 · 玄关', parentLocationId: 'downtown',
    description: '电梯厅隔在大门外。玄关摆着换鞋凳和伞架，沿短廊走几步就是客餐厅。',
    entrance: { x: -76, z: 158, yaw: 0 }, bounds, spawn, obstacles: [],
    interactions: [{
      id: 'soyo-foyer-umbrella', label: '看看玄关', description: '看看门边的换鞋凳和伞架。',
      x: -1.8, z: 1.7, minutes: 0, energyDelta: 0,
      result: '看了看玄关的换鞋凳和伞架。', prompt: '你看过长崎家的玄关。没有取走物品。人物是否在场以当前场景为准。',
    }],
  },
  {
    id: SOYO_BEDROOM, label: '长崎家 · 素世的卧室', parentLocationId: 'downtown',
    description: '顺着室内楼梯上楼便是素世的房间。书桌靠窗，床边叠着一条薄毯。',
    entrance: { x: -76, z: 158, yaw: 0 }, bounds, spawn,
    obstacles: [{ id: 'soyo-bedroom-bed', kind: 'bed', minX: -5, maxX: -2.6, minZ: -3.7, maxZ: -1 }],
    interactions: [{
      id: 'soyo-bedroom-desk', label: '整理书桌', description: '花 10 分钟收好桌上的谱纸和笔。',
      x: 2.2, z: -1.8, minutes: 10, energyDelta: -1, stressDelta: -2,
      result: '把书桌上的谱纸理齐，收好了笔。', prompt: '素世在自己卧室整理了十分钟书桌，时间和状态已经结算。',
    }],
  },
  {
    privateHome: true, doorLabel: '丰川家', id: 'toyokawa-house', label: '丰川家会客厅', parentLocationId: 'downtown',
    description: '丰川家位于市中心。这里是入门后的会客与钢琴区域。祥子与家族正尝试修复关系。',
    entrance: { x: 50, z: 222, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'toyokawa-piano', kind: 'piano', minX: -5.2, maxX: -2.2, minZ: -3.8, maxZ: -2.1 },
      { id: 'toyokawa-bookcase', kind: 'shelf', minX: 4.4, maxX: 5.4, minZ: -2.7, maxZ: 2.4 },
    ],
    interactions: [
      sakikoPianoPractice,
      { id: 'toyokawa-room-observe', label: '查看会客厅', description: '观察会客区与书架，不翻找私人信件。',
        x: 3.4, z: 1.4, minutes: 0, energyDelta: 0, result: '看过了会客厅的陈设和书架，未获取私人物品。', prompt: '已观察会客厅，没有自动搜查私人区域、阅读秘密文件或推进家族关系。' },
    ],
  },
  {
    privateHome: true, id: 'kiyoaki-house', label: '清告家', parentLocationId: 'downtown',
    description: '丰川清告住在目白台附近的一处小公寓。室内简洁安静，客厅连着一间可供祥子留宿的小房间；祥子可自由往来丰川宅邸与清告家两地。',
    entrance: { x: 64, z: 196, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'kiyoaki-sofa', kind: 'bed', minX: -4.8, maxX: -2.4, minZ: -3.4, maxZ: -1.6 },
      { id: 'kiyoaki-table', kind: 'desk', minX: 0.4, maxX: 2.6, minZ: 0.4, maxZ: 1.8 },
      { id: 'kiyoaki-shelf', kind: 'shelf', minX: 3, maxX: 5.4, minZ: -4.2, maxZ: -2.6 },
    ],
    interactions: [
      { id: 'kiyoaki-room-observe', label: '看看清告家的客厅', description: '观察客厅与留宿小房间的陈设，不翻看父亲的私人物品。',
        x: 0, z: -2, minutes: 0, energyDelta: 0, result: '看了看清告家客厅与留宿小房间的陈设，没有动用父亲的私人物品。', prompt: '你已在清告家观察客厅与留宿小房间的陈设，没有翻看丰川清告的私人物品，也没有替父女安排任何决定。请基于在场事实叙述。' },
      { id: 'kiyoaki-sofa-rest', label: '在沙发上休息', description: '在客厅沙发上休息 30 分钟，恢复至多 6 点精力。',
        x: -3.4, z: -0.8, minutes: 30, energyDelta: 6, result: '在清告家的沙发上休息了半小时。', prompt: '你在清告家的沙发上休息了半小时，程序已推进 30 分钟并恢复至多 6 点精力。' },
    ],
  },
  {
    privateHome: true, id: 'nanoka-honoka-home', label: '黑部姐妹的家', parentLocationId: 'home',
    description: '杂司谷住宅区的黑部家公寓，奈叶香和已大学毕业的姐姐穗奈香住在这里。客厅连着厨房与书架，走廊通向她们各自的卧室。',
    entrance: { x: -203, z: 130, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'kurobe-living-sofa', kind: 'bed', minX: -5.3, maxX: -2.6, minZ: -3.7, maxZ: -2.1 },
      { id: 'kurobe-kitchen', kind: 'shelf', minX: 3.4, maxX: 5.5, minZ: -4.5, maxZ: -2.8 },
      { id: 'kurobe-table', kind: 'desk', minX: -0.5, maxX: 1.8, minZ: -1.1, maxZ: 0.5 },
    ],
    interactions: [
      { id: 'kurobe-living-room', label: '在客厅坐一会儿', description: '在客厅坐15分钟，恢复至多3点精力；不自动让任何住户到场。',
        x: -3.2, z: 0.8, minutes: 15, energyDelta: 3, result: '在黑部家的客厅休息了十五分钟。',
        prompt: '你在黑部姐妹家客厅休息了十五分钟，游戏已推进时间并恢复至多三点精力。住户是否在家以真实日程为准；不擅自获得她们的秘密。' },
      { id: 'kurobe-bookshelf', label: '看看书架', description: '看看公共书架，不擅自翻看姐妹的私人文件。',
        x: 3.3, z: 0.8, minutes: 0, energyDelta: 0, result: '看了看公共书架，没有动用私人资料。',
        prompt: '你只是浏览了黑部家客厅的公共书架，没有擅自查看奈叶香或穗奈香的私人文件，也没有获得额外情报。' },
    ],
  },
  {
    privateHome: true, id: 'emma-yuki-home', label: '艾玛与月代雪的家', parentLocationId: 'home',
    description: '两人共同居住的现代公寓客餐厅。料理台、沙发与阅读角在同一空间。',
    entrance: { x: -190, z: 130, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'emma-home-sofa', kind: 'bed', minX: -4.6, maxX: -2.2, minZ: -3.4, maxZ: -1.8 },
      { id: 'emma-home-kitchen', kind: 'shelf', minX: 2.6, maxX: 5.5, minZ: -4.4, maxZ: -2.4 },
      { id: 'emma-home-table', kind: 'desk', minX: 0.2, maxX: 2.4, minZ: 0.2, maxZ: 1.6 },
    ],
    interactions: [
      { id: 'emma-home-window', label: '看看窗外', description: '观察窗外街区与室内光线，不消耗时间或精力。',
        x: -5, z: 2.8, minutes: 0, energyDelta: 0, result: '在窗边看了一会儿街区，没有改变位置或时间。', prompt: '你在艾玛与月代雪家的窗边观察街区，没有消耗时间或精力。请基于已保存的在场事实叙述。' },
      { id: 'emma-home-sofa', label: '在沙发休息', description: '休息 30 分钟，恢复至多 6 点精力。',
        x: -3.2, z: -1.2, minutes: 30, energyDelta: 6, result: '在沙发上休息了半小时。', prompt: '你在沙发上休息了半小时，程序已推进 30 分钟并恢复至多 6 点精力。' },
    ],
  },
  {
    privateHome: true, id: 'koko-old-house', label: '泽渡家老宅', parentLocationId: 'home',
    description: '远离校园的老式住宅客厅。旧家具与直播设备共处一室。',
    entrance: { x: -178, z: 146, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'koko-sofa', kind: 'bed', minX: -4.8, maxX: -2.4, minZ: -3.2, maxZ: -1.6 },
      { id: 'koko-shelf', kind: 'shelf', minX: 3, maxX: 5.4, minZ: -4.2, maxZ: -2.6 },
      { id: 'koko-desk', kind: 'desk', minX: 0.4, maxX: 2.6, minZ: 0.4, maxZ: 1.8 },
    ],
    interactions: [
      { id: 'koko-stream-corner', label: '看看直播角', description: '观察直播设备与背景布置，不打开直播。',
        x: 4, z: -1.4, minutes: 0, energyDelta: 0, result: '看了看直播角与设备，没有开播或改动设置。', prompt: '你看了看老宅里的直播角和设备，没有开播、更改设置或替可可发言。' },
      { id: 'koko-tea', label: '在旧客厅坐一会儿', description: '坐 20 分钟，恢复至多 4 点精力。',
        x: -3.4, z: -0.8, minutes: 20, energyDelta: 4, result: '在旧客厅的沙发上坐了一会儿。', prompt: '你在老宅旧客厅坐了一会儿，程序已推进 20 分钟并恢复至多 4 点精力。' },
    ],
  },
  {
    privateHome: true, id: 'nikaido-house', label: '二阶堂家', parentLocationId: 'downtown',
    description: '市中心的传统日式宅邸：榻榻米和室、可望见庭院的缘侧、入鞘武士刀刀架与练剑空间。',
    entrance: { x: 20, z: 208, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'nikaido-katana-rack', kind: 'shelf', minX: 4.2, maxX: 5.6, minZ: -4.2, maxZ: -2.4 },
      { id: 'nikaido-low-table', kind: 'desk', minX: -2.2, maxX: 0.8, minZ: -0.6, maxZ: 1.4 },
      { id: 'nikaido-veranda', kind: 'board', minX: -5.6, maxX: -3.2, minZ: -4.8, maxZ: -4.1 },
    ],
    interactions: [
      { id: 'nikaido-katana-observe', label: '看看刀架', description: '观察入鞘武士刀与刀架，不拔出或挥舞。',
        x: 4.6, z: -1.6, minutes: 0, energyDelta: 0, result: '观察了刀架上入鞘的武士刀，没有触碰或拔出。', prompt: '你观察了二阶堂家刀架上入鞘的武士刀，没有拔出、挥舞或改变物品状态。请保持尊重与克制。' },
      { id: 'nikaido-tatami-rest', label: '在和室休息', description: '在榻榻米上休息 30 分钟，恢复至多 6 点精力。',
        x: 2.8, z: 2.6, minutes: 30, energyDelta: 6, result: '在榻榻米和室里安静休息了半小时。', prompt: '你在二阶堂家的榻榻米和室里休息了半小时，程序已推进 30 分钟并恢复至多 6 点精力。' },
      { id: 'nikaido-garden-view', label: '看看庭院', description: '在缘侧观察庭院 10 分钟，不推动时间线以外的行动。',
        x: -4.4, z: -3.2, minutes: 10, energyDelta: 0, result: '在缘侧看了一会儿庭院。', prompt: '你在二阶堂家的缘侧观察庭院，程序已推进 10 分钟。请基于眼前的庭院与室内事实叙述，不虚构人物在场。' },
      { id: 'nikaido-kendo-practice', label: '在练剑空间练习', description: '练习 45 分钟，消耗 8 点精力并小幅恢复精神；不使用真刃。',
        x: 0.4, z: -3.4, minutes: 45, energyDelta: -8, result: '在练剑空间完成了四十五分钟的基础练习，没有使用入鞘的武士刀。', prompt: '你在二阶堂家的练剑空间完成了四十五分钟基础练习，程序已扣除 8 点精力。你没有拔出刀架上的武士刀，也没有替任何人安排对练。' },
    ],
  },
  {
    privateHome: true, id: 'anan-noa-milia-home', label: '安安、诺亚与米莉亚的住处', parentLocationId: 'junction',
    description: '三人合住的普通客餐厅，留有画笔、画纸与可以各自安静待着的角落。',
    entrance: { x: -3, z: 45, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'anan-table', kind: 'desk', minX: -2.4, maxX: 1.6, minZ: -1.2, maxZ: 1.2 },
      { id: 'anan-sofa', kind: 'bed', minX: 2.8, maxX: 5.4, minZ: -3.8, maxZ: -2.2 },
      { id: 'anan-art-corner', kind: 'shelf', minX: -5.4, maxX: -3.6, minZ: -4.2, maxZ: -2.8 },
    ],
    interactions: [
      { id: 'anan-art-corner', label: '看看画具', description: '观察画纸与画笔，不擅自使用他人物品。',
        x: -4.4, z: -1.8, minutes: 0, energyDelta: 0, result: '看了看画具和画纸，没有取用。', prompt: '你观察了共用住处的画具与画纸，没有取用或移动他人物品。' },
      { id: 'anan-shared-sofa', label: '在公共区坐一会儿', description: '坐 25 分钟，恢复至多 5 点精力。',
        x: 4, z: -1.4, minutes: 25, energyDelta: 5, result: '在公共区坐了一会儿。', prompt: '你在安安、诺亚与米莉亚的公共区坐了一会儿，程序已推进 25 分钟并恢复至多 5 点精力。' },
    ],
  },
  {
    privateHome: true, id: 'majo-highrise-home', label: '雪莉与汉娜的住处', parentLocationId: 'commercial',
    description: '池袋商业区高层住宅的客餐厅，落地窗外是街区夜景。',
    entrance: { x: 193, z: 124, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'highrise-sofa', kind: 'bed', minX: -4.8, maxX: -2.2, minZ: -3.4, maxZ: -1.6 },
      { id: 'highrise-kitchen', kind: 'shelf', minX: 2.8, maxX: 5.4, minZ: -4.4, maxZ: -2.6 },
      { id: 'highrise-table', kind: 'desk', minX: 0.2, maxX: 2.2, minZ: 0.4, maxZ: 1.8 },
    ],
    interactions: [
      { id: 'highrise-window', label: '看看街景', description: '观察落地窗外的池袋街景，不消耗时间或精力。',
        x: -5.2, z: 2.6, minutes: 0, energyDelta: 0, result: '在高层的落地窗前看了看池袋街景。', prompt: '你在池袋商业区高层住宅的落地窗前观察街景，没有消耗时间或精力。' },
      { id: 'highrise-rest', label: '在客厅休息', description: '休息 30 分钟，恢复至多 6 点精力。',
        x: -3.4, z: -1, minutes: 30, energyDelta: 6, result: '在高层客厅休息了半小时。', prompt: '你在池袋商业区高层住宅的客厅休息了半小时，程序已推进 30 分钟并恢复至多 6 点精力。' },
    ],
  },
  {
    privateHome: true, id: 'majo-studio', label: '单身公寓', parentLocationId: 'city-park',
    description: '床、厨房与一张小桌组成的单身公寓室内。',
    entrance: { x: 207, z: -174, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'studio-bed', kind: 'bed', minX: -5, maxX: -2.8, minZ: -3.8, maxZ: -1.2 },
      { id: 'studio-kitchen', kind: 'shelf', minX: 3.2, maxX: 5.4, minZ: -4.2, maxZ: -2.4 },
      { id: 'studio-desk', kind: 'desk', minX: 1.2, maxX: 3.2, minZ: 0.8, maxZ: 2.2 },
    ],
    interactions: [
      { id: 'studio-window', label: '看看窗外', description: '观察公寓窗外的城市公园方向，不消耗时间或精力。',
        x: -5.2, z: 2.6, minutes: 0, energyDelta: 0, result: '在单身公寓的窗边看了看外头的公园方向。', prompt: '你在单身公寓的窗边观察窗外，没有消耗时间或精力。' },
      { id: 'studio-rest', bedSleep: true, label: '上床睡觉', description: '选定睡眠时长和起床时间。',
        x: -3.8, z: -0.6, minutes: 30, energyDelta: 6, result: '在床边休息了半小时。', prompt: '你在单身公寓的床边休息了半小时，程序已推进 30 分钟并恢复至多 6 点精力。' },
    ],
  },
  {
    privateHome: true, id: 'amaori-family-home', label: '甘织家住宅', parentLocationId: 'home',
    description: '杂司谷住宅街中充满生活气息的甘织家一户建客厅。沙发前摆着玲奈子常玩的家用主机与电视，餐厅连着母亲美代子下厨的开放式厨房，二楼通向玲奈子与妹妹遥奈各自的房间。',
    entrance: { x: -184, z: 148, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'amaori-sofa', kind: 'bed', minX: -4.8, maxX: -2.4, minZ: -3.2, maxZ: -1.6 },
      { id: 'amaori-kitchen', kind: 'shelf', minX: 3, maxX: 5.4, minZ: -4.2, maxZ: -2.6 },
      { id: 'amaori-table', kind: 'desk', minX: 0.4, maxX: 2.6, minZ: 0.4, maxZ: 1.8 },
    ],
    interactions: [
      { id: 'amaori-sofa-game', label: '在客厅打会儿游戏', description: '在沙发上打 30 分钟家用机游戏，消耗 2 点精力并放松心情。',
        x: -3.4, z: -0.8, minutes: 30, energyDelta: -2, moraleDelta: 5, result: '在甘织家客厅沙发上打了半小时游戏。', prompt: '你在甘织家客厅沙发上打了半小时游戏，程序已推进 30 分钟并扣除 2 点精力。请根据在场人物与日常氛围继续叙述。' },
    ],
  },
  {
    privateHome: true, id: 'ouzuka-residence', label: '王冢家宅邸', parentLocationId: 'downtown',
    description: '目白台高地的王冢家豪宅会客室与内庭回廊。高挑的落地窗映出修剪整齐的玫瑰庭院，室内陈列着「Queen Rose」当季高定礼服与精致茶具。',
    entrance: { x: 24, z: 210, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'ouzuka-rack', kind: 'shelf', minX: 4.2, maxX: 5.6, minZ: -4.2, maxZ: -2.4 },
      { id: 'ouzuka-table', kind: 'desk', minX: -2.2, maxX: 0.8, minZ: -0.6, maxZ: 1.4 },
      { id: 'ouzuka-veranda', kind: 'board', minX: -5.6, maxX: -3.2, minZ: -4.8, maxZ: -4.1 },
    ],
    interactions: [
      { id: 'ouzuka-salon-tea', label: '在会客室品红茶小憩', description: '在会客室安静休息 30 分钟，恢复至多 6 点精力。',
        x: 2.8, z: 2.6, minutes: 30, energyDelta: 6, result: '在王冢家会客室品茶休息了半小时。', prompt: '你在王冢家会客室休息了半小时，程序已推进 30 分钟并恢复至多 6 点精力。' },
      { id: 'ouzuka-dress-observe', label: '欣赏高定礼服陈列', description: '观察「Queen Rose」礼服与画册，不消耗时间或精力。',
        x: 4.6, z: -1.6, minutes: 0, energyDelta: 0, result: '欣赏了王冢家陈列的当季礼服与时尚画册。', prompt: '你观察了王冢家陈列的礼服与画册，未消耗时间或精力。' },
    ],
  },
  {
    privateHome: true, id: 'sena-family-home', label: '濑名家住宅', parentLocationId: 'home',
    description: '杂司谷安静街区的濑名家公寓客餐厅。开放式厨房收拾得温馨整洁，沙发旁放着广树与桔平的掌机和绘本。',
    entrance: { x: -186, z: 132, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'sena-sofa', kind: 'bed', minX: -4.6, maxX: -2.2, minZ: -3.4, maxZ: -1.8 },
      { id: 'sena-kitchen', kind: 'shelf', minX: 2.6, maxX: 5.5, minZ: -4.4, maxZ: -2.4 },
      { id: 'sena-table', kind: 'desk', minX: 0.2, maxX: 2.4, minZ: 0.2, maxZ: 1.6 },
    ],
    interactions: [
      { id: 'sena-sofa-rest', label: '在客厅沙发小憩', description: '休息 30 分钟，恢复至多 6 点精力。',
        x: -3.2, z: -1.2, minutes: 30, energyDelta: 6, result: '在濑名家温暖的客厅沙发上休息了半小时。', prompt: '你在濑名家客厅沙发上休息了半小时，程序已推进 30 分钟并恢复至多 6 点精力。' },
      { id: 'sena-kitchen-help', label: '在厨房打下手', description: '在厨房帮忙整理餐具与茶点 20 分钟，消耗 2 点精力。',
        x: 4, z: -1.2, minutes: 20, energyDelta: -2, result: '在濑名家厨房帮忙整理了餐具与点心。', prompt: '你在濑名家厨房帮忙整理了二十分钟，程序已推进 20 分钟并扣除 2 点精力。' },
      { id: 'sena-living-observe', label: '看看弟弟们的掌机与绘本', description: '观察茶几上的游戏机与家庭合照，不消耗时间或精力。',
        x: 1.3, z: -0.4, minutes: 0, energyDelta: 0, result: '观察了濑名家茶几上的掌机与温馨合照。', prompt: '你观察了濑名家客厅的陈设，未消耗时间或精力。' },
    ],
  },
  {
    privateHome: true, id: 'koto-apartment', label: '琴家公寓', parentLocationId: 'commercial',
    description: '神田川至池袋方向的单元公寓室内。靠墙的整面书架按作家姓氏整齐排列着厚厚的文学文库本，窗边茶几上放着阅读灯与书签。',
    entrance: { x: 199, z: 130, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'koto-sofa', kind: 'bed', minX: -4.8, maxX: -2.2, minZ: -3.4, maxZ: -1.6 },
      { id: 'koto-bookshelf', kind: 'shelf', minX: 2.8, maxX: 5.4, minZ: -4.4, maxZ: -2.6 },
      { id: 'koto-table', kind: 'desk', minX: 0.2, maxX: 2.2, minZ: 0.4, maxZ: 1.8 },
    ],
    interactions: [
      { id: 'koto-bookshelf-browse', label: '浏览满墙的文库本', description: '安静翻阅书架上的文学藏书 20 分钟，消耗 2 点精力。',
        x: 3.4, z: -1.4, minutes: 20, energyDelta: -2, result: '在琴家公寓书架前安静翻阅了二十分钟文库本。', prompt: '你在琴家公寓翻阅了二十分钟藏书，程序已推进 20 分钟并扣除 2 点精力。' },
      { id: 'koto-sofa-rest', label: '在窗边沙发休息', description: '休息 30 分钟，恢复至多 6 点精力。',
        x: -3.4, z: -1, minutes: 30, energyDelta: 6, result: '在琴家公寓的窗边沙发上安静休息了半小时。', prompt: '你在琴家公寓休息了半小时，程序已推进 30 分钟并恢复至多 6 点精力。' },
      { id: 'koto-window-observe', label: '看看窗边阅读角', description: '观察阅读灯与书签陈设，不消耗时间或精力。',
        x: -5.2, z: 2.6, minutes: 0, energyDelta: 0, result: '观察了琴家公寓窗边的阅读角。', prompt: '你观察了琴家公寓窗边的阅读角，未消耗时间或精力。' },
    ],
  },
  {
    privateHome: true, id: 'koyanagi-home', label: '小柳家住宅', parentLocationId: 'junction',
    description: '西早稻田／高田街区的小柳家室内与香穗的 Cosplay 制作空间。衣架上挂着精心缝制的角色服与假发托，桌边摆着缝纫机、布料色卡与环形补光灯。',
    entrance: { x: 3, z: 51, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'koyanagi-table', kind: 'desk', minX: -2.4, maxX: 1.6, minZ: -1.2, maxZ: 1.2 },
      { id: 'koyanagi-sofa', kind: 'bed', minX: 2.8, maxX: 5.4, minZ: -3.8, maxZ: -2.2 },
      { id: 'koyanagi-cos-rack', kind: 'shelf', minX: -5.4, maxX: -3.6, minZ: -4.2, maxZ: -2.8 },
    ],
    interactions: [
      { id: 'koyanagi-cos-observe', label: '看看 Cosplay 工作台与道具', description: '观察制作中的 Cos 服与假发架，不消耗时间或精力。',
        x: -4.4, z: -1.8, minutes: 0, energyDelta: 0, result: '观察了小柳家房间里的 Cosplay 服装架与缝纫工作台。', prompt: '你观察了小柳家房间里的 Cosplay 工作台与服装架，未消耗时间或精力。' },
      { id: 'koyanagi-room-rest', label: '在房间沙发休息', description: '休息 25 分钟，恢复至多 5 点精力。',
        x: 4, z: -1.4, minutes: 25, energyDelta: 5, result: '在小柳家房间沙发上休息了一会儿。', prompt: '你在小柳家房间沙发上休息了二十五分钟，程序已推进 25 分钟并恢复至多 5 点精力。' },
    ],
  },
  {
    id: 'livehouse', label: 'Live House 演出现场', parentLocationId: 'grand-commercial',
    description: '汇聚专业声光音响的大型 Live House 演出现场。正前方是阶梯表演舞台，配备架子鼓、监听音箱与麦克风；台下是观众摇滚池。这里是举办专场演出、乐队排练与音乐交流的核心据点。',
    entrance: { x: -155, z: -135, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'livehouse-stage', kind: 'podium', minX: -5.5, maxX: 5.5, minZ: -4.8, maxZ: -2.0 },
      { id: 'livehouse-drums', kind: 'piano', minX: -1.5, maxX: 1.5, minZ: -4.5, maxZ: -2.5 },
      { id: 'livehouse-amps-left', kind: 'shelf', minX: -5.2, maxX: -3.5, minZ: -4.2, maxZ: -2.2 },
      { id: 'livehouse-amps-right', kind: 'shelf', minX: 3.5, maxX: 5.2, minZ: -4.2, maxZ: -2.2 },
    ],
    interactions: [
      { id: 'livehouse-booking', label: '预约开办 Livehouse', description: '预约舞台档期与声光设备，开办专场演出。除祥子与素世外，其他主角必须选修音乐专业。',
        x: -3.2, z: -1.2, minutes: 30, energyDelta: -5, result: '演出预约已写入名录与日历。', prompt: '只依据已保存的乐队、成员和具体时间描述本次演出预约，不得补造档期。' },
      { id: 'livehouse-create-band', label: '创建乐队', description: '在 Livehouse 音乐名录中登记并组建新乐队。除祥子与素世外，其他主角必须选修音乐专业。',
        x: 3.2, z: -1.2, minutes: 20, energyDelta: -3, result: '乐队名称与已确认成员已写入名录。', prompt: '只依据已保存的乐队名录描述登记，不得自动增加成员。' },
      { id: 'livehouse-rehearsal', label: '舞台试音排练', description: '在舞台上调试监听音响与乐器并排练 25 分钟，消耗 5 点精力。',
        x: 0, z: -1.5, minutes: 25, energyDelta: -5, result: '在 Live House 舞台上完成了认真的乐器调试与试音排练。', prompt: '你在 Live House 舞台上完成了排练试音。' },
      { id: 'livehouse-stage-observe', label: '观察舞台音响与灯光', description: '环视舞台灯光轨道、返听音箱与观众池，不消耗时间或精力。',
        x: 0, z: 1.5, minutes: 0, energyDelta: 0, result: '仔细观察了 Live House 的舞台灯光布局与返听系统。', prompt: '你在 Live House 台下观察了舞台与设备布局。' },
    ],
  },
  {
    id: GYM_ID, label: GYM_LABEL, parentLocationId: GYM_PARENT_ID,
    description: GYM_DESCRIPTION,
    entrance: { x: -226, z: -153, yaw: 0 }, bounds, spawn, obstacles: [], interactions: [],
  },
  {
    id: 'ktv-lounge', label: 'KTV 娱乐包厢', parentLocationId: 'grand-commercial',
    description: '大型商业综合体内的豪华 KTV 娱乐包厢。舒适的环形皮质沙发围绕着长茶几，点歌触控屏与无线麦克风摆在桌上；正前方的大屏幕泛着柔和的霓虹氛围光。',
    entrance: { x: -205, z: -135, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'ktv-sofa', kind: 'bed', minX: -5.2, maxX: -2.2, minZ: -3.8, maxZ: -1.8 },
      { id: 'ktv-table', kind: 'desk', minX: -1.8, maxX: 2.2, minZ: -1.2, maxZ: 1.2 },
      { id: 'ktv-screen', kind: 'board', minX: -4.2, maxX: 4.2, minZ: -4.8, maxZ: -4.4 },
    ],
    interactions: [
      { id: 'ktv-sing', label: '点歌欢唱练声', description: '在包厢里痛快唱歌 40 分钟，消耗 4 点精力，放松身心。',
        x: 0, z: 2.2, minutes: 40, energyDelta: -4, result: '在 KTV 包厢里拿起麦克风尽情欢唱，心情格外舒畅。', prompt: '你在 KTV 包厢里唱了四十分钟歌，程序已扣除 4 点精力。' },
      { id: 'ktv-drink', label: '挑选软饮果盘', description: '享用包厢饮品与小吃点心（15 分钟）。',
        x: 2.8, z: 0.2, minutes: 15, energyDelta: 0, result: '在 KTV 包厢享用了清凉饮品与点心。', prompt: '你在 KTV 包厢里享用了饮品和小吃。' },
      { id: 'ktv-rest', label: '在沙发仰头小憩', description: '靠在包厢沙发上休息 20 分钟，恢复至多 6 点精力。',
        x: -3.6, z: -1.0, minutes: 20, energyDelta: 6, result: '在 KTV 包厢舒适的沙发上放松休息了二十分钟。', prompt: '你在 KTV 包厢沙发上休息了二十分钟，程序已恢复至多 6 点精力。' },
      { id: 'ktv-observe', label: '看看点歌系统', description: '浏览点歌机上的热榜曲目与伴奏音轨，不消耗时间或精力。',
        x: 0, z: 2.8, minutes: 0, energyDelta: 0, result: '查看了 KTV 点歌机界面的热门新歌榜单。', prompt: '你查看了 KTV 点歌机界面。' },
    ],
  },
  {
    id: 'legal-office', label: '枫庭律师事务所', parentLocationId: 'grand-commercial',
    description: '新宿商务楼里的律师事务所。接待台旁陈列着案件卷宗，玻璃会议室里摆着证物白板与模拟法庭席位，工作由持证律师指导。',
    entrance: { x: -145, z: -158, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'legal-office-case-board', kind: 'board', minX: -5, maxX: -2.5, minZ: -4.8, maxZ: -4.4 },
      { id: 'legal-office-case-table', kind: 'desk', minX: -1.8, maxX: 2.0, minZ: -2.2, maxZ: -0.9 },
      { id: 'legal-office-shelf', kind: 'shelf', minX: 4.5, maxX: 5.5, minZ: -3, maxZ: 1 },
    ],
    interactions: [],
  },
  {
    id: 'court-hearing', label: '审判法庭 · 公开法庭', parentLocationId: 'courthouse',
    description: '法官在正面的审判席主持庭审。民事案件由原告、被告及其代理律师陈述和举证，刑事案件由检察官提出指控，辩护律师为被告辩护。书记员在审判席前记录，后排设有公众旁听席。',
    entrance: { x: -20, z: 94, yaw: -1.571 }, bounds, spawn: { x: 0, z: 3.5, yaw: 0 },
    obstacles: [
      { id: 'court-judge-bench', kind: 'podium', minX: -4.5, maxX: 4.5, minZ: -4.7, maxZ: -3.4 },
      { id: 'court-witness-stand', kind: 'podium', minX: -5.0, maxX: -3.0, minZ: -2.7, maxZ: -1.6 },
      { id: 'court-claimant-desk', kind: 'desk', minX: -4.1, maxX: -1.0, minZ: -0.8, maxZ: 0.1 },
      { id: 'court-defendant-desk', kind: 'desk', minX: 1.0, maxX: 4.1, minZ: -0.8, maxZ: 0.1 },
      { id: 'court-gallery-left', kind: 'desk', minX: -4.4, maxX: -0.8, minZ: 2.0, maxZ: 2.7 },
      { id: 'court-gallery-right', kind: 'desk', minX: 0.8, maxX: 4.4, minZ: 2.0, maxZ: 2.7 },
    ],
    interactions: [],
  },
  {
    id: 'mlm-office', label: '启航商贸（传销咨询）', parentLocationId: 'grand-commercial',
    description: '商务写字楼高层的商贸咨询办公室。墙上贴满业绩龙虎榜与金字塔分销架构图，茶水桌上堆着宣讲手册与空白加盟合同，空气中弥漫着急功近利的焦躁氛围。',
    entrance: { x: -150, z: -170, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'mlm-board', kind: 'board', minX: -3.5, maxX: 3.5, minZ: -4.8, maxZ: -4.5 },
      { id: 'mlm-desk', kind: 'desk', minX: -2.0, maxX: 2.0, minZ: -1.8, maxZ: -0.5 },
      { id: 'mlm-shelf', kind: 'shelf', minX: 4.2, maxX: 5.4, minZ: -3.0, maxZ: 0.0 },
    ],
    interactions: [
      { id: 'mlm-phone-sales', label: '拨打推销拉人电话', description: '对着客户名单拨打电销拉人入伙（40 分钟），收入 1600 日元，精力 -12，压力 +25，精神 -10。',
        x: -3.0, z: 0.8, minutes: 40, energyDelta: -12, balanceDelta: 1600, stressDelta: 25, moraleDelta: -10,
        result: '在工位上机械地拨打推销拉人电话，承受着客户的斥责与内心的煎熬。',
        prompt: '你在启航商贸工位上拨打了四十分钟推销电话，通过推销分成获得 1600 日元，身心承受了极大的心理压力。' },
      { id: 'mlm-attend-rally', label: '参加财富早会动员', description: '参加洗脑动员早会（30 分钟），领取早会津贴 600 日元，精力 -6，压力 +20，精神 -6。',
        x: 0, z: 1.5, minutes: 30, energyDelta: -6, balanceDelta: 600, stressDelta: 20, moraleDelta: -6,
        result: '在狂热而诡异的口号声中熬过了早会动员，领到了参会津贴。',
        prompt: '你在启航商贸参加了半小时财富动员大会，在高分贝口号中获得 600 日元参会津贴，精神极度紧绷压抑。' },
      { id: 'mlm-fold-flyers', label: '装订宣讲材料与合同', description: '在长桌旁装订传销话术手册与加盟合同（25 分钟），手工费 800 日元，精力 -8，压力 +15，精神 -5。',
        x: 2.8, z: 1.0, minutes: 25, energyDelta: -8, balanceDelta: 800, stressDelta: 15, moraleDelta: -5,
        result: '快速装订了厚厚一叠话术材料与空白合同，赚得手工劳务费。',
        prompt: '你在会议桌旁装订了二十五分钟传销宣讲材料，获得 800 日元手工费，看着合同上的暴利陷阱感到焦虑不安。' },
      { id: 'mlm-observe-board', label: '观察黑板上的分销图', description: '端详写字板上密密麻麻的层级金字塔与提成机制，不消耗时间或精力。',
        x: 0, z: -3.2, minutes: 0, energyDelta: 0,
        result: '端详了白板上的层级提成图，对这种击鼓传花的运作机制有了直观认识。',
        prompt: '你仔细观察了启航商贸白板上的分销层级图，未消耗时间或精力。' },
    ],
  },
  {
    id: 'takao-onsen', label: '极乐汤温泉会馆', parentLocationId: 'takao-mountain',
    description: '位于高尾山麓的日式温泉休养会馆。原木格栅与石质露天汤池被翠竹环绕，白雾袅袅，温热天然泉水散发着淡淡的矿物清香。',
    entrance: { x: 45, z: -155, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'onsen-bath', kind: 'bed', minX: -5.2, maxX: -1.2, minZ: -4.5, maxZ: -1.5 },
      { id: 'onsen-bench', kind: 'desk', minX: 1.5, maxX: 4.8, minZ: -3.5, maxZ: -1.5 },
      { id: 'onsen-rack', kind: 'shelf', minX: 3.5, maxX: 5.2, minZ: 0.5, maxZ: 3.5 },
    ],
    interactions: [
      { id: 'onsen-relax', label: '露天温汤浸泡', description: '在露天温汤中浸泡 40 分钟，消耗 850 日元，精力 +30，健康 +20，精神 +18，压力 -35。',
        x: -0.7, z: -3.0, minutes: 40, energyDelta: 30, balanceDelta: -850, healthDelta: 20, moraleDelta: 18, stressDelta: -35,
        result: '浸泡在温润的天然汤泉中，周身毛孔舒张，寒气与酸痛一扫而空。',
        prompt: '你在高尾山麓极乐汤温泉享受了舒适的露天温泉，身体机能显著改善。' },
      { id: 'onsen-footbath', label: '山泉露天足汤', description: '坐在长凳边享受免费足汤小憩 20 分钟，精力 +10，健康 +5，精神 +8，压力 -15。',
        x: 0.9, z: -2.5, minutes: 20, energyDelta: 10, balanceDelta: 0, healthDelta: 5, moraleDelta: 8, stressDelta: -15,
        result: '将双脚浸入温热的山泉足汤中，暖意顺着小腿蔓延全身。',
        prompt: '你在高尾山温泉足汤边小憩了二十分钟。' },
      { id: 'onsen-rest', label: '休息区躺椅小憩', description: '在榻榻米休息区放松小憩 20 分钟，精力 +8，压力 -10。',
        x: 0, z: 1.5, minutes: 20, energyDelta: 8, balanceDelta: 0, stressDelta: -10,
        result: '在通风舒适的休息区躺椅上安静闭目养神。',
        prompt: '你在温泉休息区静心休养了二十分钟。' },
    ],
  },
  {
    id: 'takao-summit', label: '高尾山顶展望台', parentLocationId: 'takao-mountain',
    description: '海拔599米的高尾山主峰开阔展望台。木质观景步道向外延展，晴空下东京都天际线、筑波山与连绵群山一览无余，山顶立着石质界碑与休息长椅。',
    entrance: { x: 25, z: -215, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'summit-rail', kind: 'board', minX: -5.0, maxX: 5.0, minZ: -4.8, maxZ: -4.2 },
      { id: 'summit-marker', kind: 'podium', minX: -1.0, maxX: 1.0, minZ: -2.0, maxZ: 0.0 },
      { id: 'summit-bench', kind: 'desk', minX: -4.5, maxX: -2.0, minZ: 0.5, maxZ: 2.5 },
    ],
    interactions: [
      { id: 'summit-view', label: '高台极目远眺', description: '站在展望台护栏旁眺望远山天际线（20 分钟），精神 +15，压力 -20，健康 +2。',
        x: 0, z: -3.7, minutes: 20, energyDelta: -2, healthDelta: 2, moraleDelta: 15, stressDelta: -20,
        result: '清风拂过山巅，关东平原的浩瀚全景让人心旷神怡。',
        prompt: '你在高尾山顶展望台远眺群山与城市天际线，心胸开阔，压力全消。' },
      { id: 'summit-breeze', label: '山顶长椅沐风', description: '在山顶木质长椅上吹着清凉山风发呆（15 分钟），精神 +8，压力 -12。',
        x: -1.45, z: 1.5, minutes: 15, energyDelta: 0, moraleDelta: 8, stressDelta: -12,
        result: '坐在山顶长椅上，听着松涛阵阵，呼吸着清澈的山野空气。',
        prompt: '你在高尾山顶长椅上享受清风拂面的宁静时光。' },
    ],
  },
  {
    id: 'takao-teahouse', label: '山间十一丁目茶屋', parentLocationId: 'takao-mountain',
    description: '掩映在古杉林木荫蔽之下的半山腰老铺茶屋。红布长凳摆在展望露台边，炭火烤炉上升起腾腾白烟，烤芝麻三福丸子酱香四溢。',
    entrance: { x: -35, z: -185, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'teahouse-counter', kind: 'desk', minX: -4.5, maxX: -1.5, minZ: -3.5, maxZ: -1.5 },
      { id: 'teahouse-stoves', kind: 'shelf', minX: -4.5, maxX: -2.5, minZ: 0.5, maxZ: 3.5 },
      { id: 'teahouse-seating', kind: 'bed', minX: 1.5, maxX: 4.8, minZ: -2.5, maxZ: 2.5 },
    ],
    interactions: [
      { id: 'teahouse-snack', label: '品尝现烤三福团子', description: '享用炭火现烤的三福芝麻团子与高山煎茶（25 分钟），花费 460 日元，精力 +15，饱腹 +40，精神 +12，压力 -15。',
        x: 0.9, z: 0.0, minutes: 25, energyDelta: 15, balanceDelta: -460, moraleDelta: 12, stressDelta: -15,
        result: '在茶屋长凳上吃下了甜咸适口的现烤三福团子，喝了一大口醇香煎茶，整个人暖融融的。',
        prompt: '你在十一丁目茶屋品尝了著名的烤团子与热茶，补充了充沛体力。' },
      { id: 'teahouse-tea', label: '品饮山泉冷萃煎茶', description: '点一杯清凉甘洌的高山冷萃茶饮（15 分钟），花费 220 日元，精力 +5，精神 +6，压力 -8。',
        x: -0.9, z: -2.5, minutes: 15, energyDelta: 5, balanceDelta: -220, moraleDelta: 6, stressDelta: -8,
        result: '细细品饮冰镇山泉煎茶，茶香清冽回甘。',
        prompt: '你在十一丁目茶屋享用了清凉回甘的冷萃煎茶。' },
    ],
  },
  {
    id: CIRCLE_CAFE_ROOM_ID, label: 'CiRCLE 咖啡厅', parentLocationId: CIRCLE_LOCATION_ID,
    description: `CiRCLE 一楼咖啡厅。柜台后是店员${CIRCLE_STAFF_NAME}，窗边有小桌。菜单只有美式、拿铁和一份甜点，点单由柜台结算。`,
    entrance: { x: -312, z: -157, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'circle-cafe-counter', kind: 'desk', minX: -2.4, maxX: 2.4, minZ: -4.2, maxZ: -2.8 },
      { id: 'circle-cafe-window', kind: 'desk', minX: -5.2, maxX: -3.4, minZ: -1.2, maxZ: 1.6 },
      { id: 'circle-cafe-cups', kind: 'shelf', minX: 3.8, maxX: 5.2, minZ: -3.6, maxZ: -1.6 },
    ],
    interactions: [
      { id: 'circle-cafe-menu', label: '看看咖啡厅小菜单', description: '看看柜台上的美式、拿铁和甜点，不自动点单。',
        x: 0, z: -1.6, minutes: 0, energyDelta: 0, result: '看过 CiRCLE 咖啡厅的小菜单，没有点单。', prompt: '你看过 CiRCLE 咖啡厅的小菜单，没有点单。点单必须使用当前地点列出的服务，付款、时间和身体变化以结算结果为准。' },
      { id: 'circle-cafe-window', label: '在窗边坐一会儿', description: '在窗边坐 15 分钟，恢复至多 3 点精力，不会自动获得饮品。',
        x: -4.2, z: 0.2, minutes: 15, energyDelta: 3, result: '在 CiRCLE 咖啡厅窗边坐了一会儿。', prompt: '你在 CiRCLE 咖啡厅窗边坐了十五分钟，程序已推进时间并恢复至多 3 点精力，没有自动消费。' },
    ],
  },
  {
    id: CIRCLE_STUDIO_ROOM_ID, label: 'CiRCLE 练团室', parentLocationId: CIRCLE_LOCATION_ID,
    description: 'CiRCLE 侧翼的隔音练团室。鼓组、吉他音箱和谱架靠墙摆着，地上留着线材。',
    entrance: { x: -306, z: -153, yaw: 0 }, bounds, spawn,
    obstacles: [
      { id: 'circle-studio-drums', kind: 'piano', minX: -2.2, maxX: 1.2, minZ: -4.2, maxZ: -2.2 },
      { id: 'circle-studio-amps', kind: 'shelf', minX: 3.2, maxX: 5.2, minZ: -3.4, maxZ: -1.2 },
      { id: 'circle-studio-bench', kind: 'desk', minX: -5.2, maxX: -3.2, minZ: 0.4, maxZ: 2.2 },
    ],
    interactions: [
      { id: 'circle-studio-look', label: '看看练团室设备', description: '看看鼓组、音箱和谱架，不自动租用或演出。',
        x: 0, z: -1.2, minutes: 0, energyDelta: 0, result: '看过 CiRCLE 练团室的鼓组、音箱和谱架。', prompt: '你看过 CiRCLE 练团室的设备，没有租用，也没有开始演出。' },
    ],
  },
  {
    id: 'aquarium', label: '阳光水族馆', parentLocationId: 'commercial',
    description: '位于东池袋商业区高层顶部的空中水族馆。深蓝通透的弧形全景大水槽前设有静坐长椅，幽蓝水母发光回廊与露天空中企鹅水槽光影静谧梦幻，是城中极受欢迎的约会与散心去处。',
    entrance: { x: 196, z: 127, yaw: 0 }, bounds, spawn,
    obstacles: [],
    interactions: [
      { id: 'aquarium-bench-rest', label: '在大水槽前长椅静坐', description: '在弧形全景大水槽前的长椅安静坐 20 分钟，仰望鱼群与魔鬼鱼游弋，恢复至多 6 点精力，精神 +8，压力 -12。',
        x: 0, z: -1.2, minutes: 20, energyDelta: 6, moraleDelta: 8, stressDelta: -12,
        result: '在全景大水槽前的长椅上静坐了二十分钟，仰望深蓝水光中缓缓掠过的鱼群。',
        prompt: '你在阳光水族馆的全景大水槽前静坐了二十分钟，程序已推进时间并恢复精力、平复心情。' },
      { id: 'aquarium-jellyfish-observe', label: '驻足凝视发光水母廊', description: '观察柔光中漂浮脉动的海月水母，不消耗时间或精力。',
        x: 2.4, z: -1.0, minutes: 0, energyDelta: 0,
        result: '驻足在幽蓝的水母发光回廊前，静静看着透明伞盖在光影里一张一合。',
        prompt: '你在阳光水族馆的水母回廊前驻足端详，未消耗时间或精力。' },
    ],
  },
  {
    id: budokanHall.id, label: budokanHall.name, description: budokanHall.description,
    parentLocationId: budokan.id, entrance: budokan.scene, bounds, spawn,
    obstacles: [], interactions: [],
  },
];

const existingInteriors = new Map(campusInteriorRooms.map(room => [room.id, room]));
for (const building of universityBuildings) {
  const ids = roomIds(building);
  for (const [index, [name, detail, activity]] of building.rooms.entries()) {
    const id = ids[index];
    const original = existingInteriors.get(id);
    const activities: InteriorInteraction[] = [...(original?.interactions ?? [])].map(activity => {
      const effect = campusActivityEffects[activity.id];
      if (!effect) return activity;
      const minutes = effect.minutes ?? activity.minutes;
      return { ...activity, minutes, energyDelta: effect.subject ? -getStudyEnergyCost(minutes) : effect.energyDelta ?? activity.energyDelta,
        moraleDelta: effect.moraleDelta ?? activity.moraleDelta, stressDelta: effect.stressDelta ?? activity.stressDelta,
        healthDelta: effect.healthDelta ?? activity.healthDelta };
    });
    const add = (key: string, label: string, defaultMinutes: number) => {
      const effect = campusActivityEffects[key];
      const minutes = effect?.minutes ?? defaultMinutes;
      const title = effect?.label ?? label;
      const study = !!effect?.subject || key.endsWith('-practice');
      activities.push({ id: key, label: title, description: detail, x: 0, z: 2.5, minutes,
        energyDelta: study ? -getStudyEnergyCost(minutes) : effect?.energyDelta ?? -Math.ceil(minutes / 8),
        ...(effect?.moraleDelta ? { moraleDelta: effect.moraleDelta } : {}),
        ...(effect?.stressDelta ? { stressDelta: effect.stressDelta } : {}),
        ...(effect?.healthDelta ? { healthDelta: effect.healthDelta } : {}),
        result: `在${name}${title}。`, prompt: '', });
    };
    if (building.major) {
      if (index === 0 || index === 2) add('uni-attend', '参加本节课程', 0);
      if (index === 1) add('uni-homework', activity, 30);
      else if (index === 3) add('uni-group', activity, 30);
      else add(id + '-practice', activity, 20);
    } else if (activity) add(id + '-activity', activity, 20);
    for (const workshop of campusWorkshops.filter(w => w.roomId === id))
      add(workshop.id, workshop.label, workshop.minutes);
    const entrance = original?.entrance ?? existingInteriors.get(building.address)?.entrance ?? { x: building.x, z: building.y, yaw: 0 };
    const notice = campusRoomNotice(id);
    existingInteriors.set(id, { bounds, spawn, obstacles: [], ...original, id, parentLocationId: building.parent,
      label: building.name + ' · ' + name, description: notice ? detail + ' 本周借用登记有' + notice + '。' : detail, entrance, interactions: activities });
  }
}
for (const room of schoolRoomById.values()) {
  const { building, label, detail, effect } = room;
  const minutes = effect === 'training' || effect === 'study' ? 24 : effect === 'music' ? 20 : effect === 'rest' ? 12 : 15;
  const energyDelta = effect === 'training' ? -5 : effect === 'study' || effect === 'music' ? -getStudyEnergyCost(minutes) : effect === 'rest' ? 4 : -1;
  const outcomes = effect === 'training' ? { healthDelta:2, moraleDelta:2, stressDelta:-3 }
    : effect === 'rest' ? { moraleDelta:2, stressDelta:-5 }
    : effect === 'social' ? { moraleDelta:4, stressDelta:-3 }
    : { moraleDelta:2, stressDelta:-2 };
  const [x,z] = building.scene;
  existingInteriors.set(room.id, {
    id:room.id, label:building.school.name+' · '+room.name, description:detail, parentLocationId:building.school.anchor,
    outdoors:room.key==='field'||room.key==='garden', entrance:{x,z,yaw:0}, bounds, spawn,
    obstacles:[], interactions:[{ id:room.id+'-activity', label, description:detail, x:0,z:2.5,minutes,energyDelta,...outcomes,
      result:'完成'+label+'。',prompt:'' }],
  });
}
for (const [id,{building,level}] of schoolCorridors) {
  const [x,z]=building.scene;
  existingInteriors.set(id, {id,label:building.school.name+' · '+(level?'楼梯厅':'走廊'),
    description:'楼梯拐角贴着今日的值日安排，走廊连到各间教室。',
    parentLocationId:building.school.anchor,entrance:{x,z,yaw:0},bounds,spawn,obstacles:[],interactions:[]});
}
const assignedFurnishings = new Map<string, InteriorInteraction[]>();
for (const room of campusInteriorRooms) {
  for (const activity of room.interactions) {
    const destination = furnishingRooms[activity.id];
    if (!destination) continue;
    const list = assignedFurnishings.get(destination) ?? [];
    list.push(activity);
    assignedFurnishings.set(destination, list);
  }
}
for (const place of homeRooms.values()) {
  const { plan, room } = place;
  const address = existingInteriors.get(plan.address)!;
  const interior = existingInteriors.get(room.id) ?? {
    id: room.id, label: plan.name + ' · ' + room.name,
    parentLocationId: address.parentLocationId, entrance: address.entrance,
    outdoors: room.finish === 'deck', bounds, spawn, obstacles: [], interactions: [],
  };
  const activities = [
    ...interior.interactions.filter(item => !furnishingRooms[item.id]),
    ...(assignedFurnishings.get(room.id) ?? []), ...(relocatedHomeActivities[room.id] ?? []),
  ];
  // New floor plans retain their established lounge, gaming and bed-rest choices at the original address.
  if (plan.id !== plan.address || room.id !== plan.address || !activities.some(item => item.minutes > 0)) {
    activities.push(...homeRoomActivities(place));
  }
  existingInteriors.set(room.id, { ...interior, description: room.detail, interactions: activities });
}
// Overseas rooms have local furniture coordinates only. Travel uses their actual
// airport / station ID, never the (0,0) placeholder of an overseas map pin.
for (const hotel of HOTELS) {
  for (const id of [hotel.lobbyId, hotel.roomId, hotel.bathroomId]) {
    const place = homeRoom(id)!;
    const { room } = place;
    const interactions: InteriorInteraction[] = id === hotel.bathroomId ? homeRoomActivities(place) : [];
    if (id === hotel.roomId) interactions.push({
      id: 'dorm-rest', bedSleep: true, label: '上床睡觉', description: '选定客房睡眠时长和当地起床时间。',
      ...bedRestAnchor, minutes: 0, energyDelta: 0, result: '在客房里休息。', prompt: '',
    });
    existingInteriors.set(id, {
      id, label: hotel.name + ' · ' + room.name, description: room.detail,
      parentLocationId: hotel.locationId, entrance: hotel.id === 'hotel-lune' ? { x: 165, z: 140, yaw: 0 } : { x: 0, z: 0, yaw: 0 }, outdoors: false,
      bounds, spawn, obstacles: [], interactions,
    });
  }
}
export const campusInteriors: readonly CampusInterior[] = attachCircleBorrowedInteractions([...existingInteriors.values()]);

// Novel destinations share the save, travel and appointment machinery. Their access
// landmarks are transfer points in the schematic city, not coordinates of the actual venues.
const outingVenues: CampusInterior[] = venues.map(venue => {
  const access = sceneLandmarks.find(landmark => landmark.id === venue.accessLandmark);
  if (!access) throw new Error('未知的小说地点接驳点：' + venue.accessLandmark);
  return {
    id: venue.id, label: venue.label, description: venue.description, outdoors: venue.outdoors,
    parentLocationId: access.id, entrance: { x: venue.entrance?.x ?? access.x, z: venue.entrance?.z ?? access.z, yaw: 0 },
    bounds, spawn, obstacles: [], interactions: [],
  };
});

export const novelScenePlaces = [...campusInteriors, ...outingVenues];
const placesById = new Map(novelScenePlaces.map(place => [place.id, place]));

export function getCampusInterior(id: string | null | undefined): CampusInterior | undefined {
  return id ? placesById.get(id) : undefined;
}

/** Restore historical metadata or the exact, already-settled duration from a saved choice. */
export function getInteriorActivity(room: CampusInterior, id: string | null | undefined, lastRest?: InteriorRestRecord | null, lastStudy?: InteriorStudyRecord | null): InteriorInteraction | undefined {
  const fixed = room.interactions.find(interaction => interaction.id === id);
  if (id === BED_SLEEP_ACTIVITY_ID) {
    const bed = room.interactions.find(item => item.bedSleep);
    if (!bed) return;
    return { ...bed, id, label: '睡眠', minutes: lastRest?.minutes ?? 0, energyDelta: lastRest?.energyRecovered ?? 0,
      result: lastRest ? `在${room.label}睡了 ${lastRest.minutes} 分钟。` : '睡醒了。', prompt: '' };
  }
  if (fixed && isStudyInteraction(fixed.id) && lastStudy?.interactionId === fixed.id) {
    const option = studyDurationOptions.find(option => option.id === lastStudy.optionId);
    if (option) return {
      ...fixed, minutes: lastStudy.minutes, energyDelta: -lastStudy.energyConsumed,
      result: `在${room.label}完成了${fixed.label}（${lastStudy.minutes} 分钟），消耗 ${lastStudy.energyConsumed} 点精力。`,
      prompt: '',
    };
  }
  if (fixed || (room.id !== 'dorm-room' && hotelForRoom(room.id)?.roomId !== room.id)) return fixed;
  const option = bedRestOptions.find(option => option.id === id);
  if (!option) return;
  const bed = room.id === 'dorm-room' ? '宿舍床上' : room.label;
  if (!lastRest || lastRest.optionId !== option.id) return room.id === 'dorm-room' ? option
    : { ...option, result: `在${bed}完成了${option.label}。` };
  return { ...option, minutes: lastRest.minutes, energyDelta: lastRest.energyRecovered, result: `在${bed}${option.label}了 ${lastRest.minutes} 分钟，恢复 ${lastRest.energyRecovered} 点精力。` };
}

export function getInteriorMovementWorld(room: CampusInterior): SceneMovementWorld {
  return { bounds: { ...room.bounds }, colliders: room.obstacles.map(obstacle => ({ ...obstacle, kind: 'box' as const })), surfaces: [] };
}

const protagonistDisplayNames: Record<ProtagonistId, string> = {
  custom: '自定义主角',
  soyo: '长崎素世',
  sakiko: '丰川祥子',
  emma: '樱羽艾玛',
  renako: '甘织玲奈子',
};

export function canManageLivehouseAndBand(state: Pick<WorldState, 'academics'>, owner: ProtagonistId = 'soyo'): { allowed: boolean; reason?: string } {
  if (owner === 'soyo' || owner === 'sakiko') {
    return { allowed: true };
  }
  if (state.academics?.majorId === 'music') {
    return { allowed: true };
  }
  const name = protagonistDisplayNames[owner] ?? owner;
  return {
    allowed: false,
    reason: `除了祥子和素世以外，其他主角（${name}）必须选修音乐专业才能预约开办 Livehouse 和创建乐队。`,
  };
}

