import { describe, expect, it } from 'vitest';
import {
  CUSTOM_PROTAGONIST_DESCRIPTION_LIMIT,
  CUSTOM_PROTAGONIST_NAME_LIMIT,
  normalizeCustomProtagonistProfile,
  tavernPersonaAvatarPath,
} from '../src/runtime/custom-protagonist-profile';

describe('custom protagonist profile import', () => {
  it('copies only display name, multiline description and a safe persona avatar', () => {
    const input = {
      name: '　青木\t凪 🎭　',
      description: '  住在神田川附近。\r\n\r\n喜欢摄影。{{user}}\t备注 ',
      avatar: 'User%20Avatars/青木 凪.png',
      title: '不导入',
      apiKey: '不导入',
      lorebook: '不导入',
    };
    const profile = normalizeCustomProtagonistProfile(input);
    expect(profile).toEqual({
      name: '青木 凪 🎭',
      description: '住在神田川附近。\n\n喜欢摄影。{{user}}\t备注',
      avatar: 'User%20Avatars/%E9%9D%92%E6%9C%A8%20%E5%87%AA.png',
    });
    expect(normalizeCustomProtagonistProfile(profile)).toEqual(profile);
    expect(input.avatar).toBe('User%20Avatars/青木 凪.png');
  });

  it('works with a plain native display name and no description or avatar', () => {
    expect(normalizeCustomProtagonistProfile({ name: '渡边' })).toEqual({ name: '渡边', description: '' });
    expect(normalizeCustomProtagonistProfile({ name: '渡边', description: { secret: true } })).toEqual({
      name: '渡边', description: '',
    });
  });

  it('sanitizes pipe and angle-bracket decorations in Persona names instead of dropping the profile', () => {
    expect(normalizeCustomProtagonistProfile({ name: '甲|乙' })?.name).toBe('甲｜乙');
    expect(normalizeCustomProtagonistProfile({ name: '<story>' })?.name).toBe('＜story＞');
  });

  it.each([undefined, null, [], {}, { name: '  ' }, { name: '甲\u0000乙' }, { name: '甲\u202e乙' },
    { name: '字'.repeat(CUSTOM_PROTAGONIST_NAME_LIMIT + 1) }])('rejects a malformed or unsafe control-character name: %j', value => {
    expect(normalizeCustomProtagonistProfile(value)).toBeNull();
  });

  it('keeps Unicode text without a truncated surrogate or control character', () => {
    const beforeEmoji = '字'.repeat(CUSTOM_PROTAGONIST_DESCRIPTION_LIMIT - 1);
    expect(normalizeCustomProtagonistProfile({
      name: '自创主角', description: beforeEmoji + '😀更多\u0000',
    })?.description).toBe(beforeEmoji);
    expect(normalizeCustomProtagonistProfile({
      name: '自创主角', description: '甲\r乙\u0000😀',
    })?.description).toBe('甲\n乙😀');
  });

  it.each(['https://outside.invalid/portrait.png', '//outside.invalid/portrait.png',
    'data:image/png;base64,AAAA', 'javascript:alert(1)', '/User%20Avatars/a.png',
    'User%20Avatars/../a.png', 'User%20Avatars/%2e%2e%2fa.png',
    'User%20Avatars/a%252fb.png', 'User%20Avatars/a.png?tracking=1',
    'User%20Avatars/a%5Cb.png', 'User%20Avatars/a.svg', 'User%20Avatars/%oops.png',
    'User%20Avatars/a%0d.png'])('drops unsafe avatar values without losing the profile: %s', avatar => {
    expect(normalizeCustomProtagonistProfile({ name: '自创主角', description: '设定', avatar }))
      .toEqual({ name: '自创主角', description: '设定' });
  });

  it('only turns a single native raster avatar filename into a relative path', () => {
    expect(tavernPersonaAvatarPath('青木 凪.webp')).toBe(
      'User%20Avatars/%E9%9D%92%E6%9C%A8%20%E5%87%AA.webp',
    );
    for (const filename of ['../a.png', 'directory/a.png', 'a\\b.png', 'a%2fb.png',
      'a.png#fragment', 'x.svg', 'a\ud800.png', undefined]) {
      expect(tavernPersonaAvatarPath(filename)).toBeUndefined();
    }
  });
});
