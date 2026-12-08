import soyo from '../../assets/backgrounds/door-soyo.webp?inline';
import toyokawa from '../../assets/backgrounds/door-toyokawa.webp?inline';
import emma from '../../assets/backgrounds/door-emma-yuki.webp?inline';
import amaori from '../../assets/backgrounds/door-amaori.webp?inline';
import house from '../../assets/backgrounds/door-generic-house.webp?inline';
import apartment from '../../assets/backgrounds/door-generic-apartment.webp?inline';
import highrise from '../../assets/backgrounds/door-generic-highrise.webp?inline';
import estate from '../../assets/backgrounds/door-generic-estate.webp?inline';
import { housingForInterior, type MajoHousingType } from '../runtime/majo-housing';
import { dayPhase } from '../runtime/day-phase';
import type { NovelBackgroundPhase } from './novel-backgrounds';

type Art = { src: string; imagePhase: NovelBackgroundPhase; focus: string };
const art = (src: string, focus = '54%', imagePhase: NovelBackgroundPhase = 'day'): Art => ({ src, imagePhase, focus });
const dedicated: Readonly<Record<string, Art>> = {
  'soyo-house': art(soyo),
  'toyokawa-house': art(toyokawa, '50%', 'dusk'),
  'emma-yuki-home': art(emma, '71%'),
  'amaori-family-home': art(amaori, '55%'),
};
const generic = {
  house: art(house, '68%'),
  apartment: art(apartment, '66%'),
  highrise: art(highrise, '62%'),
  estate: art(estate, '67%'),
};
const genericByHousing = {
  'old-family-house': 'house',
  'modern-open-plan': 'apartment',
  'shared-apartment': 'apartment',
  'studio-apartment': 'apartment',
  'riverfront-highrise': 'highrise',
  'traditional-courtyard': 'estate',
} as const satisfies Record<MajoHousingType, keyof typeof generic>;
const exceptions: Readonly<Record<string, keyof typeof generic>> = {
  'kiyoaki-house': 'house',
  'takada-residence': 'estate',
  'haga-residence': 'house',
};

/** Accepts only the current exterior threshold found by hereResidentialDoor(). */
export function getResidentialDoorBackground(doorId: string | undefined, hour: number) {
  // Keep the authored Wakaba gate handled by the existing backdrop selector.
  if (!doorId || doorId === 'residential-mutsumi') return;
  const phase = dayPhase(hour);
  const housing = housingForInterior(doorId);
  const kind = (Object.hasOwn(exceptions, doorId) ? exceptions[doorId] : undefined)
    ?? (housing ? genericByHousing[housing.type] : 'house');
  const specific = Object.hasOwn(dedicated, doorId) ? dedicated[doorId] : undefined;
  return {
    ...(specific ?? generic[kind]),
    id: `residential-door-${specific ? doorId : kind}`,
    phase,
    source: 'residential-door-art' as const,
  };
}
