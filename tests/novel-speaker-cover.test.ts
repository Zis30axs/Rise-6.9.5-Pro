import { describe, expect, it } from 'vitest';
import { speakerCover, speakerCoverKey } from '../src/frontend/novel-speaker-cover';

describe('speaking character cover', () => {
  it('ships one distinct portable asset per speaker and a common scene', () => {
    const names = new Map([
      ['长崎素世', 'soyo'], ['高松灯', 'tomori'], ['千早爱音', 'anon'], ['要乐奈', 'rana'], ['椎名立希', 'taki'],
      ['丰川祥子', 'sakiko'], ['若叶睦', 'mutsumi'], ['三角初华', 'uika'], ['八幡海铃', 'umiri'], ['祐天寺若麦', 'nyamu'],
      ['户山香澄', 'poppin-kasumi'], ['花园多惠', 'poppin-tae'], ['牛込里美', 'poppin-rimi'],
      ['山吹沙绫', 'poppin-saya'], ['市谷有咲', 'poppin-arisa'], ['户山明日香', 'toyama-asuka'],
      ['纯田真奈', 'sumimi-mana'], ['月岛麻里奈', 'marina'],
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
    expect(speakerCoverKey({ name: '月島まりな' })).toBe('marina');
    expect(speakerCoverKey({ name: '純田まな' })).toBe('sumimi-mana');
    expect(speakerCoverKey({ name: '花園たえ' })).toBe('poppin-tae');
    expect(speakerCoverKey({ name: '戸山明日香' })).toBe('toyama-asuka');
    expect(speakerCoverKey({ name: '三角初华', personId: 'sumimi-mana' })).toBe('sumimi-mana');
    expect(speakerCoverKey({ name: '花园多惠', personId: 'another-person' })).toBe('default');
  });
});
