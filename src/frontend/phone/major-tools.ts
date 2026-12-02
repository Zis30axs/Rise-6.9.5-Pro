/** Small pure helpers behind the major apps. No world state, no model calls. */

/** Phone app id for each academic major. */
export const majorApps = {
  music: { app: 'music', label: '音乐' },
  law: { app: 'law', label: '法学' },
  'computer-science': { app: 'code', label: '计算机' },
  economics: { app: 'econ', label: '经济' },
  design: { app: 'design', label: '设计' },
  'chinese-literature': { app: 'lit', label: '汉语言' },
  mathematics: { app: 'math', label: '数学' },
  psychology: { app: 'psych', label: '心理' },
  biology: { app: 'bio', label: '生物' },
} as const;
export type MajorAppId = (typeof majorApps)[keyof typeof majorApps]['app'];
export const majorAppIds: readonly MajorAppId[] = Object.values(majorApps).map(row => row.app);
export function majorAppFor(majorId: string | null | undefined): MajorAppId | null {
  return majorId && Object.hasOwn(majorApps, majorId) ? majorApps[majorId as keyof typeof majorApps].app : null;
}
export function majorIdForApp(app: string): keyof typeof majorApps | null {
  return (Object.keys(majorApps) as (keyof typeof majorApps)[]).find(id => majorApps[id].app === app) ?? null;
}

/** Calculator: + - * / ^ %, parentheses, sqrt sin cos tan ln log abs, pi and e. Angles in degrees. */
export function evaluateExpression(source: string): number {
  const text = source.replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/\s+/g, '');
  if (!text) throw new Error('请输入算式');
  if (text.length > 200) throw new Error('算式太长');
  let i = 0;
  const peek = () => text[i] ?? '';
  const fns: Record<string, (x: number) => number> = {
    sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10,
    sin: x => Math.sin(x * Math.PI / 180), cos: x => Math.cos(x * Math.PI / 180), tan: x => Math.tan(x * Math.PI / 180),
  };
  function primary(): number {
    if (peek() === '(') { i++; const v = sum(); if (peek() !== ')') throw new Error('括号没有配对'); i++; return v; }
    if (peek() === '-') { i++; return -power(); }
    if (peek() === '+') { i++; return power(); }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(text.slice(i));
    if (num) { i += num[0].length; return Number(num[0]); }
    const word = /^[a-z]+/.exec(text.slice(i));
    if (word) {
      i += word[0].length;
      if (word[0] === 'pi') return Math.PI;
      if (word[0] === 'e') return Math.E;
      const fn = fns[word[0]];
      if (!fn) throw new Error('不认识的函数：' + word[0]);
      if (peek() !== '(') throw new Error(word[0] + ' 后面要加括号');
      return fn(primary());
    }
    throw new Error(peek() ? '无法识别：' + peek() : '算式不完整');
  }
  function power(): number { const base = primary(); if (peek() === '^') { i++; return base ** power(); } return base; }
  function product(): number {
    let v = power();
    while ('*/%'.includes(peek()) && peek()) {
      const op = text[i++]; const r = power();
      if ((op === '/' || op === '%') && r === 0) throw new Error('不能除以零');
      v = op === '*' ? v * r : op === '/' ? v / r : v % r;
    }
    return v;
  }
  function sum(): number {
    let v = product();
    while ((peek() === '+' || peek() === '-')) { const op = text[i++]; const r = product(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  const value = sum();
  if (i < text.length) throw new Error('无法识别：' + text[i]);
  if (!Number.isFinite(value)) throw new Error('结果超出范围');
  return Number(value.toPrecision(12));
}

/** Base conversion for whole numbers up to 2^53. */
export function convertBase(source: string, from: 2 | 8 | 10 | 16) {
  const text = source.trim().toLowerCase().replace(/^0[xbo]/, '');
  const digits = '0123456789abcdef'.slice(0, from);
  if (!text || [...text].some(ch => !digits.includes(ch))) throw new Error(`请输入${from}进制的整数`);
  const value = parseInt(text, from);
  if (!Number.isSafeInteger(value)) throw new Error('数字太大');
  return { bin: value.toString(2), oct: value.toString(8), dec: value.toString(10), hex: value.toString(16).toUpperCase() };
}

/** Colour scheme from one hex colour: complementary, analogous and triadic hues. */
export function colorScheme(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error('请输入六位十六进制颜色');
  const n = parseInt(m[1]!, 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  const out = (hue: number) => {
    const H = ((hue % 360) + 360) % 360, C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs((H / 60) % 2 - 1)), M = l - C / 2;
    const [R, G, B] = H < 60 ? [C, X, 0] : H < 120 ? [X, C, 0] : H < 180 ? [0, C, X] : H < 240 ? [0, X, C] : H < 300 ? [X, 0, C] : [C, 0, X];
    return '#' + [R, G, B].map(v => Math.round((v + M) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  return [
    { name: '主色', colors: [out(h)] },
    { name: '互补色', colors: [out(h), out(h + 180)] },
    { name: '邻近色', colors: [out(h - 30), out(h), out(h + 30)] },
    { name: '三角配色', colors: [out(h), out(h + 120), out(h + 240)] },
  ];
}

/** Compound growth with yearly compounding. Rate in percent. */
export function compoundGrowth(principal: number, ratePercent: number, years: number) {
  if (!(principal >= 0) || !(years >= 0) || years > 100 || !Number.isFinite(ratePercent) || ratePercent <= -100) throw new Error('请检查本金、利率和年数');
  const rows = Array.from({ length: Math.floor(years) }, (_, k) => ({ year: k + 1, value: Math.round(principal * (1 + ratePercent / 100) ** (k + 1)) }));
  const total = Math.round(principal * (1 + ratePercent / 100) ** years);
  return { total, gain: total - Math.round(principal), rows: rows.slice(-10) };
}

/** Counts for a Chinese draft: Han characters, punctuation, paragraphs and reading time. */
export function textStats(text: string) {
  const han = (text.match(/\p{Script=Han}/gu) ?? []).length;
  const punctuation = (text.match(/[，。、；：？！“”‘’（）《》…—,.;:?!()"']/g) ?? []).length;
  const words = (text.match(/[A-Za-z0-9]+/g) ?? []).length;
  const paragraphs = text.split(/\n\s*\n|\n/).filter(line => line.trim()).length;
  return { han, punctuation, words, paragraphs, minutes: Math.max(han || words ? 1 : 0, Math.round((han + words) / 400)) };
}

/** Milliseconds per note value at a given tempo. */
export function tempoTable(bpm: number) {
  if (!(bpm >= 20 && bpm <= 300)) throw new Error('速度请填 20 到 300 之间');
  const beat = 60000 / bpm;
  return [
    { name: '全音符', ms: beat * 4 }, { name: '二分音符', ms: beat * 2 }, { name: '四分音符', ms: beat },
    { name: '八分音符', ms: beat / 2 }, { name: '十六分音符', ms: beat / 4 }, { name: '附点四分', ms: beat * 1.5 },
  ].map(row => ({ ...row, ms: Math.round(row.ms * 10) / 10 }));
}
