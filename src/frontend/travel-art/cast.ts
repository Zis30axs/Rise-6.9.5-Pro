import emma from '../../../assets/travel-pico/emma.webp?inline';
import sakikoFront from '../../../assets/travel-pico/sakiko-front.webp?inline';
import sakikoSide from '../../../assets/travel-pico/sakiko-side.webp?inline';
import soyoFront from '../../../assets/travel-pico/soyo-front.webp?inline';
import soyoSide from '../../../assets/travel-pico/soyo-side.webp?inline';
import type { CastId } from './route';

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
