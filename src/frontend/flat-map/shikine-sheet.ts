import { estate, estatePaths, estatePins, estateZone } from '../../runtime/tsurumaki-estate';
import { islandLegs, nobushi, takeshiba, tomari, lookout } from '../../runtime/shikine';
import { estateStreetLine } from '../estate/grounds';
import type { MapSheet, Pin, RouteEdge } from './maps';

export const takeshibaPin: Pin = {
  ...takeshiba, x:68, y:225, kind:'place', cat:'transit', group:'东京湾', icon:'ship',
  short:'竹芝码头', sub:'前往式根岛 · 弦卷家高速船', desc:takeshiba.description,
};
const seaPin = (place: typeof nobushi, x:number, y:number, icon:string): Pin => ({
  id:place.id, name:place.name, short:place.name, x,y, icon, kind:'place',
  priority:place === nobushi ? 12 : 6, cat:place === nobushi ? 'transit' : 'park',
  group:'式根岛海岸', sub:place.subtitle, desc:place.description,
});
const icons:Record<string,string> = {
  estate:'manor', salon:'manor', fountain:'fountain', glasshouse:'glass', 'music-hall':'music',
  rotunda:'rose', maze:'hedge', bee:'house', arch:'rose', tea:'house',
  pier:'sail', beacon:'beacon', swan:'swan', shell:'music', cottage:'house',
  mill:'mill', dairy:'house', stable:'house', orchard:'park', field:'stadium',
  dome:'observatory', lodge:'house', library:'museum', falls:'mountain', airship:'blimp',
  wheel:'wheel', coaster:'coaster', carousel:'circus', circus:'circus', candy:'shop',
};
const pins:Pin[] = [
  seaPin(nobushi,1168,45,'ship'),seaPin(tomari,911,49,'beach'),seaPin(lookout,-110,466,'mountain'),
  ...estatePins.map(p => ({
    ...p, x:p.point[0], y:p.point[1], group:estateZone(p.id)!.name, icon:icons[p.id.slice('tsurumaki-'.length)],
    priority:p.id === estate.id ? 13 : p.minutes === 0 ? 9 : 2,
    short:p.id === estate.id ? '弦卷家正门' : p.short,
  })),
];
// The dock road skirts the estate. All other paths stay inside the gate.
const coastalBends:Record<string,number[][]> = {
  [nobushi.id+'|'+estate.id]:[[1168,104],[1223,158],[1310,190],[1360,275],[1336,396],[1368,501],[1301,611],
    [1312,742],[1267,861],[1274,948],[1203,1041],[1113,1096],[985,1086],[853,1135],[721,1162]],
  [nobushi.id+'|'+tomari.id]:[[1158,100],[1074,112],[1004,84],[967,111],[914,94]],
  [tomari.id+'|'+lookout.id]:[[914,94],[840,132],[792,106],[678,109],[605,83],[507,82],[452,66],[334,115],
    [250,151],[161,136],[44,158],[-6,203],[-47,310],[-32,368],[-84,392]],
  [lookout.id+'|'+estate.id]:[[-128,559],[-76,620],[-68,740],[-25,816],[-16,938],[56,1034],[157,1102],
    [294,1088],[342,1137],[483,1174]],
};
const pt = (id:string) => { const pin=pins.find(p=>p.id===id)!; return [pin.x,pin.y]; };
export const coastRoads:RouteEdge[] = islandLegs.filter(e=>e.from!==takeshiba.id && e.to!==takeshiba.id)
  .map(e => ({...e,pts:[pt(e.from),...coastalBends[e.from+'|'+e.to],pt(e.to)]}));
export const gardenRoads:RouteEdge[] = estatePaths.map(e=>({
  ...e, method:'庄园步行', pts:estateStreetLine([e.from,e.to]),
}));
export const islandSheet:MapSheet = {
  name:'式根岛',subtitle:'伊豆群岛 · 从东京竹芝乘船到野伏港，换乘弦卷家的接驳车入园。',
  bounds:[-385,-187,1605,1447],view:[-315,-109,1515,1370],
  base:'#91d5ec', water:'#91d5ec', layers:{}, atlasLayers:[], pins,
  routeGraph:[...coastRoads,...gardenRoads],
  roads:[
    ...coastRoads.map((e,i)=>({pts:e.pts,tier:i?'road':'major',name:['东岸接驳路','泊海岸路','神引山道','西侧林道'][i]})),
    {name:'银杏大道',pts:estateStreetLine([estate.id,'tsurumaki-fountain']),tier:'major'},
    {name:'湖畔步道',pts:[[957,925],[941,871],[914,789],[889,711],[903,648]],tier:'road'},
    {name:'观星山道',pts:[[428,480],[445,409],[476,337],[513,273]],tier:'road'},
    {name:'巡游大道',pts:[[821,335],[858,312],[917,301],[1004,291],[1045,292],[1111,270]],tier:'major'},
  ],
  districts:[
    {id:'swan-lake',name:'白鸟湖',x:1103,y:808},{id:'garden',name:'玫瑰庭园',x:190,y:837},
    {id:'farm',name:'西山牧场',x:105,y:410},{id:'park',name:'微笑乐园',x:1078,y:500},
    {id:'peak',name:'观星山',x:626,y:343},{id:'manor',name:'弦卷家',x:604,y:677},
  ],
};
