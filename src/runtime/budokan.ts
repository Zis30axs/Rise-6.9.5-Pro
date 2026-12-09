/** Venue facts: https://www.nipponbudokan.or.jp/about/access/
 * Main building and arena: https://www.nipponbudokan.or.jp/wp/wp-content/themes/nipponbudokan/pdf/pamphlet.pdf#page=4
 * The city sheet and saved scene use separate, schematic coordinates.
 */
export const budokan = {
  id: 'nippon-budokan',
  name: '日本武道馆·入口广场',
  description: '千代田区北之丸公园内。从九段下站穿过田安门，步道通往日本武道馆的入口广场，抬头能看见本馆的八角屋顶。',
  scene: { x: 82, z: 40, yaw: 0 },
  area: { minX: 78, maxX: 91, minZ: 33, maxZ: 46 },
  map: { x: 54, y: 30 },
} as const;

export const budokanHall = {
  id: 'nippon-budokan-hall',
  name: '日本武道馆·主馆',
  description: '几层看台围绕中央场地。这里既举行武道赛事，也可布置成演唱会舞台；当天安排以现场公告为准。',
} as const;

export const budokanPins = [
  { ...budokan.map, id: budokan.id, name: budokan.name, desc: budokan.description, sub: '九段下·田安门', group: '千代田区·北之丸公园', kind: 'place', cat: 'culture' },
  { ...budokan.map, id: budokanHall.id, name: budokanHall.name, desc: budokanHall.description, sub: '大道场·演出与赛事', group: '千代田区·北之丸公园', kind: 'place', cat: 'culture' },
] as const;
