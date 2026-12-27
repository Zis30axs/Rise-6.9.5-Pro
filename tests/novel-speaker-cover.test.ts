import { live2dNames } from '../src/runtime/live2d-identity';
import { speakerKey } from '../src/frontend/reading-preferences';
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

  it('resolves an installed backdrop for every Live2D speaker, including renamed contacts', () => {
    for (const [personId, name] of Object.entries(live2dNames)) {
      const cover = speakerCover({ name });
      expect(cover.src, name).toBeTruthy();
      expect(speakerCover({ name: '备注', personId }), personId).toEqual(cover);
    }
    expect(speakerCover({ name: '弦卷心' })).toEqual(speakerCover({ name: '街上的人' }));
  });

  it('uses the same imported name for dialogue ink and character details', () => {
    expect(speakerKey('長崎そよ')).toBe('长崎素世');
    expect(speakerKey('長崎 そよ')).toBe('长崎素世');
    expect(speakerKey('祐天寺にゃむ')).toBe('祐天寺若麦');
    expect(speakerKey('弦巻\u3053\u3053\u308d')).toBe('弦卷心');
    expect(speakerKey('純田\u307e\u306a')).toBe('纯田真奈');
    expect(speakerKey('纯田\u307e\u306a')).toBe('纯田真奈');
    expect(speakerKey('月島\u307e\u308a\u306a')).toBe('月岛麻里奈');
    expect(speakerKey('花園\u305f\u3048')).toBe('花园多惠');
    expect(speakerKey('\u305f\u3048')).toBe('花园多惠');
    expect(speakerKey('牛込\u308a\u307f')).toBe('牛込里美');
    expect(speakerKey('\u308a\u307f')).toBe('牛込里美');
    expect(speakerKey('市\u30f6谷有咲')).toBe('市谷有咲');
  });

  it('resolves aliases, retaining stable identities over renamed contacts', () => {
    expect(speakerCoverKey({ name: '喵梦' })).toBe('nyamu');
    expect(speakerCoverKey({ name: '素世', personId: 'bang-rana' })).toBe('rana');
    expect(speakerCoverKey({ name: '素世', protagonistId: 'sakiko' })).toBe('sakiko');
    expect(speakerCoverKey({ name: '素世', protagonistId: 'custom' })).toBe('default');
    expect(speakerCoverKey({ name: '长崎素世的母亲' })).toBe('default');
    expect(speakerCoverKey({ name: '月島\u307e\u308a\u306a' })).toBe('marina');
    expect(speakerCoverKey({ name: '純田\u307e\u306a' })).toBe('sumimi-mana');
    expect(speakerCoverKey({ name: '花園\u305f\u3048' })).toBe('poppin-tae');
    expect(speakerCoverKey({ name: '戸山明日香' })).toBe('toyama-asuka');
    expect(speakerCoverKey({ name: '三角初华', personId: 'sumimi-mana' })).toBe('sumimi-mana');
    expect(speakerCoverKey({ name: '花园多惠', personId: 'another-person' })).toBe('default');
  });
});
