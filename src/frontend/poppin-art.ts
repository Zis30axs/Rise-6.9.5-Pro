import cast from '../worldbook/poppin-party.json';
import bandMembers from '../worldbook/band-vocalists.json';
import type { MajoExpressionSet } from './majo-art';

// Each person has one supplied pose. A missing expression falls back to that same pose.
const sheets = {
  ...import.meta.glob<string>('../../assets/characters/poppin-party/*.svg',
    { eager: true, query: '?offline-map-headshot', import: 'default' }),
  ...import.meta.glob<string>(['../../assets/characters/poppin-party/*.webp', '../../assets/characters/band-vocalists/*.webp'],
    { eager: true, query: '?inline', import: 'default' }),
};
const sizes: Record<string, [number, number]> = {
  'poppin-kasumi': [768,1536], 'poppin-rimi': [768,1536], 'poppin-saya': [887,1774],
  'poppin-arisa': [887,1774], 'toyama-asuka': [1024,1536], 'sumimi-mana': [1021,1541],
  'bang-kokoro': [887,1774], 'bang-mashiro': [887,1774], 'bang-aya': [887,1774],
  'bang-himari': [887,1774], 'bang-nanami': [887,1774], 'bang-yukina': [887,1774],
  'bang-arale': [887,1774], 'bang-rokka': [887,1774],
  'bang-viola': [887,1774], 'bang-nonoka': [887,1774],
};
export const picoAvatarIds: ReadonlySet<string> = new Set(bandMembers.entries.map(entry => entry.extensions.personId));
export const musicPortraits: Record<string, MajoExpressionSet> = {};
export const musicAliases: Record<string,string> = {};
for (const [folder, entries] of [['poppin-party', cast.entries], ['band-vocalists', bandMembers.entries]] as const) {
  for (const { keys, extensions: { personId } } of entries) {
    if (!personId) continue;
    const file = '../../assets/characters/' + folder + '/' + personId;
    const neutral = sheets[file + '.svg'] ?? sheets[file + '.webp'];
    const [width, height] = sizes[personId]!;
    musicPortraits[personId] = { personId, tier: 'semi-main', targetExpressions: 3, complete: false,
      completedExpressions: 1, width, height, expressions: { neutral } };
    for (const key of [personId, ...keys]) musicAliases[key.toLowerCase()] = personId;
  }
}
