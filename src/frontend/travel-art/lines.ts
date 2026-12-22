import type { Resident, Slot } from './residents';
import type { CastId, TravelScene } from './route';
import { isStreetTrip } from './shots';

interface Lines {
  name: string;
  passing: string;
  here: string;
  thought: Record<CastId, string>;
}

// The resident speaks in the bubble. The viewpoint character's thought is
// only a choice prompt. Neither is submitted as a line spoken by the player.
const lines: Record<Resident, Lines> = {
  'bang-tomori': {
    name: '灯', passing: '等一下……这个，像不像星星？', here: '这个……可以一起看吗？',
    thought: {
      soyo: '小灯好像发现了什么。去看看？', sakiko: '灯……她有话想对我说吗？',
      renako: '她想给我看什么呢……过去看看？', emma: '她好像有点紧张。走近一点听吧？',
    },
  },
  'bang-anon': {
    name: '爱音', passing: '喂——这边！看我刚换的发夹！', here: '来得正好！帮我挑个颜色嘛！',
    thought: {
      soyo: '爱音酱都挥了半天手了。过去吧？', sakiko: '千早同学？她倒是很有精神呢。',
      renako: '啊，真的是在招呼我！要过去吗？', emma: '她好像在等我的意见。去看看吧？',
    },
  },
  'bang-taki': {
    name: '立希', passing: '喂，等下。听听这段鼓点？', here: '我还有几分钟。要聊就现在。',
    thought: {
      soyo: '立希难得肯歇一会儿。陪陪她？', sakiko: '椎名同学……去听听她要说什么？',
      renako: '眼神好凶……但她好像在等我过去。', emma: '是鼓手啊。问问她平时在哪儿练习？',
    },
  },
  'bang-rana': {
    name: '乐奈', passing: '嘘。猫。', here: '抹茶芭菲。一起去？',
    thought: {
      soyo: '乐奈酱，怎么又一个人跑出来了？', sakiko: '她就这么盯着我……过去问问吧？',
      renako: '我、我吗？她一直在看我这边。', emma: '她给我让了点位置。要过去吗？',
    },
  },
  'bang-mutsumi': {
    name: '小睦', passing: '……要一起走吗？', here: '……这里很安静。',
    thought: {
      soyo: '欸？是小睦，要不要看看她？', sakiko: '欸？是小睦，要不要看看她？',
      renako: '她刚刚……是不是朝我点头了？', emma: '她看起来有话想说。去听听？',
    },
  },
  'bang-uika': {
    name: '初华', passing: '你看，那边的天空好漂亮。', here: '有空吗？陪我待一小会儿吧。',
    thought: {
      soyo: '那是初华吧？要过去打声招呼吗？', sakiko: '初华…？要不要去一趟？',
      renako: '咦，三角初华本人？我可以过去吗？', emma: '这声音好耳熟。去和她聊几句？',
    },
  },
  'bang-umiri': {
    name: '海铃', passing: '我刚好空出十分钟。你呢？', here: '耳机分你一边。听听低音？',
    thought: {
      soyo: '好难得，能跟海铃聊聊贝斯呢。', sakiko: '海铃居然有空。正好问问她的近况？',
      renako: '看上去好酷……我能接上话吗？', emma: '那是贝斯吧？想跟她聊聊音乐。',
    },
  },
  'bang-nyamu': {
    name: '喵梦', passing: '先别走呀！这边的光超好！', here: '帮喵梦看看，哪个角度比较好？',
    thought: {
      soyo: '喵梦在调镜头。要去帮她一下吗？', sakiko: '若麦……这次又想拍什么？',
      renako: '等、等一下，我也要入镜吗？', emma: '她还在找角度。过去帮她掌镜？',
    },
  },
  'poppin-kasumi': {
    name: '香澄', passing: '等一下！我刚想到一句超闪亮的副歌！', here: '来得正好！我唱前半句，你接后半句！',
    thought: {
      soyo: '香澄前辈都打起拍子了。跟着哼两句吧？', sakiko: '户山前辈……这次又想到了什么旋律？',
      renako: '诶，我也要唱吗？只哼哼的话倒是可以……', emma: '听起来好开心。我也想跟着唱！',
    },
  },
  'poppin-tae': {
    name: '多惠', passing: '刚才那声音，像不像吉他泛音？', here: '我刚调好一把琴。想听吗？',
    thought: {
      soyo: '是多惠前辈。想听听她今天的音色。', sakiko: '花园前辈在试琴。听一小段再走？',
      renako: '只听一首……应该赶得上吧？', emma: '她一说起吉他，眼睛都亮了。去听听？',
    },
  },
  'poppin-rimi': {
    name: '里美', passing: '啊……要不要一起听？这段贝斯是我弹的。', here: '那个……能帮我听听这段低音吗？',
    thought: {
      soyo: '里美前辈的贝斯啊。想听听她怎么处理尾音。', sakiko: '牛込前辈留了一边耳机给我。听一听吧？',
      renako: '她好像鼓起了好大的勇气……过去听听吧？', emma: '我喜欢低音响起来的感觉。去听听？',
    },
  },
  'poppin-saya': {
    name: '沙绫', passing: '闻到香味了？刚出炉的，要尝尝吗？', here: '正好歇一会儿。要分一半面包吗？',
    thought: {
      soyo: '是山吹家的面包呢。陪沙绫前辈聊一会儿吧？', sakiko: '山吹前辈……那就承她的好意，稍歇片刻吧。',
      renako: '糟糕，肚子叫了……她没听见吧？', emma: '好香！想问问沙绫是怎么烤的。',
    },
  },
  'poppin-arisa': {
    name: '有咲', passing: '喂，等一下！……也没什么，就是打个招呼。', here: '有空吗？帮我听听这两个和弦哪个好。',
    thought: {
      soyo: '有咲前辈好像还有话想说。去问问吧？', sakiko: '市谷前辈在叫我。过去听听她的想法吧。',
      renako: '刚才吓了我一跳……先打个招呼吧？', emma: '她朝我这边看了好几次。去找她吧！',
    },
  },
  'bang-kokoro': {
    name: '心', passing: '嘿——那边看起来有超好玩的事！一起去吧！', here: '太好了！你现在有空吗？来一起想个让人笑出来的点子吧！',
    thought: {
      soyo: '是弦卷前辈呢……不过去的话，感觉她会一路挥着手跑过来。', sakiko: '弦卷前辈？她看起来又想到什么出人意料的企划了。',
      renako: '好、好耀眼的气场！我能跟上她的节奏吗……', emma: '她笑得好开心呀！过去看看是什么好玩的事吧？',
    },
  },
  'bang-mashiro': {
    name: '真白', passing: '啊、那个……不好意思，我是不是挡路了……？', here: '呜、那个……刚记下一句歌词，如果不介意的话……',
    thought: {
      soyo: '是月之森的仓田学姐呢。先问一声贵安，再聊几句吧？', sakiko: '仓田学姐……当年看了 Morfonica 的演出才动了组乐队的念头，如今也只剩一句贵安了吧。',
      renako: '总觉得和她有种莫名的亲切感……过去搭个话吧？', emma: '她好像有点害羞，但眼神很认真呢。过去听听吧？',
    },
  },
  'bang-aya': {
    name: '彩', passing: '啊！请等一下——刚才那个角度光线超好的！', here: '刚好在整理排练笔记呢，要一起聊几句吗？',
    thought: {
      soyo: '是 Pastel*Palettes 的丸山前辈。过去问候一下吧？', sakiko: '丸山前辈在整理笔记。打声招呼再走吧。',
      renako: '哇，是真正的偶像！我可以过去说话吗……', emma: '她好有活力呀！去看看她在记什么吧？',
    },
  },
  'bang-himari': {
    name: '绯玛丽', passing: '啊——正好！你知道前面那家限定布丁还有没有货吗？', here: '诶、诶、哦——！……咳，那个，要一起逛甜品区吗？',
    thought: {
      soyo: '是 Afterglow 的上原前辈，声音好有精神呢。过去打声招呼吧？', sakiko: '上原前辈……看她这么开心，好像发现了什么新甜品。',
      renako: '好活泼的前辈！一起聊聊甜品的话应该没问题吧？', emma: '限定甜品！我也想听听她推荐哪一款！',
    },
  },
  'bang-nanami': {
    name: '七深', passing: '呀吼～刚好路过，要一起普通地散步吗？', here: '这个扭蛋机的新款小摆件很普通地可爱呢，要不要看看？',
    thought: {
      soyo: '是月之森的广町学姐呢，先向她问一声贵安吧？', sakiko: '广町学姐……Morfonica 的贝斯手。先礼貌致意再聊两句吧。',
      renako: '她说话软绵绵的好好亲近……过去看看她在抽什么扭蛋？', emma: '她笑得好神秘又温柔，去看看那个小摆件吧？',
    },
  },
  'bang-yukina': {
    name: '友希那', passing: '……站住。你对刚才那段旋律有什么看法？', here: '若无要事，便一起静听片刻吧。',
    thought: {
      soyo: '是 Roselia 的凑前辈……气场好强，还是认真回应吧。', sakiko: '凑友希那前辈。面对 Roselia 的主唱，不能失了礼数。',
      renako: '气、气场好压迫！但我逃走的话会不会更失礼……', emma: '她的眼神好专注，像在认真听什么声音。去打个招呼？',
    },
  },
  'bang-arale': {
    name: '阿拉蕾', passing: '呀吼——！等等我，刚才那段旋律我差点就抓住了！', here: '正好想找人试听新歌清唱呢，你要不要听两句？',
    thought: {
      soyo: '是梦限大Mewtype 的仲町同学，精力真是充沛呢。过去打个招呼吧？', sakiko: '仲町同学似乎很有干劲。稍微停一下也没关系。',
      renako: '哇，双马尾和猫耳发箍好亮眼！去听她唱两句吧？', emma: '声音好响亮呀！她好像发现什么好玩的事了。',
    },
  },
  'bang-rokka': {
    name: '六花', passing: '哇、哇不好意思差点撞到你！我正赶着去 Galaxy 打工……！', here: '那、那个！刚才路过听到吉他声了，请问也是来听演出的吗？',
    thought: {
      soyo: '是 RAISE A SUILEN 的朝日同学，看起来有点慌张呢。过去帮一把吧？', sakiko: '朝日同学……听说她上台时气场判若两人。打声招呼吧。',
      renako: '感觉是个很认真又容易紧张的前辈，过去聊几句试试看？', emma: '她背着吉他好拼命呀！去跟她说声辛苦了吧？',
    },
  },
  'bang-viola': {
    name: '薇欧拉', passing: '哎呀，真是巧遇呢。今天也请过得愉快哦。', here: '难得遇见你，介意陪我聊两句吗？放心，只是普通闲谈。',
    thought: {
      soyo: '是薇欧拉同学……笑容非常得体，但总觉得她在不动声色地观察人。', sakiko: '眼神很冷静呢。保持礼貌，不要轻易露出破绽。',
      renako: '呜……明明笑得很温柔，为什么莫名有点背后发凉……', emma: '她说话好客气呀，不过眼神好像一直在打量我呢。',
    },
  },
  'bang-nonoka': {
    name: '野乃花', passing: '嘿咻——！抓到你啦！要不要一起去看看新开的甜品摊？', here: '我刚学会一个新的吉他和弦哦！趁我还没忘快听听看！',
    thought: {
      soyo: '是梦限大Mewtype 的宫永同学，好有活力的女孩子。', sakiko: '毫无心机、直来直去的性格呢，让人意外地不讨厌。',
      renako: '兔耳发箍超可爱！感觉跟她聊起来完全不用紧张……', emma: '哇，蹦蹦跳跳的好开心！一起去看看她学会的新和弦吧？',
    },
  },
};

