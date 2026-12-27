import musicLore from '../worldbook/poppin-party.json';
import universityLore from '../worldbook/hoshimigaoka-university.json';
import schoolLore from '../worldbook/high-schools.json';
import { highSchools } from '../runtime/high-schools';
import { enabledBandEntries } from '../runtime/band-members';
import { campusIndividuals, campusOrganizations } from '../runtime/campus-originals';
import { campusOriginalBonds } from '../runtime/campus-original-bonds';
import { getAcademicMajor } from '../runtime/academics';
import { enabledProtagonists } from '../runtime/protagonist-world';
import { affinityTier } from '../runtime/affinity-tiers';
import type { ProtagonistId } from '../runtime/dual-protagonists';
import { locations } from '../runtime/model';
import type { CharacterContact, WorldState } from './types';

export type IdentityCardMode = 'student' | 'pass' | 'civil';
export type IdentityCardSide = 'front' | 'back';
export type IdentityPhotoPose = 'standard' | 'smile' | 'shy' | 'stage';
export type { IdentityMeshGroup } from './relationship-facts';

export interface IdentityBondEntry {
  personId: string;
  name: string;
  roleLabel: string;
  affinity: number;
  statusTag: string;
  note: string;
  group?: 'family' | 'campus' | 'mujica' | 'crychic' | 'mygo' | 'legal' | 'social';
}

export interface IdentityEndorsementEntry {
  authority: string;
  scope: string;
  code: string;
  validUntil: string;
}

export interface ResidentIdentityCard {
  id: string;
  personId: string;
  name: string;
  nativeName: string;
  romanizedName: string;
  gender: string;
  birthDate: string;
  zodiac: string;
  bloodType?: string;
  cardSerial: string;
  municipality: string;
  authorityLabel: string;
  categoryBadge: string;
  isExemplar?: boolean;
  schoolOrAffiliation: string;
  gradeOrTitle: string;
  studentNo: string;
  residenceAddress: string;
  anchorZoneId: string;
  anchorZoneLabel: string;
  anchorSpotDetail: string;
  issueDate: string;
  expiryDate: string;
  phoneDisplay: string;
  appaPayHandle: string;
  familySummary: string;
  signatureText: string;
  quote: string;
  traits: string[];
  /** Stage / Band Persona Alternate Mode */
  stageProfile?: {
    bandName: string;
    stageCode: string;
    stageTitle: string;
    instrument: string;
    clearanceLevel: string;
    passSerial: string;
    venueAccess: string[];
    formerBand: string;
    stageQuote: string;
  };
  bonds: IdentityBondEntry[];
  endorsements: IdentityEndorsementEntry[];
  bioParagraphs: string[];
  mrzLine1: string;
  mrzLine2: string;
}

const LOCATION_LABELS: Record<string, string> = {
  gate: '校园南门',
  classroom: '教学楼',
  library: '校园图书馆',
  dorm: '学生宿舍',
  cafe: '商业街咖啡馆',
  bookshop: '街角书店',
  park: '中央公园',
  downtown: '市中心大道',
  toyokawa_mansion: '丰川宅邸'
};

export function resolveLocationName(locationId: string | undefined): string {
  if (!locationId) return '校园图书馆';
  const runtimeMatch = locations.find((item) => item.id === locationId);
  if (runtimeMatch) return runtimeMatch.name;
  return LOCATION_LABELS[locationId] ?? locationId;
}

export const WAKABA_MUTSUMI_CARD: ResidentIdentityCard = {
  id: 'bang-mutsumi',
  personId: 'bang-mutsumi',
  name: '若叶睦',
  nativeName: '若葉 睦',
  romanizedName: 'WAKABA MUTSUMI',
  gender: '女',
  birthDate: '2007.01.14',
  zodiac: '摩羯座',
  cardSerial: '5191-1122-0114-07',
  municipality: '东京都',
  authorityLabel: '住所地区市町村长',
  categoryBadge: '大学生 · 乐团成员',
  isExemplar: false,
  schoolOrAffiliation: '月之森女子学园 高等部毕业 · 星见丘大学',
  gradeOrTitle: '大学生 · 园艺与器乐特长',
  studentNo: 'UNR-2025-0114M',
  residenceAddress: '东京都 高原住宅区 若叶家',
  anchorZoneId: 'library',
  anchorZoneLabel: '校园图书馆',
  anchorSpotDetail: '图书馆东侧绿植花坛与温室角落',
  issueDate: '2025.04.01',
  expiryDate: '2030.03.31',
  phoneDisplay: '080-5191-0114',
  appaPayHandle: 'APPA-MUTSUMI-0114',
  familySummary: '父：若叶（知名喜剧演员） / 母：森美奈美（实力派女演员）',
  signatureText: '若葉 睦',
  quote: '“……黄瓜长得很精神。需要我陪你待一会儿吗？”',
  traits: ['浅灰绿长发 · 琥珀金瞳', '寡言克制 · 敏锐好奇', '园艺与黄瓜栽培', '七弦吉他手', '深层依赖 · 占有欲'],
  stageProfile: {
    bandName: 'Ave Mujica',
    stageCode: 'Mortis / 莫蒂斯',
    stageTitle: '死亡之畏 · 首席七弦吉他手',
    instrument: 'SCHECTER AC-MK/SIG（特制七弦电吉他）',
    clearanceLevel: 'STAGE-S · 全场馆后台直通',
    passSerial: 'AVM-MORTIS-07-0114',
    venueAccess: ['RiNG 地下展演厅 VIP 乐手室', '商业街器乐工坊特约调音台'],
    formerBand: 'CRYCHIC（旧任吉他手）',
    stageQuote: '“上台之后，只要弹好手里的弦就够了。”'
  },
  bonds: [
    {
      personId: 'sakiko',
      name: '丰川祥子',
      roleLabel: '幼时青梅竹马 · Ave Mujica 主脑',
      affinity: 78,
      statusTag: '挚重 · 78',
      note: '自幼在丰川与若叶两家往来中长大，始终默默守望并追随祥子的脚步。',
      group: 'mujica'
    },
    {
      personId: 'soyo',
      name: '长崎素世',
      roleLabel: '月之森旧同窗 · 隐秘依存',
      affinity: 62,
      statusTag: '依存 · 62',
      note: '在月之森与旧团时期深陷彼此的生活，在少言的外表下对素世怀有深层依赖与隐秘的占有欲，不愿素世被新乐队或他人彻底夺走。',
      group: 'crychic'
    },
    {
      personId: 'bang-rana',
      name: '要乐奈',
      roleLabel: '野猫吉他手 · 探索与浓厚兴趣',
      affinity: 54,
      statusTag: '好奇 · 54',
      note: '对乐奈如野猫般自由随性、不受世俗与规矩束缚的姿态抱有浓厚好奇，偶遇时会主动走近、投以注视或分享抹茶甜点。',
      group: 'social'
    },
    {
      personId: 'bang-umiri',
      name: '八幡海铃',
      roleLabel: 'Ave Mujica 贝斯手 · 乐队搭档',
      affinity: 58,
      statusTag: '信赖 · 58',
      note: '排练时少言而默契，常在后台安静分食自种的小黄瓜。',
      group: 'mujica'
    },
    {
      personId: 'bang-uika',
      name: '三角初华',
      roleLabel: 'Ave Mujica 主唱兼吉他 · 暗流同台',
      affinity: 46,
      statusTag: '微妙 · 46',
      note: '舞台双吉他配合娴熟，但在关于祥子的执念与假面剧场的秘密之下，初华表面的温和背后常夹杂着紧绷的试探与暗流。',
      group: 'mujica'
    },
    {
      personId: 'bang-nyamu',
      name: '祐天寺若麦',
      roleLabel: 'Ave Mujica 鼓手 · 剧场共事',
      affinity: 48,
      statusTag: '同台 · 48',
      note: '经常被若麦拉进后台镜头或被调侃演艺世家出身，睦总是安静旁观。',
      group: 'mujica'
    },
    {
      personId: 'bang-tomori',
      name: '高松灯',
      roleLabel: 'CRYCHIC 旧主唱 · 诗集与创可贴',
      affinity: 60,
      statusTag: '守望 · 60',
      note: '虽然不擅言辞，却一直记得灯收集石头与写下歌词时的神情。',
      group: 'crychic'
    },
    {
      personId: 'bang-taki',
      name: '椎名立希',
      roleLabel: 'CRYCHIC 旧鼓手 · RiNG 常客',
      affinity: 52,
      statusTag: '旧识 · 52',
      note: '在 RiNG 或排练室偶遇时立希语气虽然急躁，但彼此都清楚对方的认真。',
      group: 'crychic'
    }
  ],
  endorsements: [
    {
      authority: '东京都高田学区学生事务署',
      scope: '高田·目白大学城跨校图书与温室通行许可',
      code: 'UNR-LIB-0114',
      validUntil: '2026.09.30'
    },
    {
      authority: '高田马场 LIVEHOUSE 联盟',
      scope: '7弦电吉他携行与夜间排练室免检签注',
      code: 'RING-GT7-8841',
      validUntil: '2027.03.31'
    },
    {
      authority: '东京都目白台自治会',
      scope: '若叶宅邸住户身份与园艺花圃认养备案',
      code: 'MJR-RES-0042',
      validUntil: '长期有效'
    }
  ],
  bioParagraphs: [
    '大学生，高中时期就读月之森女子学园，曾与长崎素世同班；如今常驻高田·目白大学城。出身演艺世家，父亲是家喻户晓的喜剧演员若叶，母亲是著名女演员森美奈美。',
    '性格安静克制却绝非被动无为，对外界环境有着敏锐而活跃的探索欲。对如野猫般随性的吉他手要乐奈抱有浓厚兴趣；对长崎素世怀有隐秘的依赖与占有欲。曾担任 CRYCHIC 吉他手，后受丰川祥子之邀加入假面乐队 Ave Mujica，以代号“Mortis”执掌七弦电吉他。'
  ],
  mrzLine1: 'IDJPN519101147<<WAKABA<<MUTSUMI<<<<<<<<<<<<<',
  mrzLine2: '0701148F3003315JPN<<<<<<<<<<UNR20250114M<<08'
};

