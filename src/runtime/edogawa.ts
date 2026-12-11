import type { WorldState } from '../frontend/types';
import type { StoreItem } from './convenience-store';
import { GUITAR_ITEM_IDS, onlineShopGoods } from './online-shop';

export const EDOGAWA = 'edogawa-music';
export const TAE = 'poppin-tae';
export const SOYO_BASS = 'soyo-gb';
export const shopHours = { opens: 630, closes: 1170, label: '10:30–19:30' };
export const shopDescription =
  '江户川桥附近的老琴行。玻璃柜里摆着效果器，沿墙挂满吉他和贝斯，柜台尽头是一张铺着软垫的维修台。';
export const shopPin = {
  id: EDOGAWA,
  name: '江户川乐器店',
  x: 87,
  y: 104,
  kind: 'place',
  cat: 'shopping',
  group: '江户川桥',
  sub: '乐器销售与维修',
  desc: shopDescription,
};
export function shopIsOpen(clock: WorldState['clock'] | { hour: number; minute: number }, minutes = 0) {
  const now = clock.hour * 60 + clock.minute;
  return now >= shopHours.opens && now < shopHours.closes && now + minutes <= shopHours.closes;
}

export const statLabels = {
  clarity: '清晰度',
  warmth: '温暖度',
  sustain: '延音',
  tuning: '音准稳定性',
  feel: '弹奏手感',
};
export type Stat = keyof typeof statLabels;
export const statKeys = Object.keys(statLabels) as Stat[];
type Voice = { name: string; cost: number; gains: Partial<Record<Stat, number>> };
interface Slot {
  id: string;
  name: string;
  labor: number;
  voices: readonly Voice[];
  refine: Stat;
}
export const slots: readonly Slot[] = [
  {
    id: 'pickup',
    name: '拾音器',
    labor: 2200,
    refine: 'clarity',
    voices: [
      { name: '标准双线圈', cost: 9600, gains: {} },
      { name: '清亮单线圈', cost: 14200, gains: { clarity: 12, warmth: -7 } },
      { name: '厚声双线圈', cost: 18600, gains: { warmth: 11, sustain: 4, clarity: -8 } },
    ],
  },
  {
    id: 'bridge',
    name: '琴桥',
    labor: 1600,
    refine: 'sustain',
    voices: [
      { name: '标准固定桥', cost: 5800, gains: {} },
      { name: '黄铜重桥', cost: 8800, gains: { sustain: 12, warmth: 3, feel: -6 } },
      { name: '轻量铝桥', cost: 7900, gains: { feel: 9, clarity: 4, sustain: -7 } },
    ],
  },
  {
    id: 'tuners',
    name: '弦钮',
    labor: 1200,
    refine: 'tuning',
    voices: [
      { name: '标准弦钮', cost: 4400, gains: {} },
      { name: '锁定弦钮', cost: 6900, gains: { tuning: 13, feel: -4 } },
      { name: '轻量弦钮', cost: 6400, gains: { feel: 8, tuning: -3 } },
    ],
  },
  {
    id: 'strings',
    name: '琴弦',
    labor: 700,
    refine: 'feel',
    voices: [
      { name: '镍制圆卷弦', cost: 2600, gains: {} },
      { name: '平卷弦', cost: 4100, gains: { warmth: 12, feel: 4, clarity: -10 } },
      { name: '不锈钢圆卷弦', cost: 3600, gains: { clarity: 11, sustain: 3, warmth: -8 } },
    ],
  },
];
export const stockBuild = '0000';
export const validBuild = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-8]{4}$/.test(value);
export const conditionLabels = ['待整备', '已磨合', '良好', '最佳'];
export interface BassState {
  build: string;
  condition: number;
}
export const initialBass: Readonly<BassState> = { build: stockBuild, condition: 2 };
export function parseBass(raw: unknown): BassState {
  const value = raw as BassState | null;
  if (
    !value ||
    !validBuild(value.build) ||
    !Number.isInteger(value.condition) ||
    value.condition < 0 ||
    value.condition > 3
  )
    throw new Error('贝斯装配记录无效。');
  return { build: value.build, condition: value.condition };
}
function product(id: string, name: string, price: number, unit: string, description: string): StoreItem {
  return {
    id,
    name,
    price,
    brand: '江户川乐器店',
    tier: 'standard',
    category: 'tool',
    description,
    purchaseUnit: unit,
    useUnit: unit,
    packSize: 1,
    kcal: 0,
    useMinutes: 30,
    effects: { energy: -3, morale: 5, stress: -4, satiety: 0, health: 0 },
  };
}
export const soyoBassItem: StoreItem = {
  ...product(SOYO_BASS, '素世的 ESP GB Soyo', 0, '把', '素世随身带的四弦贝斯。她常用它练习指法，也会带去江户川乐器店换零件、做保养。'),
  brand: 'ESP',
};

