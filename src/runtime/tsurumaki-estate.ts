import { shortestLegs } from '../frontend/route-connections';
import type { CampusInterior } from './campus-interiors';

/** Scene-local poses for the grounds. Only the main gate connects to the island shuttle. */
export const estate = {
  id: 'tsurumaki-estate', name: '弦卷家', shortName: '弦卷家',
  description: '式根岛的海风吹过银杏大道，正门的铁门敞着。沿树荫往里走，能听见喷泉的水声。金色的飞艇正从主馆上空慢慢飘过。',
  x: 306, z: -163, minX: 255, maxX: 356, minZ: -209, maxZ: -121, color: 0x9fbd98,
} as const;
export const estateGate = { id: estate.id, label: '弦卷家·正门', x: estate.x, z: -132 };
export const fountainId = 'tsurumaki-fountain';

const rooms = [
  {
    id: fountainId, label: '弦卷家·喷泉庭院', outdoors: true,
    description: '白石喷泉外绕着一圈碎石路。沿廊下走到尽头就是主馆，东西两边的小径分别指向玻璃温室和音乐厅。',
    obstacles: [{ id: 'fountain-basin', kind: 'desk', minX: -1.8, maxX: 1.8, minZ: -2, maxZ: 1 }],
    interactions: [{
      id: 'tsurumaki-water', label: '在池边听水声', description: '在水池旁的石凳上坐十分钟。',
      x: 0, z: 2.3, minutes: 10, energyDelta: 2, stressDelta: -4,
      result: '在喷泉边坐了一会儿。每隔几秒，中央的水柱就比周围慢半拍落下来。',
      prompt: '刚在喷泉庭院听了十分钟水声。池沿溅着细小的水珠。',
    }],
  },
  {
    id: 'tsurumaki-glasshouse', label: '弦卷家·玻璃温室', outdoors: false,
    description: '白色铁架托起弧形玻璃顶。柑橘树间铺着窄砖路，水槽旁挂了几只细嘴壶，叶丛里藏着手写的花名牌。',
    obstacles: [{ id: 'glasshouse-bed', kind: 'shelf', minX: -5, maxX: -2, minZ: -4, maxZ: 1 }],
    interactions: [{
      id: 'tsurumaki-flowers', label: '给柠檬树浇水', description: '用细嘴壶沿盆边慢慢浇一圈，约一刻钟。',
      x: -1, z: 0, minutes: 15, energyDelta: -2, moraleDelta: 5, stressDelta: -3,
      result: '给一排柠檬树浇了水，在最矮的树上发现一颗拇指大的青果。',
      prompt: '你把水壶挂回了原处，袖口还沾着柠檬叶的气味。',
    }],
  },
  {
    id: 'tsurumaki-salon', label: '弦卷家·会客厅', outdoors: false,
    description: '挑高的会客厅朝南开着三扇拱窗，沙发围着矮桌。靠墙的玻璃柜里收着历年茶会的请柬，另一侧的内廊通向家人起居的私宅。',
    obstacles: [{ id: 'salon-table', kind: 'desk', minX: -2, maxX: 2, minZ: -2, maxZ: 0 }],
    interactions: [{
      id: 'tsurumaki-album', label: '翻阅茶会剪贴簿', description: '花十分钟翻看桌上的旧请柬和庭院照片。',
      x: 0, z: 1.2, minutes: 10, energyDelta: 0, moraleDelta: 3,
      result: '翻到一张手绘的茶会请柬。背面的路线图把从正门到会客厅的每棵银杏都画了出来。',
      prompt: '你合上了会客厅的剪贴簿，刚才看到的手绘请柬让人印象很深。',
    }],
  },
  {
    id: 'tsurumaki-music-hall', label: '弦卷家·音乐厅', outdoors: false,
    description: '小剧场一侧的绒幕收在墙边。弧形木护墙把琴声送到最后一排，舞台边放着一架三角钢琴和一只发条八音盒。',
    obstacles: [{ id: 'music-hall-piano', kind: 'piano', minX: -3, maxX: 1, minZ: -4, maxZ: -1 }],
    interactions: [{
      id: 'tsurumaki-music-box', label: '拧动八音盒', description: '在舞台边听完一支五分钟的圆舞曲。',
      x: 2, z: -1, minutes: 5, energyDelta: 0, moraleDelta: 3, stressDelta: -2,
      result: '八音盒奏完了最后一个小节。空荡荡的音乐厅里，余音比发条声多留了一会儿。',
      prompt: '刚才的圆舞曲来自舞台边的八音盒。三角钢琴的琴盖还合着。',
    }],
  },
] as const satisfies readonly Pick<CampusInterior, 'id' | 'label' | 'outdoors' | 'description' | 'obstacles' | 'interactions'>[];