export const SOYO_IDENTITY_CARD: ResidentIdentityCard = {
  id: 'soyo',
  personId: 'soyo',
  name: '长崎素世',
  nativeName: '長崎 そよ',
  romanizedName: 'NAGASAKI SOYO',
  gender: '女',
  birthDate: '2006.05.27',
  zodiac: '双子座',
  cardSerial: '5191-0819-0527-01',
  municipality: '东京都文京区',
  authorityLabel: '东京都文京区长',
  categoryBadge: '当前主角 · 核心档案',
  schoolOrAffiliation: '月之森女子学园 高等部毕业 · 星见丘大学',
  gradeOrTitle: '大一新生 · 乐队贝斯手',
  studentNo: 'UNR-2025-0527S',
  residenceAddress: '东京都文京区目白台 长崎家高层公寓',
  anchorZoneId: 'downtown',
  anchorZoneLabel: '长崎家高层公寓',
  anchorSpotDetail: '长崎家明亮客厅与露台茶席',
  issueDate: '2025.04.01',
  expiryDate: '2030.03.31',
  phoneDisplay: '080-5191-0527',
  appaPayHandle: 'APPA-SOYO-0527',
  familySummary: '与母亲二人生活于高层公寓，家境优渥，习惯打理日常起居',
  signatureText: '長崎 そよ',
  quote: '“大家能重新聚在一起的话，无论做什么我都会去试。”',
  traits: ['亚麻棕微卷长发', '温柔体贴', '四弦贝斯手', '红茶与烘焙', '执念深沉'],
  stageProfile: {
    bandName: 'MyGO!!!!!',
    stageCode: 'Soyo / 素世',
    stageTitle: '低音支点 · 四弦贝斯手',
    instrument: 'ESP GB Soyo / 四弦贝斯',
    clearanceLevel: 'STAGE-A · 校园及RiNG常驻乐手',
    passSerial: 'MYG-SOYO-05-0527',
    venueAccess: ['RiNG 练习室常驻通行', '大学中庭路演舞台'],
    formerBand: 'CRYCHIC（旧任贝斯手）',
    stageQuote: '“哪怕迷路也没关系，低音会一直托住大家的节奏。”'
  },
  bonds: [
    {
      personId: 'bang-mutsumi',
      name: '若叶睦',
      roleLabel: '月之森同窗 · 内疚与牵挂',
      affinity: 62,
      statusTag: '牵挂 · 62',
      note: '虽然日常仍习惯照顾少言的睦，但经历过退还黄瓜的刺痛后，心中暗藏着未曾说清的内疚与复杂关照。',
      group: 'crychic'
    },
    {
      personId: 'sakiko',
      name: '丰川祥子',
      roleLabel: '旧团同伴 · 微妙和解',
      affinity: 68,
      statusTag: '克制 · 68',
      note: '经历过误会解开后重新接触，在日常中保持着带着一丝尴尬与克制的分寸感。',
      group: 'crychic'
    },
    {
      personId: 'bang-tomori',
      name: '高松灯',
      roleLabel: 'MyGO!!!!! 主唱 · 重要同伴',
      affinity: 80,
      statusTag: '守护 · 80',
      note: '在迷途中重新握住彼此的手，用贝斯声线托起灯的呐喊。',
      group: 'mygo'
    },
    {
      personId: 'bang-anon',
      name: '千早爱音',
      roleLabel: 'MyGO!!!!! 吉他手 · 欢喜冤家',
      affinity: 74,
      statusTag: '默契 · 74',
      note: '表面上常对爱音的随性叹气，实际上早已把她当作不可或缺的伙伴。',
      group: 'mygo'
    },
    {
      personId: 'bang-taki',
      name: '椎名立希',
      roleLabel: 'MyGO!!!!! 鼓手 · 节奏组搭档',
      affinity: 72,
      statusTag: '同伴 · 72',
      note: '同为节奏组支点，虽然偶尔拌嘴但排练时配合极佳。',
      group: 'mygo'
    },
    {
      personId: 'bang-rana',
      name: '要乐奈',
      roleLabel: 'MyGO!!!!! 主音吉他手 · 自由野猫',
      affinity: 68,
      statusTag: '纵容 · 68',
      note: '常备抹茶甜点把随性游荡的乐奈留在排练室，合奏时能稳稳接住她的即兴吉他。',
      group: 'mygo'
    }
  ],
  endorsements: [
    {
      authority: '星见丘大学 教务处',
      scope: '全日制本科生学籍与学生宿舍门禁通行',
      code: 'UNR-STD-0527',
      validUntil: '2029.03.31'
    }
  ],
  bioParagraphs: [
    '举止温婉稳重、待人周到的大小姐，总是以温和的微笑倾听他人烦恼，擅长冲泡红茶与照顾同伴。',
    '在旧乐队 CRYCHIC 解散后曾长久停留在过去的记忆里，如今在大学城中一边修读课程，一边以贝斯手的身份维系着重要的人际纽带。'
  ],
  mrzLine1: 'IDJPN519105271<<NAGASAKI<<SOYO<<<<<<<<<<<<<<',
  mrzLine2: '0605274F3003315JPN<<<<<<<<<<UNR20250527S<<04'
};

export const SAKIKO_IDENTITY_CARD: ResidentIdentityCard = {
  id: 'sakiko',
  personId: 'sakiko',
  name: '丰川祥子',
  nativeName: '豊川 祥子',
  romanizedName: 'TOGAWA SAKIKO',
  gender: '女',
  birthDate: '2007.02.14',
  zodiac: '水瓶座',
  cardSerial: '5191-0902-0214-02',
  municipality: '东京都文京区',
  authorityLabel: '东京都文京区长',
  categoryBadge: '双主角 · 核心档案',
  schoolOrAffiliation: '羽丘女子学园 高等部毕业 · 星见丘大学',
  gradeOrTitle: '大一新生 · 键盘手兼作曲家',
  studentNo: 'UNR-2025-0214K',
  residenceAddress: '东京都文京区目白台 丰川宅邸',
  anchorZoneId: 'downtown',
  anchorZoneLabel: '市中心大道',
  anchorSpotDetail: '丰川宅邸琴房与商业街客服中心',
  issueDate: '2025.04.01',
  expiryDate: '2030.03.31',
  phoneDisplay: '080-5191-0214',
  appaPayHandle: 'APPA-SAKIKO-0214',
  familySummary: '出身丰川财阀本家，历经家庭变故后独自承担生计与乐队企划',
  signatureText: '豊川 祥子',
  quote: '“命运由我自己亲手谱写，绝不向任何人求饶。”',
  traits: ['浅蓝双侧编发披肩长发', '琥珀金瞳', '古典钢琴与作曲', 'Ave Mujica 主脑', '自尊刚毅'],
  stageProfile: {
    bandName: 'Ave Mujica',
    stageCode: 'Oblivionis / 奥布里维奥尼斯',
    stageTitle: '忘却之慈悲 · 键盘手兼总监督',
    instrument: 'Roland V-Combo VR-730 & FA-08 双层舞台键盘',
    clearanceLevel: 'STAGE-S · 乐队制作人最高权限',
    passSerial: 'AVM-OBLIV-01-0214',
    venueAccess: ['所有签约剧场总控台', '丰川本家私人音乐室', 'RiNG 排练厅'],
    formerBand: 'CRYCHIC（创始人兼键盘手）',
    stageQuote: '“欢迎来到 Ave Mujica 的化妆舞会。”'
  },
  bonds: [
    {
      personId: 'bang-mutsumi',
      name: '若叶睦',
      roleLabel: '幼时青梅竹马 · Ave Mujica 吉他手',
      affinity: 78,
      statusTag: '挚重 · 78',
      note: '自幼相识的青梅竹马，也是祥子最信任、最常并肩同行的伙伴。',
      group: 'mujica'
    },
    {
      personId: 'bang-uika',
      name: '三角初华',
      roleLabel: '幼年星光挚友 · Ave Mujica 主唱',
      affinity: 82,
      statusTag: '星光 · 82',
      note: '在夏夜星空下结下深厚羁绊，如今以 Doloris 之名共筑假面舞台。',
      group: 'mujica'
    },
    {
      personId: 'soyo',
      name: '长崎素世',
      roleLabel: 'CRYCHIC 旧友 · 微妙和解',
      affinity: 68,
      statusTag: '克制 · 68',
      note: '解开家变隐情后重新建立联系，深知昔日伤害仍在，在温情中恪守体面分寸。',
      group: 'crychic'
    },
    {
      personId: 'bang-umiri',
      name: '八幡海铃',
      roleLabel: 'Ave Mujica 贝斯手 · 可靠战力',
      affinity: 64,
      statusTag: '器重 · 64',
      note: '以精准冷峻的职业素养支撑着乐队低音与排练秩序。',
      group: 'mujica'
    },
    {
      personId: 'bang-tomori',
      name: '高松灯',
      roleLabel: 'CRYCHIC 旧主唱 · 昔日共鸣',
      affinity: 75,
      statusTag: '旧约 · 75',
      note: '曾最先读懂灯的笔记并邀请她歌唱，那段时光始终留在心底深处。',
      group: 'crychic'
    },
    {
      personId: 'bang-nyamu',
      name: '祐天寺若麦',
      roleLabel: 'Ave Mujica 鼓手 · 商业与舞台',
      affinity: 52,
      statusTag: '磨合 · 52',
      note: '虽历经武道馆揭面风波与商业理念碰撞，但在乐队重组后已形成成熟务实的舞台默契。',
      group: 'mujica'
    }
  ],
  endorsements: [
    {
      authority: '星见丘大学 艺术学部',
      scope: '琴房与录音棚夜间使用特批许可',
      code: 'UNR-MUS-0214',
      validUntil: '2029.03.31'
    }
  ],
  bioParagraphs: [
    '拥有极高古典音乐素养的键盘手与作曲人，谈吐优雅而极具决断力。',
    '在家庭剧变后褪去温室大小姐的生活，一边兼职维持独立生活，一边以代号“Oblivionis”统筹假面乐队 Ave Mujica 的全部词曲与舞台演出。'
  ],
  mrzLine1: 'IDJPN519102142<<TOGAWA<<SAKIKO<<<<<<<<<<<<<<',
  mrzLine2: '0702141F3003315JPN<<<<<<<<<<UNR20250214K<<06'
};

export const EMMA_IDENTITY_CARD: ResidentIdentityCard = {
  id: 'emma',
  personId: 'emma',
  name: '樱羽艾玛',
  nativeName: '桜羽 エマ',
  romanizedName: 'SAKURABA EMMA',
  gender: '女',
  birthDate: '2007.03.05',
  zodiac: '双鱼座',
  bloodType: 'O型',
  cardSerial: '5191-0321-0412-03',
  municipality: '东京都丰岛区',
  authorityLabel: '东京都丰岛区长',
  categoryBadge: '四主角 · 核心档案',
  schoolOrAffiliation: '星见丘大学',
  gradeOrTitle: '大一新生 · 街区法律援助事务所见习',
  studentNo: 'UNR-2025-0321E',
  residenceAddress: '东京都丰岛区杂司谷 与月代雪合住的公寓',
  anchorZoneId: 'classroom',
  anchorZoneLabel: '教学楼',
  anchorSpotDetail: '法学模拟法庭研讨室与街角书店法学专柜',
  issueDate: '2025.04.01',
  expiryDate: '2030.03.31',
  phoneDisplay: '080-5191-0321',
  appaPayHandle: 'APPA-EMMA-0321',
  familySummary: '与挚友橘雪莉及同期研修伙伴在大学城共同推进日常学业与法律委托',
  signatureText: '桜羽 エマ',
  quote: '“只要还有人需要辩护与倾听，我就不会在卷宗前退缩！”',
  traits: ['樱粉短发', '率真热忱', '模拟法庭与辩护', '甜点爱好者', '正义感满溢'],
  bonds: [
    {
      personId: 'majo-yuki',
      name: '月代雪',
      roleLabel: '旧友与合租室友 · 深层牵绊',
      affinity: 84,
      statusTag: '羁绊 · 84',
      note: '牢屋敷时期的挚友，如今在城市公寓中一同生活，彼此最信任的存在。',
      group: 'campus'
    },
    {
      personId: 'majo-sherry',
      name: '橘雪莉',
      roleLabel: '法学事务所搭档 · 推理挚友',
      affinity: 88,
      statusTag: '搭档 · 88',
      note: '无论在模拟法庭还是街区委托中都形影不离的黄金搭档。',
      group: 'legal'
    }
  ],
  endorsements: [
    {
      authority: '星见丘大学法学部与审判法庭',
      scope: '民事与校内争议调解见习旁听及卷宗查阅通行',
      code: 'UNR-LAW-0321',
      validUntil: '2029.03.31'
    }
  ],
  bioParagraphs: [
    '直率开朗、充满行动力的大一新生，对朋友与委托人总是倾尽全力。',
    '课余经常与橘雪莉一同在律师事务所整理案卷、参与模拟法庭与实地调解。'
  ],
  mrzLine1: 'IDJPN519103213<<SAKURABA<<EMMA<<<<<<<<<<<<<<',
  mrzLine2: '0703057F3003315JPN<<<<<<<<<<UNR20250321E<<09'
};

