import { describe, expect, it } from 'vitest';
import { live2dIdentity } from '../src/runtime/live2d-identity';
import { live2dPeople } from '../src/runtime/live2d-pack';
import { wardrobeIdentity } from '../src/runtime/wardrobe-state';

describe('Poppin Party Live2D identities', () => {
  it.each([
    ['poppin-kasumi','户山香澄'], ['poppin-tae','花园多惠'],
    ['poppin-rimi','牛込里美'], ['poppin-saya','山吹沙绫'], ['poppin-arisa','市谷有咲'],
  ])('maps %s and %s to the same wardrobe', (id,name) => {
    expect(live2dPeople).toContain(id);
    expect(live2dIdentity(id)).toBe(id);
    expect(live2dIdentity(name)).toBe(id);
    expect(wardrobeIdentity(id)).toBe(id);
  });
  it('keeps Tae separate from Raana and excludes unsupported identities', () => {
    expect(live2dIdentity('多惠')).toBe('poppin-tae');
    expect(live2dIdentity('bang-rana')).toBe('raana');
    expect(live2dIdentity('户山明日香')).toBe('toyama-asuka');
    expect(live2dIdentity('月岛麻里奈')).toBeNull();
    expect(live2dIdentity('纯田真奈')).toBe('sumimi-mana');
    expect(live2dIdentity('香澄的朋友')).toBeNull();
  });
});
