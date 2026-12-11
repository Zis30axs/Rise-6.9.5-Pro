import { campusWorkshops } from './campus-originals';
import { schoolActivityEffects } from './high-schools';

/** Entrances on the Tokyo street sheet. Rooms on upper floors use the same street address. */
type RoomSpec = readonly [name: string, detail: string, activity: string];
export interface UniversityBuilding {
  id: string; name: string; x: number; y: number; major?: string; teacher?: string;
  address: string; parent: string; rooms: readonly RoomSpec[]; legacy?: boolean;
}
function faculty(major: string, name: string, x: number, y: number, teacher: string,
  lecture: RoomSpec, studio: RoomSpec, seminar: RoomSpec): UniversityBuilding {
  const id = 'faculty-' + major;
  return { id, name, x, y, major, teacher, parent: id + '-court', address: id,
    rooms: [lecture, ['师生信箱廊', '作业夹按课程分格。下课前总有人在长桌上补完最后一行。', '提交课程作业'], studio, seminar] };
}
function facility(id: string, name: string, x: number, y: number, rooms: readonly RoomSpec[],
  address = id, parent = id + '-court'): UniversityBuilding {
  return { id, name, x, y, rooms, address, parent, legacy: id !== address };
}

export const universityBuildings: UniversityBuilding[] = [
  faculty('computer-science','计算机学部',-78,-78,'桐谷直子',
    ['阶梯教室','投影幕旁留着一整面白板，学生习惯把程序的执行顺序画在上面。','推演程序流程'],
    ['网络与程序实验室','两台终端共用一块白板，结对的人轮流操作和记录。','结对调试课程程序'],
    ['算法讨论室','桌面嵌着方格纸，角落的盒子里放着演算用的筹码。','比较两种排序方案']),
  faculty('mathematics','数学学部',-46,-78,'石川诚',
    ['环形黑板教室','黑板从讲台一直延伸到侧墙，前一组的证明常留给后一组挑错。','补写证明步骤'],
    ['计算实验室','长桌上的电脑用来画曲面、模拟抽样和检验猜想。','做一次概率模拟'],
    ['习题研讨室','四张桌子各围着一块小黑板，粉笔盒放在正中央。','核对反例']),
  faculty('biology','生物学部',-14,-78,'岸本澄',
    ['标本阶梯教室','窗台陈列着种子和压叶标本，抽屉标签按采集地点排列。','整理观察图'],
    ['生态观察室','北窗下面摆着放大镜和校园树木的落叶样本。','比对叶片与物候记录'],
    ['野外记录室','校园样方图摊在长桌上，图钉旁标着上一次观察的日期。','核对样方笔记']),
  faculty('psychology','心理学部',22,-78,'藤泽步',
    ['心理学讲堂','靠门的桌上有一摞匿名观察记录，翻页时听得见纸声。','标注观察笔记'],
    ['认知实验室','隔板后的屏幕交替闪出不同颜色，搭档在外面记录反应时间。','完成注意力实验'],
    ['访谈研习室','圆桌两侧各有一把椅子，讨论从记录里的一句话开始。','对读访谈摘录']),
  faculty('economics','经济学部',53,-78,'三浦启',
    ['经济学讲堂','黑板两端的价格曲线中间留了一块地方，专门记不同意见。','重画供需曲线'],
    ['统计调查室','墙上钉着校内消费调查的回收表，电脑里留着历周样本。','整理物价调查'],
    ['案例研习室','小组把同一本账拆开，各自从收支两面解释变化。','比较消费样本']),
  faculty('law','法学部',-78,-51,'秋山律',
    ['案例教室','座位呈半圆形，讲台旁挂着可以移动的案件时间线。','整理案例争点'],
    ['模拟法庭','木栏把陈述席和旁听席分开，桌上是课堂用的卷宗副本。','演练交叉提问'],
    ['卷宗研读室','证言和凭证摊在同一张桌上，页边留给对方写提问。','比对证言时间线']),
  faculty('chinese-literature','汉语言学部',-46,-51,'林遥',
    ['文学讲读室','读到句末的人抬起头，窗外的脚步声从两行诗之间经过。','细读文本'],
    ['语料研习室','两版书摊在斜面阅读架上，桌边挂着录音耳机。','校读异文'],
    ['小组读书室','学生把椅子围成一圈，发言前先报出大家手里版本的页码。','交换读书批注']),
  faculty('design','设计学部',23,-51,'水原千景',
    ['视觉传达教室','软木墙上留着针孔，一张海报常挨着它的上一个版本。','推敲版面层级'],
    ['打样工坊','切割垫、样纸和干燥架按工序排在一条长桌上。','制作纸面原型'],
    ['作品讲评室','轨道灯对着展墙，学生退到门边看标题是否还读得清。','交换作品讲评']),
  faculty('music','音乐学部',53,-51,'森川弦',
    ['听辨教室','靠窗的钢琴旁立着五线谱黑板，后排也能听清落键声。','听辨和声'],
    ['合奏排练室','谱架围成半圈，墙上的吸音板间夹着前一组遗落的铅笔。','排练作曲片段'],
    ['作品研讨室','小键盘摆在桌角，写完一段的人可以直接把谱弹给同伴听。','交换旋律手稿']),
  facility('uni-admin','行政楼',-78,-22,[
    ['教务大厅','教务窗口按课程、学籍和考试分列，旁边有填写申请的矮桌。',''],
    ['办事等候区','长椅旁挂着本学期的办事日历。','填写选课咨询单'],
    ['学业咨询室','教务老师把课表和成绩单并排摊在桌上。','整理选课疑问'],
    ['学生事务室','窗口旁的文件架分放着奖助申请与勤工岗位表。','整理申请材料']]),
  facility('uni-dining','学生食堂',16,-23,[
    ['取餐大厅','主菜出锅时，窗口会把当天的手写菜单翻过来。',''],
    ['临窗长桌','几张长桌尽头是餐具归还口，空座常替晚到的同学留着。',''],
    ['二楼餐厅','靠露台的餐桌能望见图书馆前的人流。',''],
    ['午间交流角','公告墙旁的小圆桌常有人一边等同伴一边交换讲义。','整理午间读书会摘记']]),
  facility('uni-gym','综合体育馆',53,-23,[
    ['主球馆','球馆边线外留有热身区，窗下排着换鞋长凳。','练习发接球'],
    ['器材室','球筐旁有打气筒和借用登记册。','为训练准备器材'],
    ['体能室','镜墙对着软垫和固定单车。','做一组拉伸训练'],
    ['看台通廊','从高处可以看清整块场地的跑位。','记录队形变化']]),
  facility('uni-union','学生会馆',-78,1,[
    ['议事厅','长桌中央传着议程草稿，旁听席的学生也能递意见条。','整理议案'],
    ['意见接待处','信箱旁有纸和笔，有人把食堂排队时间画成了图。','写一份校园提案'],
    ['委员会室','一面墙上贴满校庆分工表，用颜色区分场地和时段。','校对校庆分工'],
    ['编辑室','值班学生在两张拼起来的桌上校对会报。','校对学生会报']]),
  facility('uni-clubs','社团活动中心',-35,-3,[
    ['社团会客厅','门边贴着各社团本周的开放时段，折椅一直排到窗下。','整理招新传单'],
    ['公共排练室','谱架和折叠桌靠墙收放，来练习的小组自己排座位。','排练社团节目'],
    ['社刊工作室','桌上有未装订的诗稿、照片和上一届社刊。','编排社刊试印页'],
    ['项目活动室','投影、白板和几箱零件轮流借给不同的小组。','准备社团展示']]),
  facility('uni-library','大学图书馆',-12.4,-17,[
    ['图书馆自习室','长桌沿过道排开，桌角的插座旁常压着没写完的笔记。',''],
    ['检索室','工具书围着目录终端排成半圈。','核对文献索引'],
    ['小组阅览室','玻璃隔间把讨论声留在室内，白板上留着上一组的页码。','讨论阅读材料'],
    ['特藏阅览室','台灯照亮平放的校史册，翻页要托住书脊。','摘录校园口述史']], 'study-room','library'),
  facility('uni-dorm','学生公寓',-55.3,-20.4,[
    ['学生宿舍','床边夹着台灯，书桌上摊着半写的讲义。院落里偶尔传来车铃。',''],
    ['共用茶水间','水槽边晾着杯盘，冰箱门上贴着各人的便利贴。','收拾共用餐桌'],
    ['楼层自修室','靠墙的长桌给晚归的室友留着一盏阅读灯。','整理明日讲义'],
    ['公共起居室','沙发中间常搁着一叠桌游和折角的校报。','准备楼层读书会']], 'dorm-room','dorm'),
  facility('uni-common','公共教学楼',-14.5,-51.9,[
    ['公共教室','黑板前并排摆着几张合桌，跨学部的小组常来交换笔记。',''],
    ['讲座登记处','门旁放着公开讲座的报名册和备用讲义。','装订讲座材料'],
    ['报告厅','阶梯座椅朝向银幕，最后一排也能听见讲台上的提问。','试讲小组报告'],
    ['报告准备室','长桌的一端摆着计时钟，轮到发言的人朝同伴举手示意。','排练口头报告']], 'classroom','teaching'),
];

