import { shiomi } from './shiomi-beach';
// The map, walking graph, tram access and bus catchments share the same entrances.
export const cityVenuePins = [
  {id:shiomi.id, kind:'place', name:shiomi.name, desc:shiomi.description, x:shiomi.x, y:shiomi.z, group:'东京湾岸', cat:'park', sub:shiomi.sub},
  {id:'star-cinema', kind:'place', name:'池袋星映电影院', x:126.7, y:115.6, group:'池袋商业区', cat:'culture', sub:'乐队特映 · 映后谈'},
  {id:'star-net', kind:'place', name:'电竞漫画网吧', x:151.3, y:139.1, group:'池袋商业区', cat:'culture', sub:'电竞席 · 双人包间 · 漫画'},
  {id:'hotel-lune-lobby', kind:'place', name:'月隐 · Hotel Lune', x:79.1, y:129.3, group:'池袋商业区', cat:'hotel', sub:'情侣酒店 · 自助入住'},
] as const;