export const RENAKO_IDENTITY_CARD: ResidentIdentityCard = {
  id: 'renako',
  personId: 'renako',
  name: '甘织玲奈子',
  nativeName: '甘織 れな子',
  romanizedName: 'AMAORI RENAKO',
  gender: '女',
  birthDate: '2007.03.03',
  zodiac: '双鱼座',
  bloodType: 'A型',
  cardSerial: '5191-0303-0719-04',
  municipality: '东京都丰岛区',
  authorityLabel: '东京都丰岛区长',
  categoryBadge: '四主角 · 核心档案',
  schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
  gradeOrTitle: '大一新生 · 游戏与家用料理达人',
  studentNo: 'UNR-2025-0303R',
  residenceAddress: '东京都丰岛区杂司谷 甘织家住宅',
  anchorZoneId: 'cafe',
  anchorZoneLabel: '商业街咖啡馆',
  anchorSpotDetail: '商业街咖啡馆靠窗双人座与街区书店漫画区',
  issueDate: '2025.04.01',
  expiryDate: '2030.03.31',
  phoneDisplay: '080-5191-0303',
  appaPayHandle: 'APPA-RENAKO-0303',
  familySummary: '与妹妹甘织遥奈及家人同住，日常活跃于芦谷与大学城朋友圈之间',
  signatureText: '甘織 れな子',
  quote: '“只、只是普通朋友之间的正常出门而已啦，今天也一定要平稳度过！”',
  traits: ['栗粉中长发', '内向努力家', '共情倾听', '主机游戏玩家', '吐槽役体质'],
  bonds: [
    {
      personId: 'watanare-haruna',
      name: '甘织遥奈',
      roleLabel: '至亲妹妹 · 重度姐控',
      affinity: 90,
      statusTag: '亲情 · 90',
      note: '嘴硬吐槽却最崇拜自己的亲妹妹，在背后全力守护着自己的现充生活。',
      group: 'family'
    },
    {
      personId: 'wata-mai',
      name: '王冢真唯',
      roleLabel: '芦谷挚友 · 闪耀焦点',
      affinity: 86,
      statusTag: '挚友 · 86',
      note: '总是被真唯华丽又强势的步调带着走，却也是彼此最看重的人。',
      group: 'campus'
    },
    {
      personId: 'wata-ajisai',
      name: '濑名紫阳花',
      roleLabel: '芦谷同伴 · 治愈天使',
      affinity: 84,
      statusTag: '治愈 · 84',
      note: '只要和温柔的紫阳花聊几句，紧绷的神经就会立刻舒缓下来。',
      group: 'campus'
    }
  ],
  endorsements: [
    {
      authority: '星见丘大学 学生生活课',
      scope: '校园公共空间、图书馆自习室与商业街学生优待通行',
      code: 'UNR-STD-0303',
      validUntil: '2029.03.31'
    }
  ],
  bioParagraphs: [
    '玲奈子想过普通又充实的校园生活。她在人多的时候容易紧张，却很会照顾身边朋友的情绪。',
    '闲暇时喜欢宅家打游戏或陪朋友逛商业街咖啡馆，在安静的同伴面前反而能展现出自然率真的一面。'
  ],
  mrzLine1: 'IDJPN519103034<<AMAORI<<RENAKO<<<<<<<<<<<<<<',
  mrzLine2: '0703035F3003315JPN<<<<<<<<<<UNR20250303R<<02'
};

export function resolveZodiac(month: number, day: number): string {
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return '白羊座';
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return '金牛座';
  if ((month === 5 && day >= 21) || (month === 6 && day <= 21)) return '双子座';
  if ((month === 6 && day >= 22) || (month === 7 && day <= 22)) return '巨蟹座';
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return '狮子座';
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return '处女座';
  if ((month === 9 && day >= 23) || (month === 10 && day <= 23)) return '天秤座';
  if ((month === 10 && day >= 24) || (month === 11 && day <= 22)) return '天蝎座';
  if ((month === 11 && day >= 23) || (month === 12 && day <= 21)) return '射手座';
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return '摩羯座';
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return '水瓶座';
  return '双鱼座';
}

export const HARUNA_IDENTITY_CARD: ResidentIdentityCard = {
  id: 'watanare-haruna',
  personId: 'watanare-haruna',
  name: '甘织遥奈',
  nativeName: '甘織 遥奈',
  romanizedName: 'AMAORI HARUNA',
  gender: '女',
  birthDate: '2009.05.28',
  zodiac: '双子座',
  bloodType: 'A型',
  cardSerial: '5191-0528-0916-08',
  municipality: '东京都丰岛区',
  authorityLabel: '东京都丰岛区长',
  categoryBadge: '高中生 · 亲属档案',
  schoolOrAffiliation: '月之森女子学园 高等部',
  gradeOrTitle: '高等部一年级 · 羽毛球部主力',
  studentNo: 'TSK-2025-0528H',
  residenceAddress: '东京都丰岛区杂司谷 甘织家住宅',
  anchorZoneId: 'park',
  anchorZoneLabel: '中央公园',
  anchorSpotDetail: '神田川绿道羽球场与杂司谷甘织家',
  issueDate: '2025.04.01',
  expiryDate: '2030.03.31',
  phoneDisplay: '080-5191-0528',
  appaPayHandle: 'APPA-HARUNA-0528',
  familySummary: '甘织家次女，与姐姐甘织玲奈子及父母同住，极度维护姐姐',
  signatureText: '甘織 遥奈',
  quote: '“老姐，出门前先把穿搭拍给我检查！”',
  traits: ['粉发活力短马尾', '真·现充少女', '羽毛球部王牌', '重度姐控', '行动力拔群'],
  bonds: [
    {
      personId: 'renako',
      name: '甘织玲奈子',
      roleLabel: '至亲姐姐 · 依赖与极度崇拜',
      affinity: 88,
      statusTag: '羁绊 · 88',
      note: '最崇拜和珍视的人，平日嘴硬吐槽，关键时刻永远毫无保留地站在姐姐身旁。',
      group: 'campus'
    },
    {
      personId: 'watanare-seira',
      name: '鬼瓦星来',
      roleLabel: '月之森同班好友 · 挚友搭档',
      affinity: 78,
      statusTag: '挚友 · 78',
      note: '同为月之森高一学生，一起打球、吃甜点与聊天的默契同伴。',
      group: 'campus'
    },
    {
      personId: 'watanare-mai',
      name: '王冢真唯',
      roleLabel: '姐姐的闪耀恋人 · 相互认可',
      affinity: 70,
      statusTag: '认可 · 70',
      note: '承认真唯对姐姐的热切真心，偶尔会提醒她不要把大狗狗一样的黏人劲弄得老姐太难为情。',
      group: 'campus'
    },
    {
      personId: 'watanare-ajisai',
      name: '濑名紫阳花',
      roleLabel: '温柔治愈的紫阳花姐',
      affinity: 74,
      statusTag: '温和 · 74',
      note: '很喜欢紫阳花温和柔顺的长姐气场，经常受到她的贴心点心照顾。',
      group: 'campus'
    }
  ],
  endorsements: [
    {
      authority: '月之森女子学园 教务处',
      scope: '高中部全日制学籍与体育场馆通行认证',
      code: 'TSK-STD-0528',
      validUntil: '2028.03.31'
    },
    {
      authority: '神田川体育运动联合会',
      scope: '东京都青少年羽毛球竞技排位赛注册签注',
      code: 'BDM-FED-0528',
      validUntil: '2027.03.31'
    }
  ],
  bioParagraphs: [
    '月之森女子学园高等部一年级生，甘织玲奈子的亲妹妹。天生爽朗善交际、行动力极强的活力少女，在校担任羽毛球部王牌主力。',
    '亲手在春假帮家里蹲姐姐完成“现充出道”特训；虽然在家常对沉迷单机游戏的姐姐嘴硬吐槽，实则是无条件崇拜与守护姐姐的重度姐控。'
  ],
  mrzLine1: 'IDJPN519105288<<AMAORI<<HARUNA<<<<<<<<<<<<<',
  mrzLine2: '0905286F3003315JPN<<<<<<<<<<TSK20250528H<<01'
};

const PROTAGONIST_CARDS: Record<Exclude<ProtagonistId, 'custom'>, ResidentIdentityCard> = {
  soyo: SOYO_IDENTITY_CARD,
  sakiko: SAKIKO_IDENTITY_CARD,
  emma: EMMA_IDENTITY_CARD,
  renako: RENAKO_IDENTITY_CARD
};

const BUILTIN_CARDS: Record<string, ResidentIdentityCard> = {
  'bang-mutsumi': WAKABA_MUTSUMI_CARD,
  mutsumi: WAKABA_MUTSUMI_CARD,
  '若叶睦': WAKABA_MUTSUMI_CARD,
  '若葉睦': WAKABA_MUTSUMI_CARD,
  '若葉 睦': WAKABA_MUTSUMI_CARD,
  soyo: SOYO_IDENTITY_CARD,
  '长崎素世': SOYO_IDENTITY_CARD,
  '長崎そよ': SOYO_IDENTITY_CARD,
  '長崎 そよ': SOYO_IDENTITY_CARD,
  sakiko: SAKIKO_IDENTITY_CARD,
  '丰川祥子': SAKIKO_IDENTITY_CARD,
  '豊川祥子': SAKIKO_IDENTITY_CARD,
  '豊川 祥子': SAKIKO_IDENTITY_CARD,
  emma: EMMA_IDENTITY_CARD,
  '樱羽艾玛': EMMA_IDENTITY_CARD,
  '桜羽エマ': EMMA_IDENTITY_CARD,
  '桜羽 エマ': EMMA_IDENTITY_CARD,
  renako: RENAKO_IDENTITY_CARD,
  '甘织玲奈子': RENAKO_IDENTITY_CARD,
  '甘織れな子': RENAKO_IDENTITY_CARD,
  '甘織 れな子': RENAKO_IDENTITY_CARD,
  '甘織玲奈子': RENAKO_IDENTITY_CARD,
  'watanare-haruna': HARUNA_IDENTITY_CARD,
  haruna: HARUNA_IDENTITY_CARD,
  '甘织遥奈': HARUNA_IDENTITY_CARD,
  '甘織遥奈': HARUNA_IDENTITY_CARD,
  '遥奈': HARUNA_IDENTITY_CARD
};

const CANON_RESIDENT_NATIVE_NAMES: Readonly<Record<string, string>> = {
  'bang-tomori': '高松 燈',
  'bang-anon': '千早 愛音',
  'bang-taki': '椎名 立希',
  'bang-rana': '要 楽奈',
  'bang-uika': '三角 初華',
  'bang-umiri': '八幡 海鈴',
  'bang-nyamu': '祐天寺 にゃむ',
  'bang-marina': '月島 まりな',
  'circle-marina': '月島 まりな',
  'poppin-kasumi': '戸山 香澄',
  'poppin-tae': '花園 たえ',
  'poppin-rimi': '牛込 りみ',
  'poppin-saya': '山吹 沙綾',
  'poppin-arisa': '市ヶ谷 有咲',
  'toyama-asuka': '戸山 明日香',
  'sumimi-mana': '純田 まな',
  'bang-kokoro': '弦巻 こころ',
  'bang-mashiro': '倉田 ましろ',
  'bang-aya': '丸山 彩',
  'bang-himari': '上原 ひまり',
  'bang-nanami': '広町 七深',
  'bang-yukina': '湊 友希那',
  'bang-arale': '仲町 あられ',
  'bang-rokka': '朝日 六花',
  'bang-viola': 'ヴィオラ',
  'bang-nonoka': '宮永 ののか',
  'majo-hiro': '二階堂 ヒロ',
  'majo-anan': '夏目 アンアン',
  'majo-noa': '城ヶ崎 ノア',
  'majo-leia': '蓮見 レイア',
  'majo-milia': '佐伯 ミリア',
  'majo-margo': '宝生 マーゴ',
  'majo-nanoka': '黒部 ナノカ',
  'majo-honoka': '黒部 ホノカ',
  'majo-arisa': '紫藤 アリサ',
  'majo-sherry': '橘 シェリー',
  'majo-hanna': '遠野 ハンナ',
  'majo-koko': '沢渡 ココ',
  'majo-meruru': '氷上 メルル',
  'majo-yuki': '月代 ユキ',
  'watanare-mai': '王塚 真唯',
  'watanare-ajisai': '瀬名 紫陽花',
  'watanare-satsuki': '琴 紗月',
  'watanare-kaho': '小柳 香穂',
  'watanare-seira': '鬼瓦 星来',
  'watanare-miyoko': '甘織 美代子',
};

