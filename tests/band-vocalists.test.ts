import { expect, it } from 'vitest';
import book from '../src/worldbook/band-vocalists.json';
import { residentById } from '../src/runtime/npc-cast';
import { networkAccounts } from '../src/runtime/network-identities';
import { dialogueInks } from '../src/frontend/dialogue-inks';
import { resolveMajoExpressionPortrait, resolveMajoSpeaker } from '../src/frontend/majo-art';
import { resolveMapCharacterAvatar } from '../src/frontend/map-character-avatar';
import { speakerCover } from '../src/frontend/novel-speaker-cover';
import { speakerKey } from '../src/frontend/reading-preferences';
import { residentPose } from '../src/frontend/travel-art/cast';
import { residents } from '../src/frontend/travel-art/residents';

it.each(book.entries)('resolves the standing portrait and both Pico poses for $name', entry => {
  const { name, keys, extensions: { personId } } = entry;
  expect(dialogueInks.get(name)).toMatch(/^#[0-9a-f]{6}$/);
  for (const label of [name, personId, ...keys]) {
    expect(resolveMajoSpeaker(label)).toBe(personId);
    expect(speakerKey(label)).toBe(name);
  }
  const front = residentPose(personId, 'front');
  const side = residentPose(personId, 'side');
  const portrait = resolveMajoExpressionPortrait(name, 'neutral');
  expect(portrait).toMatchObject({ personId, width: 887, height: 1774 });
  expect(front && side && portrait?.src).toBeTruthy();
  expect(new Set([front, side, portrait?.src]).size).toBe(3);
  expect(resolveMapCharacterAvatar({ name })).toMatchObject({ kind: 'headshot', src: front });
  expect(resolveMapCharacterAvatar({ name: '备注', personId })?.src).toBe(front);
  expect(resolveMapCharacterAvatar({ name: '备注', personId }, true)?.src).toBe(portrait?.src);
  expect(speakerCover({ name }).src).toBeTruthy();
  if (entry.enabled && entry.content.trim()) {
    expect(residentById(personId)).toMatchObject({ name, home: entry.extensions.home });
    expect(residents).toContain(personId);
    expect(networkAccounts.some(account => account.personId === personId)).toBe(entry.extensions.networkAccount);
  } else {
    expect(residentById(personId)).toBeFalsy();
    expect(residents).not.toContain(personId);
    expect(networkAccounts.some(account => account.personId === personId)).toBe(false);
  }
});
