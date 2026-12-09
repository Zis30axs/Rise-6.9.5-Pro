import tokyoSandbox from '../../assets/models/unread-city-tokyo-sandbox-data.json';

const market = tokyoSandbox.landmarks.find(place => place.id === 'market')!;

/** The stalls occupy a small destination off the main road, within the existing market district. */
export const marketStreet = {
  id: 'market',
  name: '小吃街',
  description: '拱廊里的餐摊挂起红白提灯；出摊时能闻到章鱼烧和拉面的香气。',
  scene: { x: market.x, z: market.z + 4 },
  area: { minX: market.x - 5, maxX: market.x + 5, minZ: market.z + 2, maxZ: market.z + 7 },
} as const;

export const marketStreetPin = {
  id: marketStreet.id, name: marketStreet.name, desc: marketStreet.description, sub: market.subtitle,
  group: '商店街市场区', kind: 'place', cat: 'food', x: market.x, y: market.z,
} as const;