const CANON_PUBLISHED_BLOOD_TYPES: Readonly<Record<string, string>> = {
  'bang-kokoro': 'B型',
  'bang-mashiro': 'A型',
  'bang-aya': 'A型',
  'bang-himari': 'B型',
  'bang-yukina': 'A型',
  'bang-rokka': 'A型',
};

const CANON_RESIDENT_ADDRESSES: Readonly<Record<string, string>> = {
  'nagasaki-mother': '东京都文京区目白台 长崎家高层公寓',
  '长崎夫人': '东京都文京区目白台 长崎家高层公寓',
  'bang-makoto': '东京都文京区目白台 长崎家高层公寓',
  '长崎真琴': '东京都文京区目白台 长崎家高层公寓',
  'bang-tomori': '东京都丰岛区杂司谷 高松家住宅',
  'bang-anon': '东京都丰岛区杂司谷 千早家住宅',
  'bang-taki': '东京都文京区关口 神田川沿岸椎名家',
  'bang-rana': '东京都丰岛区杂司谷 要家住宅',
  'bang-uika': '东京都丰岛区东池袋 初华公寓',
  'bang-umiri': '东京都新宿区西早稻田 海铃公寓',
  'bang-nyamu': '东京都丰岛区西池袋 若麦公寓',
  'bang-marina': '东京都新宿区神乐坂 职员公寓',
  'circle-marina': '东京都新宿区神乐坂 职员公寓',
  'poppin-kasumi': '东京都新宿区早稻田 户山家住宅',
  'poppin-tae': '东京都文京区关口 江户川桥花园家',
  'poppin-rimi': '东京都新宿区牛込 牛込家住宅',
  'poppin-saya': '东京都新宿区山吹町 山吹面包店楼上',
  'poppin-arisa': '东京都新宿区早稻田 当铺流星堂',
  'toyama-asuka': '东京都新宿区早稻田 户山家住宅',
  'sumimi-mana': '东京都港区赤坂 事务所艺能公寓',
  'bang-kokoro': '东京都新岛村式根岛 弦卷家本宅',
  'bang-mashiro': '东京都文京区目白台 仓田家住宅',
  'bang-aya': '东京都丰岛区南池袋 单身公寓',
  'bang-himari': '东京都世田谷区北泽 上原家住宅',
  'bang-nanami': '东京都文京区小日向 广町家住宅',
  'bang-yukina': '东京都文京区目白台 凑家住宅',
  'bang-arale': '东京都新宿区百人町 单身公寓',
  'bang-rokka': '东京都丰岛区北大塚 公共澡堂旭汤二楼',
  'bang-viola': '东京都文京区大塚 高层公寓',
  'bang-nonoka': '东京都丰岛区东池袋 单身公寓',
  'majo-hiro': '东京都文京区目白台 二阶堂家宅邸',
  'majo-anan': '东京都新宿区西早稻田 南门合租公寓',
  'majo-noa': '东京都新宿区西早稻田 南门合租公寓',
  'majo-milia': '东京都新宿区西早稻田 南门合租公寓',
  'majo-leia': '东京都丰岛区目白 单身公寓',
  'majo-margo': '东京都丰岛区西池袋 玛格咖啡馆楼上',
  'majo-nanoka': '东京都丰岛区杂司谷 黑部家公寓',
  'majo-honoka': '东京都丰岛区杂司谷 黑部家公寓',
  'majo-arisa': '东京都丰岛区西池袋 单身公寓',
  'majo-sherry': '东京都丰岛区东池袋 高层合租公寓',
  'majo-hanna': '东京都丰岛区东池袋 高层合租公寓',
  'majo-koko': '东京都丰岛区杂司谷 泽渡家老宅',
  'majo-meruru': '东京都丰岛区杂司谷 单身公寓',
  'majo-yuki': '东京都丰岛区杂司谷 与樱羽艾玛合住的公寓',
  'toyokawa-kiyoaki': '东京都文京区目白台 清告公寓',
  'toyokawa-mizuho': '东京都文京区目白台 瑞穗公寓',
  'toyokawa-sadaharu': '东京都新宿区西新宿 丰川集团总裁官邸',
  'fengjin': '东京都丰岛区东池袋 街区全科诊所后院',
  'watanare-miyoko': '东京都丰岛区杂司谷 甘织家住宅',
  'watanare-seira': '东京都丰岛区杂司谷 鬼瓦洗衣店住宅',
  'watanare-mai': '东京都文京区目白台 王冢家宅邸',
  'watanare-rene': '东京都文京区目白台 王冢家宅邸',
  'watanare-hitoe': '东京都文京区目白台 王冢家宅邸',
  'watanare-lucie': '东京都文京区目白台 王冢家宅邸客房',
  'watanare-ajisai': '东京都丰岛区杂司谷 濑名家住宅',
  'watanare-hiroki': '东京都丰岛区杂司谷 濑名家住宅',
  'watanare-kippei': '东京都丰岛区杂司谷 濑名家住宅',
  'watanare-satsuki': '东京都丰岛区杂司谷 琴家公寓',
  'watanare-koto-mother': '东京都丰岛区杂司谷 琴家公寓',
  'watanare-kaho': '东京都丰岛区目白 小柳家住宅',
  'watanare-youko': '东京都丰岛区目白 照泽家单身公寓',
  'watanare-michiru': '东京都丰岛区高田 教职员公寓',
  'watanare-himiko': '东京都文京区高田 高田家宅邸',
  'watanare-suzuran': '东京都丰岛区目白 羽贺家住宅',
  'watanare-chizuru': '东京都文京区小石川 龟崎家住宅',
  'watanare-miki': '东京都丰岛区杂司谷 根本家住宅',
};

interface ResidentProfilePreset {
  birthDate: string;
  zodiac: string;
  bloodType?: string;
  gender: string;
  schoolOrAffiliation: string;
  gradeOrTitle: string;
  familySummary: string;
  quote?: string;
}

const musicProfiles = new Map<string, ResidentProfilePreset>();
const musicEntries = [...musicLore.entries, ...enabledBandEntries];
for (const { name, extensions: { personId, directory } } of musicEntries) {
  if (!personId || !directory) continue;
  const [, month, day] = directory.birthDate.split('.').map(Number);
  const preset: ResidentProfilePreset = { gender: '女', bloodType: CANON_PUBLISHED_BLOOD_TYPES[personId], schoolOrAffiliation: directory.affiliation,
    gradeOrTitle: directory.title, familySummary: directory.family, birthDate: directory.birthDate,
    zodiac: month && day ? resolveZodiac(month, day) : '—' };
  musicProfiles.set(personId, preset);
  musicProfiles.set(name, preset);
}

const schoolProfiles = new Map<string, ResidentProfilePreset>();
for (const { name, extensions } of schoolLore.entries) {
  if (!extensions?.personId || !extensions.publicProfile) continue;
  const school = highSchools.find(row => extensions.personId.startsWith('hs-' + row.id + '-'));
  if (!school) continue;
  const role = extensions.publicProfile.split('，')[0].replace(/^(月之森|羽丘|花咲川)/, '');
  const preset: ResidentProfilePreset = { gender:'女', schoolOrAffiliation:school.name, gradeOrTitle:role,
    birthDate:'', zodiac:'', familySummary:'', quote:extensions.publicProfile };
  schoolProfiles.set(extensions.personId, preset);
  schoolProfiles.set(name, preset);
}

for (const { name, extensions } of universityLore.entries) {
  if (!extensions?.personId || !extensions.publicProfile) continue;
  const faculty = extensions.publicProfile.match(/^(.+?学部)/)?.[1];
  const preset: ResidentProfilePreset = { gender:'—', schoolOrAffiliation:'星见丘大学' + (faculty ? ' · ' + faculty : ''),
    gradeOrTitle:extensions.campusRole ?? '校内成员', birthDate:'', zodiac:'',
    familySummary:'', quote:extensions.publicProfile };
  schoolProfiles.set(extensions.personId, preset);
  schoolProfiles.set(name, preset);
}

