import type { TravelScene } from './route';
import type { Slot } from './residents';
import { isStreetTrip } from './shots';

// The original panorama spans 1200 units. On portrait screens frame the
// traveller and the speaking resident together. Extend the sky and pavement
// vertically, keeping all figures at the same scale on both axes.
export function sceneCamera(scene: TravelScene, shot: string, caller: Slot | undefined,
  { width, height }: { width: number; height: number }) {
  const ratio = width / height;
  const street = isStreetTrip(scene.mode);
  const platform = !street && (shot === 'departure' || shot === 'destination');
  const cabin = shot === 'cabin';
  const slot = shot === 'moving' ? 'road' : shot === 'departure' || shot === 'destination' ? shot : undefined;
  const pair = slot && scene.residents?.[slot];
  const span = Math.min(1200, Math.max(ratio * 790, street ? 608 : platform && pair ? 706 : 620));
  const depth = span / ratio;
  let center = cabin ? 514 : 600;
  if (platform) center = pair ? 668 : 535;
  if (street && pair) {
    const ahead = slot === 'destination' || slot === caller;
    center += scene.direction * (ahead ? 138 : -138);
  }
  center = Math.max(span / 2, Math.min(1200 - span / 2, center));
  const feet = height < 660 ? .65 : .70;
  const top = cabin ? 320 - depth * .47 : (platform ? 607 : 560) - depth * feet;
  return [center - span / 2, top, span, depth].map(v => v.toFixed(2)).join(' ');
}
