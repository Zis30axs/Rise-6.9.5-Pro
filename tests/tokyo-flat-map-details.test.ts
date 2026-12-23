import { expect, it } from 'vitest';
import { sheets } from '../src/frontend/flat-map/maps';
import { takaoContourLines, takaoSlopeBands, tokyoBuildings, withoutDetailedParcels } from '../src/frontend/flat-map/tokyo-detail';

it('anchors 23 residences, 3 storefronts and the Budokan to distinct existing Tokyo parcels', () => {
  expect(tokyoBuildings).toHaveLength(27);
  const lots = tokyoBuildings.filter(row => row.original);
  expect(new Set(lots.map(row => row.original)).size).toBe(26);
  expect(lots.filter(row => row.roof !== row.original)).toHaveLength(6);
  for (const row of tokyoBuildings) {
    expect(sheets.tokyo.pins.some(pin => pin.id === row.id)).toBe(true);
    if (!row.original) {
      expect(row).toMatchObject({id:'nippon-budokan', layer:'landmark', roof:expect.stringMatching(/^M.+Z$/)});
      continue;
    }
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