const KNOWN_RESIDENT_PROFILES: Record<string, ResidentProfilePreset> = {
  'poppin-tae': { gender: '女', schoolOrAffiliation: '星见丘大学 · Poppin’Party',
    gradeOrTitle: '大三 · 主音吉他', familySummary: '家中养着兔子', birthDate: '2005.12.04', zodiac: '射手座' },
  // 渡奈系列 - 妹妹与高中同学（高一，16岁，2009年生）
  'watanare-haruna': {
    birthDate: '2009.05.28',
    zodiac: '双子座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '月之森女子学园 高等部',
    gradeOrTitle: '高等部一年级 · 羽毛球部主力',
    familySummary: '甘织家次女，与姐姐甘织玲奈子及父母同住',
    quote: '“老姐，出门前先把穿搭拍给我检查！”'
  },
  'watanare-seira': {
    birthDate: '2009.02.10',
    zodiac: '水瓶座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '月之森女子学园 高等部',
    gradeOrTitle: '高等部一年级 · 鬼瓦洗衣店看板娘',
    familySummary: '鬼瓦洗衣店独生女，与遥奈同在月之森高一',
    quote: '“玲奈子姐！刚熨好的衣服送来啦！”'
  },
  '鬼瓦星来': {
    birthDate: '2009.02.10',
    zodiac: '水瓶座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '月之森女子学园 高等部',
    gradeOrTitle: '高等部一年级 · 鬼瓦洗衣店看板娘',
    familySummary: '鬼瓦洗衣店独生女，与遥奈同在月之森高一',
    quote: '“玲奈子姐！刚熨好的衣服送来啦！”'
  },
  // 渡奈系列 - 母亲长辈（44岁，1981年生）
  'watanare-miyoko': {
    birthDate: '1981.04.18',
    zodiac: '白羊座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '东京都丰岛区杂司谷',
    gradeOrTitle: '甘织家主妇 · 兼职工作',
    familySummary: '甘织玲奈子与遥奈的母亲，温和包容的长辈',
    quote: '“欢迎来家里玩呀，今晚要不要留下来一起吃晚饭？”'
  },
  '甘织美代子': {
    birthDate: '1981.04.18',
    zodiac: '白羊座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '东京都丰岛区杂司谷',
    gradeOrTitle: '甘织家主妇 · 兼职工作',
    familySummary: '甘织玲奈子与遥奈的母亲，温和包容的长辈',
    quote: '“欢迎来家里玩呀，今晚要不要留下来一起吃晚饭？”'
  },
  // 邦邦系列 - 素世的母亲长辈（43岁，1982年9月15日生，23岁时生下素世）
  'nagasaki-mother': {
    birthDate: '1982.09.15',
    zodiac: '处女座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '东京都港区 都市商贸集团',
    gradeOrTitle: '企业高级管理层 · 职场高管',
    familySummary: '长崎素世的单亲母亲，深爱女儿的职场女性',
    quote: '“素世，零用钱和便签放在老地方了，想买什么尽管去买。”'
  },
  '长崎夫人': {
    birthDate: '1982.09.15',
    zodiac: '处女座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '东京都港区 都市商贸集团',
    gradeOrTitle: '企业高级管理层 · 职场高管',
    familySummary: '长崎素世的单亲母亲，深爱女儿的职场女性',
    quote: '“素世，零用钱和便签放在老地方了，想买什么尽管去买。”'
  },
  'bang-makoto': {
    birthDate: '1982.09.15',
    zodiac: '处女座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '东京都港区 都市商贸集团',
    gradeOrTitle: '企业高级管理层 · 职场高管',
    familySummary: '长崎素世的单亲母亲，深爱女儿的职场女性',
    quote: '“素世，零用钱和便签放在老地方了，想买什么尽管去买。”'
  },
  '长崎真琴': {
    birthDate: '1982.09.15',
    zodiac: '处女座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '东京都港区 都市商贸集团',
    gradeOrTitle: '企业高级管理层 · 职场高管',
    familySummary: '长崎素世的单亲母亲，深爱女儿的职场女性',
    quote: '“素世，零用钱和便签放在老地方了，想买什么尽管去买。”'
  },
  // CiRCLE 店长长辈（27岁，1997年生）
  'circle-marina': {
    birthDate: '1997.10.16',
    zodiac: '天秤座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: 'Live House CiRCLE',
    gradeOrTitle: 'CiRCLE 店长 · 音乐现场总策划',
    familySummary: '都心Live House职员，负责协调各少女乐队活动',
    quote: '“欢迎来到 CiRCLE！今天的排练也要全力以赴哦！”'
  },
  '月岛麻里奈': {
    birthDate: '1997.10.16',
    zodiac: '天秤座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: 'Live House CiRCLE',
    gradeOrTitle: 'CiRCLE 店长 · 音乐现场总策划',
    familySummary: '都心Live House职员，负责协调各少女乐队活动',
    quote: '“欢迎来到 CiRCLE！今天的排练也要全力以赴哦！”'
  },
  // 芦谷五人组（大一，18岁，2006~2007年生）
  'watanare-mai': {
    birthDate: '2006.09.01',
    zodiac: '处女座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 现役时尚名模',
    familySummary: 'Queen Rose 社长王冢露涅的独生女',
    quote: '“又在说不行不行了吗？但在我眼里，玲奈子比任何人都耀眼哦。”'
  },
  '王冢真唯': {
    birthDate: '2006.09.01',
    zodiac: '处女座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 现役时尚名模',
    familySummary: 'Queen Rose 社长王冢露涅的独生女',
    quote: '“又在说不行不行了吗？但在我眼里，玲奈子比任何人都耀眼哦。”'
  },
  'watanare-ajisai': {
    birthDate: '2006.06.24',
    zodiac: '巨蟹座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 治愈系长女',
    familySummary: '双职工家庭长女，悉心照料两个幼弟',
    quote: '“今天也可以让我稍微对玲奈酱撒会儿娇吗？”'
  },
  '濑名紫阳花': {
    birthDate: '2006.06.24',
    zodiac: '巨蟹座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 治愈系长女',
    familySummary: '双职工家庭长女，悉心照料两个幼弟',
    quote: '“今天也可以让我稍微对玲奈酱撒会儿娇吗？”'
  },
  'watanare-satsuki': {
    birthDate: '2006.05.15',
    zodiac: '金牛座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 文学社才女',
    familySummary: '与单亲母亲相依为命，自律克制',
    quote: '“哼，甘织，你脑子里的杂音吵得我连书都翻不下去了。”'
  },
  '琴纱月': {
    birthDate: '2006.05.15',
    zodiac: '金牛座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 文学社才女',
    familySummary: '与单亲母亲相依为命，自律克制',
    quote: '“哼，甘织，你脑子里的杂音吵得我连书都翻不下去了。”'
  },
  'watanare-kaho': {
    birthDate: '2006.11.11',
    zodiac: '天蝎座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 硬核Cosplayer',
    familySummary: '真唯热烈单推人，与玲奈子为损友阿宅',
    quote: '“玲奈蹦～今天的现充营业额度已经耗尽啦！”'
  },
  '小柳香穗': {
    birthDate: '2006.11.11',
    zodiac: '天蝎座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 硬核Cosplayer',
    familySummary: '真唯热烈单推人，与玲奈子为损友阿宅',
    quote: '“玲奈蹦～今天的现充营业额度已经耗尽啦！”'
  },
  // Bang Dream 同伴（18岁左右）
  'bang-tomori': {
    birthDate: '2006.11.22',
    zodiac: '天蝎座',
    gender: '女',
    schoolOrAffiliation: '羽丘女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'MyGO!!!!! 主唱 · 歌词作者',
    familySummary: '收集石头与创可贴的温柔主唱',
    quote: '“就算迷茫……也要一直向前歌唱。”'
  },
  '高松灯': {
    birthDate: '2006.11.22',
    zodiac: '天蝎座',
    gender: '女',
    schoolOrAffiliation: '羽丘女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'MyGO!!!!! 主唱 · 歌词作者',
    familySummary: '收集石头与创可贴的温柔主唱',
    quote: '“就算迷茫……也要一直向前歌唱。”'
  },
  'bang-anon': {
    birthDate: '2006.09.08',
    zodiac: '处女座',
    gender: '女',
    schoolOrAffiliation: '羽丘女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'MyGO!!!!! 吉他手 · 气氛核心',
    familySummary: '善于社交的归国女生，乐团行动派',
    quote: '“素世小姐～今天排练完一起去喝奶茶吧！”'
  },
  '千早爱音': {
    birthDate: '2006.09.08',
    zodiac: '处女座',
    gender: '女',
    schoolOrAffiliation: '羽丘女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'MyGO!!!!! 吉他手 · 气氛核心',
    familySummary: '善于社交的归国女生，乐团行动派',
    quote: '“素世小姐～今天排练完一起去喝奶茶吧！”'
  },
  'bang-taki': {
    birthDate: '2006.08.09',
    zodiac: '狮子座',
    gender: '女',
    schoolOrAffiliation: '花咲川女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'MyGO!!!!! 鼓手 · Livehouse打工',
    familySummary: '严谨负责的鼓手，虽然毒舌但内心极度重视同伴',
    quote: '“别发呆了，排练时间已经到了。”'
  },
  '椎名立希': {
    birthDate: '2006.08.09',
    zodiac: '狮子座',
    gender: '女',
    schoolOrAffiliation: '花咲川女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'MyGO!!!!! 鼓手 · Livehouse打工',
    familySummary: '严谨负责的鼓手，虽然毒舌但内心极度重视同伴',
    quote: '“别发呆了，排练时间已经到了。”'
  },
  'bang-rana': {
    birthDate: '2008.02.22',
    zodiac: '双鱼座',
    gender: '女',
    schoolOrAffiliation: '花咲川女子学园 · 高等部三年级',
    gradeOrTitle: 'MyGO!!!!! 吉他手 · 野猫天才乐手',
    familySummary: '随性自由的吉他天才，Space老店长的孙女',
    quote: '“……有抹茶芭菲吗？吃完再弹。”'
  },
  '要乐奈': {
    birthDate: '2008.02.22',
    zodiac: '双鱼座',
    gender: '女',
    schoolOrAffiliation: '花咲川女子学园 · 高等部三年级',
    gradeOrTitle: 'MyGO!!!!! 吉他手 · 野猫天才乐手',
    familySummary: '随性自由的吉他天才，Space老店长的孙女',
    quote: '“……有抹茶芭菲吗？吃完再弹。”'
  },
  'bang-uika': {
    birthDate: '2006.06.26',
    zodiac: '巨蟹座',
    gender: '女',
    schoolOrAffiliation: '花咲川女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'Ave Mujica 主唱兼吉他手 · sumimi成员',
    familySummary: '童年与祥子在海岛相识，以初华之名活动的偶像主唱',
    quote: '“只要抬头看星星，就会想起和小祥在岛上的夏天。”'
  },
  '三角初华': {
    birthDate: '2006.06.26',
    zodiac: '巨蟹座',
    gender: '女',
    schoolOrAffiliation: '花咲川女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'Ave Mujica 主唱兼吉他手 · sumimi成员',
    familySummary: '童年与祥子在海岛相识，以初华之名活动的偶像主唱',
    quote: '“只要抬头看星星，就会想起和小祥在岛上的夏天。”'
  },
  'bang-umiri': {
    birthDate: '2006.04.07',
    zodiac: '白羊座',
    gender: '女',
    schoolOrAffiliation: '花咲川女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'Ave Mujica 贝斯手 · 职业支援乐手',
    familySummary: '精准冷峻的贝斯手，曾同时支援30支乐队',
    quote: '“日程表上还有四十五分钟，足够我们合奏两遍。”'
  },
  '八幡海铃': {
    birthDate: '2006.04.07',
    zodiac: '白羊座',
    gender: '女',
    schoolOrAffiliation: '花咲川女子学园 高等部毕业 · 星见丘大学',
    gradeOrTitle: 'Ave Mujica 贝斯手 · 职业支援乐手',
    familySummary: '精准冷峻的贝斯手，曾同时支援30支乐队',
    quote: '“日程表上还有四十五分钟，足够我们合奏两遍。”'
  },
  'bang-nyamu': {
    birthDate: '2006.06.01',
    zodiac: '双子座',
    gender: '女',
    schoolOrAffiliation: '曾在艺术学院高中学习表演 · 星见丘大学',
    gradeOrTitle: 'Ave Mujica 鼓手 · 美妆美搭视频博主',
    familySummary: '以喵梦之名活跃的网络博主与实力鼓手',
    quote: '“各位喵梦比～今天也在超努力练习架子鼓喵！”'
  },
  '祐天寺若麦': {
    birthDate: '2006.06.01',
    zodiac: '双子座',
    gender: '女',
    schoolOrAffiliation: '曾在艺术学院高中学习表演 · 星见丘大学',
    gradeOrTitle: 'Ave Mujica 鼓手 · 美妆美搭视频博主',
    familySummary: '以喵梦之名活跃的网络博主与实力鼓手',
    quote: '“各位喵梦比～今天也在超努力练习架子鼓喵！”'
  },
  // 艾玛系列
  'majo-sherry': {
    birthDate: '2006.07.29',
    zodiac: '狮子座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学 法学部',
    gradeOrTitle: '大一在读 · 法律援助事务所见习',
    familySummary: '逻辑缜密的推理搭档，与艾玛形影不离',
    quote: '“证据链已经完整了，接下来就交给我们吧。”'
  },
  '橘雪莉': {
    birthDate: '2006.07.29',
    zodiac: '狮子座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学 法学部',
    gradeOrTitle: '大一在读 · 法律援助事务所见习',
    familySummary: '逻辑缜密的推理搭档，与艾玛形影不离',
    quote: '“证据链已经完整了，接下来就交给我们吧。”'
  },
  'majo-yuki': {
    birthDate: '',
    zodiac: '',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 艾玛同居挚友',
    familySummary: '艾玛的中学同窗，共同生活于城市公寓',
    quote: '“只要有艾玛在身边，无论哪里都是安心的家。”'
  },
  '月代雪': {
    birthDate: '',
    zodiac: '',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 艾玛同居挚友',
    familySummary: '艾玛的中学同窗，共同生活于城市公寓',
    quote: '“只要有艾玛在身边，无论哪里都是安心的家。”'
  },
  'majo-hiro': {
    birthDate: '2007.01.10',
    zodiac: '摩羯座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 剑道与礼法研习生',
    familySummary: '注重礼法家风的严谨少女，艾玛的童年旧友',
    quote: '“这样不正确。既是原则问题，我便不会退让。”'
  },
  '二阶堂希罗': {
    birthDate: '2007.01.10',
    zodiac: '摩羯座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 剑道与礼法研习生',
    familySummary: '注重礼法家风的严谨少女，艾玛的童年旧友',
    quote: '“这样不正确。既是原则问题，我便不会退让。”'
  },
  // 补齐此前回落到占位模板的常驻人物（月日取自世界书或原作，其余为原创设定）
  'bang-marina': {
    birthDate: '1997.10.16',
    zodiac: '天秤座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: 'Live House CiRCLE',
    gradeOrTitle: 'CiRCLE 店长 · 音乐现场总策划',
    familySummary: '都心Live House职员，负责协调各少女乐队活动',
    quote: '“欢迎来到 CiRCLE！今天的排练也要全力以赴哦！”'
  },
  'majo-anan': {
    birthDate: '2007.03.28',
    zodiac: '白羊座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 速写本笔谈的画画少女',
    familySummary: '与诺亚、米莉亚合住南门街区的老公寓',
    quote: '「吾辈……想再考虑一下。」'
  },
  '夏目安安': {
    birthDate: '2007.03.28',
    zodiac: '白羊座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 速写本笔谈的画画少女',
    familySummary: '与诺亚、米莉亚合住南门街区的老公寓',
    quote: '「吾辈……想再考虑一下。」'
  },
  'majo-noa': {
    birthDate: '2007.02.20',
    zodiac: '双鱼座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 街头艺术家「气球」',
    familySummary: '与安安、米莉亚合住南门街区的老公寓',
    quote: '「好有趣哟♪」'
  },
  '城崎诺亚': {
    birthDate: '2007.02.20',
    zodiac: '双鱼座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 街头艺术家「气球」',
    familySummary: '与安安、米莉亚合住南门街区的老公寓',
    quote: '「好有趣哟♪」'
  },
  'majo-leia': {
    birthDate: '2006.04.02',
    zodiac: '白羊座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 女演员',
    familySummary: '独自居住，旧室友米莉亚常来往',
    quote: '「请交给我吧，守护大家的笑容也是演员的职责。」'
  },
  '莲见蕾雅': {
    birthDate: '2006.04.02',
    zodiac: '白羊座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 女演员',
    familySummary: '独自居住，旧室友米莉亚常来往',
    quote: '「请交给我吧，守护大家的笑容也是演员的职责。」'
  },
  'majo-milia': {
    birthDate: '2006.09.15',
    zodiac: '处女座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 老成的前白系辣妹',
    familySummary: '与安安、诺亚合住南门街区的老公寓',
    quote: '「唉，大叔又给你添麻烦了吧……」'
  },
  '佐伯米莉亚': {
    birthDate: '2006.09.15',
    zodiac: '处女座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 老成的前白系辣妹',
    familySummary: '与安安、诺亚合住南门街区的老公寓',
    quote: '「唉，大叔又给你添麻烦了吧……」'
  },
  'majo-margo': {
    birthDate: '2006.10.15',
    zodiac: '天秤座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '玛格咖啡馆',
    gradeOrTitle: '店主 · 不在学',
    familySummary: '独自居住，经营街边的玛格咖啡馆',
    quote: '「欢迎光临玛格咖啡馆，要来一杯藏着秘密的特调吗？」'
  },
  '宝生玛格': {
    birthDate: '2006.10.15',
    zodiac: '天秤座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '玛格咖啡馆',
    gradeOrTitle: '店主 · 不在学',
    familySummary: '独自居住，经营街边的玛格咖啡馆',
    quote: '「欢迎光临玛格咖啡馆，要来一杯藏着秘密的特调吗？」'
  },
  'majo-nanoka': {
    birthDate: '2006.06.06',
    zodiac: '双子座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 冷面调查者',
    familySummary: '与姐姐黑部穗奈香同住杂司谷的黑部家公寓',
    quote: '「……只是确认现场情况而已，别误会。」'
  },
  '黑部奈叶香': {
    birthDate: '2006.06.06',
    zodiac: '双子座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 冷面调查者',
    familySummary: '与姐姐黑部穗奈香同住杂司谷的黑部家公寓',
    quote: '「……只是确认现场情况而已，别误会。」'
  },
  'majo-arisa': {
    birthDate: '2006.11.25',
    zodiac: '射手座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 嘴硬的街头少女',
    familySummary: '离家后独自居住',
    quote: '「哈？我只是刚好路过顺手帮忙而已，少自作多情了！」'
  },
  '紫藤亚里沙': {
    birthDate: '2006.11.25',
    zodiac: '射手座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 嘴硬的街头少女',
    familySummary: '离家后独自居住',
    quote: '「哈？我只是刚好路过顺手帮忙而已，少自作多情了！」'
  },
  'majo-hanna': {
    birthDate: '2006.05.15',
    zodiac: '金牛座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 讲究仪态的“大小姐”',
    familySummary: '与旧室友橘雪莉合住',
    quote: '「本小姐的仪态，可不会因为这点小事就乱掉。」'
  },
  '远野汉娜': {
    birthDate: '2006.05.15',
    zodiac: '金牛座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 讲究仪态的“大小姐”',
    familySummary: '与旧室友橘雪莉合住',
    quote: '「本小姐的仪态，可不会因为这点小事就乱掉。」'
  },
  'majo-koko': {
    birthDate: '2006.08.08',
    zodiac: '狮子座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · Twiitch 主播',
    familySummary: '住在泽渡家老宅',
    quote: '「直播间的家人们晚上好！」'
  },
  '泽渡可可': {
    birthDate: '2006.08.08',
    zodiac: '狮子座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · Twiitch 主播',
    familySummary: '住在泽渡家老宅',
    quote: '「直播间的家人们晚上好！」'
  },
  'majo-meruru': {
    birthDate: '2006.12.25',
    zodiac: '摩羯座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 心软的前治疗者',
    familySummary: '独自居住，最在意月代雪',
    quote: '「对、对不起……如果是我力所能及的事，我一定会努力的。」'
  },
  '冰上梅露露': {
    birthDate: '2006.12.25',
    zodiac: '摩羯座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 心软的前治疗者',
    familySummary: '独自居住，最在意月代雪',
    quote: '「对、对不起……如果是我力所能及的事，我一定会努力的。」'
  },
  '梅露露': {
    birthDate: '2006.12.25',
    zodiac: '摩羯座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '星见丘大学',
    gradeOrTitle: '大一在读 · 心软的前治疗者',
    familySummary: '独自居住，最在意月代雪',
    quote: '「对、对不起……如果是我力所能及的事，我一定会努力的。」'
  },
  'majo-honoka': {
    birthDate: '2002.07.03',
    zodiac: '巨蟹座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '大学毕业 · 社会人',
    gradeOrTitle: '前牢屋敷看守 · 奈叶香的姐姐',
    familySummary: '与妹妹黑部奈叶香同住杂司谷的黑部家公寓',
    quote: '「是亲眼所见，还是听来的？先分清楚再说。」'
  },
  '黑部穗奈香': {
    birthDate: '2002.07.03',
    zodiac: '巨蟹座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '大学毕业 · 社会人',
    gradeOrTitle: '前牢屋敷看守 · 奈叶香的姐姐',
    familySummary: '与妹妹黑部奈叶香同住杂司谷的黑部家公寓',
    quote: '「是亲眼所见，还是听来的？先分清楚再说。」'
  },
  '黑部穗乃香': {
    birthDate: '2002.07.03',
    zodiac: '巨蟹座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '大学毕业 · 社会人',
    gradeOrTitle: '前牢屋敷看守 · 奈叶香的姐姐',
    familySummary: '与妹妹黑部奈叶香同住杂司谷的黑部家公寓',
    quote: '「是亲眼所见，还是听来的？先分清楚再说。」'
  },
  'toyokawa-kiyoaki': {
    birthDate: '1977.10.12',
    zodiac: '天秤座',
    bloodType: 'A型',
    gender: '男',
    schoolOrAffiliation: '前丰川地所 经营者',
    gradeOrTitle: '祥子的父亲 · 独居目白台附近',
    familySummary: '独居清告家小公寓，祥子可来往留宿',
    quote: '「祥子，路上小心。」'
  },
  '丰川清告': {
    birthDate: '1977.10.12',
    zodiac: '天秤座',
    bloodType: 'A型',
    gender: '男',
    schoolOrAffiliation: '前丰川地所 经营者',
    gradeOrTitle: '祥子的父亲 · 独居目白台附近',
    familySummary: '独居清告家小公寓，祥子可来往留宿',
    quote: '「祥子，路上小心。」'
  },
  'toyokawa-mizuho': {
    birthDate: '1980.04.24',
    zodiac: '金牛座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '丰川文化财团 · 理事',
    gradeOrTitle: '祥子的母亲 · 丰川定治之女',
    familySummary: '独居目白台的瑞穗公寓，常主动联系祥子',
    quote: '「祥子，最近有好好吃饭吗？」'
  },
  '丰川瑞穗': {
    birthDate: '1980.04.24',
    zodiac: '金牛座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '丰川文化财团 · 理事',
    gradeOrTitle: '祥子的母亲 · 丰川定治之女',
    familySummary: '独居目白台的瑞穗公寓，常主动联系祥子',
    quote: '「祥子，最近有好好吃饭吗？」'
  },
  'toyokawa-sadaharu': {
    birthDate: '1950.01.18',
    zodiac: '摩羯座',
    bloodType: 'B型',
    gender: '男',
    schoolOrAffiliation: '丰川集团 董事长',
    gradeOrTitle: '丰川集团董事长 · 丰川家家主',
    familySummary: '祥子的外祖父、瑞穗的父亲',
    quote: '「丰川家的人，不该让人看到软弱。」'
  },
  '丰川定治': {
    birthDate: '1950.01.18',
    zodiac: '摩羯座',
    bloodType: 'B型',
    gender: '男',
    schoolOrAffiliation: '丰川集团 董事长',
    gradeOrTitle: '丰川集团董事长 · 丰川家家主',
    familySummary: '祥子的外祖父、瑞穗的父亲',
    quote: '「丰川家的人，不该让人看到软弱。」'
  },
  'fengjin': {
    birthDate: '1996.03.12',
    zodiac: '双鱼座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '街区全科诊所',
    gradeOrTitle: '主治医师 · 「摇光的医师」',
    familySummary: '常驻诊所，照看街区居民与学生',
    quote: '「来，先坐下喝口茶，慢慢说哪里不舒服。」'
  },
  '风堇': {
    birthDate: '1996.03.12',
    zodiac: '双鱼座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '街区全科诊所',
    gradeOrTitle: '主治医师 · 「摇光的医师」',
    familySummary: '常驻诊所，照看街区居民与学生',
    quote: '「来，先坐下喝口茶，慢慢说哪里不舒服。」'
  },
  '雅辛忒丝': {
    birthDate: '1996.03.12',
    zodiac: '双鱼座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '街区全科诊所',
    gradeOrTitle: '主治医师 · 「摇光的医师」',
    familySummary: '常驻诊所，照看街区居民与学生',
    quote: '「来，先坐下喝口茶，慢慢说哪里不舒服。」'
  },
  'watanare-himiko': {
    birthDate: '2006.12.01',
    zodiac: '射手座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 「5déesse」队长',
    familySummary: '家境优渥，住高田家',
    quote: '「输了就是输了，我会堂堂正正认下。」'
  },
  '高田卑弥呼': {
    birthDate: '2006.12.01',
    zodiac: '射手座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 「5déesse」队长',
    familySummary: '家境优渥，住高田家',
    quote: '「输了就是输了，我会堂堂正正认下。」'
  },
  'watanare-suzuran': {
    birthDate: '2006.05.05',
    zodiac: '金牛座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 「5déesse」成员',
    familySummary: '住羽贺家',
    quote: '「大家别吵了，先听听彼此怎么说吧。」'
  },
  '羽贺铃兰': {
    birthDate: '2006.05.05',
    zodiac: '金牛座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 「5déesse」成员',
    familySummary: '住羽贺家',
    quote: '「大家别吵了，先听听彼此怎么说吧。」'
  },
  'watanare-chizuru': {
    birthDate: '2006.10.09',
    zodiac: '天秤座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 「5déesse」成员',
    familySummary: '住龟崎家',
    quote: '「数据不会说谎。」'
  },
  '龟崎千鹤': {
    birthDate: '2006.10.09',
    zodiac: '天秤座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 「5déesse」成员',
    familySummary: '住龟崎家',
    quote: '「数据不会说谎。」'
  },
  'watanare-miki': {
    birthDate: '2006.07.20',
    zodiac: '巨蟹座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 「5déesse」成员',
    familySummary: '住根本家',
    quote: '「欸欸，听说了没？有大新闻哦！」'
  },
  '根本美纪': {
    birthDate: '2006.07.20',
    zodiac: '巨蟹座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 「5déesse」成员',
    familySummary: '住根本家',
    quote: '「欸欸，听说了没？有大新闻哦！」'
  },
  'watanare-youko': {
    birthDate: '2006.08.31',
    zodiac: '处女座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 自称“少女侦探”',
    familySummary: '独居照泽家的小公寓，兼任露西的照料人',
    quote: '「哎呀呀，照顾生活不能自理的大小姐还真是全场最辛苦的差事呢。」'
  },
  '照泽耀子': {
    birthDate: '2006.08.31',
    zodiac: '处女座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校毕业 · 星见丘大学',
    gradeOrTitle: '大一在读 · 自称“少女侦探”',
    familySummary: '独居照泽家的小公寓，兼任露西的照料人',
    quote: '「哎呀呀，照顾生活不能自理的大小姐还真是全场最辛苦的差事呢。」'
  },
  'watanare-lucie': {
    birthDate: '2007.02.14',
    zodiac: '水瓶座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '法国籍 · 在日模特',
    gradeOrTitle: '世界级新锐模特',
    familySummary: '来日期间住王冢家客房',
    quote: '「真唯！还有玲奈子……哼，今天也勉强允许你陪着露西！」'
  },
  '露西·勒费弗尔': {
    birthDate: '2007.02.14',
    zodiac: '水瓶座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '法国籍 · 在日模特',
    gradeOrTitle: '世界级新锐模特',
    familySummary: '来日期间住王冢家客房',
    quote: '「真唯！还有玲奈子……哼，今天也勉强允许你陪着露西！」'
  },
  '露西': {
    birthDate: '2007.02.14',
    zodiac: '水瓶座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '法国籍 · 在日模特',
    gradeOrTitle: '世界级新锐模特',
    familySummary: '来日期间住王冢家客房',
    quote: '「真唯！还有玲奈子……哼，今天也勉强允许你陪着露西！」'
  },
  'watanare-rene': {
    birthDate: '1980.11.03',
    zodiac: '天蝎座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: 'Queen Rose（QR）',
    gradeOrTitle: '创始人 · CEO兼首席设计师',
    familySummary: '王冢真唯的母亲，住目白台王冢家宅邸',
    quote: '「想改变王冢家的安排，就拿出配得上这份野心的实绩给我看。」'
  },
  '王冢露涅': {
    birthDate: '1980.11.03',
    zodiac: '天蝎座',
    bloodType: 'AB型',
    gender: '女',
    schoolOrAffiliation: 'Queen Rose（QR）',
    gradeOrTitle: '创始人 · CEO兼首席设计师',
    familySummary: '王冢真唯的母亲，住目白台王冢家宅邸',
    quote: '「想改变王冢家的安排，就拿出配得上这份野心的实绩给我看。」'
  },
  'watanare-hitoe': {
    birthDate: '2000.06.01',
    zodiac: '双子座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '王冢家',
    gradeOrTitle: '专职管家 · 真唯的司机与造型顾问',
    familySummary: '住王冢家宅邸，从小照看真唯',
    quote: '「为真唯大小姐与甘织大人效劳，是在下的分内之事。」'
  },
  '花取单衣': {
    birthDate: '2000.06.01',
    zodiac: '双子座',
    bloodType: 'A型',
    gender: '女',
    schoolOrAffiliation: '王冢家',
    gradeOrTitle: '专职管家 · 真唯的司机与造型顾问',
    familySummary: '住王冢家宅邸，从小照看真唯',
    quote: '「为真唯大小姐与甘织大人效劳，是在下的分内之事。」'
  },
  'watanare-koto-mother': {
    birthDate: '1984.01.23',
    zodiac: '水瓶座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '繁华街区 夜间俱乐部',
    gradeOrTitle: '夜间俱乐部从业',
    familySummary: '琴纱月的单亲母亲，母女同住普通公寓',
    quote: '「哎呀，我们家不坦率的纱月又承蒙小玲奈子照顾了呢。」'
  },
  '琴之母': {
    birthDate: '1984.01.23',
    zodiac: '水瓶座',
    bloodType: 'B型',
    gender: '女',
    schoolOrAffiliation: '繁华街区 夜间俱乐部',
    gradeOrTitle: '夜间俱乐部从业',
    familySummary: '琴纱月的单亲母亲，母女同住普通公寓',
    quote: '「哎呀，我们家不坦率的纱月又承蒙小玲奈子照顾了呢。」'
  },
  'watanare-michiru': {
    birthDate: '1993.09.10',
    zodiac: '处女座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校',
    gradeOrTitle: '英语教师 · 五人组原班主任',
    familySummary: '独居教职员公寓',
    quote: '「好啦好啦，大家安静一下，要叫我广崎老师！」'
  },
  '广崎美智留': {
    birthDate: '1993.09.10',
    zodiac: '处女座',
    bloodType: 'O型',
    gender: '女',
    schoolOrAffiliation: '芦谷高校',
    gradeOrTitle: '英语教师 · 五人组原班主任',
    familySummary: '独居教职员公寓',
    quote: '「好啦好啦，大家安静一下，要叫我广崎老师！」'
  },
  'watanare-hiroki': {
    birthDate: '2016.08.15',
    zodiac: '狮子座',
    bloodType: 'O型',
    gender: '男',
    schoolOrAffiliation: '丰岛区立小学',
    gradeOrTitle: '小学三年级',
    familySummary: '濑名家长男，与父母、姐姐紫阳花及弟弟桔平同住',
    quote: '「玲奈子姐姐超厉害！再来带我打一局嘛！」'
  },
  '濑名广树': {
    birthDate: '2016.08.15',
    zodiac: '狮子座',
    bloodType: 'O型',
    gender: '男',
    schoolOrAffiliation: '丰岛区立小学',
    gradeOrTitle: '小学三年级',
    familySummary: '濑名家长男，与父母、姐姐紫阳花及弟弟桔平同住',
    quote: '「玲奈子姐姐超厉害！再来带我打一局嘛！」'
  },
  'watanare-kippei': {
    birthDate: '2018.11.02',
    zodiac: '天蝎座',
    bloodType: 'O型',
    gender: '男',
    schoolOrAffiliation: '丰岛区立小学',
    gradeOrTitle: '小学一年级',
    familySummary: '濑名家次男，与父母、姐姐紫阳花及哥哥广树同住',
    quote: '「玲奈子姐姐～帮我过这一关嘛！」'
  },
  '濑名桔平': {
    birthDate: '2018.11.02',
    zodiac: '天蝎座',
    bloodType: 'O型',
    gender: '男',
    schoolOrAffiliation: '丰岛区立小学',
    gradeOrTitle: '小学一年级',
    familySummary: '濑名家次男，与父母、姐姐紫阳花及哥哥广树同住',
    quote: '「玲奈子姐姐～帮我过这一关嘛！」'
  }
};