export const estateZones = [
  { key: 'home', name: '主馆区', hub: 'tsurumaki-fountain', description: '银杏大道尽头，钟楼的钟声越过喷泉，传到大门外的小站。' },
  { key: 'rose', name: '玫瑰庭园', hub: 'tsurumaki-rotunda', description: '西庭一年四季轮换花色，树篱里藏着一座下午茶亭。' },
  { key: 'lake', name: '白鸟湖', hub: 'tsurumaki-pier', description: '整片湖都是私家庭院的一部分。登上灯塔能看到对岸的游乐园。' },
  { key: 'farm', name: '西山牧场', hub: 'tsurumaki-mill', description: '越过风车山坡，牧马场和苹果林一直延伸到庄园的西墙。' },
  { key: 'peak', name: '观星山', hub: 'tsurumaki-dome', description: '宅邸背后还有一座山。沿松林上行，山顶是圆顶天文台和飞艇坪。' },
  { key: 'park', name: '微笑乐园', hub: 'tsurumaki-wheel', description: '东面的私人游乐园有一整条巡游大道，过山车绕着摩天轮转了两圈。' },
] as const;
type Zone = typeof estateZones[number]['key'];
type Room = Pick<CampusInterior, 'id' | 'label' | 'outdoors' | 'description' | 'obstacles' | 'interactions'>;
type Stop = Room & { outdoors: boolean; zone: Zone; minutes: number; point: [number, number] };

