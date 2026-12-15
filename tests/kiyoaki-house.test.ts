import { describe, expect, it } from 'vitest';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { novelDestinations } from '../src/runtime/model';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { protagonistHomeRooms } from '../src/runtime/natural-interactions';
import { selectTravelVehicle, transitStops } from '../src/runtime/transit';
import { districtBounds, locationDistrict } from '../src/frontend/map-districts';
import bangDreamWorldbook from '../src/worldbook/bang-dream-canon.json';
import familyWorldbook from '../src/worldbook/background-characters.json';
import coreWorldbook from '../src/worldbook/core.json';
import sakikoDowntownWorldbook from '../src/worldbook/sakiko-downtown.json';

describe('清告家：祥子的第二住所', () => {
  it('registers kiyoaki-house as a downtown interior inside the district bounds', () => {
    const room = getCampusInterior('kiyoaki-house')!;
    expect(room).toBeDefined();
    expect(room.label).toBe('清告家');
    expect(room.parentLocationId).toBe('downtown');
    expect(locationDistrict('kiyoaki-house')).toBe('downtown');
    const bounds = districtBounds('downtown');
    expect(room.entrance.x).toBeGreaterThanOrEqual(bounds.minX);
    expect(room.entrance.x).toBeLessThanOrEqual(bounds.maxX);
    expect(room.entrance.z).toBeGreaterThanOrEqual(bounds.minZ);
    expect(room.entrance.z).toBeLessThanOrEqual(bounds.maxZ);
    expect(room.interactions.some(item => item.id === 'kiyoaki-sofa-rest')).toBe(true);
  });

  it('is a travel destination reachable from downtown, while home still defaults to the mansion', () => {
    expect(novelDestinations.some(place => place.id === 'kiyoaki-house')).toBe(true);
    const adjacent = getAdjacentLocations({ locationId: 'downtown', interior: null });
    expect(adjacent.find(place => place.id === 'kiyoaki-house')?.kind).toBe('nearby');
    expect(protagonistHomeRooms.sakiko).toBe('toyokawa-house');
    expect(selectTravelVehicle('kiyoaki-house', transitStops.find(stop => stop.id === 'campus')!.locationId)).toBe('zbd04a');
  });

  it('keeps the current apartment, the former Akabane home and Sakiko’s default home distinct', () => {
    const sakiko = bangDreamWorldbook.entries.find(entry => entry.name === '丰川祥子')!;
    const father = familyWorldbook.entries.find(entry => entry.name === '丰川清告')!;
    const apartment = getCampusInterior('kiyoaki-house')!;
    for (const entry of [sakiko, father]) {
      expect(entry.content).toContain('赤羽');
      expect(entry.content).toContain('独居在目白台附近的' + apartment.label);
      expect(entry.content).not.toMatch(/(?:住址|住所|住处).{0,4}(?:暂定|未定)/);
    }
    expect(sakiko.content).toContain('2025年8月之前已搬回位于目白台的丰川宅邸居住');
    expect(sakiko.content).toContain('父亲丰川清告并未随她搬回');
    expect(sakiko.content).toContain('可自由往来丰川宅邸与清告家两地');
    for (const entry of [sakiko, father]) expect(entry.content).toContain('清告正在戒酒，偶尔仍会复饮，靠在一家小型不动产中介做兼职维持生活');
    const antiOmniscience = coreWorldbook.entries.find(entry => entry.name.includes('视角边界'))!;
    expect(antiOmniscience.content).toContain('清告家及艾玛与雪的合租屋都是私人住宅');
    const downtown = sakikoDowntownWorldbook.entries.find(entry => entry.name.includes('目白台'))!;
    expect(downtown.content).toContain('清告家');
    expect(downtown.keys).toContain('清告家');
    expect(downtown.keys).toContain(getCampusInterior('mizuho-apartment')!.label);
  });
});
