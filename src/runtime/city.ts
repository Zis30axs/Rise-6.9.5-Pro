import { islandAddress } from './shikine';
import { californiaPlaces, isCaliforniaLocalLocation } from './california';
import { isLondonLocation } from './london';
import { isMoscowLocation } from './moscow';
import { isParisLocation } from './paris';
import { isBeijingLocation } from './beijing';
import { getCampusInterior } from './campus-interiors';

export interface WorldCity { id: string; name: string }

const TOKYO: WorldCity = { id: 'tokyo', name: '东京' };
const LONDON: WorldCity = { id: 'london', name: '伦敦' };
const MOSCOW: WorldCity = { id: 'moscow', name: '莫斯科' };
const PARIS: WorldCity = { id: 'paris', name: '巴黎' };
const BEIJING: WorldCity = { id: 'beijing', name: '北京' };
const BAY_AREA: WorldCity = { id: 'california-bay-area', name: '旧金山湾区' };
/** Bay Area stops share one city; every other California stop is its own town or park. */
const bayAreaIds: ReadonlySet<string> = new Set([
  'sfo-airport', 'california-openai', 'california-anthropic', 'california-market', 'apple-park', 'google-canopy',
]);

/**
 * City that a location or room belongs to. Rooms count as their parent place;
 * The island has its own encounters and shares Tokyo time.
 */
export function cityOfLocation(locationId: string): WorldCity {
  const place = getCampusInterior(locationId)?.parentLocationId ?? locationId;
  if (islandAddress(place)) return {id:'shikine',name:'式根岛'};
  if (isLondonLocation(place)) return LONDON;
  if (isMoscowLocation(place)) return MOSCOW;
  if (isParisLocation(place)) return PARIS;
  if (isBeijingLocation(place)) return BEIJING;
  if (bayAreaIds.has(place)) return BAY_AREA;
  if (isCaliforniaLocalLocation(place)) {
    const town = californiaPlaces.find(row => row.id === place);
    return { id: place, name: town?.name ?? '加州' };
  }
  return TOKYO;
}

export function isSameCity(a: string, b: string): boolean {
  return cityOfLocation(a).id === cityOfLocation(b).id;
}
