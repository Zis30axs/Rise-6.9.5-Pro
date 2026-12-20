import { live2dIdentity } from '../runtime/live2d-identity';
import type { MapAvatarIdentity } from './map-character-avatar';

// Use the same portable data URLs as the map portraits. Only mount the selected image.
const covers = import.meta.glob<string>('../../assets/speaker-covers/*.webp', {
  eager: true, query: '?inline', import: 'default',
});

export function speakerCoverKey(speaker: MapAvatarIdentity): string {
  const identity = (speaker.protagonistId || speaker.personId || speaker.name).trim();
  if (identity === 'oc-sukhoi' || identity === '苏霍伊') return 'sukhoi';
  const person = live2dIdentity(identity.replace(/^bang-/, ''));
  if (!person || person.startsWith('poppin-')) return 'default';
  return person === 'raana' ? 'rana' : person;
}

export function speakerCover(speaker: MapAvatarIdentity) {
  const key = speakerCoverKey(speaker);
  return { key, src: covers[`../../assets/speaker-covers/${key}.webp`] };
}
