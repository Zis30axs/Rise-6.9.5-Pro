import { live2dIdentity } from '../runtime/live2d-identity';
import { resolveMarinaSpeaker } from './marina-art';
import { musicAliases } from './poppin-art';
import type { MapAvatarIdentity } from './map-character-avatar';

// Use the same portable data URLs as the map portraits. Only mount the selected image.
const covers = import.meta.glob<string>('../../assets/speaker-covers/*.webp', {
  eager: true, query: '?inline', import: 'default',
});

export function speakerCoverKey(speaker: MapAvatarIdentity): string {
  const identity = (speaker.protagonistId || speaker.personId || speaker.name).trim();
  if (identity === 'oc-sukhoi' || identity === '苏霍伊') return 'sukhoi';
  const normalized = identity.toLowerCase();
  if (resolveMarinaSpeaker(normalized) || normalized === '月島まりな') return 'marina';
  const listed = Object.hasOwn(musicAliases, normalized) ? musicAliases[normalized] : undefined;
  if (listed) return listed;
  if (normalized === '純田まな' || normalized === '纯田まな') return 'sumimi-mana';
  if (normalized === '戸山明日香') return 'toyama-asuka';
  if (normalized === '花园学姐') return 'poppin-tae';
  const person = live2dIdentity(normalized.replace(/^bang-/, ''));
  if (!person) return 'default';
  return person === 'raana' ? 'rana' : person;
}

export function speakerCover(speaker: MapAvatarIdentity) {
  const key = speakerCoverKey(speaker);
  return { key, src: covers[`../../assets/speaker-covers/${key}.webp`] };
}
