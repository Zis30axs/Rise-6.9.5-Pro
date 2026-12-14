import { marketStreet } from './market-street';
import type { SpiritDefinition } from './strategy';

const x = marketStreet.scene.x + 11;
const z = marketStreet.scene.z - 2;
export const fortuneKiosk = {
  id: 'fortune-kiosk', name: '福运亭',
  description: '小吃街入口的朱漆木亭，黄铜灯照着玻璃下的刮卡和柜台上的木签筒。',
  hours: '09:00–20:00', opens: 540, closes: 1200, scene: { x, z },
  area: { minX: x - 3, maxX: x + 3, minZ: z - 2, maxZ: z + 2 },
} as const;

export const fortuneKioskPin = {
  id: fortuneKiosk.id, name: fortuneKiosk.name, desc: fortuneKiosk.description, sub: '朱漆票亭 · 刮卡与一日签',
  group: '商店街市场区', kind: 'place', cat: 'shopping', x, y: z,
} as const;

export const SCRATCH_PRICE = 200;
export const SCRATCH_DAILY_LIMIT = 8;
export const SCRATCH_PITY_BLANKS = 4;
export const SCRATCH_TIERS = [
  { name: '空签', mark: '月', multiplier: 0, odds: 45 },
  { name: '小返', mark: '叶', multiplier: 0.5, odds: 23 },
  { name: '回本', mark: '结', multiplier: 1, odds: 22 },
  { name: '朱雀', mark: '羽', multiplier: 3, odds: 8 },
  { name: '金曜', mark: '日', multiplier: 12, odds: 2 },
] as const;

export const FORTUNE_SIGNS = [
  { id: 'kiosk_fortune_resonance', title: '一日签 · 余音', name: '余音', verse: '弦停以后，房间里还有回声。',
    effect: '今日练琴熟练度 +20%', modifiers: [{ target: 'practice_skill_rate', operation: 'multiply', amount: 1.2 }] },
  { id: 'kiosk_fortune_crossing', title: '一日签 · 顺路', name: '顺路', verse: '想说的话不用挑时候，红灯也快转绿了。',
    effect: '今日社交经验 +25%', modifiers: [{ target: 'social_xp_rate', operation: 'multiply', amount: 1.25 }] },
  { id: 'kiosk_fortune_slow', title: '一日签 · 慢晴', name: '慢晴', verse: '云开得慢一点，恰好能看见光是怎么进来的。',
    effect: '今日练琴熟练度、社交经验各 +10%', modifiers: [
      { target: 'practice_skill_rate', operation: 'multiply', amount: 1.1 },
      { target: 'social_xp_rate', operation: 'multiply', amount: 1.1 },
    ] },
] as const satisfies readonly (SpiritDefinition & { name: string; verse: string; effect: string })[];