// Points are on the island atlas. The paths below determine travel times.
const grounds: Stop[] = [
  { ...rooms[0], zone: 'home', minutes: 0, point: [610, 866] },
  { ...rooms[1], zone: 'home', minutes: 5, point: [388, 803] },
  { ...rooms[2], zone: 'home', minutes: 4, point: [605, 781] },
  { ...rooms[3], zone: 'home', minutes: 5, point: [829, 795] },
  {
    id: 'tsurumaki-rotunda', label: '弦卷家·蔷薇花亭', zone: 'rose', outdoors: true, minutes: 0, point: [182, 713],
    description: '藤蔓爬上六角亭的尖顶，石桌上摆着一壶刚沏的玫瑰红茶。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-rotunda-visit', label: '品玫瑰红茶', description: '品玫瑰红茶，约 12 分钟。',
      x: 0, z: 0, minutes: 12, energyDelta: 7, moraleDelta: 2, stressDelta: -3,
      result: '花瓣浮在茶面上，吹一口气，杯子里就打起了小小的旋涡。', prompt: '刚在蔷薇花亭品玫瑰红茶。',
    }],
  },
  {
    id: 'tsurumaki-maze', label: '弦卷家·树篱迷宫', zone: 'rose', outdoors: true, minutes: 8, point: [166, 937],
    description: '两米高的黄杨墙把路分成好几岔。透过叶片，只能看到远处的旗尖。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-maze-visit', label: '寻找迷宫出口', description: '寻找迷宫出口，约 18 分钟。',
      x: 0, z: 0, minutes: 18, energyDelta: -3, moraleDelta: 6, stressDelta: -1,
      result: '第三次经过同一块石碑时，才注意到石刻小鸟的喙一直指着出口。', prompt: '刚在树篱迷宫寻找迷宫出口。',
    }],
  },
  {
    id: 'tsurumaki-bee', label: '弦卷家·蜂蜜小屋', zone: 'rose', outdoors: false, minutes: 6, point: [66, 716],
    description: '屋檐下挂着一排木蜂箱。窗台上摆着刚装瓶的金色蜂蜜和小勺。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-bee-visit', label: '尝一勺新蜜', description: '尝一勺新蜜，约 6 分钟。',
      x: 0, z: 0, minutes: 6, energyDelta: 3, moraleDelta: 2, stressDelta: -1,
      result: '这一勺闻起来像橘子花。盖上瓶盖，嘴里还留着一点点酸。', prompt: '刚在蜂蜜小屋尝一勺新蜜。',
    }],
  },
  {
    id: 'tsurumaki-arch', label: '弦卷家·紫藤长廊', zone: 'rose', outdoors: true, minutes: 7, point: [166, 1029],
    description: '藤架从水渠这头一直垂到另一头，风一吹，日光从花穗间洒下来。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-arch-visit', label: '制作压花书签', description: '制作压花书签，约 10 分钟。',
      x: 0, z: 0, minutes: 10, energyDelta: 0, moraleDelta: 4, stressDelta: -2,
      result: '拾起一串掉落的小花，夹进半透明的书签纸，系上一根细丝带。', prompt: '刚在紫藤长廊制作压花书签。',
    }],
  },
  {
    id: 'tsurumaki-tea', label: '弦卷家·湖畔茶室', zone: 'rose', outdoors: false, minutes: 9, point: [304, 618],
    description: '木廊贴着池面，推开格栅门就能看到水里的睡莲。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-tea-visit', label: '在廊下小憩', description: '在廊下小憩，约 20 分钟。',
      x: 0, z: 0, minutes: 20, energyDelta: 12, moraleDelta: 0, stressDelta: -5,
      result: '不知过了多久，一条白鲤游到脚下，在水面轻轻碰出一圈涟漪。', prompt: '刚在湖畔茶室的廊下睡了一小觉，醒来时看见一条白鲤。',
    }],
  },
  {
    id: 'tsurumaki-pier', label: '弦卷家·游艇码头', zone: 'lake', outdoors: true, minutes: 0, point: [958, 927],
    description: '家里的船都停在这排浮桥旁。白帆正收拢，缆绳在木桩上磨得发亮。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-pier-visit', label: '划船绕过浮标', description: '划船绕过浮标，约 18 分钟。',
      x: 0, z: 0, minutes: 18, energyDelta: -3, moraleDelta: 6, stressDelta: -3,
      result: '桨叶划出两道弯弯的白线。回头一看，岸边的钟楼刚好落在两道水纹中间。', prompt: '刚在游艇码头划船绕过浮标。',
    }],
  },
  {
    id: 'tsurumaki-beacon', label: '弦卷家·白鸟灯塔', zone: 'lake', outdoors: true, minutes: 8, point: [1150, 667],
    description: '螺旋楼梯绕着白塔内壁向上，最顶层的铜栏杆被人摸得发亮。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-beacon-visit', label: '登塔看湖景', description: '登塔看湖景，约 12 分钟。',
      x: 0, z: 0, minutes: 12, energyDelta: -2, moraleDelta: 4, stressDelta: -2,
      result: '湖对面的摩天轮像一枚彩色纽扣。沿岸数过去，居然还有三座船库。', prompt: '刚在白鸟灯塔登塔看湖景。',
    }],
  },
  {
    id: 'tsurumaki-cottage', label: '弦卷家·水上别馆', zone: 'lake', outdoors: false, minutes: 10, point: [975, 635],
    description: '别馆有一半架在湖面上。客房的落地窗正对着一片芦苇。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-cottage-visit', label: '躺进吊床', description: '躺进吊床，约 25 分钟。',
      x: 0, z: 0, minutes: 25, energyDelta: 14, moraleDelta: 2, stressDelta: -5,
      result: '水波的反光一直晃到天花板上，睁开眼时，手里的书还停在第一页。', prompt: '刚在水上别馆躺进吊床。',
    }],
  },
  {
    id: 'tsurumaki-swan', label: '弦卷家·天鹅湾', zone: 'lake', outdoors: true, minutes: 6, point: [1061, 1002],
    description: '岸线在这里凹进去一小块。白天鹅带着几团灰色的绒球在浅水里打转。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-swan-visit', label: '观察天鹅幼崽', description: '观察天鹅幼崽，约 8 分钟。',
      x: 0, z: 0, minutes: 8, energyDelta: 1, moraleDelta: 3, stressDelta: -3,
      result: '最后一只小天鹅没跟上队伍，扑腾着两只小翅膀，从芦苇间抄了近路。', prompt: '刚在天鹅湾观察天鹅幼崽。',
    }],
  },
  {
    id: 'tsurumaki-shell', label: '弦卷家·水上剧场', zone: 'lake', outdoors: true, minutes: 9, point: [895, 777],
    description: '半开的白色贝壳朝向湖心，舞台下方是轻轻摇荡的湖水。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-shell-visit', label: '试一试回声', description: '试一试回声，约 5 分钟。',
      x: 0, z: 0, minutes: 5, energyDelta: 0, moraleDelta: 3, stressDelta: -1,
      result: '只唱了一个长音，远处的石壁就把它又送了回来。', prompt: '刚在水上剧场试一试回声。',
    }],
  },
  {
    id: 'tsurumaki-mill', label: '弦卷家·风车草坡', zone: 'farm', outdoors: true, minutes: 0, point: [180, 317],
    description: '从风车往下望，白色的牧场围栏绕过一座山头，又出现在下一座山头。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-mill-visit', label: '在草坡野餐', description: '在草坡野餐，约 20 分钟。',
      x: 0, z: 0, minutes: 20, energyDelta: 10, moraleDelta: 3, stressDelta: -3,
      result: '压住餐布的一角，刚好腾出手接住被风吹来的苹果花。', prompt: '刚在风车下野餐，收餐布时抖落了几片苹果花。',
    }],
  },
  {
    id: 'tsurumaki-stable', label: '弦卷家·私人马厩', zone: 'farm', outdoors: false, minutes: 8, point: [314, 329],
    description: '木栏上钉着一块块手写名牌，栗色的小马把脑袋搁在了最矮的栏杆上。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-stable-visit', label: '给小马梳毛', description: '给小马梳毛，约 15 分钟。',
      x: 0, z: 0, minutes: 15, energyDelta: -2, moraleDelta: 6, stressDelta: -4,
      result: '小马眯起眼睛，挪了半步，示意另一边也要梳。', prompt: '刚在私人马厩给小马梳毛。',
    }],
  },
  {
    id: 'tsurumaki-orchard', label: '弦卷家·苹果林', zone: 'farm', outdoors: true, minutes: 7, point: [68, 213],
    description: '红苹果从枝头垂下来，树下整齐地放着一摞带衬布的篮子。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-orchard-visit', label: '采一篮苹果', description: '采一篮苹果，约 12 分钟。',
      x: 0, z: 0, minutes: 12, energyDelta: -2, moraleDelta: 4, stressDelta: -2,
      result: '最红的那颗藏在两片叶子后面。轻轻一转，连果梗一起落进了掌心。', prompt: '刚在苹果林采一篮苹果。',
    }],
  },
  {
    id: 'tsurumaki-dairy', label: '弦卷家·牛奶工房', zone: 'farm', outdoors: false, minutes: 6, point: [335, 204],
    description: '乳白色的小楼外停着送奶车，隔着敞开的窗户能闻到烤饼干的香气。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-dairy-visit', label: '摇一瓶鲜奶油', description: '摇一瓶鲜奶油，约 10 分钟。',
      x: 0, z: 0, minutes: 10, energyDelta: 4, moraleDelta: 4, stressDelta: -1,
      result: '瓶子里的声音忽然变轻了。把新鲜奶油抹在饼干上，边缘还烫着。', prompt: '刚在牛奶工房摇一瓶鲜奶油。',
    }],
  },
  {
    id: 'tsurumaki-field', label: '弦卷家·马术训练场', zone: 'farm', outdoors: true, minutes: 9, point: [221, 392],
    description: '椭圆形跑道环抱着一片草地，障碍杆按颜色高低排开。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-field-visit', label: '沿围栏慢跑', description: '沿围栏慢跑，约 15 分钟。',
      x: 0, z: 0, minutes: 15, energyDelta: -4, moraleDelta: 5, stressDelta: -3,
      result: '跑完一圈，隔着木栏的小马也跟了一圈，最后比你早了半个身位。', prompt: '刚在马术训练场沿围栏慢跑。',
    }],
  },
  {
    id: 'tsurumaki-dome', label: '弦卷家·山顶天文台', zone: 'peak', outdoors: false, minutes: 0, point: [592, 229],
    description: '银色穹顶嵌在山脊上，一台长筒望远镜正从狭长的开口伸出来。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-dome-visit', label: '转动观测穹顶', description: '转动观测穹顶，约 12 分钟。',
      x: 0, z: 0, minutes: 12, energyDelta: 0, moraleDelta: 5, stressDelta: -2,
      result: '齿轮咔哒一响，狭长的天窗对准了星图上绘着天鹅的位置。', prompt: '刚在山顶天文台转动观测穹顶。',
    }],
  },
  {
    id: 'tsurumaki-lodge', label: '弦卷家·松林山庄', zone: 'peak', outdoors: false, minutes: 9, point: [437, 244],
    description: '杉木屋前堆着劈好的木柴，壁炉旁的沙发宽得足够整个人陷进去。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-lodge-visit', label: '靠着壁炉休息', description: '靠着壁炉休息，约 25 分钟。',
      x: 0, z: 0, minutes: 25, energyDelta: 15, moraleDelta: 2, stressDelta: -6,
      result: '毯子有淡淡的松木味。木柴偶尔噼啪响一下，窗外一片安静。', prompt: '刚在松林山庄靠着壁炉休息。',
    }],
  },
  {
    id: 'tsurumaki-airship', label: '弦卷家·私人飞艇坪', zone: 'peak', outdoors: true, minutes: 14, point: [750, 199],
    description: '山顶削出一片宽得像操场的停机坪。巨大的金色飞艇系在塔架旁。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-airship-visit', label: '登上飞艇环游', description: '登上飞艇环游，约 30 分钟。',
      x: 0, z: 0, minutes: 30, energyDelta: 2, moraleDelta: 9, stressDelta: -5,
      result: '庄园在脚下慢慢摊开。飞过一整片森林以后，居然还看得见弦卷家的围墙。', prompt: '刚在私人飞艇坪登上飞艇环游。',
    }],
  },
  {
    id: 'tsurumaki-library', label: '弦卷家·山中藏书楼', zone: 'peak', outdoors: false, minutes: 7, point: [471, 138],
    description: '深色书架沿塔壁盘旋向上，一架小梯子挂在黄铜滑轨上。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-library-visit', label: '翻找旧庄园地图', description: '翻找旧庄园地图，约 15 分钟。',
      x: 0, z: 0, minutes: 15, energyDelta: 1, moraleDelta: 4, stressDelta: -3,
      result: '摊开羊皮纸才发现，今天的整个主馆区，在旧地图上只标了“前院”两个字。', prompt: '刚在山中藏书楼翻找旧庄园地图。',
    }],
  },
  {
    id: 'tsurumaki-falls', label: '弦卷家·萤火瀑布', zone: 'peak', outdoors: true, minutes: 11, point: [567, 410],
    description: '泉水沿着层层石阶落进深潭。岩壁上的苔藓间藏着许多微小的光点。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-falls-visit', label: '在潭边听瀑布', description: '在潭边听瀑布，约 12 分钟。',
      x: 0, z: 0, minutes: 12, energyDelta: 4, moraleDelta: 3, stressDelta: -5,
      result: '远处传来整点的钟声。水声盖住前几下，最后一声却意外清楚。', prompt: '刚在潭边听了会儿瀑布，隐约听见远处的钟声。',
    }],
  },
  {
    id: 'tsurumaki-wheel', label: '弦卷家·星光摩天轮', zone: 'park', outdoors: true, minutes: 0, point: [1004, 291],
    description: '彩色吊舱缓缓升过树梢。最高处能把白鸟湖和观星山一起装进窗框。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-wheel-visit', label: '坐一圈摩天轮', description: '坐一圈摩天轮，约 15 分钟。',
      x: 0, z: 0, minutes: 15, energyDelta: 3, moraleDelta: 6, stressDelta: -3,
      result: '到最高点时，山顶的飞艇从窗边飘过。吊舱上的影子也跟着晃了一下。', prompt: '刚在星光摩天轮坐一圈摩天轮。',
    }],
  },
  {
    id: 'tsurumaki-carousel', label: '弦卷家·旋转木马', zone: 'park', outdoors: true, minutes: 6, point: [925, 396],
    description: '两层木马在金色顶棚下交错起伏，最外圈还藏着一辆南瓜车。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-carousel-visit', label: '骑上白色木马', description: '骑上白色木马，约 6 分钟。',
      x: 0, z: 0, minutes: 6, energyDelta: 0, moraleDelta: 5, stressDelta: -2,
      result: '手风琴拉长最后一个音，木马正巧停在那辆南瓜车旁边。', prompt: '刚在旋转木马骑上白色木马。',
    }],
  },
  {
    id: 'tsurumaki-coaster', label: '弦卷家·云端过山车', zone: 'park', outdoors: true, minutes: 8, point: [1139, 273],
    description: '红色轨道从拱门背后猛地升高，又绕着整座山坡俯冲下来。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-coaster-visit', label: '坐上第一排', description: '坐上第一排，约 7 分钟。',
      x: 0, z: 0, minutes: 7, energyDelta: -3, moraleDelta: 8, stressDelta: -4,
      result: '车厢冲下去的那一刻，眼前只剩一片蓝。回到站台时，刘海全竖起来了。', prompt: '刚在云端过山车坐上第一排。',
    }],
  },
  {
    id: 'tsurumaki-circus', label: '弦卷家·马戏大帐篷', zone: 'park', outdoors: false, minutes: 5, point: [1091, 396],
    description: '红白条纹的帐篷里垂下两排彩旗，圆形舞台中央放着几只软球。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-circus-visit', label: '尝试三球杂耍', description: '尝试三球杂耍，约 10 分钟。',
      x: 0, z: 0, minutes: 10, energyDelta: -1, moraleDelta: 5, stressDelta: -2,
      result: '终于接住了第三颗球。谢幕时，另外两颗从臂弯里一起滚到了地上。', prompt: '刚在马戏大帐篷尝试三球杂耍。',
    }],
  },
  {
    id: 'tsurumaki-candy', label: '弦卷家·糖果工厂', zone: 'park', outdoors: false, minutes: 7, point: [1197, 366],
    description: '屋顶立着一根巨大的拐杖糖。橱窗里，刚拉好的糖丝还冒着热气。', obstacles: [],
    interactions: [{
      id: 'tsurumaki-candy-visit', label: '卷一朵棉花糖', description: '卷一朵棉花糖，约 8 分钟。',
      x: 0, z: 0, minutes: 8, energyDelta: 5, moraleDelta: 4, stressDelta: -2,
      result: '想卷成一朵云，转着转着长出两只耳朵，干脆给它加了个笑脸。', prompt: '刚在糖果工厂卷一朵棉花糖。',
    }],
  },
];