export function formatDeterministicCardSerial(seedKey: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seedKey.length; i += 1) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const abs = Math.abs(hash);
  const blockB = String(1000 + (abs % 9000));
  const blockC = String(1000 + (Math.floor(abs / 13) % 9000));
  const check = String(10 + (abs % 89));
  return `5191-${blockB}-${blockC}-${check}`;
}

function originalIdentityBonds(id: string, world?: WorldState['npcWorld']): IdentityBondEntry[] {
  const bonds = new Map<string, IdentityBondEntry>();
  for (const [a,b,left,la,right,ra,group] of campusOriginalBonds) {
    if (a !== id && b !== id) continue;
    const peer = a === id ? b : a, roleLabel = a === id ? left : right;
    bonds.set(peer, { personId: peer, name: campusIndividuals.get(peer)!.name, roleLabel,
      affinity: a === id ? la : ra, statusTag: roleLabel, note: '', group });
  }
  for (const change of world?.campusBonds ?? []) {
    if (change.from !== id) continue;
    const prior = bonds.get(change.to);
    const roleLabel = prior?.group === 'family' ? prior.roleLabel + ' · ' + change.label : change.label;
    bonds.set(change.to, { personId: change.to, name: campusIndividuals.get(change.to)!.name, roleLabel,
      affinity: change.affinity, statusTag: change.label, note: change.reason, group: prior?.group ?? 'campus' });
  }
  return [...bonds.values()];
}

