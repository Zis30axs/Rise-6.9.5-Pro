import { expect, it } from 'vitest';
import { sheets } from '../src/frontend/flat-map/maps';
import { takaoContourLines, takaoSlopeBands, tokyoBuildings, withoutDetailedParcels } from '../src/frontend/flat-map/tokyo-detail';

it('anchors 23 residences and 3 storefronts to distinct existing Tokyo parcels', () => {
  expect(tokyoBuildings).toHaveLength(26);
  expect(new Set(tokyoBuildings.map(row => row.original)).size).toBe(26);
  expect(tokyoBuildings.filter(row => row.roof !== row.original)).toHaveLength(6);
  for (const row of tokyoBuildings) {
    expect(sheets.tokyo.pins.some(pin => pin.id === row.id)).toBe(true);
    expect(sheets.tokyo.layers[row.layer]).toContain(row.original);
    expect(withoutDetailedParcels(sheets.tokyo.layers[row.layer],row.layer)).not.toContain(row.original);
  }
  expect(tokyoBuildings.find(row => row.id === 'street-cafe')?.props).toHaveLength(2);
});

it('keeps schematic Takao shading separate from the route and marker data', () => {
  expect(takaoSlopeBands).toHaveLength(4);
  expect(takaoContourLines).toHaveLength(4);
  expect(takaoSlopeBands.every(path => path.startsWith('M')&&path.endsWith('Z'))).toBe(true);
  expect(sheets.tokyo.pins.find(pin => pin.id === 'takao-summit')).toMatchObject({x:12,y:-192});
});
