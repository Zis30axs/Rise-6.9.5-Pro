import { clamp, type RoadLabel } from './maps';
import type { RegionalView, ControlRect } from './regional-layout';
import { tokyoGeometry, tokyoServiceStops, type TokyoPin } from './tokyo-atlas';

const roads = [
  ['要町通','441'],['目白通','8'],['山手通','317'],['明治通','305'],['春日通','254'],
  ['靖国通','302'],['新宿通','20'],['川越街道','254'],['昭和通','4'],['中野通','420'],
];
const vertices = (data:number[]) => Array.from({length:data.length/2},(_,i)=>[data[i*2],data[i*2+1]]);
function paths() {
  const d=tokyoGeometry();
  const streets = roads.map(([name,code],i)=>({name,code,tier:'major',pts:vertices(d.roads[3][i])}));
  const rail = d.rails.map(([k,name,line])=>({name,tier:'rail',pts:vertices(line),main:k<=2||k===6}));
  const rivers = d.waterpaths.map((line,i)=>({name:i?'隅田川':'神田川',tier:'road',pts:vertices(line)}));
  const districts = d.districts.map(([x,y,name,local])=>({x,y,name,id:name,local}));
  return {
    all: [...streets, ...rail, ...rivers],
    main: [...streets, ...rail.filter(r => r.main), ...rivers],
    empty: [] as RoadLabel[],
    districts, local: districts.filter(d => d.local), areas: districts.filter(d => !d.local),
  };
}
let mapPaths:ReturnType<typeof paths> | undefined;
const signs=['school','music','tree','bag','coffee','house','city','rail'];
const colors=['#4273cc','#9460d4','#269966','#dd5484','#e58031','#657b98','#2697aa','#2774be'];
const custom:Record<string,string>={clinic:'medical',bookshop:'book','jinbocho-books':'book','otsuka-diner':'food',
  'chitose-bridge':'bridge','manten-planetarium':'star','observation-roof':'star'};