/** Authored registration only. A contact's editable label, name or summary is not proof of enrollment. */
export function registeredIdentityEducation(personId: string) {
  const row = BUILTIN_CARDS[personId] ?? musicProfiles.get(personId) ?? KNOWN_RESIDENT_PROFILES[personId];
  return row && { affiliation: row.schoolOrAffiliation, title: row.gradeOrTitle,
    hasMusicDirectoryNumber: musicProfiles.has(personId) };
}

/** A prewritten civil record, never a dossier inferred from a name. */
export function explicitResidentIdentityCard(personId: string): ResidentIdentityCard | undefined {
  return Object.prototype.hasOwnProperty.call(BUILTIN_CARDS, personId) ? { ...BUILTIN_CARDS[personId] } : undefined;
}

export function buildContactIdentityCard(
  contact: Partial<CharacterContact> & { id: string; name: string },
  world?: WorldState['npcWorld'],
  stableIdOnly = false,
): ResidentIdentityCard {
  const lookupName = stableIdOnly ? '' : contact.name;
  const builtin = stableIdOnly ? BUILTIN_CARDS[contact.sourcePersonId ?? contact.id]
    : BUILTIN_CARDS[contact.id] ?? BUILTIN_CARDS[lookupName];
  if (builtin) {
    return { ...builtin };
  }

  const originalId = contact.sourcePersonId ?? contact.id;
  const original = campusIndividuals.get(originalId)?.extensions;
  const originalBonds = original ? originalIdentityBonds(originalId, world) : [];
  const groups = original?.affiliations?.map(id => campusOrganizations.get(id)!.name) ?? [];
  const serial = formatDeterministicCardSerial(`${contact.id}:${contact.name}`);
  const cleanCode = contact.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10) || 'RESIDENT';

  const musician = musicProfiles.get(originalId) ?? musicProfiles.get(lookupName);
  const preset = musician ?? schoolProfiles.get(originalId) ?? schoolProfiles.get(lookupName) ??
    KNOWN_RESIDENT_PROFILES[contact.id] ??
    KNOWN_RESIDENT_PROFILES[contact.sourcePersonId ?? ''] ??
    KNOWN_RESIDENT_PROFILES[lookupName];

  let birthDate = '2007.05.15';
  let zodiac = '金牛座';
  let bloodType: string | undefined;
  let gender = '未登记';
  let schoolOrAffiliation = '未登记';
  let gradeOrTitle = contact.tag || '城中居民';
  let familySummary = '暂无家庭信息';
  let quote = contact.summary || '已在人际档案中登记，可通过手机或当面交谈保持联系。';

  if (original) {
    const faculty = original.majorId && getAcademicMajor(original.majorId)?.name;
    schoolOrAffiliation = original.level === '校外' ? original.campusRole! : '星见丘大学' + (faculty ? ' · ' + faculty + '学部' : '');
    gradeOrTitle = [...new Set([original.campusRole, original.specialty])].filter(Boolean).join(' · ');
    gender = original.gender!;
    birthDate = zodiac = '';
    bloodType = undefined;
    quote = original.publicProfile ?? quote;
    familySummary = originalBonds.filter(b => b.group === 'family').map(b => b.name + '（' + b.roleLabel + '）').join('、');
  } else if (preset) {
    birthDate = preset.birthDate;
    zodiac = preset.zodiac;
    bloodType = preset.bloodType;
    gender = preset.gender;
    schoolOrAffiliation = preset.schoolOrAffiliation;
    gradeOrTitle = musician?.gradeOrTitle ?? (contact.tag || preset.gradeOrTitle);
    familySummary = preset.familySummary;
    quote = contact.summary || preset.quote || quote;
  } else {
    // 智能推导年龄层与生日
    const tagAndName = `${contact.name} ${contact.tag || ''} ${contact.summary || ''}`;
    let birthYear = 2007; // 默认大一同龄层（18岁）
    if (/母|父|妈妈|爸爸|长辈|阿姨|叔/.test(tagAndName)) {
      birthYear = 1981; // 成熟长辈（44岁）
      gradeOrTitle = contact.tag || '长辈';
      familySummary = '家中长辈，照料家人生活';
    } else if (/店长|店员|经理|职员|顾问|教练|老板/.test(tagAndName)) {
      birthYear = 1997; // 青年职场人（28岁）
      gradeOrTitle = contact.tag || '商业街服务人员';
      familySummary = '都会工作者，活跃于街区与场馆日常';
    } else if (/妹|弟|学妹|学弟|后辈|国中|初中/.test(tagAndName)) {
      birthYear = 2009; // 晚辈/学弟妹（16岁，绝不长于大一主角）
      gradeOrTitle = contact.tag || '在读学生';
      familySummary = '在读学子，与家人同住';
    }

    let hash = 2166136261;
    for (let i = 0; i < contact.name.length; i += 1) {
      hash ^= contact.name.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const abs = Math.abs(hash);
    const month = 1 + (abs % 12);
    const day = 1 + (Math.floor(abs / 12) % 28);
    birthDate = `${birthYear}.${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`;
    zodiac = resolveZodiac(month, day);
    const bloodTypes = ['A型', 'B型', 'O型', 'AB型'];
    bloodType = bloodTypes[abs % bloodTypes.length]!;
  }

  const birthParts = /^\d{4}\.\d{2}\.\d{2}$/.test(birthDate) ? birthDate.split('.') : null;
  const mrzDatePart = birthParts
    ? `${birthParts[0]!.slice(-2)}${birthParts[1]}${birthParts[2]}`
    : '<<<<<<';
  const residenceAddress =
    CANON_RESIDENT_ADDRESSES[originalId] ??
    CANON_RESIDENT_ADDRESSES[lookupName] ??
    (original
      ? (original.home === 'dorm'
        ? '东京都新宿区西早稻田 星见丘大学学生寮'
        : '东京都丰岛区高田 大学城公寓')
      : '');

  return {
    id: contact.id,
    personId: contact.sourcePersonId ?? contact.id,
    name: contact.name,
    nativeName: CANON_RESIDENT_NATIVE_NAMES[originalId] ?? contact.name,
    romanizedName: '',
    gender,
    birthDate,
    zodiac,
    bloodType,
    cardSerial: serial,
    municipality: '东京都',
    authorityLabel: '住所地区市町村长',
    categoryBadge: (original || musician) && contact.affinity === undefined ? '人物档案' : contact.isMain ? '主要人物档案' : '在册联系人',
    schoolOrAffiliation,
    gradeOrTitle,
    studentNo: musician ? 'UNR-' + formatDeterministicCardSerial(originalId)
      : original ? (original.level === '本科' || original.level === '研究生' ? 'UNR-' + serial : '—')
      : `UNR-2025-${cleanCode.slice(0, 5)}`,
    residenceAddress,
    anchorZoneId: original?.home ?? 'library',
    anchorZoneLabel: original?.home ? resolveLocationName(original.home) : '校园与街区',
    anchorSpotDetail: contact.status || '常规活动区域',
    issueDate: '2025.09.01',
    expiryDate: '2029.08.31',
    phoneDisplay: (original || musician) && contact.affinity === undefined ? '—' : '通讯录已登记',
    appaPayHandle: `APPA-${cleanCode.slice(0, 6)}`,
    familySummary,
    signatureText: CANON_RESIDENT_NATIVE_NAMES[originalId] ?? contact.name,
    quote,
    traits: original ? [gradeOrTitle, ...groups] : [gradeOrTitle, contact.status || '日常活动', `好感度 ${contact.affinity ?? 50}`],
    bonds: original ? originalBonds : [
      {
        personId: 'protagonist',
        name: '当前主角',
        roleLabel: contact.tag || '相识关系',
        affinity: contact.affinity ?? 50,
        statusTag: `好感 · ${contact.affinity ?? 50}`,
        note: contact.summary || '当前记录于通讯录中。',
        group: 'campus'
      }
    ],
    endorsements: original && original.level !== '本科' && original.level !== '研究生' ? [] : [
      {
        authority: '星见丘大学 学生课',
        scope: '校园公共区域日常通行',
        code: `UNR-${cleanCode.slice(0, 4)}-01`,
        validUntil: '2029.08.31'
      }
    ],
    bioParagraphs: [
      contact.summary || `${contact.name}是当前登记在通讯录中的${gradeOrTitle}。`
    ],
    mrzLine1: `IDJPN${serial.replace(/-/g, '').slice(0, 9)}<<${cleanCode}<<<<<<<<<<<<<<<<<<<`.slice(0, 44),
    mrzLine2: `${mrzDatePart}${gender === '女' ? '3F' : gender === '男' ? '3M' : '2U'}2908315JPN<<<<<<<<<<<${cleanCode.slice(0, 10)}<<<<02`.slice(0, 44)
  };
}

