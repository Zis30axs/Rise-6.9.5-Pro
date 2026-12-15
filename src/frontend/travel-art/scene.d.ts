import type { StreetArt, TravelSprite, schoolArt } from './cast';
import type { TravelScene } from './route';
export function renderIndoorWalker(sprite: TravelSprite, prefix: string): string;
export function renderScenery(
  route: TravelScene, sprite: TravelSprite, prefix: string, duration?: number, atlas?: string, residents?: StreetArt,
  students?: ReturnType<typeof schoolArt>,
): string;
