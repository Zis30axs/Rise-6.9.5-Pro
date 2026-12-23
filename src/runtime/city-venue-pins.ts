import { shiomi } from './shiomi-beach';
// The map, walking graph, tram access and bus catchments share the same entrances.
export const cityVenuePins = [
  {id:shiomi.id, kind:'place', name:shiomi.name, desc:shiomi.description, x:shiomi.x, y:shiomi.z, group:'东京湾岸', cat:'park', sub:shiomi.sub},
  {id:'star-cinema', kind:'place', name:'池袋星映电影院', x:126.7, y:115.6, group:'池袋商业区', cat:'culture', sub:'乐队特映 · 映后谈'},
  {id:'star-net', kind:'place', name:'电竞漫画网吧', x:151.3, y:139.1, group:'池袋商业区', cat:'culture', sub:'电竞席 · 双人包间 · 漫画'},
  {id:'hotel-lune-lobby', kind:'place', name:'月隐 · Hotel Lune', x:79.1, y:129.3, group:'池袋商业区', cat:'hotel', sub:'情侣酒店 · 自助入住'},
  {id:'residential-mashiro', kind:'place', name:'仓田家', x:-188, y:128, group:'杂司谷住宅区', cat:'home', bg:'tokyo-bedroom'},
  {id:'residential-aya', kind:'place', name:'丸山彩的公寓', x:175, y:146, group:'池袋商业区', cat:'home', bg:'tokyo-bedroom'},
  {id:'residential-himari', kind:'place', name:'上原家', x:-159, y:143, group:'杂司谷住宅区', cat:'home', bg:'tokyo-bedroom'},
  {id:'residential-nanami', kind:'place', name:'广町家画室住宅', x:9, y:151, group:'目白台住宅区', cat:'home', bg:'tokyo-bedroom'},
  {id:'residential-yukina', kind:'place', name:'凑家', x:43, y:139, group:'目白台住宅区', cat:'home', bg:'tokyo-bedroom'},
  {id:'residential-arale', kind:'place', name:'仲町阿拉蕾的公寓', x:192, y:140, group:'池袋商业区', cat:'home', bg:'tokyo-bedroom'},
  {id:'residential-rokka', kind:'place', name:'旭汤', x:-56, y:151, group:'目白台住宅区', cat:'home', bg:'tokyo-bedroom'},
  {id:'residential-viola', kind:'place', name:'薇欧拉的公寓', x:-167, y:-112, group:'新宿商业区', cat:'home', bg:'tokyo-bedroom'},
  {id:'residential-nonoka', kind:'place', name:'宫永野乃花的公寓', x:167, y:128, group:'池袋商业区', cat:'home', bg:'tokyo-bedroom'},
] as const;
