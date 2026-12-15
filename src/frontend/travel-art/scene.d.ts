import type { StreetArt, TravelSprite } from './cast';
import type { TravelScene } from './route';
export function renderScenery(
  route: TravelScene, sprite: TravelSprite, prefix: string, duration?: number, atlas?: string, residents?: StreetArt,
): string;
