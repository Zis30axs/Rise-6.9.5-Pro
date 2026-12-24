import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapSpriteObjectPosition } from '../src/frontend/map-character-avatar';

describe('2D map avatars', () => {
  it('uses a true circle and a per-character crop instead of scaling the portrait', () => {
    const css = readFileSync('src/frontend/flat-map/map.css', 'utf8');
    expect(css).not.toContain('scale(3.1)');
    expect(css).toContain('width:42px;height:42px;border-radius:50%;overflow:hidden');
    expect(css).toContain('width:36px;height:36px');
    expect(mapSpriteObjectPosition({ name: '远野汉娜', personId: 'majo-hanna' })).toBe('center 12%');
    expect(mapSpriteObjectPosition({ name: '高松灯', personId: 'bang-tomori' })).toBe('center 4%');
    expect(mapSpriteObjectPosition({ name: '冰上梅露露', personId: 'majo-meruru' })).toBe('center top');
    expect(mapSpriteObjectPosition({ name: '长崎夫人', personId: 'nagasaki-mother' })).toBe('center 4%');
    expect(readFileSync('assets/map-avatars/majo-meruru.svg', 'utf8')).toContain('data:image/webp;base64,');
  });

});