export function playableIdentityCard(state: WorldState, id: ProtagonistId): ResidentIdentityCard {
  if (id !== 'custom') return PROTAGONIST_CARDS[id];
  const profile = state.protagonists?.customProfile;
  const isRegisteredCustom = Boolean(profile || state.protagonists?.fifth?.academics);
  const name = profile?.name ?? '自定义主角';
  return {
    id: 'protagonist-custom', personId: 'protagonist-custom', name, nativeName: name, romanizedName: '',
    gender: '', birthDate: '', zodiac: '', cardSerial: '—',
    municipality: '东京都文京区', authorityLabel: '东京都文京区长', categoryBadge: '自定义主角',
    schoolOrAffiliation: isRegisteredCustom ? '星见丘大学' : '神田川沿岸街区',
    gradeOrTitle: isRegisteredCustom ? '大一新生' : '城中居民',
    studentNo: '—',
    residenceAddress: '东京都文京区关口 神田川沿岸单身公寓', anchorZoneId: 'city-park', anchorZoneLabel: '神田川沿岸',
    anchorSpotDetail: '单身公寓', issueDate: '—', expiryDate: '—', phoneDisplay: '个人手机',
    appaPayHandle: 'custom', familySummary: '', signatureText: name, quote: '',
    traits: [], bonds: [], endorsements: [], bioParagraphs: profile?.description ? [profile.description] : [],
    mrzLine1: '', mrzLine2: '',
  };
}

export function getIdentityCardCatalog(
  state: WorldState,
  activeProtagonist: ProtagonistId = 'soyo'
): ResidentIdentityCard[] {
  const orderedProtagonists: ProtagonistId[] = [
    activeProtagonist,
    ...enabledProtagonists(state).filter((id) => id !== activeProtagonist)
  ];
  const list: ResidentIdentityCard[] = [
    ...orderedProtagonists.map((id) => playableIdentityCard(state, id))
  ];

  const seenNames = new Set(list.map((item) => item.name));
  const seenIds = new Set(list.map((item) => item.id));

  for (const contact of state.contacts) {
    if (seenNames.has(contact.name) || seenIds.has(contact.id)) {
      continue;
    }
    seenNames.add(contact.name);
    seenIds.add(contact.id);
    list.push(buildContactIdentityCard(contact, state.npcWorld));
  }

  return list;
}

export function resolveIdentityCardById(
  targetIdOrName: string | undefined,
  state: WorldState,
  activeProtagonist: ProtagonistId = 'soyo'
): ResidentIdentityCard {
  const defaultCard = playableIdentityCard(state, activeProtagonist);
  if (!targetIdOrName) {
    return defaultCard;
  }
  const trimmed = targetIdOrName.trim();
  const normalized = trimmed.toLowerCase();

  const directBuiltin = BUILTIN_CARDS[trimmed] ?? BUILTIN_CARDS[normalized];
  if (directBuiltin) {
    return directBuiltin;
  }

  const catalog = getIdentityCardCatalog(state, activeProtagonist);
  const matched = catalog.find(
    (card) =>
      card.id.toLowerCase() === normalized ||
      card.personId.toLowerCase() === normalized ||
      card.name.toLowerCase() === normalized
  );
  if (matched) {
    return matched;
  }

  const person = campusIndividuals.get(trimmed) ?? [...campusIndividuals.values()].find(p => p.keys.includes(trimmed));
  if (person) return buildContactIdentityCard({ id: person.extensions.personId!, name: person.name, summary: person.extensions.publicProfile }, state.npcWorld);

  const musician = musicEntries.find(row => row.extensions.personId && (row.extensions.personId === trimmed || row.keys.includes(trimmed)));
  if (musician) return buildContactIdentityCard({ id: musician.extensions.personId!, name: musician.name, summary: musician.extensions.publicProfile });
  if (trimmed === 'poppin-tae' || trimmed === '花园多惠') return buildContactIdentityCard({ id: 'poppin-tae', name: '花园多惠' });
  const profilePreset =
    KNOWN_RESIDENT_PROFILES[trimmed] ??
    KNOWN_RESIDENT_PROFILES[normalized];
  if (profilePreset) {
    return buildContactIdentityCard({
      id: trimmed,
      name: trimmed,
      affinity: 50,
      tag: profilePreset.gradeOrTitle,
      summary: profilePreset.familySummary,
      status: '学区常驻',
      portraitId: 'claude',
      sourcePersonId: trimmed,
      isMain: false
    });
  }

  return defaultCard;
}

export function isCharacterInContacts(
  card: ResidentIdentityCard,
  contacts: readonly CharacterContact[]
): CharacterContact | undefined {
  return contacts.find(
    (c) =>
      c.id === card.id ||
      c.id === card.personId ||
      c.sourcePersonId === card.personId ||
      c.name === card.name
  );
}

const PROTAGONIST_DISPLAY_NAMES: Record<ProtagonistId, string> = {
  custom: '自定义主角',
  soyo: '长崎素世',
  sakiko: '丰川祥子',
  emma: '樱羽艾玛',
  renako: '甘织玲奈子'
};

export function getProtagonistBondForCard(
  card: ResidentIdentityCard,
  activeProtagonist: ProtagonistId,
  contacts: readonly CharacterContact[]
): {
  protagonistName: string;
  affinity: number;
  roleLabel: string;
  statusTag: string;
  note: string;
  isRegisteredContact: boolean;
} {
  const protagonistName = PROTAGONIST_DISPLAY_NAMES[activeProtagonist] ?? '长崎素世';
  const existingContact = isCharacterInContacts(card, contacts);
  const presetBond = card.bonds.find((b) => b.personId === activeProtagonist);

  const roleLabel = existingContact?.tag || presetBond?.roleLabel || '未结识';

  const hasEstablishedBond = Boolean(presetBond || existingContact);
  const affinity = existingContact?.affinity ?? presetBond?.affinity ?? (hasEstablishedBond ? 50 : 0);

  const statusTag = existingContact
    ? `${affinityTier(affinity).label} · ${affinity}`
    : presetBond?.statusTag ?? '未结识 · 0';

  const note =
    existingContact?.summary ||
    presetBond?.note ||
    `与${protagonistName}在未读之城生活圈暂无深入日常交集。`;

  return {
    protagonistName,
    affinity,
    roleLabel,
    statusTag,
    note,
    isRegisteredContact: Boolean(existingContact)
  };
}

export { buildIdentityRelationshipMesh } from './relationship-network';
