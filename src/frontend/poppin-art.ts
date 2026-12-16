import cast from '../worldbook/poppin-party.json';
import type { MajoExpressionSet } from './majo-art';

// Each person has one supplied pose. A missing expression falls back to that same pose.
const sheets = {
  ...import.meta.glob<string>('../../assets/characters/poppin-party/*.svg',
    { eager: true, query: '?offline-map-headshot', import: 'default' }),
  ...import.meta.glob<string>('../../assets/characters/poppin-party/*.webp',
    { eager: true, query: '?inline', import: 'default' }),
};
const sizes: Record<string, [number, number]> = {
  'poppin-kasumi': [768,1536], 'poppin-rimi': [768,1536], 'poppin-saya': [887,1774],
  'poppin-arisa': [887,1774], 'toyama-asuka': [1024,1536], 'sumimi-mana': [1021,1541],
};
export const musicPortraits: Record<string, MajoExpressionSet> = {};
export const musicAliases: Record<string,string> = {};
for (const { keys, extensions: { personId } } of cast.entries) {
  if (!personId) continue;
  const file = '../../assets/characters/poppin-party/' + personId;
  const neutral = sheets[file + '.svg'] ?? sheets[file + '.webp'];
  const [width, height] = sizes[personId]!;
  musicPortraits[personId] = { personId, tier: 'semi-main', targetExpressions: 3, complete: false,
    completedExpressions: 1, width, height, expressions: { neutral } };
  for (const key of [personId, ...keys]) musicAliases[key.toLowerCase()] = personId;
}
