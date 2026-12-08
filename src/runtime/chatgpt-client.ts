/** A saved reply records what the owner could see when the question was asked. */
export interface ChatGptExchange {
  question: string;
  answer: string;
  link: 'appie' | 'worldcalendar' | null;
  topic?: ChatGptTopic;
}
export const CHATGPT_HISTORY_LIMIT = 40;
export const CHATGPT_QUESTION_LIMIT = 400;

export const CHATGPT_THREAD_LIMIT = 50;
export const CHATGPT_TOPICS = ['balance', 'interest', 'agenda', 'weather', 'budget', 'offerAgenda', 'other'] as const;
type ChatGptTopic = typeof CHATGPT_TOPICS[number];
export interface ChatGptThread { id: string; title: string; turns: ChatGptExchange[] }
export interface ChatGptHistory { activeId: string | null; threads: ChatGptThread[] }
export type ChatGptCommand =
  | { type: 'chatgpt_ask'; question: string; threadId?: string | null }
  | { type: 'chatgpt_select'; id: string | null }
  | { type: 'chatgpt_delete'; id: string }
  | { type: 'chatgpt_clear' };

export function historyFromChat(turns?: ChatGptExchange[]): ChatGptHistory {
  return turns?.length ? { activeId: 'legacy', threads: [{ id: 'legacy', title: turns[0].question.slice(0, 60), turns }] }
    : { activeId: null, threads: [] };
}
interface PhoneFacts {
  savingsCents: number;
  walletCents: number;
  interestYen: number;
  annualRate: number;
  weather: string;
  tomorrowWeather?: string;
  now: number;
  calendar: readonly { title: string; start: number; duration: number }[];
  plans: readonly { title: string; time: string; done: boolean }[];
}

const yen = (cents: number) => (cents / 100).toLocaleString('zh-CN', { maximumFractionDigits: 2 }) + ' 日元';
const clock = (minute: number) => [Math.floor(minute / 60) % 24, minute % 60].map(n => String(n).padStart(2, '0')).join(':');

function agenda(facts: PhoneFacts, tomorrow: boolean): string {
  const day = Math.floor(facts.now / 1440) + Number(tomorrow);
  const entries = facts.calendar.filter(e => Math.floor(e.start / 1440) === day && e.start + e.duration > facts.now)
    .map(e => ({ title: e.title, time: clock(e.start) }));
  if (!tomorrow) entries.push(...facts.plans.filter(e => !e.done && e.time >= clock(facts.now)));
  entries.sort((a, b) => a.time.localeCompare(b.time));
  const when = tomorrow ? '明天' : '今天接下来';
  return entries.length ? when + '的安排：\n' + entries.slice(0, 4).map(e => e.time + '  ' + e.title).join('\n')
    + (entries.length > 4 ? '\n其余安排可以在日历里看。' : '') : when + '的日历里没有待办安排。';
}

