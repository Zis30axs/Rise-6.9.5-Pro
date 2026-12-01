import { describe, expect, it } from 'vitest';
import sfoArt from '../assets/backgrounds/sfo-airport-day.webp?inline';
import openAiArt from '../assets/backgrounds/california-openai-day.webp?inline';
import anthropicArt from '../assets/backgrounds/california-anthropic-day.webp?inline';
import appleParkArt from '../assets/backgrounds/california-apple-park-day.webp?inline';
import googleCanopyArt from '../assets/backgrounds/california-google-day.webp?inline';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';

describe('Haneda airport supplied backgrounds', () => {
  it('uses three distinct bundled pictures with their actual time of day', () => {
    const variants = [getNovelBackground('haneda-airport', 12),
      getNovelBackground('haneda-airport', 18), getNovelBackground('haneda-airport', 22)];
    for (const [index, phase] of ['day', 'dusk', 'night'].entries()) {
      expect(variants[index]).toMatchObject({
        id: `haneda-airport-${phase}`, phase, imagePhase: phase, source: 'user-art',
      });
      expect(variants[index]!.src).toMatch(/^data:image\/webp;base64,/);
    }
    expect(new Set(variants.map(background => background.src)).size).toBe(3);
  });

  it('switches at the existing game-clock boundaries and defaults invalid hours to day', () => {
    for (const [hour, phase] of [[0, 'night'], [5.99, 'night'], [6, 'day'], [16.99, 'day'],
      [17, 'dusk'], [18.99, 'dusk'], [19, 'night'], [23.99, 'night'],
      [NaN, 'day'], [Infinity, 'day'], [-1, 'day'], [24, 'day']] as const) {
      expect(getNovelBackground('haneda-airport', hour).id).toBe(`haneda-airport-${phase}`);
    }
  });

  it('keeps Haneda artwork exclusive to Haneda', () => {
    for (const hour of [12, 18, 22]) {
      for (const location of ['sfo-airport', 'bus-stop', 'commercial', 'downtown', 'gate']) {
        expect(getNovelBackground(location, hour).id).not.toMatch(/^haneda-airport-/);
      }
    }
  });
});

describe('Bay Area location backgrounds', () => {
  it.each([
    ['sfo-airport', sfoArt],
    ['california-openai', openAiArt],
    ['california-anthropic', anthropicArt],
    ['apple-park', appleParkArt],
    ['google-canopy', googleCanopyArt],
  ])('uses the supplied artwork at %s across all three phases', (location, src) => {
    for (const [hour, phase] of [[12, 'day'], [18, 'dusk'], [22, 'night']] as const) {
      expect(getNovelBackground(location, hour)).toMatchObject({
        id: location + '-day', src, phase, imagePhase: 'day', source: 'city-art',
      });
    }
  });
});
