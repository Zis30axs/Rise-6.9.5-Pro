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

  it('靠近若叶家院门才切换室外背景，不覆盖街区或起居室', () => {
    const outside = getNovelBackground('highland', 18, wakabaEntrance);
    expect(outside).toMatchObject({ id: 'wakaba-home-exterior-day', phase: 'dusk', imagePhase: 'day' });
    expect(outside.src).toMatch(/^data:image\/webp/);
    expect(getNovelBackground('highland', 18, { x: wakabaEntrance.x + 5.01, z: wakabaEntrance.z }).id)
      .toBe('highland-district-dusk');
    expect(getNovelBackground('highland', 18).id).toBe('highland-district-dusk');
    expect(getNovelBackground('residential-mutsumi', 18, wakabaEntrance).id).toBe('highland-house-dusk');
  });
});
