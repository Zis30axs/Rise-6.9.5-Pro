import { describe, expect, it } from 'vitest';
import { speakerCover, speakerCoverKey } from '../src/frontend/novel-speaker-cover';

describe('speaking character cover', () => {
  it('ships one distinct portable asset per speaker and a common scene', () => {
    const names = new Map([
      ['长崎素世', 'soyo'], ['高松灯', 'tomori'], ['千早爱音', 'anon'], ['要乐奈', 'rana'], ['椎名立希', 'taki'],
      ['丰川祥子', 'sakiko'], ['若叶睦', 'mutsumi'], ['三角初华', 'uika'], ['八幡海铃', 'umiri'], ['祐天寺若麦', 'nyamu'],
      ['苏霍伊', 'sukhoi'], ['街上的人', 'default'],
    ]);
    const sources = new Set<string>();
    for (const [name, key] of names) {
      const cover = speakerCover({ name });
      expect(cover.key).toBe(key);
      expect(cover.src).toBeTruthy();
      sources.add(cover.src);
    }
    expect(sources.size).toBe(names.size);
  });

  it('resolves aliases, retaining stable identities over renamed contacts', () => {
    expect(speakerCoverKey({ name: '喵梦' })).toBe('nyamu');
    expect(speakerCoverKey({ name: '素世', personId: 'bang-rana' })).toBe('rana');
    expect(speakerCoverKey({ name: '素世', protagonistId: 'sakiko' })).toBe('sakiko');
    expect(speakerCoverKey({ name: '素世', protagonistId: 'custom' })).toBe('default');
    expect(speakerCoverKey({ name: '长崎素世的母亲' })).toBe('default');
  });
});
