import { describe, expect, it } from 'vitest';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';
import { fallbackBackdropLight } from '../src/frontend/novel-backdrop-light';

describe('background lighting for placeholder images', () => {
  it.each(['tsukinomori-gate', 'courthouse', 'ring-studio', 'construction-site', 'aquarium', 'paris-eiffel'])(
    'grades the existing %s image after sunset without replacing the day art', location => {
      const day = getNovelBackground(location, 12);
      expect(fallbackBackdropLight(day.phase, day.imagePhase)).toBe('none');
      for (const [hour, phase] of [[18, 'dusk'], [22, 'night'], [4, 'night']] as const) {
        const image = getNovelBackground(location, hour);
        expect(image.src).toBe(day.src);
        expect(fallbackBackdropLight(image.phase, image.imagePhase)).toBe(phase);
      }
    },
  );

  it('does not darken a matching authored variant or try to brighten night artwork', () => {
    for (const hour of [12, 18, 22]) {
      const airport = getNovelBackground('haneda-airport', hour);
      expect(fallbackBackdropLight(airport.phase, airport.imagePhase)).toBe('none');
    }
    expect(fallbackBackdropLight('dusk', 'night')).toBe('none');
    expect(fallbackBackdropLight('night', 'dusk')).toBe('night');
  });
});
