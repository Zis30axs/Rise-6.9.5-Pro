import emma from '../../../assets/travel-pico/emma.webp?inline';
import sakikoFront from '../../../assets/travel-pico/sakiko-front.webp?inline';
import sakikoSide from '../../../assets/travel-pico/sakiko-side.webp?inline';
import soyoFront from '../../../assets/travel-pico/soyo-front.webp?inline';
import soyoSide from '../../../assets/travel-pico/soyo-side.webp?inline';
import type { CastId } from './route';
import type { Slot, TravelResidents } from './residents';
import { vectorPortrait } from './vector-figure';
import { pictures } from './wardrobe';

type Pose = { data: string; w: number; h: number };
type PictureSprite =
  | { rig: 'soyo01' | 'sakiko01'; front: Pose; side: Pose }
  | { rig: 'emma02'; sheet: string }
  | { rig: 'renako01' };

type VectorSprite = { rig: 'soyo01' | 'sakiko01' | 'emma02' | 'custom01'; vector: true };
export type TravelSprite = PictureSprite | VectorSprite;

// Keep the sprites in Vite's ordinary image pipeline so Lite can extract the payloads.
const sprites: Record<CastId, PictureSprite> = {
  soyo: { rig: 'soyo01', front: { data: soyoFront, w: 227, h: 392 }, side: { data: soyoSide, w: 202, h: 395 } },
  sakiko: { rig: 'sakiko01', front: { data: sakikoFront, w: 276, h: 385 }, side: { data: sakikoSide, w: 218, h: 389 } },
  emma: { rig: 'emma02', sheet: emma },
  renako: { rig: 'renako01' },
};

function available(src: string | undefined) {
  return !!src && !src.startsWith('data:image/gif;');
}

// An incomplete pair uses a single consistent vector rig in every shot.
export function travelSprite(id: CastId | 'custom'): TravelSprite {
  if (id === 'custom') return { rig: 'custom01', vector: true };
  const sprite = sprites[id];
  if (sprite.rig === 'renako01') return sprite;
  const ready = 'sheet' in sprite ? available(sprite.sheet)
    : available(sprite.front.data) && available(sprite.side.data);
  return ready ? sprite : { rig: sprite.rig, vector: true };
}

// Resolve only the chosen appearances, never put image data in trip receipts.
const residentImages = import.meta.glob<string>('../../../assets/travel-pico/residents/*.webp', {
  eager: true, query: '?inline', import: 'default',
});
export type StreetArt = Partial<Record<keyof TravelResidents, { id: string; src: string; side: boolean; calling?: boolean }>>;

function image(id: string, pose: string) {
  const src = residentImages['../../../assets/travel-pico/residents/' + id + '-' + pose + '.webp'];
  return available(src) ? src : undefined;
}

export function schoolArt(school: string | undefined, day?: number, minutes = 0) {
  if (!day || !school) return [];
  // Both poses share a 304×400 canvas, facing left, with soles at (152,396).
  return [0, 1, 2].map(index => {
    const id = school + '-student-0' + (1 + (index + day + Math.floor(minutes / 10)) % 3);
    const front = image(id, 'front'), side = image(id, 'side');
    return { id, front: front ?? vectorPortrait(id, false), side: side ?? vectorPortrait(id, true) };
  });
}

export function streetArt(residents: TravelResidents = {}, facing?: Slot, caller?: Slot): StreetArt {
  const art: StreetArt = {};
  for (const slot of ['departure', 'road', 'destination'] as const) {
    const id = residents[slot];
    if (!id) continue;
    const local = pictures.value[id];
    const calling = caller === slot;
    const side = !calling && facing !== slot && slot === 'road';
    const pose = side ? 'side' : 'front';
    const src = local?.[pose] || image(id, pose) || vectorPortrait(id, side);
    art[slot] = { id, src, side, calling };
  }
  return art;
}
