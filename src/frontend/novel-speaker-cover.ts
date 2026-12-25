import { speakerLabel } from '../runtime/speaker-label';
import { live2dIdentity } from '../runtime/live2d-identity';
import { resolveMarinaSpeaker } from './marina-art';
import { musicAliases } from './poppin-art';
import type { MapAvatarIdentity } from './map-character-avatar';

// Use the same portable data URLs as the map portraits. Only mount the selected image.
const covers = import.meta.glob<string>('../../assets/speaker-covers/*.webp', {
  eager: true, query: '?inline', import: 'default',
});

export function speakerCoverKey(speaker: MapAvatarIdentity): string {
  const identity = speakerLabel(speaker.protagonistId || speaker.personId || speaker.name);
  if (identity === 'oc-sukhoi' || identity === '苏霍伊') return 'sukhoi';
  const normalized = identity.toLowerCase();
  if (resolveMarinaSpeaker(normalized)) return 'marina';
  const listed = Object.hasOwn(musicAliases, normalized) ? musicAliases[normalized] : undefined;
  if (listed && covers[`../../assets/speaker-covers/${listed}.webp`]) return listed;
  if (normalized === '花园学姐') return 'poppin-tae';
  const person = live2dIdentity(normalized.replace(/^bang-/, ''));
  if (!person) return 'default';
  // A Live2D wardrobe entry does not imply a dedicated dialogue backdrop.
  const key = person === 'raana' ? 'rana' : person;
  return covers[`../../assets/speaker-covers/${key}.webp`] ? key : 'default';
}

export function speakerCover(speaker: MapAvatarIdentity) {
  const key = speakerCoverKey(speaker);
  return { key, src: covers[`../../assets/speaker-covers/${key}.webp`] };
}
