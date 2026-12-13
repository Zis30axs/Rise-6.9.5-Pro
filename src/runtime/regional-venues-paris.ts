import type { LocationService } from './location-services';
import { regionalEffects, type RegionalVenueHours } from './regional-service-effects';

// Local activity windows and JPY prices are game values. The streets stay open for travel.
export const parisVenueHours: readonly RegionalVenueHours[] = [
  {
    locationId: 'paris-notre-dame', label: '巴黎圣母院', outdoor: false,
    hoursLabel: '08:30–18:30', opens: 8 * 60 + 30, closes: 18 * 60 + 30,
    description: '西岱岛上，参观的队伍沿着广场排向双塔。转过街角有卖法棍的面包店；过桥到圣米歇尔，街边小馆还供应焗蜗牛和鹅肝。',
  },
  {
    locationId: 'paris-louvre', label: '卢浮宫', outdoor: false,
    hoursLabel: '展厅 09:00–18:00，周二闭馆', opens: 9 * 60, closes: 18 * 60, closedWeekdays: [2],
    description: '玻璃金字塔下，通往德农馆和黎塞留馆的扶梯分向两边。选一条路线购票参观，出馆后回到拿破仑庭院。',
  },
  {
    locationId: 'paris-alexandre', label: '亚历山大三世桥', outdoor: true,
    hoursLabel: '全天开放', opens: null, closes: null,
    description: '桥上的路灯排成两列。沿石阶下到塞纳河边，能看见桥拱正中有一组铜像。',
  },
  {
    locationId: 'paris-eiffel', label: '埃菲尔铁塔', outdoor: true,
    hoursLabel: '登塔 09:30–23:00', opens: 9 * 60 + 30, closes: 23 * 60,
    description: '塔脚的指示牌把队伍分成两路。走楼梯和坐电梯都能到二层观景台，俯瞰战神广场。',
  },
];

export const parisServices: readonly LocationService[] = [
  {
    id: 'paris-notre-dame-roses', locationIds: ['paris-notre-dame'], label: '看南北两扇玫瑰窗',
    description: '沿侧廊轻轻走到横厅，先看北窗中央的圣母像，再转身找南窗一圈圈彩玻璃里的使徒。',
    completionDescription: '从立柱后面再挪半步，整扇北窗才露出来。走回广场，鞋底碰着石板的声音忽然近了。',
    minutes: 35, price: 0, effects: regionalEffects({ energy: -2, morale: 8, stress: -12 }),
  },
  {
    id: 'paris-notre-dame-baguette', locationIds: ['paris-notre-dame'], label: '到街角吃火腿黄油法棍',
    description: '在面包店窗边坐下，剥开半截纸袋。薄薄的火腿折了几层，黄油一直抹到面包尖。',
    completionDescription: '咬完最后一口，纸袋底下积了一小把碎面包皮。隔着橱窗，队尾已经拐过了街角。',
    minutes: 20, price: 980, effects: regionalEffects({ energy: 18, morale: 4, satiety: 36, foodEnergy: 510 }),
  },
  {
    id: 'paris-notre-dame-escargots', locationIds: ['paris-notre-dame'], label: '吃蒜香黄油焗蜗牛',
    description: '过桥到圣米歇尔街角的小馆，点六只焗蜗牛。夹住壳，用小叉挑出蜗牛肉，再拿面包蘸盘底的蒜香黄油。',
    completionDescription: '最后一只蜗牛没夹稳，壳在盘子里转了半圈。好在黄油全让面包接住了。',
    minutes: 25, price: 1650, effects: regionalEffects({ energy: 9, morale: 6, satiety: 20, foodEnergy: 300 }),
  },
  {
    id: 'paris-notre-dame-foie-gras', locationIds: ['paris-notre-dame'], label: '尝鹅肝配烤布里欧修',
    description: '在同一家小馆点一份冷切鹅肝，配温热的烤布里欧修和一点无花果酱。',
    completionDescription: '把鹅肝薄薄铺在烤面包上，再抹一小点果酱。第二口没那么腻，还能尝到面包的焦香。',
    minutes: 30, price: 2750, effects: regionalEffects({ energy: 13, morale: 8, satiety: 26, foodEnergy: 440 }),
  },
  {
    id: 'paris-louvre-marly', locationIds: ['paris-louvre'], label: '逛黎塞留馆的马利庭院',
    description: '买票进馆，沿玻璃顶下的台阶绕着驯马雕像走一圈，再从高处看两匹马的姿势。',
    completionDescription: '绕到另一侧，刚才被马颈挡住的那只手露了出来，缰绳一直绷到马嘴边。',
    minutes: 75, price: 3600, effects: regionalEffects({ energy: -5, morale: 12, stress: -18 }),
  },
  {
    id: 'paris-louvre-denon', locationIds: ['paris-louvre'], label: '逛德农馆看《蒙娜丽莎》',
    description: '买票进馆，沿达鲁阶梯走到胜利女神脚下，再去看《蒙娜丽莎》和对面的《迦拿的婚礼》。',
    completionDescription: '排队时回头看去，《迦拿的婚礼》占了对面一整面墙。画里长桌前的乐手正低头拉弦。',
    minutes: 120, price: 3600, effects: regionalEffects({ energy: -10, morale: 21, stress: -12 }),
  },
  {
    id: 'paris-alexandre-nymphs', locationIds: ['paris-alexandre'], label: '找桥拱上的两条河',
    description: '走下河堤，从桥的两侧分别看一遍铜像，找找水神手边的盾徽有什么不同。',
    completionDescription: '下游一面，塞纳河的水神守着巴黎城徽；绕到上游，换成了涅瓦河的水神和俄国徽章。',
    minutes: 25, price: 0, effects: regionalEffects({ energy: -4, morale: 8, stress: -4 }),
  },
  {
    id: 'paris-alexandre-river', locationIds: ['paris-alexandre'], label: '坐在河边听水声',
    description: '在桥头石阶上歇脚，听水拍上石壁，再听桥洞里慢半拍的回声。',
    completionDescription: '一串小浪从桥底钻出来，拍到脚下第二级石阶才退回去。',
    minutes: 15, price: 0, effects: regionalEffects({ energy: 5, stress: -6 }),
  },
  {
    id: 'paris-eiffel-stairs', locationIds: ['paris-eiffel'], label: '走 674 级台阶登上二层',
    description: '买楼梯票，顺着塔腿往上爬。到一层歇口气，再爬到二层，沿观景台走一圈后步行下塔。',
    completionDescription: '上楼时每过一个拐角，底下的人就小一点。下塔的最后几级，已经能看清排队的人手里拿着什么了。',
    minutes: 100, price: 1400, effects: regionalEffects({ energy: -18, health: 2, morale: 18, stress: -12 }),
  },
  {
    id: 'paris-eiffel-lift', locationIds: ['paris-eiffel'], label: '乘电梯往返二层观景台',
    description: '买电梯票上二层，从战神广场那一面绕到河边，沿着塞纳河找亚历山大三世桥，再乘电梯下塔。',
    completionDescription: '从二层看下去，一座座桥挨得很近。电梯降到半途，河道就被屋顶挡住了。',
    minutes: 75, price: 2200, effects: regionalEffects({ energy: -4, morale: 15, stress: -14 }),
  },
];