export function tokyoPinSymbol(pin: { id: string; tone?: number }) {
  return custom[pin.id] || signs[pin.tone ?? -1] || 'pin';
}
const textWidth=(s:string,font:number)=>[...s].reduce((width,c)=>width+(c.charCodeAt(0)>255?1.04:.67)*font,0);
type Marker = {
  x:number; y:number; icon?:string; color:string; ink:string; pin:TokyoPin; symbol:string; art:number;
  selected:boolean; here:boolean; origin:boolean; dot:boolean; box:ControlRect;
  label?:{ text:string; x:number; y:number; font:number };
};
export function tokyoAnnotationLayout(view:RegionalView,timed:Set<string>,filtered:boolean,tram:boolean) {
  const {center,size:{w,h},scale:z,chosen,here,origin}=view;
  const sx=(x:number)=>(x-center.x)*z+w/2,sy=(y:number)=>(y-center.y)*z+h/2;
  const compact=w<=700, controls=[...view.controls], markers:Marker[]=[];
  const stationLabels:{x:number;y:number;id:string;name:string;width:number;tram:boolean}[]=[];
  function safe([l,t,r,b]:ControlRect,margin=3) {
    return l>3 && t>3 && r<w-3 && b<h-3 && !controls.some(([a,c,e,f])=>l<e+margin && r>a-margin && t<f+margin && b>c-margin);
  }
  function station(x:number,y:number,name:string,id:string,isTram=false) {
    const width=textWidth(name,12)+29, box:ControlRect=[x-width/2,y-11,x+width/2,y+11];
    if (!safe(box)) return;
    controls.push(box);stationLabels.push({x,y,width,name,id,tram:isTram});
  }
  const available=new Set(view.pins.map(p=>p.id));
  const weight=(p:TokyoPin)=>p.priority+(p.id===chosen?100:p.id===here?90:p.id===origin?80:timed.has(p.id)?20:0);
  const order=(view.sheet.pins as TokyoPin[]).filter(p=>p.priority>=0 &&
    (p.id===chosen || p.id===here || p.id===origin || available.has(p.id))).sort((a,b)=>weight(b)-weight(a));
  let drewStops=false;
  function stops() {
    if (drewStops) return;
    drewStops=true;
    if (tram) for (const s of tokyoServiceStops()) station(sx(s.point[0]),sy(s.point[1])-19,s.name,s.id,true);
    if (!view.showLabels || filtered) return;
    for (const [x,y,label,hub] of tokyoGeometry().stations) {
      if (z < (view.showRail ? .18 : label==='池袋' ? .24 : hub ? .41 : .84)) continue;
      station(sx(x),sy(y),label+'站','rail-'+label);
    }
  }
  for (const pin of order) {
    const x=sx(pin.x), y=sy(pin.y), p=pin.priority, isHere=pin.id===here, selected=pin.id===chosen;
    const important=selected||isHere||pin.id===origin;
    if (x<0 || x>w || y<0 || y>h) continue;
    if (!important && !filtered && !timed.has(pin.id)) {
      if (p===0 || z<(p>=10 ? .03 : p>=9 ? .24 : p>=8 ? .33 : p>=7 ? .46 : p>=5 ? .68 : p>=4 ? .84 : 1)) continue;
      if (pin.tone===5 && z<(p>=7 ? .5 : .86)) continue;
    }
    if (!important && p<10) stops();
    const art=pin.icon && (z>.2 || important || p>=10 && z>.1) && !(pin.tone===0 && z>1.45)
      ? clamp((z/.7)**.54,.54,1.34)*(compact?84:102)*(pin.icon==='kiosk' ? .76 : 1) : 0;
    const text=pin.id==='gate' && z>.86?'校园南门':compact&&z<.36 && pin.id==='ring-entrance'?'RiNG':pin.short || pin.name;
    const font=art||important?compact?14:16:13;
    const half=textWidth(text,font)/2+4;
    const marker:Marker = {pin,x,y,art,color:isHere?'#2676da':selected?'#e94152':colors[pin.tone],ink:'var(--tokyo-'+pin.tone+')',
      symbol:tokyoPinSymbol(pin), selected,here:isHere,origin:pin.id===origin,dot:false,box:[x-14,y-14,x+14,y+14]};
    if (art) marker.box=[x-art/2,y-art*.85,x+art/2,y+art*.14];
    if (!safe(marker.box,1)) {
      if (art && safe([x-14,y-14,x+14,y+14])) {
        marker.art=0; marker.box=[x-14,y-14,x+14,y+14];
      } else if (z>.32 && safe([x-8,y-8,x+8,y+8],1)) {
        marker.art=0; marker.dot=true; marker.box=[x-8,y-8,x+8,y+8];
      } else if (!selected) continue;
    }
    const captionX=clamp(x,half+5,w-half-5);
    const atBottom=[captionX,marker.box[3]+12], atTop=[captionX,marker.box[1]-12];
    const side=[[marker.box[2]+half+1,y],[marker.box[0]-half-1,y]];
    if (!marker.dot) for (const [tx,ty] of marker.art ? [atBottom,...side,atTop]:[...side,atBottom,atTop]) {
      const rect:ControlRect=[tx-half,ty-10,tx+half,ty+10];
      if (!safe(rect)) continue;
      controls.push(rect);marker.label={x:tx,y:ty,text,font};break;
    }
    if (!marker.label && !important && !marker.art && !filtered && z<.68) {
      marker.dot=true;marker.box=[x-8,y-8,x+8,y+8];
    }
    controls.push(marker.box); markers.push(marker);
  }
  stops();
  // Reuse geometry by detail level so panning only projects the cached labels.
  const pathsByLayer = mapPaths ??= paths();
  const names = z <= .18 ? pathsByLayer.empty : view.showRail ? pathsByLayer.all : pathsByLayer.main;
  const districts = z <= .1 ? undefined : z <= .32 ? pathsByLayer.areas :
    z < .46 ? pathsByLayer.districts : pathsByLayer.local;
  const lines:RegionalView={...view,controls,showRail:true, pins:[],
    sheet:{...view.sheet,pins:[],roads:names,districts}};
  return {markers:markers.reverse(),stations:stationLabels,lines};
}
