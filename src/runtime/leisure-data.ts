import type { SocialSkillId } from './social-skills';

export const leisureVenues = [
  { locationId: 'star-cinema', label: '池袋星映电影院', hoursLabel: '按场次入场',
    description: '大厅里亮着本周片单。买好票可以在窗边等开场，散场后还有一桌影迷留在这里聊天。' },
  { locationId: 'star-net', label: '东池袋电竞漫画网吧', hoursLabel: '全天营业',
    description: '窗边一排电竞席，往里是双人包间和组队区。漫画架的尽头飘来咖啡香。' },
];
export const leisureTitles: Readonly<Record<string, string>> = {
  'star-cinema': '星映 · 选座与映后谈', 'star-net': '上机与漫画吧', 'hotel-lune-room': '月隐 · 客房服务',
};
export const luneRates = [
  { key: 'standard', name: '标准房', short: 3800, night: 7800, detail: '双人床 · 独立浴室' },
  { key: 'theme', name: '星夜主题房', short: 5200, night: 10800, detail: '星空灯 · 环绕音响' },
  { key: 'view', name: '高层景观房', short: 7500, night: 15000, detail: '落地窗 · 池袋夜景' },
  { key: 'suite', name: '月隐套房', short: 12000, night: 24000, detail: '独立客厅 · 宽屏投影' },
].flatMap(room => [true,false].map(short => ({
  id: !short && room.key === 'standard' ? 'hotel-lune-check-in' : 'hotel-lune-' + room.key + (short ? '-3h' : '') + '-check-in',
  name: room.name, detail: room.detail, period: short ? '休息 3 小时' : '过夜', short, price: short ? room.short : room.night,
})));

export const films = [
  { id:'bang', name:'BanG Dream⚡️⭐️', genre:'乐队特映', duration:108,
    hook:'排练室里只剩一把吉他。香澄前辈会先去找谁？',
    ending:'香澄把空椅子一张张拉回来，问每个人最想从哪一小节再来一次。有人轻敲了四拍。第二遍，鼓声才跟上来。',
    topic:'如果香澄一上来就说「我们得把整首练完」，那四拍还会响吗？' },
  { id:'post', name:'末班车的回信', genre:'青春', duration:96,
    hook:'五年没说话的两个人，错过了同一班末班车。',
    ending:'她把写满五页的信折回口袋，只问了一句「要一起走到下一站吗？」对方把伞往这边移了移。',
    topic:'那封信还需要寄出去吗？' },
  { id:'tide', name:'退潮前十分钟', genre:'悬疑', duration:115,
    hook:'海边小镇的三份证词里，有一个完全相同的停顿。',
    ending:'录音机又响了。这一次，大家听清了停顿里的汽笛，三个证人其实站在同一条船上。',
    topic:'如果只能再问一位证人一个问题，你会怎么问？' },
  { id:'bakery', name:'星期四不卖面包', genre:'喜剧', duration:91,
    hook:'两家面包店抢了半条街的生意，却同时贴出了歇业告示。',
    ending:'两位店主在女儿的运动会上抢起了接力棒。最后一棒，他们笑着跑了个平手。',
    topic:'如果明天他们又开始抢生意，今天的和解还算数吗？' },
];
export const reflections: { skill: SocialSkillId; label: string; text: string }[] = [
  {skill:'perception',label:'察言观色',text:'在影评卡上记下转折前的一个小动作，猜猜当时谁已经改变了主意。'},
  {skill:'empathy',label:'共情倾听',text:'听完一位影迷的感想，试着用自己的话复述，问问有没有理解错。'},
  {skill:'expression',label:'坦诚表达',text:'在映后谈里讲讲最戳自己的那一幕，哪怕和大家的看法不一样。'},
  {skill:'persuasion',label:'说服交涉',text:'用片中的一个细节，邀请持相反意见的影迷换个角度看结尾。'},
  {skill:'organizing',label:'活动组织',text:'给散场后留下的人分组，约好发言顺序，让每个人都有机会开口。'},
  {skill:'mediation',label:'冲突调解',text:'请争论的两边各说一句最认同对方的地方，再把分歧写在影评卡上。'},
];
const bandDiscussion: Record<SocialSkillId,string> = {
  perception:'把画面停在四拍之前。谁的手已经离开门把？试着说说她为什么留下。',
  empathy:'听听有人为什么更在意那段沉默。复述一遍，问问自己有没有听懂。',
  expression:'如果你也想过离开排练室，当时最想听到哪句话？说说自己的答案。',
  persuasion:'有人觉得香澄应该直接数拍。用空椅子那一幕，讲讲先问一句的好处。',
  organizing:'照香澄前辈的办法，请每人挑最想重听的一小节，再商量回放顺序。',
  mediation:'想从头再来和只想练副歌的两边都没说服对方。请他们先找出共同想练的四拍。',
};
export function filmExercises(id: string) {
  return id === 'bang' ? reflections.map(r => ({ ...r, text:bandDiscussion[r.skill] })) : reflections;
}
export const snacks = [{id:'none',name:'不加餐',price:0},{id:'tea',name:'冰乌龙',price:300},{id:'pop',name:'焦糖爆米花＋可乐',price:680}];
export const stations = [
  { id:'desk', name:'单人电竞席', min:1, max:1, price:450 },
  { id:'duo', name:'双人包间', min:2, max:2, price:1000 },
  { id:'team', name:'组队区', min:2, max:5, price:1400 },
];
export const pastimes = [
  { id:'play', name:'开一局游戏', minutes:45, price:0, stress:-7, energy:-3 },
  { id:'manga', name:'翻一本漫画', minutes:30, price:0, stress:-4, energy:0 },
  { id:'coffee', name:'自助咖啡', minutes:5, price:180, stress:0, energy:2 },
  { id:'noodle', name:'热汤面', minutes:15, price:480, stress:-2, energy:0 },
];
export const roomMenu = [
  { id:'light', name:'切换灯光', minutes:1, price:0, stress:0, energy:0 },
  { id:'project', name:'投影 · 星海短片', minutes:35, price:0, stress:-5, energy:0 },
  { id:'tea', name:'送来一壶花茶', minutes:10, price:350, stress:-2, energy:1 },
  { id:'cake', name:'客房甜点', minutes:15, price:650, stress:-3, energy:0 },
];
