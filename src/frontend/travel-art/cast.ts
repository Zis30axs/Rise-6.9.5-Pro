import emma from '../../../assets/travel-pico/emma.webp?inline';
import sakikoFront from '../../../assets/travel-pico/sakiko-front.webp?inline';
import sakikoSide from '../../../assets/travel-pico/sakiko-side.webp?inline';
import soyoFront from '../../../assets/travel-pico/soyo-front.webp?inline';
import soyoSide from '../../../assets/travel-pico/soyo-side.webp?inline';
import type { CastId } from './route';
import type { Slot, TravelResidents } from './residents';
import { pictures } from './wardrobe';

type Pose = { data: string; w: number; h: number };
export type TravelSprite =
  | { rig: 'soyo01' | 'sakiko01'; front: Pose; side: Pose }
  | { rig: 'emma02'; sheet: string }
  | { rig: 'renako01' };

// Keep the sprites in Vite's ordinary image pipeline so Lite can extract the payloads.
const sprites: Record<CastId, TravelSprite> = {
  soyo: { rig: 'soyo01', front: { data: soyoFront, w: 227, h: 392 }, side: { data: soyoSide, w: 202, h: 395 } },
  sakiko: { rig: 'sakiko01', front: { data: sakikoFront, w: 276, h: 385 }, side: { data: sakikoSide, w: 218, h: 389 } },
  emma: { rig: 'emma02', sheet: emma },
  renako: { rig: 'renako01' },
};

export function travelSprite(id: CastId): TravelSprite | undefined {
  const sprite = sprites[id];
  const images = 'sheet' in sprite ? [sprite.sheet] : 'front' in sprite ? [sprite.front.data, sprite.side.data] : [];
  if (images.some(url => !url || url.startsWith('data:image/gif;'))) return;
  return sprite;
}

// Resolve only the chosen appearances, never put image data in trip receipts.
const residentImages = import.meta.glob<string>('../../../assets/travel-pico/residents/*.webp', {
  eager: true, query: '?inline', import: 'default',
});
export type StreetArt = Partial<Record<keyof TravelResidents, { id: string; src: string; side: boolean; calling?: boolean }>>;

function image(id: string, pose: string) {
  const src = residentImages['../../../assets/travel-pico/residents/' + id + '-' + pose + '.webp'];
  return src && !src.startsWith('data:image/gif;') ? src : undefined;
}

export function schoolArt(school: string | undefined, day?: number, minutes = 0) {
  if (!day || !school) return [];
  // Both poses share a 304×400 canvas, facing left, with soles at (152,396).
  return [0, 1, 2].flatMap(index => {
    const id = school + '-student-0' + (1 + (index + day + Math.floor(minutes / 10)) % 3);
    const front = image(id, 'front'), side = image(id, 'side');
    return front && side ? [{ id, front, side }] : [];
  });
}

export function streetArt(residents: TravelResidents = {}, facing?: Slot, caller?: Slot): StreetArt {
  const art: StreetArt = {};
  for (const slot of ['departure', 'road', 'destination'] as const) {
    const id = residents[slot];
    if (!id) continue;
    const local = pictures.value[id];
    const calling = caller === slot;
    const side = !calling && facing !== slot && slot === 'road' && (local?.side || image(id, 'side'));
    const src = side || local?.front || image(id, 'front');
    if (src) art[slot] = { id, src, side: !!side, calling };
  }
  return art;
}
