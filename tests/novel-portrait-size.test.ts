import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fitSoyoPortrait } from '../src/frontend/live2d-soyo-fit';
import { limitPortraitFrame, portraitTop } from '../src/frontend/portrait-framing';
import { parseLayout, repairLegacyPortraitRect } from '../src/frontend/shell-layout';

const legacy = {
  portrait: { x: 0.38, y: 0.48, w: 0.22, h: 0.19 },
  dock: { x: 0.1, y: 0.85, w: 0.8, h: 0.1 },
};

describe('novel NPC portrait stage regression', () => {
  it('frames a wide Cubism canvas by height even in a narrow pair slot', () => {
    const frame = { zoom: 1.85, x: .1, y: -.05 };
    const solo = fitSoyoPortrait(390, 480, 800, 1000, frame)!;
    const pair = fitSoyoPortrait(194, 480, 800, 1000, frame)!;
    const legacy = fitSoyoPortrait(390, 480, 800, 1000, frame, 'waist')!;
    expect(legacy.scale * 1000).toBeGreaterThan(480);
    expect(legacy.scale * 1000).toBeLessThan(600);
    expect(pair.scale).toBeCloseTo(solo.scale);
    expect(pair.x).toBeCloseTo(194 * .6);
    expect(pair.y - pair.scale * 1000).toBeCloseTo(480 * portraitTop(frame));
    expect(pair.y).toBeGreaterThan(480);
    expect(fitSoyoPortrait(194, 480, 800, 1000)).toEqual({ scale: 194 / 800, x: 97, y: 480 });
  });

  it('keeps the drag target reachable and allows zooming out to a full figure', () => {
    const small = limitPortraitFrame({ x: -10, y: -10, zoom: .1 });
    const large = limitPortraitFrame({ x: 10, y: 10, zoom: 10 });
    expect(small.x).toBeGreaterThan(-.5);
    expect(large.x).toBeLessThan(.5);
    expect(large.y).toBeLessThan(.5);
    expect(small.y).toBeGreaterThan(-.5);
    expect(small.zoom).toBeGreaterThan(0);
    expect(large.zoom).toBeLessThan(3);
    const full = fitSoyoPortrait(390, 480, 800, 1000, { ...small, x: 0, y: 0 })!;
    expect(full.y).toBeLessThan(440);
    expect(full.y - full.scale * 1000).toBeGreaterThanOrEqual(0);
  });

  it('repairs old mobile thumbnail geometry without resetting other HUD layout', () => {
    const parsed = parseLayout(JSON.stringify(legacy));
    const repaired = repairLegacyPortraitRect(parsed, true);
    expect(repaired.portrait).toBeUndefined();
    expect(repaired.dock).toEqual(legacy.dock);
    expect(parsed.portrait).toEqual(legacy.portrait);
  });

  it('repairs old desktop thumbnail geometry', () => {
    expect(repairLegacyPortraitRect(parseLayout(JSON.stringify(legacy)), false).portrait).toBeUndefined();
  });

  it('does not modify a properly sized user portrait', () => {
    for (const mobile of [true, false]) {
      const layout = parseLayout(JSON.stringify({ ...legacy, portrait: { ...legacy.portrait, h: 0.8 } }));
      expect(repairLegacyPortraitRect(layout, mobile)).toBe(layout);
    }
  });

  it('uses a full-height generic atlas stage on desktop, mobile and short mobile', () => {
    const css = readFileSync('src/frontend/novel-npc-portrait.css', 'utf8');
    expect(css).toMatch(/\.novel-npc-portrait\s*\{[^}]*inset:\s*48px calc\(var\(--col,\s*480px\)\s*\+\s*var\(--rail,\s*80px\)\) 0 0/s);
    expect(css).toMatch(/@media\s*\(max-width:\s*760px\)\s*\{\s*\.novel-npc-portrait\s*\{\s*inset:\s*48px 0 calc\(var\(--navh,\s*62px\)/s);
    expect(css).toMatch(/@media\s*\(max-height:\s*640px\) and \(max-width:\s*760px\)\s*\{\s*\.novel-npc-portrait\s*\{\s*inset:\s*44px 0 calc\(var\(--navh,\s*62px\)/s);
    expect(css).toMatch(/\.novel-npc-portrait__sprite\s*\{[^}]*object-fit:\s*contain;/s);
  });
});
