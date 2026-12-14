import { describe, expect, it } from 'vitest';
import { renderStall, renderSignTube } from '../src/frontend/fortune-art/scene.js';
import { slipArt, ticketArt } from '../src/frontend/fortune-art/papers.js';
import { fortuneFrame, fortuneTarget } from '../src/frontend/fortune-kiosk-frame';
import { FORTUNE_SIGNS, SCRATCH_PRICE, SCRATCH_TIERS } from '../src/runtime/fortune-kiosk-data';

describe('native fortune kiosk artwork', () => {
  it.each([[880, 900], [390, 344], [320, 208], [390, 488]])('keeps both hotspot targets on the counter at %dx%d', (width, height) => {
    const frame = fortuneFrame(width, height);
    const box = (kind: 'ticket' | 'sign') => Object.fromEntries(
      Object.entries(fortuneTarget(frame, kind)).map(([key, value]) => [key, Number.parseFloat(value)]),
    );
    const a = box('ticket'), b = box('sign');
    for (const target of [a, b]) {
      expect(target.left).toBeGreaterThanOrEqual(0);
      expect(target.top).toBeGreaterThanOrEqual(0);
      expect(target.left + target.width).toBeLessThan(100);
      expect(target.top + target.height).toBeLessThan(100);
      expect(target.width * width / 100).toBeGreaterThanOrEqual(44);
      expect(target.height * height / 100).toBeGreaterThanOrEqual(44);
    }
    expect(a.left + a.width).toBeLessThan(b.left);
  });

  it('isolates all the SVG definition references and leaves focus to native buttons', () => {
    const stall = renderStall('test-stall', SCRATCH_PRICE);
    const tube = renderSignTube('test-tube');
    for (const [markup, prefix] of [[stall, 'test-stall'], [tube, 'test-tube']] as const) {
      const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.every(id => id.startsWith(prefix + '-'))).toBe(true);
      for (const [, id] of markup.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) expect(ids).toContain(id);
      expect(markup).not.toMatch(/<script|role="button"|tabindex|pointer-events="all"/i);
    }
  });

  it('renders the authoritative tier and sign text', () => {
    const tier = SCRATCH_TIERS[4], sign = FORTUNE_SIGNS[0];
    const card = ticketArt({
      id: 'test-card', price: SCRATCH_PRICE, num: '00001', label: tier.name,
      mult: tier.multiplier, payout: SCRATCH_PRICE * tier.multiplier,
    });
    expect(card).toContain(tier.name);
    expect(card).toContain('¥2,400');
    const slip = slipArt({ id: 'test-sign', rank: sign.name, verseLines: ['弦停以后'], perkLines: [sign.effect], num: 2 });
    expect(slip).toContain(sign.effect);
    expect(slip).toContain('第 2 日');
  });
});