export const roomIds = (b: UniversityBuilding) => [b.address, b.id + '-desk', b.id + '-studio', b.id + '-seminar'];
export const universityRoomIndex = new Map(universityBuildings.flatMap(b =>
  roomIds(b).map((id, index) => [id, { building: b, index }] as const)));
export const universityPlazas = universityBuildings.filter(b => !b.legacy);
export const universityPins = universityPlazas.map(b => ({
  id: b.address, name: b.name, x: b.x, y: b.y, kind: 'place', cat: 'school', group: '校园与南门', desc: b.rooms[0][1],
}));
export function universityStreetId(id: string) {
  return universityRoomIndex.get(id)?.building.address ?? universityPlazas.find(b => b.parent === id)?.address ?? id;
}

/** The campus activity catalog owns the reward and duration for every public-room action. */
export interface CampusActivityEffect {
  subject?: string; label?: string; minutes?: number; energyDelta?: number;
  moraleDelta?: number; stressDelta?: number; healthDelta?: number; training?: boolean; instrument?: boolean;
}
export const campusActivityEffects: Readonly<Record<string, CampusActivityEffect>> = {
  ...Object.fromEntries(schoolActivityEffects),
  ...Object.fromEntries(campusWorkshops.map(w => [w.id, w.subject ? { subject: w.subject, minutes: w.minutes }
    : { training: w.id === 'oc-winter-workshop', minutes: w.minutes, energyDelta: -4, moraleDelta: 3, stressDelta: -3 }])),
  'uni-admin-desk-activity': {"minutes":10,"energyDelta":-1,"moraleDelta":2,"stressDelta":-3},
  'uni-admin-studio-activity': {"minutes":15,"energyDelta":-2,"moraleDelta":3,"stressDelta":-4},
  'uni-admin-seminar-activity': {"minutes":15,"energyDelta":-2,"moraleDelta":2,"stressDelta":-3},
  'uni-dining-seminar-activity': {"subject":"major"},
  'uni-gym-activity': {"minutes":30,"energyDelta":-6,"healthDelta":2,"moraleDelta":2,"stressDelta":-3,"training":true},
  'uni-gym-desk-activity': {"minutes":10,"energyDelta":-1,"moraleDelta":2,"stressDelta":-2},
  'uni-gym-studio-activity': {"label":"单车与拉伸训练","minutes":30,"energyDelta":-6,"healthDelta":2,"moraleDelta":2,"stressDelta":-4,"training":true},
  'uni-gym-seminar-activity': {"minutes":15,"energyDelta":-2,"moraleDelta":2,"stressDelta":-2},
  'uni-union-activity': {"subject":"law-foundations"},
  'uni-union-desk-activity': {"subject":"psych-social"},
  'uni-union-studio-activity': {"subject":"design-interaction"},
  'uni-union-seminar-activity': {"subject":"linguistics"},
  'uni-clubs-activity': {"subject":"design-visual"},
  'uni-clubs-desk-activity': {"label":"合奏排练","minutes":20,"energyDelta":-4,"moraleDelta":3,"stressDelta":-2,"instrument":true},
  'uni-clubs-studio-activity': {"subject":"design-visual"},
  'uni-clubs-seminar-activity': {"subject":"design-interaction"},
  'uni-library-desk-activity': {"subject":"major"},
  'uni-library-studio-activity': {"subject":"major"},
  'uni-library-seminar-activity': {"subject":"literature-modern"},
  'uni-dorm-desk-activity': {"minutes":15,"energyDelta":-2,"moraleDelta":3,"stressDelta":-3},
  'uni-dorm-studio-activity': {"subject":"major"},
  'uni-dorm-seminar-activity': {"subject":"literature-modern"},
  'uni-common-desk-activity': {"minutes":10,"energyDelta":-1,"moraleDelta":2,"stressDelta":-2},
  'uni-common-studio-activity': {"subject":"major"},
  'uni-common-seminar-activity': {"subject":"major"},
  'classroom-board': {"subject":"major","minutes":15},
  'classroom-window': {"subject":"major","minutes":15},
  'study-window': {"subject":"major","minutes":15},
  'study-shelf': {"subject":"major","minutes":15},
  'dorm-wardrobe': {"minutes":10,"energyDelta":-1,"moraleDelta":2,"stressDelta":-2},
};