export const estateRooms = grounds.map(({ point: [px, py], zone, minutes, ...room }) => ({
  ...room, parentLocationId: estate.id,
  entrance: { x: estate.x + (px - 610) * .075, z: estateGate.z + (py - 1162) * .066, yaw: 0 },
}));
export const estatePins = [
  { id: estate.id, name: estateGate.label, short: '正门', x: estateGate.x, y: estateGate.z,
    zone: 'home', point: [610, 1162] as [number, number], minutes: 4,
    desc: estate.description, sub: '式根岛 · 野伏港接驳车', cat: 'home', group: estate.name, kind: 'place' },
  ...estateRooms.map((r, i) => ({
    id: r.id, name: r.label, short: r.label.split('·')[1], x: r.entrance.x, y: r.entrance.z,
    zone: grounds[i].zone, minutes: grounds[i].minutes, point: grounds[i].point,
    desc: r.description, sub: r.interactions[0].label, group: estate.name, kind: 'place',
    cat: r.id === 'tsurumaki-salon' ? 'home' : r.outdoors || r.id === 'tsurumaki-glasshouse' ? 'park' : 'culture',
  })),
];
export const estatePin = new Map<string, typeof estatePins[number]>(estatePins.map(p => [p.id, p]));
export const estateZone = (id: string) => estateZones.find(z => z.key === estatePin.get(id)?.zone);
type Leg = { from: string; to: string; minutes: number };
const paths = new Map<string, Leg[]>(estatePins.map(p => [p.id, []]));
export const estatePaths: Leg[] = [];
function connect(from: string, to: string, minutes: number) {
  const leg = { from, to, minutes };
  paths.get(from)!.push(leg);
  paths.get(to)!.push({ from: to, to: from, minutes });
  estatePaths.push(leg);
}
for (const pin of estatePins) {
  if (pin.minutes) connect(pin.id, estateZone(pin.id)!.hub, pin.minutes);
}
const hub = (zone: Zone) => estateZones.find(z => z.key === zone)!.hub;
connect(hub('home'), hub('rose'), 11);
connect(hub('home'), hub('lake'), 14);
connect(hub('home'), hub('peak'), 21);
connect(hub('rose'), hub('farm'), 16);
connect(hub('farm'), hub('peak'), 19);
connect(hub('peak'), hub('park'), 17);
connect(hub('lake'), hub('park'), 12);

export function estateRoute(from: string, to: string) {
  if (!paths.has(from) || !paths.has(to)) return;
  const legs = shortestLegs(from, to, id => paths.get(id)!);
  if (!legs) return;
  return { ids: [from, ...legs.map(leg => leg.to)], minutes: legs.reduce((n, leg) => n + leg.minutes, 0) };
}
export function estatePath(from: string, to: string) {
  return from === to ? undefined : estateRoute(from, to)?.ids;
}
export function estateWalk(from: string, to: string) {
  return estatePath(from, to)?.map(id => {
    const p = estatePin.get(id)!;
    return [p.x, p.y] as [number, number];
  });
}
/** The nearby strip shows the current wing and connecting paths. The atlas reaches every stop. */
export function estateNearby(id: string) {
  const zone = estateZone(id);
  if (!zone) return [];
  return Array.from(new Set([
    ...estatePins.filter(p => p.zone === zone.key && p.id !== id).map(p => p.id),
    ...paths.get(zone.hub)!.map(leg => leg.to).filter(key => key !== id),
  ]));
}
