/** The source atlas omits Antarctica. Keep its closed outline for the flat world sheet. */
export const ANTARCTICA_FEATURE= {
  type: 'Feature',
  properties: { id: 'ATA', name: '南极洲' },
  geometry: {
    type: 'Polygon',
    coordinates: [[
      [-180, -77.8], [-170, -78.1], [-158, -77.6], [-145, -75.6], [-130, -74.2],
      [-115, -74.1], [-102, -72.6], [-90, -72.4], [-76, -73.2], [-68, -69.0],
      [-63, -64.8], [-57.5, -63.2], [-55.5, -64.2], [-60.5, -67.5], [-61.5, -72.2],
      [-58, -75.2], [-45, -77.8], [-32, -77.4], [-20, -73.8], [-8, -70.6],
      [5, -69.9], [18, -69.9], [32, -69.0], [44, -67.9], [56, -67.0],
      [68, -67.8], [74, -69.2], [84, -66.8], [98, -66.0], [112, -66.2],
      [126, -66.6], [140, -66.8], [154, -68.5], [166, -70.8], [170, -73.5],
      [166, -77.4], [174, -78.2], [180, -77.8], [-180, -77.8],
    ]],
  },
};

export function withAntarcticaCountry<T extends { properties: { id: string } }>(features: readonly T[]): T[] {
  if (features.some(feature => feature.properties.id === ANTARCTICA_FEATURE.properties.id)) {
    return [...features];
  }
  return [...features, ANTARCTICA_FEATURE as unknown as T];
}