export function encounterLines(scene: TravelScene, id: Resident, slot: Slot) {
  const { actor } = scene;
  const { name, passing, here, thought } = lines[id];
  const place = slot === 'departure' ? scene.from : scene.to;
  let voice = slot === 'road' ? passing : here;
  if (id === 'bang-uika' && actor === 'sakiko') voice = '小祥小祥！快过来！';
  if (id === 'bang-anon' && actor === 'soyo') voice = slot === 'road' ? '素世世！这边这边！' : '素世世，帮我挑个颜色嘛！';
  if (id === 'bang-mutsumi' && actor === 'sakiko') voice = '祥子……我在这儿。';
  if (id === 'bang-tomori' && slot !== 'road' && place.id === 'bookshop') voice = '这本诗集……有一句，好像歌词。';
  if (id === 'bang-taki' && slot !== 'road' && place.id.startsWith('ring-')) voice = '刚好换班。进来坐会儿？';
  if (id === 'bang-rana' && slot !== 'road' && place.id === 'pocket-park') voice = '看。那只猫又来了。';
  if (id === 'bang-mutsumi' && actor === 'soyo' && slot === 'road') voice = '……素世？';
  if (id === 'bang-kokoro' && slot !== 'road' && place.id === 'circle') voice = '快来看！我觉得在这边开一场惊喜演出一定超棒！';
  if (id === 'bang-mashiro' && slot !== 'road' && place.id === 'bookshop') voice = '那边的架子上，有弗兰切斯卡的新周边……欸、不好意思自言自语了。';
  if (id === 'bang-mashiro' && actor === 'sakiko') voice = '贵安……丰川同学。今天也刚好路过这边吗？';
  if (id === 'bang-mashiro' && actor === 'soyo') voice = '贵安，长崎同学……最近在大学还好吗？';
  if (id === 'bang-nanami' && actor === 'sakiko') voice = '贵安，丰川同学～今天也在普通地忙乐队的事吗？';
  if (id === 'bang-nanami' && actor === 'soyo') voice = '贵安，长崎同学～今天有空一起普通地聊会儿天吗？';
  if (id === 'bang-yukina' && slot !== 'road' && place.id === 'pocket-park') voice = '……咳，我只是路过这里。那只猫自己靠过来的。';
  if (id === 'bang-tomori' && actor === 'renako' && place.id === 'bookshop' && slot !== 'road')
    return { name, voice, question: '她把书挪过来了。一起读读看？' };
  return { name, voice, question: actor === 'custom' ? name + '在叫我。要过去看看吗？' : thought[actor] };
}

// Allow at most one unsolicited interruption per leg. Keep the same choice
// across redraws without changing the story's random rolls.
export function callingSlot(scene: TravelScene): Slot | undefined {
  const { actor, residents, day, from, to, mode } = scene;
  // Passengers can choose to talk on the platform. Nobody flags down a ride,
  // including Uika when Sakiko is travelling.
  if (!residents || !isStreetTrip(mode)) return;
  const slots = ['road', 'destination'] as const;
  if (actor === 'sakiko') {
    const uika = slots.find(slot => residents[slot] === 'bang-uika');
    if (uika) return uika;
  }
  for (const slot of slots) {
    const id = residents[slot];
    if (!id || (slot === 'road' && id === 'bang-mutsumi')) continue;
    let seed = day ?? 1;
    for (const ch of [actor, from.id, to.id, mode, id, slot].join('/'))
      seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
    if (seed % 5 === 0) return slot;
  }
}