export const musicShelf = [
  ...onlineShopGoods.filter((item) => GUITAR_ITEM_IDS.includes(item.id)),
  product(
    'edogawa-bass',
    '四弦电贝斯',
    38500,
    '把',
    '枫木琴颈，试音时低音干净有力。附琴包，可按收礼人的手感选配零件。',
  ),
  product('edogawa-keys', '便携电子琴', 24800, '台', '六十一键，附谱架和延音踏板。'),
  product('edogawa-snare', '枫木小军鼓', 22800, '面', '温暖结实的鼓声，附软盒。'),
  product(
    'edogawa-cornet',
    '9M133“短号”',
    630000,
    '支',
    '天鹅绒盒里躺着一支亮闪闪的黄铜短号。价签背面写着「请勿用嘴模拟音效」。',
  ),
];
export function isGiftInstrument(id: string) {
  return !!inventoryInstrument(id);
}
export function isStringed(id: string) {
  return id === SOYO_BASS || id === 'edogawa-bass' || GUITAR_ITEM_IDS.includes(id);
}
export const gradeNames = ['标准', '精调', '演出级'] as const;
export function partLabel(index: number, digit: number) {
  const name = slots[index].voices[Math.floor(digit / 3)].name;
  return digit % 3 ? name + '（' + gradeNames[digit % 3] + '）' : name;
}
export function describeBassSetup({ build, condition }: BassState = initialBass) {
  return [conditionLabels[condition], ...slots.map((_, index) => partLabel(index, Number(build[index])))].join(' · ');
}
export function toneStats(build: string, condition: number) {
  const stats = { clarity: 57, warmth: 61, sustain: 60, tuning: 63, feel: 62 };
  slots.forEach((slot, index) => {
    const digit = Number(build[index]);
    const voice = slot.voices[Math.floor(digit / 3)];
    for (const key of statKeys) stats[key] += voice.gains[key] ?? 0;
    stats[slot.refine] += (digit % 3) * 4;
  });
  stats.tuning += (condition - 2) * 4;
  stats.feel += (condition - 2) * 3;
  return stats;
}
export interface Instrument {
  id: string;
  base: string;
  name: string;
  build: string;
  condition: number;
}
const variantPrefix = 'fitted-';
export function variantId(base: string, build: string, condition: number) {
  return build === stockBuild && condition === 2
    ? base
    : variantPrefix + base + '-' + build + '-' + condition;
}
export function inventoryInstrument(id: string): Instrument | null {
  const match = /^fitted-(.+)-([0-8]{4})-([0-3])$/.exec(id);
  const base = match?.[1] ?? id;
  const item = musicShelf.find((row) => row.id === base);
  if (!item) return null;
  const build = match?.[2] ?? stockBuild,
    condition = Number(match?.[3] ?? 2);
  if ((!isStringed(base) && build !== stockBuild) || variantId(base, build, condition) !== id) return null;
  return { id, base, name: item.name, build, condition };
}
export function fittedStoreItem(id: string): StoreItem | null {
  if (!id.startsWith(variantPrefix)) return null;
  const inst = inventoryInstrument(id);
  if (!inst) return null;
  const base = musicShelf.find((item) => item.id === inst.base)!;
  const mods = slots.flatMap((_, i) => (inst.build[i] === '0' ? [] : [partLabel(i, Number(inst.build[i]))]));
  const stats = toneStats(inst.build, inst.condition);
  const enjoyment = Math.round((stats.warmth + stats.feel - 123) / 5);
  const ease = Math.round((stats.tuning + stats.sustain - 123) / 6);
  return {
    ...base,
    effects: {
      ...base.effects,
      morale: (base.effects.morale ?? 0) + enjoyment,
      stress: base.effects.stress - ease,
    },
    id,
    name: base.name + (mods.length ? '（改装）' : '（' + conditionLabels[inst.condition] + '）'),
    description: [base.description, ...mods, '保养状态：' + conditionLabels[inst.condition]].join(' · '),
  };
}
export function benchInstruments(
  state: Pick<WorldState, 'inventory' | 'soyoBass'>,
  owner: string,
): Instrument[] {
  const list = state.inventory.flatMap((row) => inventoryInstrument(row.itemId) ?? []);
  if (owner === 'soyo' && state.inventory.some(row => row.itemId === SOYO_BASS))
    list.unshift({
      id: SOYO_BASS,
      base: SOYO_BASS,
      name: soyoBassItem.name,
      ...(state.soyoBass ?? initialBass),
    });
  return list;
}
export interface WorkshopDraft {
  type: 'instrument_work';
  target: string;
  before: string;
  build: string;
  care: boolean;
}
export interface WorkshopOrder extends WorkshopDraft {
  price: number;
}
export const setupKey = (inst: BassState) => inst.build + '-' + inst.condition;
export function workshopQuote(state: WorldState, owner: string, order: WorkshopDraft) {
  const inst = benchInstruments(state, owner).find((row) => row.id === order.target);
  const lines: { name: string; parts: number; labor: number }[] = [];
  let minutes = 0;
  let blocked = '';
  if (!inst) blocked = '请带上要整备的乐器。';
  else if (!validBuild(order.build) || typeof order.care !== 'boolean' || order.before !== setupKey(inst))
    blocked = '装配已变化，请重新查看报价。';
  else if (state.locationId !== EDOGAWA || state.interior?.roomId !== EDOGAWA)
    blocked = '请到江户川乐器店的工作台。';
  else if (!isStringed(inst.base) && order.build !== stockBuild) blocked = '这件乐器只提供保养。';
  else {
    slots.forEach((slot, i) => {
      const old = Number(inst.build[i]),
        next = Number(order.build[i]);
      if (old === next) return;
      const voice = slot.voices[Math.floor(next / 3)];
      const replace = Math.floor(old / 3) !== Math.floor(next / 3);
      const levels = Math.max(0, (next % 3) - (replace ? 0 : old % 3));
      lines.push({
        name: slot.name + ' · ' + partLabel(i, next),
        parts: (replace ? voice.cost : 0) + levels * 1800,
        labor: slot.labor,
      });
      minutes += (replace ? 12 : 6) + 3 * levels;
    });
    if (order.care && inst.condition < 3) {
      lines.push({ name: '全面保养与校准', parts: 450, labor: 850 });
      minutes += 18;
    }
    if (!lines.length) blocked = '尚无需要施工的项目。';
  }
  const total = lines.reduce((n, row) => n + row.parts + row.labor, 0);
  if (!blocked && !shopIsOpen(state.clock, minutes)) blocked = '本单无法在营业时间内完成。';
  if (!blocked && state.player.balance < total) blocked = '余额不足。';
  return { inst, lines, total, minutes, blocked, condition: order.care ? 3 : (inst?.condition ?? 2) };
}
export function changeInstrument(state: WorldState, inst: Instrument, build: string, condition: number) {
  if (inst.id === SOYO_BASS) {
    state.soyoBass = { build, condition };
    return;
  }
  const id = variantId(inst.base, build, condition);
  if (inst.id === id) return;
  const held = state.inventory.find((row) => row.itemId === inst.id);
  if (!held || held.quantity < 1) throw new Error('这件乐器已不在背包。');
  const dest = state.inventory.find((row) => row.itemId === id);
  if (dest && dest.quantity >= 999) throw new Error('相同装配的乐器已达到背包上限。');
  if (--held.quantity === 0) state.inventory = state.inventory.filter((row) => row !== held);
  if (dest) dest.quantity++;
  else state.inventory.push({ itemId: id, quantity: 1 });
}
