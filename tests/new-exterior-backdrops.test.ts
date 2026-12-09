import { describe, expect, it } from 'vitest';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';
import { wakabaEntrance } from '../src/runtime/highland';

describe('法院和若叶家外景', () => {
  it('只把新图用于法院公开入口，保留室内审判法庭', () => {
    const outside = getNovelBackground('courthouse', 12);
    expect(outside).toMatchObject({ id: 'courthouse-exterior-day', phase: 'day', imagePhase: 'day' });
    expect(outside.src).toMatch(/^data:image\/webp/);
    expect(getNovelBackground('courthouse', 22)).toEqual({ ...outside, phase: 'night' });
    const inside = getNovelBackground('court-hearing', 12);
    expect(inside.id).toBe('court-hearing-day');
    expect(inside.src).not.toBe(outside.src);
  });

  it('给小吃街使用单独的无界面入夜背景', () => {
    const bg = getNovelBackground('market', 20);
    expect(bg).toMatchObject({ id: 'snack-street-night', phase: 'night', imagePhase: 'night', source: 'city-art' });
    expect(bg.src).toMatch(/^data:image\/webp/);
    expect(bg.src).not.toBe(getNovelBackground('commercial', 20).src);
  });

  it('靠近若叶家院门才切换室外背景，不覆盖街区或起居室', () => {
    const outside = getNovelBackground('highland', 18, wakabaEntrance);
    expect(outside).toMatchObject({ id: 'wakaba-home-exterior-day', phase: 'dusk', imagePhase: 'day' });
    expect(outside.src).toMatch(/^data:image\/webp/);
    expect(getNovelBackground('highland', 18, { x: wakabaEntrance.x + 5.01, z: wakabaEntrance.z }).id)
      .toBe('highland-district-day');
    expect(getNovelBackground('highland', 18).id).toBe('highland-district-day');
    const inside = getNovelBackground('residential-mutsumi', 18, wakabaEntrance);
    expect(inside).toMatchObject({ id: 'home-wakaba/living-day', phase: 'dusk', imagePhase: 'day' });
    expect(inside.src).not.toBe(outside.src);
    for (const hour of [12, 18, 22]) {
      const district = getNovelBackground('highland', hour);
      expect(district.source).toBe('city-art');
      expect(district.src).not.toBe(outside.src);
      expect(district.src).not.toBe(inside.src);
    }
  });
});
