import { describe, expect, it } from 'vitest';
import rawAtlasData from '../src/frontend/atlas-data.json';
import { ANTARCTICA_FEATURE, withAntarcticaCountry } from '../src/frontend/flat-map/antarctica';

describe('world map Antarctica outline', () => {
  it('injects the omitted continent exactly once with a closed geographic polygon', () => {
    const original = rawAtlasData.countries.features;
    const countries = withAntarcticaCountry(original);
    expect(countries.find(f => f.properties.id === 'ATA')?.properties.name).toBe('南极洲');
    expect(withAntarcticaCountry(countries).filter(f => f.properties.id === 'ATA')).toHaveLength(1);
    const ring = ANTARCTICA_FEATURE.geometry.coordinates[0];
    expect(ring.length).toBeGreaterThan(30);
    expect(ring[0]).toEqual(ring.at(-1));
    expect(Math.min(...ring.map(p => p[0]))).toBe(-180);
    expect(Math.max(...ring.map(p => p[0]))).toBe(180);
    expect(ring.every(([lon,lat]) => Number.isFinite(lon) && Number.isFinite(lat) && lat < -60)).toBe(true);
  });
});
