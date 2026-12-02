import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// 角色卡构建时，scripts/build_card.py 会把这些短关键词换成 SillyTavern 正则关键词。
const root = process.cwd();
const table = JSON.parse(readFileSync(join(root, 'scripts/worldbook_regex_keys.json'), 'utf8')).keys as Record<string, string>;

// 与 SillyTavern 的 parseRegexFromString 相同的写法：/pattern/flags
function toRegExp(source: string): RegExp {
  const match = /^\/([\w\W]+?)\/([gimsuy]*)$/.exec(source);
  if (!match) throw new Error(`不是正则关键词：${source}`);
  return new RegExp(match[1]!, match[2]);
}

const cases: Record<string, { hit: string[]; miss: string[] }> = {
  灯: {
    hit: ['灯低着头，把笔记本抱在胸前。', '和灯一起回家', '灯下意识地握紧话筒', '灯会把歌词写在本子上', '高松灯'],
    miss: ['路口的信号灯刚刚变绿', '灯光暗了下来', '路灯亮起', '红绿灯', '台灯', '霓虹灯招牌', '灯笼', '补光灯', '开灯', '关灯', '聚光灯', '灯火通明', '灯下的影子', '走马灯', '应援灯'],
  },
  雪: {
    hit: ['雪酱', '月代雪', '和雪一起住', '雪轻声说'],
    miss: ['下雪了', '雪花飘落', '白雪', '积雪', '雪糕', '雪纺衬衫', '滑雪', '雪白的墙', '雪上加霜'],
  },
  睦: { hit: ['若叶睦', '睦点了点头'], miss: ['和睦相处', '睦邻友好'] },
  安安: { hit: ['夏目安安', '安安翻开速写本'], miss: ['安安静静地坐着', '平平安安', '安安稳稳'] },
  可可: {
    hit: ['泽渡可可', '可可开播了', '可可酱'],
    miss: ['粉樱热可可', '可可夹心棒', '可可粉', '一杯热可可', '可可爱爱'],
  },
  雪莉: { hit: ['橘雪莉', '雪莉笑了'], miss: ['一杯雪莉酒'] },
  诺亚: { hit: ['城崎诺亚'], miss: ['诺亚方舟'] },
  玛格: { hit: ['宝生玛格', '玛格咖啡馆'], miss: ['玛格丽特', '玛格丽塔'] },
  单衣: { hit: ['花取单衣', '单衣推了推眼镜'], miss: ['穿着单衣', '一件单衣'] },
  铃兰: { hit: ['羽贺铃兰'], miss: ['一束铃兰', '铃兰花'] },
  打工: { hit: ['去打工搬运建材', '打工的工地'], miss: ['祥子在启航商贸打工', '打工结束后回家'] },
  RiNG: { hit: ['去RiNG排练', '池袋的RING'], miss: ['during the show', 'earring'] },
  大家的日常: { hit: ['魔裁大家的日常', '大家的日常和牢屋敷时不同'], miss: ['大家的日常就是这样'] },
};

describe('世界书正则关键词', () => {
  it('每条规则都能被 SillyTavern 解析，且对应的原关键词确实存在', () => {
    const dir = join(root, 'src/worldbook');
    const keys = new Set<string>();
    for (const file of readdirSync(dir).filter(name => name.endsWith('.json'))) {
      for (const entry of JSON.parse(readFileSync(join(dir, file), 'utf8')).entries ?? []) {
        for (const key of entry.keys ?? []) keys.add(key);
      }
    }
    for (const [plain, source] of Object.entries(table)) {
      expect(() => toRegExp(source)).not.toThrow();
      expect(keys.has(plain), plain).toBe(true);
    }
  });

  for (const [plain, { hit, miss }] of Object.entries(cases)) {
    it(`「${plain}」只在指人物或地点时触发`, () => {
      const regex = toRegExp(table[plain]!);
      for (const text of hit) expect(regex.test(text), text).toBe(true);
      for (const text of miss) expect(regex.test(text), text).toBe(false);
    });
  }
});