function arithmetic(text: string): string | undefined {
  const expression = text.replace(/^(?:请|麻烦)?(?:帮我)?(?:算一下|算算|算)?\s*/u, '')
    .replace(/\s*(?:=|等于)?(?:多少|几)?[?。!]?$/u, '')
    .replace(/乘以?|×/gu, '*').replace(/除以?|÷/gu, '/').replace(/加上?/gu, '+').replace(/减去?/gu, '-').trim();
  if (!expression || !/^[\d.\s()+*/-]+$/.test(expression) || !/[+*/-]/.test(expression)) return;
  const tokens = expression.match(/\d+(?:\.\d+)?|\S/g) ?? [];
  let cursor = 0, zeroDivisor = false;
  function factor(): number {
    const token = tokens[cursor++];
    if (token === '-') return -factor();
    if (token === '+') return factor();
    if (token === '(') {
      const value = sum();
      return tokens[cursor++] === ')' ? value : NaN;
    }
    return token && /^\d{1,9}(?:\.\d{1,6})?$/.test(token) ? Number(token) : NaN;
  }
  function product(): number {
    let value = factor();
    while (tokens[cursor] === '*' || tokens[cursor] === '/') {
      const op = tokens[cursor++], right = factor();
      if (op === '/' && right === 0) zeroDivisor = true;
      value = op === '*' ? value * right : value / right;
    }
    return value;
  }
  function sum(): number {
    let value = product();
    while (tokens[cursor] === '+' || tokens[cursor] === '-') {
      const op = tokens[cursor++], right = product();
      value = op === '+' ? value + right : value - right;
    }
    return value;
  }
  const value = sum();
  if (cursor !== tokens.length || Number.isNaN(value) && !zeroDivisor) return;
  if (zeroDivisor) return '除数是 0，这个式子没有定义。';
  if (!Number.isFinite(value)) return '这个结果太大了，超出了可以计算的范围。';
  return expression.replace(/\*/g, '×').replace(/\//g, '÷') + ' = ' + Number(value.toPrecision(15));
}

const unknownReply = '这个问题我还答不上来。我可以帮你查余额、算笔账，或者看看日历。要先看看今天的安排吗？';
const budgetReply = '想知道还差多少钱的话，可以把两个金额写成算式发给我。要先查一下你卡里的余额吗？';

// Only consume a greeting at a word or phrase boundary. Keep the original message in history.
const greeting = /^(hi+|hello|hey|你好[呀啊哇]?|您好|嗨[呀啊]?|哈[喽啰罗]|在吗|早上好|早安|下午好|晚上好|👋)(?:[\s,、。.!?~:;…👋😊\uFE0F\u{1F3FB}-\u{1F3FF}]+|$)/iu;
function greet(word: string): string {
  switch (word.toLowerCase()) {
    case 'hello': return 'Hello!';
    case 'hey': return 'Hey!';
    case '在吗': return '在呀。';
    case '早上好': case '早安': return '早呀！';
    case '下午好': return '下午好！';
    case '晚上好': return '晚上好！';
    case '👋': return '👋';
    default: return /^hi/i.test(word) ? 'Hi!' : '你好呀！';
  }
}

export function answerChatGpt(question: string, facts: PhoneFacts, previous?: ChatGptExchange): ChatGptExchange {
  const reply = (answer: string, link: ChatGptExchange['link'] = null, topic: ChatGptTopic = 'other'): ChatGptExchange => ({ question, answer, link, topic });
  let message = question.normalize('NFKC').trim();
  for (let match = greeting.exec(message); match; match = greeting.exec(message)) {
    message = message.slice(match[0].length);
    if (!message) return reply(greet(match[1]));
  }
  const clauses = message.split(/[，,。；;！!？?]|但是|不过|改为|改成|(?=只想|只查|只看|还是想)/u).map(part => part.trim()).filter(Boolean);
  const declined = /(?:先别|别(?!人)|不要|不用|不需要|不想|不打算|无需|不必|暂不)(?:再|替我|帮我|给我|查|看|去|办理|做|进行|这笔|一下|今天的|我的|的|给[\p{L}]{1,10}?|\s)*(?:转账|付款|转给|打钱|充值|支付|余额|利息|日程|安排|日历|天气|预算|算账)/u;
  const remaining = clauses.filter(part => !declined.test(part)).map(part => part.replace(/^(?:但|只想|我想改问)/, ''));
  let text = remaining.join('，') || message;
  if (!remaining.length && clauses.some(part => declined.test(part))) return reply('好，先放一放。你还想问什么？');
  const short = text.replace(/[呀啊吧嘛啦哦嗯~\s]+$/u, '');
  const topic = previous?.topic ?? (previous?.answer === unknownReply ? 'offerAgenda'
    : previous?.answer === budgetReply ? 'budget' : previous?.answer.startsWith('你的 GPT 储蓄卡里有') ? 'balance'
    : previous?.answer.startsWith('GPT 储蓄卡年利率') ? 'interest'
    : /^(今天的天气|我这里能看到今天的天气)/.test(previous?.answer ?? '') ? 'weather'
    : previous?.link === 'worldcalendar' ? 'agenda' : 'other');
  const agree = /^(?:好[的啊呀嘞]?|可以|行|嗯+|要|愿意|那就看看|(?:帮我)?查一下|看看|看一下|那就查一下)$/u;
  if (agree.test(short) || agree.test(text)) {
    if (topic === 'offerAgenda') text = '今天的安排';
    else if (topic === 'budget') text = '我的余额';
    else if (/^(?:好[的啊呀嘞]?|行|嗯+)$/.test(text)) return reply('嗯嗯。');
  }
  if (/^(?:不|不了|算了|不用了?|不要了?|先不[查看]?)$/.test(short)) return reply('好，先放一放。你还想问什么？');
  const dayFollowup = /^(?:那|那么)?(今天|明天|后天|昨天)(?:呢|怎么样|如何)?$/.exec(short);
  if (dayFollowup && topic === 'weather') text = dayFollowup[1] + '的天气';
  if (dayFollowup && topic === 'agenda') text = dayFollowup[1] + '的安排';
  const result = arithmetic(text);
  if (result) return reply(result);
  if (/转账|转给|付款|支付给|打钱|充值/.test(text))
    return reply('可以从 Appie Pay 选转出卡、收款人和金额，核对后再确认支付。', 'appie');
  if (/(?:claude|gemini|联名卡|零钱卡)/i.test(text) && /卡|余额|多少钱|利息/.test(text))
    return reply('各张卡的余额都在 Appie Pay 的卡面上。', 'appie');
  if (/利息|利率|结息|吃利息/.test(text) || ((topic === 'balance' || topic === 'interest') && /^(那|那么)?一周(呢|多少)?[？?]?$/.test(text)))
    return reply('GPT 储蓄卡年利率是 ' + facts.annualRate + '%，每周一 08:00 结息。按你现在的卡内余额，预计一周能收到 ' + facts.interestYen + ' 日元。', 'appie', 'interest');
  if (/余额|储蓄卡|攒了多少|(?:我|卡里|卡上|钱包里?|手头)(?:现在|目前|大概|一共|总共|可以用|可用|还有?|剩下?|有|的)*(?:多少钱|多少日元|几块钱|还有钱)|^(?:还)?剩多少钱/.test(text))
    return reply('你的 GPT 储蓄卡里有 ' + yen(facts.savingsCents) + '。Appie Pay 各张卡合计 ' + yen(facts.walletCents) + '。', 'appie', 'balance');
  if (/日程|日历|安排|待办|有什么事/.test(text)) {
    if (/添加|新建|帮我记|提醒我|取消|删除|下周|后天|昨天/.test(text))
      return reply('打开手机日历，可以选日期、查看或修改安排。', 'worldcalendar', 'agenda');
    return reply(agenda(facts, text.includes('明天')), 'worldcalendar', 'agenda');
  }
  if (/天气|下雨|带伞|冷不冷|热不热/.test(text)) {
    if (text.includes('明天') && facts.tomorrowWeather) return reply('明天的天气预报：' + facts.tomorrowWeather + '。', null, 'weather');
    if (/明天|后天|下周|预报|昨天/.test(text))
      return reply('我能查今天和明天的天气。今天是' + facts.weather + '。', null, 'weather');
    return reply('今天的天气：' + facts.weather + '。', null, 'weather');
  }
  if (/太贵|好贵|很贵|真贵|有点贵|太烧钱|贵了|贵不贵|价格贵|贵得|买不起|预算|花钱|没钱了|钱不够/.test(text)) return reply(budgetReply, null, 'budget');
  if (/谢谢|多谢/.test(text)) return reply('不客气。');
  return reply(unknownReply, null, 'offerAgenda');
}
