import { drawIslandJourney } from './shikine.js';
import { vectorFigure } from './vector-figure.ts';
import { drawCampusYard } from './campus-yard.js';
import { streetCast } from './passersby.js';
import { cycleDistance, drawBicycle } from './bicycle.js';
// The same drawing coordinates and walking cycles as the approved four-person sheet.
// No document, preset routes, playback controls or network dependencies live here.

const abridge = o => o.name;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const hash=s=>Array.from(String(s)).reduce((a,c)=>(Math.imul(31,a)+c.charCodeAt(0))>>>0,2337);
const choose=(a,n)=>a[(n>>>0)%a.length];
const all=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const short=(str,n=11)=>Array.from(str).length>n?Array.from(str).slice(0,n-1).join('')+'…':str;
// Only the approved character rig. Indoor maps supply their own coordinates,
// so no street, passengers, crowds or scenery are drawn.
export function renderIndoorWalker(skin, prefix) {
 return renderScenery({mode:'indoor',mood:'sun'},skin,prefix);
}
export function renderScenery({from:A,to:B,mode,mood,direction,day=1,campus,passage},skin,prefix,duration=18.6,atlas,residents={},students=[]) {
 const rain=mood==='rain'||mood==='storm', snow=mood==='snow', night=mood==='night', gold=mood==='gold';
 const indoor=mode==='indoor', walk=mode==='walk'||indoor, bike=mode==='bike', boat=mode==='boat', air=mode==='plane', train=mode==='train', bus=mode==='bus', taxi=mode==='taxi';
 const wet=rain||snow;
 const izu=!indoor&&(A.region==='shikine'||B.region==='shikine');
 const london=!indoor&&(A.region==='london'||B.region==='london');
 const hues={
  sun:['#539bdb','#9cdcee','#ffeac9','#fffbef','#e1f6ff','#95bfd4','#74a4bd','#47799b','#36566d','#f2e4cc','#4f9091','#1b656b','#bad450','#649f65','#297564','#155460','#ffefa8','#fbfdff','#ffd089'],
  gold:['#626da6','#e79c95','#ffe3a1','#fff8cd','#ffdab1','#c49997','#a87e89','#7d6480','#564665','#efb184','#c48682','#795477','#ffbc55','#ba8747','#85605b','#443957','#fff298','#fff2da','#fff4b0'],
  night:['#111b44','#284782','#9582aa','#fffac7','#6d80ad','#5c6699','#374e81','#273962','#202c51','#76658d','#384575','#193058','#589aaa','#3d6a83','#274461','#162842','#ffdc8c','#879dc6','#ffe08f'],
  rain:['#6f849e','#afc7d4','#eff4ed','#fbffff','#deedf4','#a0b6c2','#8198ad','#526f88','#354b67','#98a6b9','#7c99ad','#435d79','#b2c79a','#6f9583','#457077','#294863','#ffd188','#d9e1ee','#ffcd88'],
  snow:['#889fc7','#b8d8ec','#f7f5ef','#fffded','#eff8ff','#acbdd6','#849dbe','#637ca0','#4f6383','#e0eaf7','#a3b8d1','#657b9d','#e4eefb','#b3c3d8','#6f87a8','#3d5273','#ffd491','#f5f6f9','#ffdc9a']
 };
 const [zenith,sky,horizon,sun,cloud,far,mid,near,ink,paving,water,deep,leaf1,leaf2,leaf3,leaf4,lit,paper,beam]=hues[mood]||hues.sun;
 const D=duration, seed=indoor?0:hash(A.id+'/'+B.id), useColor=id=>'url(#'+id+')';
 const frac=(a,b,t)=>Math.round(a*(1-t)+b*t);
 const tone=(a,b,t)=>'#'+[1,3,5].map(i=>frac(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t).toString(16).padStart(2,'0')).join('');
 const tint=a=>tone(a,night?'#142353':gold?'#eb986c':rain?'#45698d':snow?'#a7bfdd':'#c3ebfa',night?.49:gold?.18:rain?.29:snow?.25:.055);
 function prng(n) {let s=n>>>0;return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)>>>0)/4294967296}
 const rr=(x,y,w,h,c,r=0,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${r?' rx="'+r+'"':''} ${e}/>`;
 const circ=(x,y,r,c,e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${e}/>`;
 const el=(x,y,rx,ry,c,e='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${e}/>`;
 const path=(d,c,e='')=>`<path d="${d}" fill="${c}" ${e}/>`;
 const stroke=(d,c,w=2,e='')=>path(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}`);
 const ln=(x1,y1,x2,y2,c,w=2,e='')=>stroke('M'+x1+' '+y1+'L'+x2+' '+y2,c,w,e);
 const g=(contents,e='')=>`<g ${e}>${contents}</g>`;
 const at=(x,y,contents,s=1,rot=0)=>g(contents,`transform="translate(${x} ${y})${s!=1?' scale('+s+')':''}${rot?' rotate('+rot+')':''}"`);
 const op=(v,contents)=>g(contents,`opacity="${v}"`);
 const flip=contents=>g(contents,'transform="scale(-1 1)"');
 const use=(id,x=0,y=0,s=1,rot=0)=>`<use xlink:href="#${id}" transform="translate(${x} ${y}) scale(${s}) rotate(${rot})"/>`;
 const text=(x,y,txt,size,fill,weight=600,ext='')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="middle" ${ext}>${esc(txt)}</text>`;
 const grad=(id,stops,dir='x1="0%" y1="0%" x2="0%" y2="100%"')=>`<linearGradient id="${id}" ${dir}>${stops.map((q,i)=>{let [color,alpha=1,t=i/(stops.length-1)]=typeof q==='string'?[q]:q;return `<stop offset="${t}" stop-color="${color}" stop-opacity="${alpha}"/>`}).join('')}</linearGradient>`;
 const radial=(id,c,op=1)=>`<radialGradient id="${id}"><stop stop-color="${c}" stop-opacity="${op}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
 // The route ends at its destination. Short gait/pedal cycles still loop inside it.
 const repeats=d=>d===D?'fill="freeze"':'repeatCount="indefinite"';
 const animate=(attr,values,times,d=D,ext='')=>`<animate attributeName="${attr}" values="${values.join(';')}"${times?' keyTimes="'+times.join(';')+'"':''} dur="${d}s" ${repeats(d)} ${ext}/>`;
 const transform=(type,values,times,d=D)=>`<animateTransform attributeName="transform" type="${type}" values="${values.join(';')}"${times?' keyTimes="'+times.join(';')+'"':''} dur="${d}s" ${repeats(d)}/>`;
 const move=(contents,vals,times,d=D)=>g(transform('translate',vals,times,d)+contents,`transform="translate(${vals[0]})"`);
 const turn=(contents,angles,x=0,y=0,d=D,times)=>g(transform('rotate',angles.map(a=>a+' '+x+' '+y),times,d)+contents,`transform="rotate(${angles[0]} ${x} ${y})"`);
 const fade=(contents,v,t,d=D)=>g(animate('opacity',v,t,d)+contents,'opacity="'+v[0]+'"');
 const drift=(x,y,c,d=D)=>(walk||bike)&&d===D&&y===0?move(c,(reverse?[x,x,0,0]:[0,0,x,x]).map(k=>k+' 0'),[0,walkBegin,walkEnd,1]):move(c,['0 0',x+' '+y],null,d);
 let defs='',num=0;
 function clip(shape,contents){let id='crop'+num++;defs+='<'+'clipPath id="'+id+'">'+shape+'</clipPath>';return g(contents,'clip-path="url(#'+id+')"')}
 function pattern(id,w,h,contents){defs+=`<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${contents}</pattern>`;}
 const adopt=(id,contents)=>{defs+=g(contents,'id="'+id+'"')};
 const metal=tint('#e8e7de'), navy=tint('#21354e'), white=night?'#cddbef':'#fffdf2', amber='#ffbb57', pool=useColor('pool');
 const reverse = (walk || bike) && direction < 0;
 const walkBegin=.10, walkEnd=.875, gait=passage?18.6:D, stride=gait/20;
 const getSprite=(kind,x=0,y=0,h=242)=>at(x,y,use('traveler-'+kind),h/242);
 const vector=skin.vector ? vectorFigure(skin.rig.slice(0,-2)) : undefined;
 const walking=vector ? vectorWalk : ({emma02:emmaWalk,renako01:renakoWalk,sakiko01:sakikoWalk,soyo01:soyoWalk})[skin.rig];
 // Multiple instances can share a shadow root during transit hand-off.
 const scoped=scene=>('<defs>'+defs+'</defs>'+scene).replace(/(\bid="|xlink:href="#|url\(#)([\w-]+)/g,
   (_, marker, id) => marker + prefix + '-' + id);
 if(indoor) {
   prepareTraveler();
   return scoped(g(walking(237),'data-pose="side"')+atRest(237));
 }
 const bright=night||rain;
 const vwin=bright?'#ffe48a':gold?'#ffe4a7':'#bde1e6';
 defs+=grad('sky',[zenith,[sky,1,.44],[horizon,1,.67],horizon])+grad('pool',[tone(water,sky,.22),water,deep])+grad('grass',[leaf2,leaf4])+
  grad('pane',[tint('#364e70'),tint('#7eb5c9'),tint('#c5e1de')])+grad('frontage',[tint('#345070'),tint('#7ba6c3'),tint('#38566c')])+
  grad('shoplight',['#dd7c45','#ffec9a','#fdc365'])+grad('glass',[tint('#243450'),tint('#456981'),tint('#263652')])+
  grad('silver',[tint('#718699'),tint('#fbf3e7'),tint('#aec5c9')])+
  grad('walkway',[tone(paving,white,.24),paving,tone(paving,near,.51)])+grad('rock',[tint('#d5c7b4'),tint('#b8a993')])+
  grad('lowfog',[[horizon,0],[horizon,.54]])+grad('exposure',[[sky,0],[horizon,.18],[ink,0]])+
  radial('sunlight',sun,night?.25:.78)+radial('lamp',lit,.92)+radial('glare','#ffefbb',gold?.55:.15)+radial('shadow',ink,.62);
 pattern('rails',73,80,
    rr(0,0,73,5,ink)+rr(0,0,73,1.8,paper)+rr(0,22,73,2,ink)+rr(0,61,73,4,ink)+
    rr(2,1,5,77,ink)+rr(2,1,1,76,metal)+all(5,i=>rr(15+i*12,5,2,58,ink)));
 pattern('facade',35,22,rr(0,0,34,20,'#e1f5ff',0,'opacity=".09"')+rr(1,1,2,18,paper,0,'opacity=".45"')+rr(0,0,35,2,navy,0,'opacity=".66"'));
 pattern('smalltiles',18,8,rr(0,0,17,7,ink,0,'opacity=".085"')+rr(0,0,18,1,white,0,'opacity=".11"'));
 pattern('ribs',8,8,rr(0,0,2,8,navy,0,'opacity=".44"')+rr(2,0,2,8,white,0,'opacity=".14"'));
 pattern('street',180,84,stroke('M0 1H180 M0 43H180 M5 1V43 M95 43V84',ink,1.5,'opacity=".19"')+ln(0,3,180,3,white,1,'opacity=".26"'));
 // Distant layers. Geometry stays deterministic when the viewing conditions change.
 function treeStyle(s){
   const rnd=prng(s*3187);
   let z=path('M-11 3 Q-7 -78 -14 -134 L-54 -190 -47 -190 -8 -153 5 -205 10 -206 4 -131 47 -174 53 -171 8 -110 Q4 -63 15 3Z',leaf4)
    +path('M4 -132 L6 -16 12 1 14 3 8 -108 40 -158Z',leaf3);
   for(let k=0;k<14;k++){
    const a=k*2.4,x=Math.round(Math.cos(a)*Math.sqrt(k)*20),y=-204+Math.round(Math.sin(a)*Math.sqrt(k)*18);
    z+=ln(0,-129,x,y,leaf4,3);
   }
   for(let k=0;k<24;k++){
    const x=Math.round(Math.sin(2.4*k)*Math.sqrt(k)*16),y=-192+Math.round(Math.cos(2.4*k)*Math.sqrt(k)*15),r=Math.round(28+rnd()*19);
    let c=(y<-205&&x>-42)?leaf2:y<-180||x>43?leaf3:leaf4;
    z+=circ(x,y,r,c)+el(x+8,y-r*.46,r*.91,r*.59,c===leaf4?leaf3:c===leaf3?leaf2:leaf1);
    for(let n=0;n<8;n++){
      const dx=Math.round(x+(rnd()-.35)*r*1.59),dy=Math.round(y-(rnd()-.1)*r*1.17);
      z+=el(dx,dy,Math.round(3+rnd()*9),Math.round(2+rnd()*5),dy<-223||dx>70?leaf1:c,`transform="rotate(${Math.round((rnd()-.6)*94)} ${dx} ${dy})"`)
    }
   }
   return z;
 }
 adopt('tree',treeStyle(5)); adopt('elm',treeStyle(23));
 adopt('shrub',path('M-4 0Q-2 -26 21 -23 Q25 -50 51 -44 Q67 -55 82 -35 Q110 -35 111 -7L111 0Z',leaf3)+
  path('M-2 -12Q4 -34 21 -25 Q29 -50 45 -42 Q65 -63 84 -36 Q102 -36 108 -18 Q91 -31 78 -24 Q70 -33 55 -29 Q36 -34 20 -17Z',leaf2)+
  all(16,i=>el((i*37)%91+10,-14-(i*29)%19,4,2,i%3?leaf1:leaf4,`transform="rotate(${i%2?-30:25} ${(i*37)%91+10} -20)"`)));
 function cumulus(s){
  const rnd=prng(s);
  let z=path('M0 0Q14 -15 91 -13Q147 -22 196 -18Q240 -61 277 -23Q306 -26 367 -5Q434 -4 455 1Q279 14 0 0',cloud);
  for(let i=0;i<26;i++){
   const t=rnd(),x=Math.round(42+t*347),a=Math.sin(t*3.14),y=Math.round(-rnd()*a*56),r=Math.round(5+rnd()*32);
   z+=el(x,y,Math.round(r*1.65),r,cloud);
  }
  return z+el(269,1,177,6,cloud)+el(73,11,69,3,cloud);
 }
 adopt('cloud',cumulus(33));adopt('plume',cumulus(28));
 // Portrait framing reveals the upper sky and the near edge of the street.
 defs+=grad('altitude',[tone(zenith,navy,.85),tone(zenith,navy,.45),zenith])+
   grad('foreground',[ink,tone(ink,navy,.65),navy]);
 function skyLayer(){
  let rnd=prng(235);
  let skyDisc=night?circ(864,108,30,sun)+circ(850,98,29,tone(zenith,sky,.4)):circ(835,gold?197:126,gold?55:44,sun);
  let banks=all(10,i=>at(Math.round(-460+i*234),Math.round(73+rnd()*223),use(i%3?'cloud':'plume'),Math.round(42+rnd()*63)/100));
  const high=all(11,i=>use(i%2?'cloud':'plume',Math.round(rnd()*1460),-55-Math.round(rnd()*550),.45+.7*rnd()));
  return rr(0,-1700,1200,1701,useColor('altitude'))+rr(0,0,1200,640,useColor('sky'))+
    (night?all(128,i=>circ(Math.round(rnd()*1200),-Math.round(rnd()*710),i%7?.9:1.7,white,'opacity=".8"')):'')+
    op(night?.13:wet?.56:.42,g(drift(-130,0,high),'class="travel-drift"'))+
    (wet||night?'':op(.45,drift(75,0,path('M19 -55L891 -287L18 -50Z',white)+path('M15 -36L888 -284L12 -31Z',white))))+
    (night?all(92,i=>circ(Math.round(rnd()*1200),Math.round(rnd()*245),i%6?.92:1.6,white,'opacity=".82"')):'')+
    (wet?'':circ(845,gold?197:112,203,useColor('sunlight'))+skyDisc)+
    op(night?.19:wet?.54:gold?.69:.71,g(drift(air?-370:-103,0,banks),'class="travel-drift"'))+
    op(.57,drift(-158,0,all(13,i=>el(Math.round(rnd()*1500),83+Math.round(rnd()*160),10+Math.round(rnd()*108),1+Math.round(rnd()*3),cloud))))+
    (!wet&&!air&&!night?drift(193,-70,at(566,130,all(5,i=>at([0,-36,43,60,-68][i],[0,-13,-9,2,-2][i],stroke('M-9 -4Q-2 -5 0 1Q2 -4 8 -3',ink,2),i%2?.7:1)),1)):'' );
 }
 function urban(z,baseX,n,range,scale=1,canGlow=true) {
   const rnd=prng(z),base=420,c=scale<.8?far:mid;
   let line='',x=baseX;
   for(let i=0;i<n;i++){
    const w=31+Math.floor(rnd()*61),h=40+Math.round((28+rnd()*range)*scale),y=base-h,side=Math.floor(w*.23);
    let wall=choose([c,tone(c,sky,.2),tone(c,near,.24),tone(c,horizon,.19)],Math.floor(rnd()*10));
    line+=rr(x,y,w,h,wall)+rr(x+w-side,y,side,h,tone(wall,ink,.16))+
     rr(x,y,3,h,tone(wall,horizon,.38))+rr(x+10,y-6,w*.4,7,wall);
    if(i%3===0)line+=ln(x+8,y-18,x+8,y,wall,2)+ln(x+18,y-13,x+18,y,wall,1.5);
    if(i%4===0)line+=rr(x+3,y+3,w-side-4,h-4,useColor('facade'));
    else {
      const count=Math.min(12,Math.floor((h-10)/14));
      line+=all(count,j=>ln(x+6,y+9+j*14,x+w-side-5,y+9+j*14,i%2?ink:paper,i%2?3.5:4.5,'opacity=".24"'));
      if(canGlow&&(night||gold||rain))line+=all(count,j=>rnd()>.43?rr(x+6+Math.floor(rnd()*Math.max(1,w-side-21)),y+7+14*j,Math.floor(rnd()*11+5),4,vwin,0,'opacity=".82"'):'');
    }
    x+=w-5;
   }
   return line;
 }
 function hills() {
   return path('M-100 376 Q89 254 241 287 T427 258 T598 290 Q679 222 814 282 T1124 274 Q1376 202 1670 286 V474H-100Z',far)+
    path('M-100 360Q92 271 289 310T528 304 T721 320 Q858 224 1002 311T1346 251T1720 356V474H-100Z',mid);
 }
 function river(y=420,h=90,w=1500){
   let rnd=prng(306);
   return rr(0,y,w,h,pool)+all(96,i=>{let x=Math.round(rnd()*w),dy=Math.floor(rnd()*h);return rr(x,y+dy,Math.ceil(rnd()*82)+5,1+i%3,i%5===0?deep:i%4===0?beam:paper,1,'opacity="'+(i%4===0?.49:.27)+'"')});
 }
 function lamp(x,y,s=1){
  return at(x,y,rr(-4,-199,8,199,ink,4)+rr(-7,-58,14,58,ink,3)+rr(-9,-6,18,7,ink,1)+
   stroke('M0 -165V-192Q1 -210 21 -210H52',ink,6)+rr(34,-214,45,7,ink,3)+rr(37,-207,39,4,bright?lit:paper,2)+
   ((bright||gold)?circ(56,-205,51,useColor('lamp'))+rr(40,-208,29,4,white,2):'')+ln(3,-56,3,-12,mid,1.2),s)
 }
 function cables(x,y=480,w=530,s=.93){
  return at(x,y,rr(-5,-307,11,307,ink,3)+ln(3,-302,3,-3,mid,2)+rr(-31,-294,62,5,ink,2)+rr(-18,-255,39,5,ink)+
   rr(-10,-208,29,43,near,6)+rr(-7,-204,9,34,mid,2)+all(3,i=>rr(-24+i*22,-302,6,9,ink,2))+
   all(4,i=>stroke('M'+(i*13-20)+' '+(-298+i*13)+'q'+w/(2*s)+' '+(66+i*8)+' '+w/s+' 0',ink,i===3?3:1.7)),s)
 }
 function tokyoSpire(){
   return path('M-43 0Q-13 -74 -12 -159L-5 -197H5L14 -159Q16 -66 45 0H25Q0 -37 -23 0Z',near)+
    path('M-7 -193L-4 -246H4L7 -193Z',near)+ln(0,-241,0,-302,near,4)+rr(-17,-241,34,12,near,4)+
    rr(-25,-205,50,12,near,4)+rr(-20,-191,40,8,near,3)+rr(-19,-201,38,3,vwin,2)+circ(0,-302,3,lit)
 }
 function farScene(){
   let regional=A.region==='tokyo'?at(1060,420,tokyoSpire(),.82):'';
   let z=air?'':regional;
   return drift(-63,0,op(.73,hills()+urban(875,-32,28,152,.61,false)))+
    drift(-244,0,op(.79,z+urban(728,-46,29,125,.94)))+rr(0,245,1200,184,useColor('lowfog'));
 }
 function waterFence(x,y,w=1580) {
   return at(x,y,rr(0,0,w,6,ink)+rr(0,0,w,1.8,paper)+rr(0,28,w,2,ink)+rr(0,55,w,4,ink)+all(Math.ceil(w/74),i=>rr(i*74,-3,5,69,ink,1)+all(5,j=>rr(i*74+14+12*j,5,1.6,51,ink))));
 }
  const inBloom=(walk&&['minami-ikebukuro-park'].some(id=>A.id===id||B.id===id)||campus?.from.school==='hanasakigawa')&&!snow;
 if(inBloom){
  const petals=all(5,i=>at(0,0,path('M0 1Q-6-3-2-8L0-6.7L2-8Q6-3 0 1Z',tint('#fff7ed')),1,72*i))+circ(0,0,1.8,tint('#ee879d'));
  adopt('petals',petals);
  const blossom=(n)=>{
    let v=treeStyle(n);
    const colors=[tint('#fff0e9'),tint('#ffcedb'),tint('#e999b4'),tint('#a76486')];
    v=v.replaceAll(leaf1,colors[0]).replaceAll(leaf2,colors[1]).replaceAll(leaf3,colors[2]).replaceAll(leaf4,colors[3]);
    const rnd=prng(n);
    const trunk=path('M-13 2L-8-43L-11-106L-49-158L-75-170L-71-175L-49-170L-54-199L-49-197L-41-168L-9-140L-6-170L-17-198L-14-204L1-182L4-210L10-208L6-145L45-184L49-181L14-133L59-147L80-166L83-161L62-141L20-121L7-105L7-34L14 2Z',tint('#543c53'))+
     path('M4 0L1-77L4-123L24-125L7-105L7-35L13 0Z',tint('#977068'));
    return v+trunk+all(9,i=>at(-84+i*20,-160-(i*53)%55,
      circ(-3,-2,13,i%2?colors[1]:colors[2])+circ(5,-3,10,colors[1])+circ(1,-10,9,colors[1])+use('petals',4,-8,.58)))+
     all(32,i=>use('petals',Math.round(rnd()*158)-79,-135-Math.round(rnd()*132),(.4+rnd()*.54).toFixed(2),i*47));
  };
  adopt('flowering-tree',blossom(19));
 }
 function emmaPark(){
  const pine=tint('#145a51'),dark=tint('#183f43'),plank=tint('#c68458'),grass=tint('#a9ca62');
  const bench=rr(-99,-83,198,14,plank,4)+rr(-99,-65,198,13,plank,4)+rr(-94,-40,188,10,dark,2)+rr(-99,-45,198,10,plank,3)+
   [-78,78].map(x=>rr(x,-88,6,89,dark,2)+rr(x+6,-31,5,32,dark,2)+circ(x+3,-77,1.6,metal)).join('');
  const board=rr(-115,-168,230,157,pine,5)+rr(-115,-167,230,6,tint('#3e8472'),2)+
    rr(-115,-42,230,30,dark)+rr(-118,-18,236,16,metal,2)+
    at(-5,-130,all(5,i=>at(0,0,path('M0 1Q-10-4-4-17L0-14L4-17Q11-4 0 1Z',i===1?'#ffb3c3':paper),1,i*72)))+
    text(0,-85,'南池袋公园',28,'#fffdf0',700,'letter-spacing="3"')+
    text(0,-61,'MINAMI-IKEBUKURO PARK',10,'#ffeed6',600,'letter-spacing="1"')+
    all(6,i=>rr(-94+i*33,-36,23,3,tint('#bbd6b8'),1));
  const garden=(x)=>at(x,0,use('shrub',-55,-6,.93)+
    all(14,i=>at((i*31)%91-50,-13-(i*13)%26,ln(0,0,-1,18,leaf4,1.9)+
      circ(0,-1,4,i%3===0?'#ffe497':i%3===1?'#ff99b6':paper)+circ(0,-2,1.5,'#fff0a1')))+
      rr(-64,-13,124,15,tint('#e2d6be'),2)+rr(-66,-16,128,5,white,2));
  return rr(-365,-65,740,64,grass)+rr(-370,-23,735,22,tint('#73a762'))+rr(-370,-4,735,8,metal)+
    use('tree',-273,1,1.1)+use('elm',252,-23,1.01)+
    use(inBloom?'flowering-tree':'tree',-135,-24,1.38)+use(inBloom?'flowering-tree':'elm',182,-10,1.37)+
    at(162,-8,bench,.94)+at(-63,0,board)+garden(-246)+garden(43)+garden(296);
 }
 function drizzle(){
   let rnd=prng(773);
   if(rain){
    const drops=all(280,i=>{let x=Math.round(rnd()*1530),y=Math.round(rnd()*682);return ln(x,y,x-6,y+18+(i%3)*3,white,i%2?1.4:2.1)});
    if(!defs.includes('id="drops"'))adopt('drops',drops);
    return op(.4,drift(-188,682,use('drops',0,-682)+use('drops'),.93));
   }
   if(snow){
    const flakes=all(212,i=>circ(Math.round(rnd()*1530),Math.round(rnd()*730),.75+(i%4)*.67,'#fff'));
    if(!defs.includes('id="flakes"'))adopt('flakes',flakes);
    return op(.93,drift(-160,730,use('flakes',0,-730)+use('flakes'),6.2))+op(.55,drift(130,730,use('flakes',-140,-730)+use('flakes',-140),9.3));
   }
   let z='';
   if(walk||bike)z=all(inBloom?30:11,i=>{let x=Math.round(rnd()*1400);let delay=Math.floor(rnd()*610);return move(turn(inBloom?path('M0 0Q3-8 10-7L8-4L11-4Q7 3 0 0Z',i%3?'#ffc1d2':'#fff3f4'):path('M0 0Q8 -10 14 -6Q10 2 0 0',gold?'#ffce77':leaf2),[0,300,720,960],4,-3,3.1),[x+480+' '+(-100-delay),x+247+' '+(223-delay*.55),x+143+' '+(373-delay*.2),x-89+' '+(530+delay*.2),x-274+' '+(710+delay)],null,(i%2?6.2:9.3))});
   return z;
 }
// All coordinates are in the traveller's space, with the shoe soles at y=0.
// Gan Zhi Renako. All components are in the native coordinates of the turnaround.
function renakoArt(){
 const ink='#3c281f',line='#432c27',pink='#f897b9',berry='#bf2c58',dark='#6d1135',skin='#f9d8cc',dust='#bcb8d1',shine='#fff3ee';
 const f=(d,c)=>path(d,c),p=(d,c,w=4,k=ink)=>path(d,c,'stroke="'+k+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"');
 const l=(d,w=2.7,c=ink)=>stroke(d,c,w),u=id=>'url(#rn-'+id+')',gl=(id,a,b,c)=>grad('rn-'+id,c?[a,b,c]:[a,b]);
 const rg=(id,c,d)=>'<radialGradient id="rn-'+id+'"><stop stop-color="'+c+'"/><stop offset="1" stop-color="'+d+'"/></radialGradient>';
 const mirror=(x,z)=>g(z,'transform="translate('+x+' 0) scale(-1 1)"');
 const both=(x,z)=>z+mirror(x,z);
 defs+=gl('hair','#fa9bbd','#ffa4c6','#fa90b6')+gl('low','#cf609a','#c95798','#da73aa')+gl('silk','#fcf7f8','#e9e8f1')+
  gl('blouse','#faf7fa','#e7e5f0','#eeedf5')+gl('bar','#666567','#464448')+
  gl('bow','#c83165','#b82451','#c3325e')+gl('toe','#694b42','#855e52')+
  gl('grey','#b2a6a4','#a99b99')+gl('eye','#421443','#972e98','#d26cde')+
  gl('iris','#fff','#fadffc')+gl('white','#9495ab','#fff9fc','#fff')+gl('peach','#db928d','#ee9e97')+
  rg('sk','#fee4d9','#f4cec1')+rg('sock','#5d565e','#4c484d')+
  '<radialGradient id="rn-cheek"><stop stop-color="#fa8d92" stop-opacity=".63"/><stop offset="1" stop-color="#f59593" stop-opacity="0"/></radialGradient>';
 pattern('rn-plaid',95,66,rr(0,0,95,66,'#535657')+rr(1,1,39,65,'#686467')+rr(47,0,32,66,'#474c50')+
   rr(0,5,95,14,'#89817b',0,'opacity=".35"')+rr(0,48,95,8,'#e1d9cc',0,'opacity=".24"')+
   rr(0,24,95,3,'#3a3a3a')+rr(0,27,95,2,'#978358')+rr(14,0,3,66,'#ac9254')+
   rr(44,0,4,66,'#742d43')+rr(83,0,4,66,'#2e3334')+rr(87,0,2,66,'#958664'));
 const blackBar= p('M-44 1Q-44-14-31-15L32-15Q44-15 44 0Q44 14 32 14L-30 14Q-44 14-44 1Z',u('bar'),3)+
   f('M-40-5Q-36-13-30-13L32-13Q39-13 41-5Q16-10-40-5Z','#878689');
 const xPin=p('M-9-12L7-36Q13-47 23-43Q37-37 29-25L18-11L40-7C54-4 49 18 37 18L5 14L-9 37C-19 50-38 41-30 27L-17 10L-37 7C-53 6-50-18-35-18Z',u('bar'),3.1)+
  f('M-44-9Q-42-17-35-16L-9-10L9-36Q14-45 24-39L-3-5Z','#919092');
 const smile=(pose,d,width)=>g(l(d,width,'#59352f'),'id="rn-smile-'+pose+'"');
 const marks=all(5,i=>ln(i*9,0,i*9-4,34,'#ea817c',1.9,'opacity=".52"'));
 const locks=(d)=>p(d,u('hair'),3.4);
 const hairGloss=d=>op(.82,f(d,'#ffece8'));
 const apron=(d)=>p(d,u('grey'),4);
 const sideSkirt='M105 701Q192 695 256 755Q310 801 332 865Q321 874 286 880L282 883L242 889L221 884L206 886L205 890L138 893L134 889L105 891L100 888L72 890Q64 819 105 701Z';
 const sideShirt=p('M158 472Q200 462 235 490Q283 518 260 564L247 593L269 664Q291 688 272 698L217 721L99 696L105 682Q91 672 107 648L112 626L103 574Z',u('blouse'))+
    f('M184 552L198 668Q174 653 127 669Q139 648 185 626L166 618L160 601Z',dust)+
    l('M178 521Q228 484 256 550M105 680Q149 704 215 681')+
    p('M108 576L159 552L177 601Q153 613 112 630L109 610L102 625L79 608L104 557Z',u('bow'),3.2)+
    f('M85 594Q90 585 95 580L110 591L100 612ZM115 590L170 568L173 582L112 610Z',u('silk'))+
    p('M149 493C97 447 105 506 104 524C81 557 80 601 139 559C147 613 187 592 182 550C201 480 168 473 149 493Z',u('bow'),4)+
    f('M136 546Q117 522 112 534Q104 546 136 551Z',dark)+l('M150 493Q133 516 139 560M136 547L123 541M136 551L125 554',3,dark);
 const sideBottom=p(sideSkirt,'#555358',4)+
    clip(f(sideSkirt,'white'),at(186,828,rr(-200,-165,401,308,u('plaid')),1,-3)+
      op(.3,f('M158 720L118 896L144 896L169 744ZM201 757L198 894L212 890ZM232 784L268 890L245 888Z','#261e23'))+
      l('M145 720L118 892M193 773L208 888M241 759L284 881M254 780L303 879',2.7)+
      l('M240 768L264 890M248 770L281 886',3,'#b79562'))+l(sideSkirt,4)+
    apron('M115 683Q152 664 250 655Q315 661 286 702Q309 718 289 739L250 760L107 722Z')+
    apron('M119 681Q78 659 70 708Q67 728 80 737Q36 822 56 841L50 871Q63 883 103 875L108 842Q129 822 125 733Q150 759 190 784L321 844Q340 847 327 811Q346 778 276 723Q197 660 119 681Z')+
    l('M124 733Q107 715 121 690M115 701Q166 722 233 728M91 709Q87 736 63 803Q57 831 67 840L62 873M64 839Q80 843 108 841M75 844L72 871M87 844L84 871M99 844L96 871M280 694L289 701',2.3);
 const sideHand=p('M199 782Q194 799 185 822Q182 835 195 827L196 817Q196 858 208 843L209 830Q210 856 222 850L224 827Q228 862 238 842L238 824Q245 847 252 834L250 785Z',u('sk'),3.9)+
    f('M199 795L249 798L249 806Q221 800 197 805Z','#edb8a8');
 const sideArm=sideHand+
   p('M208 519C179 536 179 590 186 651L171 722Q169 736 187 749L188 789Q226 786 258 793L263 749Q280 739 277 720L256 618C257 591 270 553 248 528Q230 508 208 519Z',u('blouse'),4)+
   f('M179 736Q239 708 263 748Q221 733 187 747Z M187 645Q194 598 218 567Q224 574 214 587Z M256 603L242 565Q256 573 256 603Z',dust)+
   p('M187 749Q223 735 262 748L258 794Q224 787 188 793Z',u('silk'),3.7)+
   f('M189 759Q223 751 259 759L258 775Q226 767 190 774Z',berry)+l('M186 651L199 606M255 615L246 572',2);
 const sideFace=p('M65 238Q60 272 62 315Q63 339 45 338Q26 343 47 398C64 441 69 472 151 458Q300 440 305 342L256 153L95 133Z',u('sk'),4.2)+
    p('M252 349C335 285 365 446 242 423Z',u('sk'),3.8)+f('M265 382Q285 339 308 357L306 380Q287 354 265 382','#ecb6a7')+l('M280 355Q300 336 307 370M269 376Q277 386 269 402',2.8)+
    el(125,388,65,56,u('cheek'))+at(107,361,marks,1.1)+
    f('M94 282Q109 221 176 290L159 314Q143 358 106 356C94 354 90 315 94 282Z',u('white'))+
    f('M94 279Q98 255 110 250L111 236L118 249Q139 248 166 280L181 292L156 322C162 281 107 238 94 279Z','#3d2924')+
    p('M102 351C95 336 94 274 109 273C130 271 126 361 102 351Z',u('eye'),1.7,'#481139')+
    el(111,313,7,20,'#3f123f')+el(108,340,8,12,'#edaff7')+el(110,287,6.7,12,'#fff')+el(102,300,2.4,4,'#fff')+el(121,332,2.5,6,'#f8d1ff')+
    smile('side','M46 394C57 396 68 392 75 384',5.2)+l('M90 276L85 280',2.3);
 const sideHair=p('M69 239L119 92L319 187L277 360Q290 453 268 468L280 515Q237 510 228 436L201 310Q137 245 111 170Z',u('low'),3.3)+
    f('M110 154Q146 265 203 310L219 176Z','#d5578d')+l('M182 214L201 308L190 362',2.7);
 const sideBob=locks('M18 290C-34 238 57 20 159 23C213-28 409 13 463 192Q487 248 480 313C533 374 540 435 487 447Q456 482 444 466Q454 482 476 477Q448 519 393 493Q396 504 409 511Q370 530 345 491Q337 504 357 515Q297 520 285 472Q279 489 283 513Q257 514 235 454L228 476Q237 488 254 481Q216 535 167 480C122 448 151 407 181 376Q164 383 146 374Q211 355 205 210Q180 159 170 155L110 144Q104 262 74 295Q88 265 89 204Q82 272 64 298Q53 306 45 282Q43 294 49 302Q25 295 36 246Q14 270 18 290Z')+
    f('M165 28C216-14 362 14 400 92C342 30 244-5 165 28M412 99Q470 175 476 298Q458 179 412 99M6 260Q-5 139 107 47Q16 127 6 260','#ffe4e2')+
    f('M276 476Q288 462 303 461Q351 456 379 343Q370 430 345 453Q331 469 294 472Q301 503 340 495Q338 512 352 514Q306 517 286 474L280 507Z M396 487Q440 476 449 407Q463 455 444 469Q439 476 471 480Q447 510 396 490M355 478Q366 507 401 511Q368 519 355 492Z',u('low'))+
    f('M483 445Q508 407 494 363Q529 414 483 445Z','#b54b83')+
    l('M159 24Q209 4 264 19M144 49Q184 36 205 125M250 49Q344 130 293 333Q273 395 236 452M293 333Q299 279 321 189M246 303Q222 367 181 377M217 354Q155 445 187 494M215 450Q216 487 242 484M292 468Q343 481 377 362M315 377Q363 401 329 462M346 493Q393 476 407 340M393 491Q417 472 427 407M444 470Q476 454 445 335M479 314Q438 257 424 212M487 447Q508 414 498 360Q526 414 486 434M148 100Q178 158 206 209M113 108Q105 149 112 201M93 203L91 255M84 191Q80 249 47 276M36 245Q43 163 77 101M22 189Q-5 274 19 294',2.6)+
    hairGloss('M64 152Q52 146 67 119Q77 104 78 128Q94 118 91 136Q80 157 76 142Q66 160 64 152M234 137C222 79 249 87 258 114Q280 111 274 132Q260 152 250 128Q240 150 234 137M363 112Q345 62 391 90Q400 71 424 121Q432 151 395 123Q369 128 363 112M415 382Q406 359 427 336Q429 316 442 314C458 328 443 379 421 364Q427 381 415 382M219 399C205 374 227 359 228 378Q248 346 249 371Q225 418 219 399')+
    f('M98 86Q107 47 128 50Q133 58 98 86M139 52Q154 38 171 54L146 50Z','#d4538b')+el(131,129,4.5,10,shine)+el(357,137,7,11,shine)+l('M18 290C-34 238 57 20 159 23C213-28 409 13 463 192Q487 248 480 313',3.6);
 const clipsX=at(173,155,xPin,.99,5)+at(190,227,xPin,.98,9);
 const clipsBar=at(172,155,blackBar,.99,-32)+at(189,207,blackBar,.97,-32);
 const sideEar=p('M292 331C343 325 341 442 248 423Q265 399 274 379Q288 350 292 331Z',u('sk'),3.8)+
    f('M278 369Q288 340 303 353L307 375Q300 359 278 369Z','#ecb6a7')+l('M284 353Q303 342 307 370M275 376Q288 382 273 399',2.8);
 const sideShade=p('M111 144L165 151L205 210Q210 271 201 310Q130 253 111 163Z','#c1427a',2.6);
 const leg0=p('M134 872Q156 949 162 984L202 1008L218 900Z','#f2b3a4',4)+
   p('M158 960Q185 968 220 958L228 1099L170 1091Z','#443c41')+
   p('M173 1064Q151 1089 129 1098Q119 1106 124 1127Q150 1135 204 1128L213 1132L246 1126L235 1080Z','#704c41')+
   p('M150 892Q175 965 177 994L183 1068L232 1088L246 1053L251 959Q240 910 250 874Z',u('sk'))+
   f('M155 892L160 907L242 888L246 878Z','#ecb6a7')+
   p('M173 964Q208 976 251 958Q264 968 244 1064L246 1083L196 1099L183 1069Q183 1022 173 964Z',u('sock'))+
   p('M183 1070Q200 1060 199 1089L246 1078Q255 1087 251 1126L214 1132L209 1128Q155 1139 124 1127Q118 1104 135 1094Q168 1088 183 1070Z',u('toe'))+
   f('M125 1120Q168 1128 250 1115L249 1125L215 1129L210 1126Q145 1137 125 1126Z','#443439')+
   l('M125 1119Q153 1130 252 1115M134 1096Q150 1106 201 1089M155 1087Q168 1079 182 1097M164 1081Q178 1075 190 1092',2.6)+
   el(139,1106,3.4,2.7,'#ac8274')+el(186,1076,3,3.3,'#ac8274');
 adopt('rn-side-legs',leg0);
 adopt('rn-side-base',sideHair+sideFace+sideShade+sideBob+sideEar);
 adopt('rn-side-head',use('rn-side-base')+g(clipsX,'data-clips="double-x"'));
 adopt('rn-right-head',use('rn-side-base')+g(clipsBar,'data-clips="double-bar"'));
 adopt('rn-side-outfit',sideShirt+sideBottom);
 adopt('rn-side-arm',sideArm);
 const legOne=p('M207 867Q224 913 216 958L230 989L282 993Q296 954 298 873Z',u('sk'))+
  f('M213 887L216 899L295 906L297 879Z','#eab8a9')+
  p('M216 953Q254 976 294 953Q293 1003 281 1069L263 1094L230 1079Q207 979 216 953Z',u('sock'),4.6)+
  p('M219 1123Q217 1102 222 1088Q231 1058 257 1061Q282 1062 290 1088Q299 1103 294 1123Q274 1133 219 1123Z',u('toe'),4.5)+
  p('M219 1114Q257 1120 296 1114L294 1125Q246 1131 219 1124Z','#4d3b38',3)+
  p('M229 1092Q229 1076 257 1076Q285 1076 286 1092Q277 1100 229 1092Z','#81584b',3)+
  f('M238 1089Q240 1080 250 1082L247 1090ZM263 1069Q264 1062 272 1067Q279 1075 270 1075Z','#b98f7e')+el(234,1100,4,3.4,'#b98f7e');
 const hand0=p('M118 745L106 773Q74 810 92 809Q86 826 118 805Q118 830 129 822Q146 798 153 763Z',u('sk'),4.1)+
   l('M92 809L104 797M121 807L119 813',2.6)+f('M111 775L143 793L149 783L114 764Z','#f0baab');
 const frontSleeve=p('M239 496Q208 510 159 625C137 669 95 694 116 724L101 766Q129 785 163 788L177 760Q252 717 268 557Z',u('blouse'),4.1)+
    f('M182 629C165 645 191 717 196 701Q187 665 190 638Q188 616 182 629Z',dust)+
    p('M116 725Q135 736 177 746L162 789Q119 779 102 765Z',u('silk'),3.7)+
    f('M113 736Q140 749 170 757L165 770Q120 756 108 748Z',berry);
 const blouse=p('M228 541Q208 575 220 611L220 628Q194 665 221 681L247 720L393 708L409 678Q428 657 404 630L404 611Q413 568 396 529L344 449L273 450Z',u('blouse'),4.4)+
   f('M222 602Q236 592 256 621Q289 605 344 597L413 588L403 616Q386 676 307 656Q224 683 241 627Z',dust)+
   f('M308 692Q343 622 383 639Q390 650 344 682L332 696Z',dust)+
   p('M273 440L277 468L313 496L355 469L355 448Z',u('sk'),3.2)+
   p('M268 454L308 493L317 491L351 454L370 492L345 533L286 533L251 481Z',u('silk'),3.5)+
   l('M272 460L309 488L306 475L320 475L326 489L354 459',3.7);
 const tieHalf=p('M303 523Q253 529 219 573Q211 581 269 616Q315 568 303 523Z',u('bow'),3.7)+
    f('M238 555L249 543L292 574L281 600L225 563Z',u('silk'))+
    p('M312 502C279 474 213 447 226 509C241 546 211 592 263 570Q286 559 309 531Z',u('bow'),4.2)+
    f('M303 517Q268 503 268 518Q268 531 303 517Z','#91113e')+l('M303 517L286 516',2.8,dark);
 const ribbon=both(630,tieHalf)+p('M306 499Q314 494 325 499Q331 506 324 533Q316 537 307 533Q300 512 306 499Z',u('bow'),4.3);
 const skirtD='M142 858Q191 737 228 711L390 704Q440 763 466 863Q445 876 409 879L399 885L393 881L358 886L357 889L300 889L296 885L276 884L273 888L233 885L226 881L215 885L164 872L165 867Q145 864 142 858Z';
 const skirt=p(skirtD,'#505156')+clip(f(skirtD,'white'),at(307,703,rr(-67,-35,139,237,u('plaid')))+
   at(248,731,rr(-82,-42,99,234,u('plaid')),1,11)+at(365,733,rr(-14,-50,86,230,u('plaid')),1,-15)+
   op(.38,f('M246 708L149 875L210 888ZM278 720L251 892L276 891ZM323 698L344 896L320 894ZM386 733L425 896L446 890Z','#231d28'))+
   l('M228 731L163 873M291 714L274 891M314 697L319 897M369 727L405 885M404 737L456 875',3.1))+
   l(skirtD,4.3);
 const cuff=p('M210 799L269 813L256 861Q248 868 201 850Z',u('grey'),4)+l('M218 814L210 851M231 818L222 855M247 821L240 858',2.6);
 const knot=apron('M158 810Q151 762 197 709Q189 657 253 675L296 684L353 670Q433 656 421 709Q466 748 453 816Q381 710 342 711L265 729Q230 732 158 810Z')+
    l('M197 731L245 706M271 683L220 672M350 674L420 707M362 712L441 774',3.2)+
    both(626,cuff)+
    apron('M199 814Q193 795 249 709L290 699C278 729 282 796 261 832Q254 821 199 814Z')+
    f('M278 716Q239 778 257 783Q268 783 284 719Z','#8b8185')+
    apron('M245 701C246 674 273 674 278 674Q291 648 313 662Q354 646 392 812L387 819Q351 820 327 834Q310 830 314 785L318 734L305 723Q252 738 245 701Z')+
    l('M271 699Q284 710 304 711M274 675Q288 679 304 713L313 731Q323 745 320 698M304 710L310 726',3.4);
 adopt('rn-front-uniform',both(615,legOne)+both(614,hand0+frontSleeve)+blouse+skirt+knot);
 const rear=p('M49 297Q63 222 120 169L510 198Q530 213 581 329C686 504 506 491 501 435L493 488Q427 539 345 466L243 466Q155 547 127 454C60 524-14 433 49 297Z',u('low'),4)+
   l('M130 448Q106 401 107 359M489 456Q514 408 508 374M154 467Q168 495 185 498M439 443Q421 496 392 497',3.2);
 const face=p('M142 224C139 352 149 446 308 462C443 460 500 389 475 214L387 95L226 93Z',u('sk'),4.2)+
   both(620,el(205,380,85,65,u('cheek'))+at(178,360,marks,1.3))+
   el(316,326,11,12,'#fff5eb')+
   smile('front','M282 384C295 398 331 399 348 383',5.4);
 const eyeWhite=f('M168 311C187 247 259 241 277 302C298 342 214 398 168 311Z',u('white'))+
   f('M170 323L147 281Q170 259 198 249L183 264Q155 292 170 323Z','#652a27')+
   f('M171 323L145 279L151 289Q172 254 204 244L207 232L215 245Q254 244 277 284C232 228 165 282 171 323Z','#392820');
 const iris=el(235,309,34,39,u('eye'),'stroke="#4a163a" stroke-width="2.3"')+
   f('M203 315L213 312L219 324L223 316L237 322L248 314L264 309L267 320Q255 352 221 341Z','#b151d0')+
   el(234,310,16.5,18.6,'#4d174e')+l('M214 316L211 322M253 314L258 321M225 324L224 330M246 322L249 328',2.3,'#701870')+
   p('M213 337Q213 327 226 328Q238 316 247 328Q260 322 259 336Q238 357 213 337Z','#f4a3ff',1.8,'#722770')+
   f('M209 278L222 288L216 297L204 287Z','#8effda')+
   f('M232 277C242 260 266 277 259 288Q272 301 255 298Q253 288 248 295Q233 296 240 288Q226 286 232 277Z','#fff')+
   circ(211,295,6.5,'#fff')+circ(221,292,4.7,'#fff')+el(204,308,3.3,7,'#ffdaff')+circ(245,295,3,'#fff');
 const eyes=both(630,eyeWhite)+iris+at(159,-1,iris)+
    f('M141 289Q181 239 195 189L112 227Z M423 169Q448 230 486 261L510 259L494 186Z','#b93470');
 const bobBack=locks('M30 433C-42 386 40 331 56 257Q94-29 324 6Q537-30 564 265C576 310 680 435 545 446Q581 473 620 435Q590 496 548 476Q529 506 466 478Q512 539 443 498Q396 464 454 385L472 343Q463 370 425 381Q461 358 483 269Q456 247 443 204L418 149L381 151Q400 220 383 262L365 278L345 277Q334 266 330 249L320 277L303 233L289 262Q287 269 315 277Q276 285 224 181Q215 241 183 258Q202 232 197 190Q176 264 145 284C147 315 156 341 196 376Q172 380 150 363Q191 402 167 465Q152 500 109 510Q132 494 132 466Q103 523 31 479Q75 494 86 457Q36 477 22 400Q26 426 46 434L30 433Z');
 const faceBangs=locks('M152 83Q244-15 325 12Q406-7 467 68L462 163L436 176Q454 229 451 249Q430 227 395 192Q398 234 366 278Q348 274 330 242Q330 263 320 277L301 242L290 258Q293 271 314 279Q245 272 224 187Q215 237 184 258Q203 230 197 191Q180 245 146 269Q129 181 152 83Z');
 const strands=l('M131 384Q113 318 124 257M87 438Q58 416 69 351M151 365Q122 321 143 240M60 264C35 320-10 366 28 417M159 138Q119 157 92 266M122 316L129 218M240 36Q210 36 170 139M251 39C242 54 220 78 218 105M284 67Q267 96 263 159M276 149Q261 218 289 259M309 81Q332 133 323 190T320 277M326 138Q308 182 326 224M358 112Q378 170 366 248L355 272M376 81Q400 107 406 141M441 141Q475 196 474 266M471 302Q488 212 480 188M468 365Q516 337 495 196M537 293Q555 354 520 407M558 334Q611 422 547 445M489 388Q461 448 513 475M434 486Q419 471 424 441',2.8);
 const scalp=f('M148 84Q262-14 324 10Q409-17 472 79L447 145L461 183L401 158L193 164L141 169Z','#fb9fc0');
 const rim=f('M55 283Q106-26 324 9Q535-28 564 267C508-9 369 13 324 26Q113-4 55 283M19 400Q-3 375 46 304Q8 368 19 400M565 288Q641 404 581 425Q627 397 565 288','#ffe5e0');
 const gloss=hairGloss('M104 132Q131 69 145 84Q148 56 174 74Q183 98 144 127Q138 132 139 113Q110 150 104 132M220 147Q221 125 235 132Q247 106 260 128Q270 155 250 151Q240 170 233 148Q218 153 220 147M345 141Q338 107 352 112Q357 117 364 101Q381 86 385 125Q385 146 367 133Q359 151 345 141M439 74Q458 56 471 84Q489 69 507 129Q521 159 485 136Q466 139 439 74M50 403Q43 380 58 377Q63 356 81 359Q95 378 73 395Q54 419 50 403M514 385Q514 361 532 373Q550 362 547 396Q540 422 514 385')+
   el(192,119,6,12,'#ffdfdf')+el(293,136,6,12,'#ffe5e1')+el(411,109,5,10,'#ffe8e1')+
   f('M224 66Q230 28 255 35L251 41Q246 39 224 66M304 78Q290 30 320 45L312 67L308 77M320 46Q329 36 344 52Z','#d94e87');
 const pins=at(205,154,blackBar,1.05,36)+at(178,198,blackBar,1.04,36)+at(433,154,xPin,.99,2)+at(455,203,xPin,.96,-2);
 adopt('rn-front-head',rear+face+eyes+bobBack+faceBangs+scalp+rim+strands+gloss+f('M149 277Q182 242 193 195L175 203Q165 244 149 277ZM427 167Q455 202 482 255Q457 238 427 167Z','#c43e7a')+g(pins,'id="rn-front-clips"'));
 adopt('rn-front',use('rn-front-uniform')+use('rn-front-head')+g(ribbon,'id="rn-front-bow"'));
 adopt('rn-right',use('rn-side-legs')+use('rn-side-outfit')+use('rn-side-arm')+use('rn-right-head'));
 adopt('rn-side',use('rn-side-legs')+use('rn-side-outfit')+use('rn-side-arm')+use('rn-side-head'));
}
// The selected original transparent PNG is referenced once. All joint windows
// below are in its unscaled 1254 × 1254 coordinate system.
function emmaArt(){
 const part=(name,d,inner=use('em-sheet'))=>{
   const id='em-clip-'+name;
   defs+='<clipPath id="'+id+'"><path d="'+d+'"/></clipPath>';
   adopt('em-'+name,g(inner,'clip-path="url(#'+id+')"'));
 };
 defs+='<image id="em-sheet" width="1254" height="1254" xlink:href="'+skin.sheet+'"/>';
 part('front','M0 0H669V1254H0Z');
 part('profile','M670 0H1254V1254H670Z');
 if(!walk)return;
 const hem='M670 0H1254V1022H990L983 1003L966 1001Q941 1003 903 1001L902 1003Q877 1006 842 1001L839 1000H670Z';
 const sleeve='M885 718 C885 673 899 631 939 647 Q958 657 971 697 L980 750 C995 783 1005 805 976 842 L973 866 Q973 875 963 874 L962 893 Q960 912 947 913 Q938 919 933 918 Q917 924 909 917 L903 906 Q888 901 893 875 Q884 874 884 862 L885 841 Q858 816 884 748 Z';
 const shoe='M889 1083 Q886 1085 884 1092Q884 1099 889 1104 C878 1114 886 1125 898 1126 L899 1144 Q899 1149 895 1151 Q889 1150 886 1159 L882 1169 C876 1177 874 1179 866 1182 Q842 1192 844 1213 Q844 1226 848 1230 L860 1248 H997 V1077 H968 L960 1082 Q935 1093 892 1085Z';
 part('side-arm',sleeve);
 part('step',shoe);
 const shade='M889 1083Q885 1087 884 1092Q884 1099 889 1104 C878 1114 887 1125 898 1126L899 1144Q899 1149 895 1152 Q889 1150 886 1159 L882 1169 C876 1177 874 1179 866 1182 Q841 1192 845 1213Q844 1228 850 1229C894 1241 911 1229 931 1223Q931 1237 973 1229Q978 1201 978 1191Q979 1167 967 1153L966 1126Q988 1115 973 1100Q978 1084 964 1079Q924 1096 889 1083Z';
 adopt('em-step-shadow',path(shade,'#4d3241','opacity=".21"'));
 // Continue only the hidden fabric underneath the original moving sleeve.
 defs+=grad('em-knit',['#f8c3ce','#f7c5cf','#e8abbc'])+
   grad('em-wool',['#564951','#534850','#52464c'],'x1="0%" x2="100%" y1="0%" y2="0%"')+
   grad('em-skin',['#d1a69b','#fde7df','#ffede9']);
 const backfill=path('M879 830L979 819L978 856L965 922H890L878 862Z','url(#em-wool)')+
   stroke('M889 842L895 924M945 833L966 922','#372c2f',3.3)+
   path('M887 685Q892 644 923 639Q954 637 972 687 L981 748 C998 788 1008 808 978 834 Q926 849 878 848 C861 809 872 777 882 748Z','url(#em-knit)')+
   stroke('M873 811Q934 813 990 791 M865 848 Q930 850 988 831','#b98090',3)+
   stroke('M876 848 Q930 850 988 831','#3a2426',4.6)+
   all(6,i=>stroke('M'+(879+17*i)+' '+(811-.4*i*i)+'l3 34','#d69ca8',2));
 part('torso',hem,use('em-sheet')+backfill);
}
function emmaWalk(h){
 const scale=h/1172, cycle=gait/22, count=48;
 const stridePx=(1610+70)/(44*(walkEnd-walkBegin)*scale);
 const frames=Array.from({length:count+1},(_,i)=>i/count);
 const round=x=>Math.round(x*100)/100,rad=a=>a*Math.PI/180;
 const bob=t=>11.2*Math.cos(4*Math.PI*t);
 const limb=farLeg=>{
  const steps=frames.map(t=>{
    const phase=(t+(farLeg?.5:0))%1;
    const stance=phase<.5, u=phase*2%1;
    const lift=stance?0:Math.sin(Math.PI*u)**2;
    const pos=stance?.5-u:-.5-u+6*u*u-4*u*u*u;
    const x=farLeg?900:919,hip=[x,833+bob(t)];
    const ankle=[x+4-stridePx*pos,1142-48*lift];
    const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],L=Math.hypot(dx,dy);
    const bend=Math.sqrt(Math.max(0,163.5**2-.25*L*L));
    const knee=[hip[0]+dx*.5-dy*bend/L,hip[1]+dy*.5+dx*bend/L];
    const angle=stance?0:-19*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u)-6*lift;
    const pivot=(u,v)=>[ankle[0]+u*Math.cos(rad(angle))-v*Math.sin(rad(angle)),ankle[1]+u*Math.sin(rad(angle))+v*Math.cos(rad(angle))];
    const coord=([x,y])=>round(x)+' '+round(y);
    const across=(pt,v)=>coord([pt[0]+v*dy/L,pt[1]-v*dx/L]);
    const left=pivot(-40,-55),right=pivot(30,-59);
    const avg=(a,b,v)=>([a[0]*(1-v)+b[0]*v,a[1]*(1-v)+b[1]*v]);
    const mid=avg(knee,pivot(-5,-57),.62);
    const d='M'+across(hip,-51)+' Q'+across(knee,-50)+' '+across(mid,-39)+' L'+coord(left)+' Q'+coord(pivot(-6,-45))+' '+coord(right)+' Q'+across(mid,39)+' '+across(knee,45)+' L'+across(hip,48)+'Z';
    return{d,a:round(angle),t:coord(ankle)};
  });
  const leg='<path d="'+steps[0].d+'" fill="'+(farLeg?'#e3bbaf':'url(#em-skin)')+'" stroke="#3d2828" stroke-linejoin="round" stroke-width="5">'+animate('d',steps.map(s=>s.d),null,cycle)+'</path>';
  const foot=turn(at(-932,-1142,use('em-step')+(farLeg?use('em-step-shadow'):'')),steps.map(s=>s.a),0,0,cycle);
  return g(leg+move(foot,steps.map(s=>s.t),null,cycle),'data-part="'+(farLeg?'far-leg':'near-leg')+'"');
 };
 const half=frames.slice(0,25);
 const arm=turn(use('em-side-arm'),frames.map(t=>round(-13.7*Math.cos(2*Math.PI*(t-.034))+1.75)),928,671,cycle);
 const body=turn(use('em-torso')+arm,half.map(t=>round(.62*Math.cos(4*Math.PI*(t+.1)))),910,855,cycle/2);
 return g(flip(at(0,-h,at(-920,-62,limb(true)+limb(false)+move(body,half.map(t=>'0 '+round(bob(t))),null,cycle/2)),scale)),'data-rig="emma-walk"');
}
function vectorWalk(h){
 const period=stride, phases=Array.from({length:33},(_,i)=>i/32);
 // At normal speed the pavement moves 1610 units over the moving shot.
 // During stance the shoe travels back at that speed; the other foot lifts.
 const reach=1610/(walkEnd-walkBegin)/20/4, round=v=>Math.round(v*100)/100;
 function step(far){
   const frames=phases.map(p=>{
     const t=(p+(far?.5:0))%1, air=t<.5?0:Math.sin(2*Math.PI*t)**2;
     const x=t<.5?reach*(1-4*t):-reach*Math.cos(2*Math.PI*(t-.5));
     const hip=-64+1.6*Math.cos(4*Math.PI*t), ankle=-10-air*14;
     const y=ankle-hip, distance=Math.hypot(x,y);
     const bend=Math.sqrt(Math.max(0,31**2-distance**2/4))/distance;
     const kneeX=x/2+y*bend, kneeY=(ankle+hip)/2-x*bend;
     const point=(a,b)=>round(a)+' '+round(b);
     return { leg:'M0 '+round(hip)+'L'+point(kneeX,kneeY)+'L'+point(x,ankle),
       shin:'M'+point(kneeX,kneeY)+'L'+point(x,ankle), shoe:point(x,ankle), tilt:round(22*air) };
   });
   const bone=(part,paint,width)=>'<path '+
     'd="'+frames[0][part]+'" fill="none" stroke="'+paint+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round">'+animate('d',frames.map(f=>f[part]),null,period)+'</path>';
   const boot=turn(at(0,10,vector.shoe),frames.map(f=>f.tilt),0,0,period);
   return bone('leg','#352d40',15)+bone('leg',far?'#dba995':'#ffe7d6',11)+
     bone('shin',vector.socks,12)+move(boot,frames.map(f=>f.shoe),null,period);
 }
 const arms=(part,s)=>at(0,-113,turn(part,[24*s,0,-24*s,0,24*s],0,0,period));
 const body=arms(vector.farSleeve,-1)+vector.coat+arms(vector.sleeve,1)+
   turn(use('profile-head'),[-1.3,1.4,-1.3],0,-133,period/2);
 return g(at(0,0,step(true)+step(false)+move(body,['0 1.6','0 -1.6','0 1.6'],null,period/2),h/242),
   'data-rig="'+skin.rig.slice(0,-2)+'-walk"');
}
function prepareTraveler(){
 if(vector){
   adopt('traveler-front',vector.front);
   adopt('traveler-side',vector.side);
   adopt('profile-head',vector.profileHead);
   return;
 }
 if(skin?.rig==='emma02'){
   emmaArt();
   adopt('traveler-front',at(0,-242,use('em-front',-347,-63),242/1171));
   adopt('traveler-side',flip(at(0,-242,use('em-profile',-920,-62),242/1172)));
   return;
 }
 if(skin?.rig==='renako01'){
  renakoArt();
  adopt('traveler-front',at(0,-242,use('rn-front',-309,0),242/1130));
  adopt('traveler-side',flip(at(0,-242,use('rn-right',-262.5,0),242/1135)));
  return;
 }
 for(const kind of ['front','side']){
   const src=skin[kind],w=242*src.w/src.h;
     const sakiko=skin.rig==='sakiko01';
     // Clear residual halftone gaps between the strands on the original cutouts.
       const holes=sakiko?(kind==='front'?
        'M218 163Q217 174 227 192L224 173Z M215 212Q228 234 226 243Q231 231 215 212Z M50 230Q45 241 48 251Z M68 269L75 280L76 277Z M204 256L205 264L202 263Z':
        'M102 235L117 251L113 243Z M134 276L138 270L138 275Z'):
        kind==='front'?'M19 139Q24 147 22 164L10 194L7 171Z M21 220Q25 237 44 244L37 245Q22 240 21 220Z M208 129Q203 164 217 190Q229 166 208 129Z M175 211Q176 222 170 234L173 241Q183 231 175 211Z M197 198L204 207L197 213Z':'M188 146Q182 175 192 190Q203 171 188 146Z';
       const id='strand-gap-'+kind;
       defs+='<clipPath id="'+id+'"><path clip-rule="evenodd" d="M0 0H'+src.w+'V'+src.h+'H0Z '+holes+'"/></clipPath>';
       const img=g('<image width="'+src.w+'" height="'+src.h+'" xlink:href="'+src.data+'"/>','clip-path="url(#'+id+')"');
       let graphic;
     if(kind==='side'){const id=sakiko?'sakiko-body':'soyo-body';adopt(id,img);graphic=at(-w/2,-242,use(id),242/src.h)}
       else graphic=at(-w/2,-242,img,242/src.h);
     if(kind==='side')graphic=flip(graphic);
   adopt('traveler-'+kind,graphic);
 }
}
function atRest(h){
  const figure=getSprite('front',0,0,h);
  return g(figure,'data-pose="front"');
}
function expressArrival(){
 const blip=(x,y,s)=>at(x,y,path('M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13',creamLit,'stroke="#9e6941" stroke-width="1"'),s);
 const creamLit='#fff6b6';
 const spark=blip(-95,-164,1.04)+blip(-110,-140,.56)+blip(82,-202,.78);
 return fade(move(spark,['0 5','0 5','0 -11','0 -19','0 -19'],[0,.88,.91,.96,1]),
   [0,0,1,.92,0,0],[0,.88,.898,.924,.962,1]);
}
// The uploaded sheet has a level skirt hem, with the far leg hidden by the near leg.
// Draw two articulated lower limbs under that hem. Coordinates are relative to the ground.
function soyoWalk(h) {
 const cycle=32,scale=h/395;
 const rounded=x=>Math.round(x*100)/100;
 const motionPath=(draw,fill,edge='',width=1.4)=>{
  const values=Array.from({length:cycle+1},(_,i)=>draw((i%cycle)/cycle));
  return '<path d="'+values[0]+'" fill="'+fill+'" '+(edge?'stroke="'+edge+'" stroke-width="'+width+'" stroke-linejoin="round"':'')+'>'+animate('d',values,null,stride)+'</path>';
 };
 const hipY=t=>-56+3*Math.cos(4*Math.PI*t);
 function leg(far){
  const outline='#383036',x0=far?8:4;
  const joints=t=>{
   const v=(t+(far?.5:0))%1,u=v<.5?v*2:(v-.5)*2;
   const hip=[x0,hipY(t)], lift=v<.5?0:Math.sin(Math.PI*u)**2;
   const ankle=[x0-3+(v<.5?1-2*u:-Math.cos(u*Math.PI))*26.25,-6-11*lift];
   const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],d=Math.hypot(dx,dy);
   const bend=Math.sqrt(Math.max(0,26.2**2-d**2/4));
   const knee=[hip[0]+dx*.5+dy/d*bend,hip[1]+dy*.5-dx/d*bend];
   const upper=unit(hip,knee),lower=unit(knee,ankle),middle=unit(hip,ankle);
   const pt=(q,uv,n,a=0)=>[q[0]+uv[1]*n+uv[0]*a,q[1]-uv[0]*n+uv[1]*a].map(rounded).join(' ');
   const P=(n,a)=>pt(hip,upper,n,a),K=(n,a)=>pt(knee,middle,n,a),A=(n,a)=>pt(ankle,lower,n,a);
   const shoe=(x,y)=>{const angle=.35*lift*(.5-u)*3.2;
    return [ankle[0]+x*Math.cos(angle)-y*Math.sin(angle),ankle[1]+x*Math.sin(angle)+y*Math.cos(angle)].map(rounded).join(' ')};
   return [
    'M'+P(-11,-3)+' L'+P(11,-3)+' Q'+P(12,14)+' '+K(11)+' Q'+K(11,6)+' '+A(8,2)+' L'+A(-8,2)+' Q'+K(-10,7)+' '+K(-10)+' Z',
    'M'+K(-10,-1)+' Q'+K(0,-2)+' '+K(11,-1)+' Q'+K(11,7)+' '+A(8,3)+' L'+A(-8,3)+' Q'+K(-10,7)+' '+K(-10,-1)+'Z',
    'M'+shoe(-8,-2)+' Q'+shoe(-3,0)+' '+shoe(7,-2)+' Q'+shoe(15,0)+' '+shoe(14,4)+' Q'+shoe(12,6)+' '+shoe(-8,5)+'Z',
    'M'+shoe(-7,3.5)+' Q'+shoe(6,4.8)+' '+shoe(13,3.6)
   ];
  };
  function unit(a,b){const x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y);return [x/d,y/d]}
  return motionPath(t=>joints(t)[0],far?'#d6ac9b':'#fff2eb',outline)+
    motionPath(t=>joints(t)[1],far?'#292931':'#383b40',outline,1.2)+
    motionPath(t=>joints(t)[2],far?'#594244':'#8a695c',outline,1.6)+motionPath(t=>joints(t)[3],'none','#402f35',1.2);
 }
 const upper=clip(path('M0 0H202V305H140 Q98 319 55 317H0Z',white),use('soyo-body'));
 const torso=g(upper,'transform="translate('+(101*scale)+' '+(-h)+') scale('+(-scale)+' '+scale+')"');
 return g(leg(true)+leg(false)+move(torso,Array.from({length:17},(_,i)=>'0 '+rounded(hipY(i/32)+56)),null,stride/2),'data-rig="soyo-walk"');
}
// Sakiko's side drawing is 218 × 389. The long skirt hides hips and upper legs.
// Keep the original silhouette down to the hem. Both shoes run in street coordinates.
function sakikoWalk(h){
 const scale=h/389, cycle=gait/25, steps=48, distance=(1610+70)/(2*25*(walkEnd-walkBegin));
 const round=v=>Math.round(v*100)/100;
 const bob=t=>2.7*Math.cos(4*Math.PI*t);
 const frames=Array.from({length:steps+1},(_,i)=>i/steps);
 const layer=(paths,fill,ink='#3c3031',line=1.38)=>
   '<path d="'+paths[0]+'" fill="'+fill+'" stroke="'+ink+'" stroke-linecap="round" stroke-width="'+line+'" stroke-linejoin="round">'+animate('d',paths,null,cycle)+'</path>';
 const axis=([a,b],[x,y])=>{let d=Math.hypot(x-a,y-b);return [(x-a)/d,(y-b)/d]};
 const coord=([x,y],[dx,dy])=>(u,v=0)=>round(x+u*dy+v*dx)+' '+round(y-u*dx+v*dy);
 function limb(isFar){
  const paths=frames.map(t=>{
   const phase=(t+(isFar?.5:0))%1, stance=phase<.5;
   const u=(phase*2)%1, lift=stance?0:Math.sin(Math.PI*u)**2;
   // Continue the planted foot velocity briefly into toe-off and heel-strike.
   const progress=stance?.5-u:-.5-u+6*u*u-4*u*u*u;
   const x=isFar?12:9;
   const hip=[x,-47.6+bob(t)],foot=[x-1+distance*progress,-4.7-8.5*lift];
   const dx=foot[0]-hip[0],dy=foot[1]-hip[1],d=Math.hypot(dx,dy);
   const bend=Math.sqrt(Math.max(0,22.95**2-.25*d*d));
   const knee=[hip[0]+dx*.5+dy*bend/d,hip[1]+dy*.5-dx*bend/d];
   const H=coord(hip,axis(hip,knee)),K=coord(knee,axis(hip,foot)),A=coord(foot,axis(knee,foot));
   const angle=stance?0:.33*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u);
   const F=coord(foot,[-Math.sin(angle),Math.cos(angle)]);
   const leg='M'+H(-10,-4)+'L'+H(10,-4)+' Q'+H(10.1,14)+' '+K(10.2)+' Q'+K(10.4,8)+' '+A(7.8,1)+'L'+A(-7.9,1)+' Q'+K(-9,5)+' '+K(-9.7)+'Z';
   const sock='M'+A(-9.4,-12.7)+'Q'+A(0,-11.9)+' '+A(9.5,-12.7)+' Q'+A(9.6,-6)+' '+A(7.75,1.5)+'L'+A(-7.7,1.5)+'Q'+A(-9.2,-6)+' '+A(-9.4,-12.7)+'Z';
   const lace='M'+A(-9.2,-10.2)+' Q'+A(-6.7,-7.4)+' '+A(-4.7,-10)+' Q'+A(-2.4,-7.3)+' '+A(0,-9.8)+' Q'+A(2.3,-7.3)+' '+A(4.6,-10)+' Q'+A(6.8,-7.5)+' '+A(9.2,-10.2);
   const shoe='M'+F(-8.2,-1)+' Q'+F(-4,1)+' '+F(1,-1.1)+' Q'+F(5,-3.9)+' '+F(12,.2)+' Q'+F(15,2)+' '+F(12.5,3.9)+' Q'+F(7.4,5.1)+' '+F(-8,4)+'Z';
   const sole='M'+F(-8,2.7)+'Q'+F(5,3.9)+' '+F(13,2.6);
   return [leg,sock,lace,shoe,sole];
  });
  const values=i=>paths.map(frame=>frame[i]);
  return layer(values(0),isFar?'#dab29c':'#fff1ea')+
    layer(values(1),isFar?'#dcd3cc':'#fffefd','#403439',1.15)+
    layer(values(2),'none',isFar?'#a3938e':'#a49994',.91)+
    layer(values(3),isFar?'#483838':'#66504d','#35292b',1.32)+layer(values(4),'none','#35292b',1.12);
 }
 const outline='M0 0H218V325H126Q120 324 112 330Q92 336 71 330L63 335L52 340H0Z';
 const cropped=clip(path(outline,white),use('sakiko-body'));
 const body=g(cropped,'transform="translate('+(109*scale)+' '+(-h)+') scale('+(-scale)+' '+scale+')"');
 return g(limb(true)+limb(false)+move(body,frames.slice(0,25).map(t=>'0 '+round(bob(t))),null,cycle/2),'data-rig="sakiko-walk"');
}
// Same contact speed as the street at every playback rate. A full cycle has two steps.
function renakoWalk(h,leftward=reverse){
 const scale=h/1135, cycle=gait/20, steps=48, distance=(1610+70)/(2*20*(walkEnd-walkBegin));
 const round=v=>Math.round(v*100)/100;
 const bob=t=>2.65*Math.cos(4*Math.PI*t);
 const frames=Array.from({length:steps+1},(_,i)=>i/steps);
 const layer=(paths,fill,ink='#3c281f',line=1.03)=>
   '<path d="'+paths[0]+'" fill="'+fill+'" stroke="'+ink+'" stroke-linecap="round" stroke-width="'+line+'" stroke-linejoin="round">'+animate('d',paths,null,cycle)+'</path>';
 const axis=([a,b],[x,y])=>{let d=Math.hypot(x-a,y-b);return [(x-a)/d,(y-b)/d]};
 const coord=([x,y],[dx,dy])=>(u,v=0)=>round(x+u*dy+v*dx)+' '+round(y-u*dx+v*dy);
 function limb(isFar){
  const paths=frames.map(t=>{
   const phase=(t+(isFar?.5:0))%1, stance=phase<.5;
   const u=(phase*2)%1,lift=stance?0:Math.sin(Math.PI*u)**2;
   const progress=stance?.5-u:-.5-u+6*u*u-4*u*u*u;
   const x=isFar?16:12;
   const hip=[x,-64.2+bob(t)],foot=[x-1+distance*progress,-7.4-11.7*lift];
   const dx=foot[0]-hip[0],dy=foot[1]-hip[1],d=Math.hypot(dx,dy);
   const bend=Math.sqrt(Math.max(0,30.4**2-.25*d*d));
   const knee=[hip[0]+dx*.5+dy*bend/d,hip[1]+dy*.5-dx*bend/d];
   const H=coord(hip,axis(hip,knee)),K=coord(knee,axis(hip,foot)),A=coord(foot,axis(knee,foot));
   const angle=stance?0:.36*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u);
   const F=coord(foot,[-Math.sin(angle),Math.cos(angle)]);
   const leg='M'+H(-10,-5)+'L'+H(10,-5)+'Q'+H(10.4,17)+' '+K(9.3,2)+'L'+K(-8.9,3)+'Q'+H(-9,15)+' '+H(-10,-5)+'Z';
   const sock='M'+K(-9.2,-1)+'Q'+K(0,2.1)+' '+K(9.6,-1.1)+' Q'+K(9.5,9)+' '+A(6.6,1)+'L'+A(-6.55,2)+' Q'+K(-10,10)+' '+K(-9.2,-1)+'Z';
   const shoe='M'+F(-7.2,-4.2)+'Q'+F(-3,-3.2)+' '+F(3,-1.6)+' Q'+F(4,-8)+' '+F(8.5,-5.7)+' Q'+F(11,-3)+' '+F(15,-1)+' Q'+F(20,.2)+' '+F(18.6,6.6)+'Q'+F(12,7.6)+' '+F(0,6.4)+' L'+F(-1,7)+'L'+F(-7.4,6.8)+'Q'+F(-9,1)+' '+F(-7.2,-4.2)+'Z';
   const sole='M'+F(-7.4,4)+'Q'+F(7,5.7)+' '+F(18.6,4.7)+'L'+F(18.6,6.6)+'Q'+F(12,7.6)+' '+F(0,6.4)+'L'+F(-1,7)+'L'+F(-7.4,6.8)+'Z';
   const strap='M'+F(3,-1.6)+' Q'+F(9,1.2)+' '+F(16,-.4)+'M'+F(5,-1.6)+'Q'+F(6,-4.9)+' '+F(10,-3.9)+'M'+F(8,-.6)+'Q'+F(9,-3.4)+' '+F(12,-2.2);
   const glint='M'+F(13,1.9)+'L'+F(14.6,1.7);
   return [leg,sock,shoe,sole,strap,glint];
  });
  const values=i=>paths.map(frame=>frame[i]);
  return g(layer(values(0),isFar?'#deac9e':'url(#rn-sk)')+
    layer(values(1),isFar?'#413943':'url(#rn-sock)')+
    layer(values(2),isFar?'#64493e':'url(#rn-toe)')+
    layer(values(3),'#4a3530','#382724',.73)+layer(values(4),'none','#452b26',.67)+layer(values(5),'none',isFar?'#8e6755':'#be9382',.7),
    'data-part="'+(isFar?'far-leg':'near-leg')+'"');
 }
 const angles=frames.map(t=>round(-13.7*Math.cos(2*Math.PI*(t-.035))-1.5));
 const arm=turn(use('rn-side-arm'),angles,217,553,cycle);
 const half=frames.slice(0,25);
 const head=turn(use(leftward?'rn-side-head':'rn-right-head'),half.map(t=>round(.9*Math.sin(4*Math.PI*(t-.04)))),209,454,cycle/2);
 const body=turn(use('rn-side-outfit')+arm+head,half.map(t=>round(.58*Math.cos(4*Math.PI*(t-.07)))),190,805,cycle/2);
 const upper=g(body,'transform="translate('+(262.5*scale)+' '+(-h)+') scale('+(-scale)+' '+scale+')"');
 return g(limb(true)+limb(false)+move(upper,half.map(t=>'0 '+round(bob(t))),null,cycle/2),'data-rig="renako-walk"');
}
function streetTraveler(){
 const h=237;
 const shadow=el(-3,0,77,10,useColor('shadow'))+el(0,-1,38,3,ink,'opacity=".26"');
 const localWalking=walking(h);
 const stepTime=skin?.rig==='emma02'?gait/44:skin?.rig==='sakiko01'?gait/50:stride/2;
 const trace=move(fade(stroke('M-14 -3Q-26 -5 -32 -12 M-25 1L-39 -1',snow?'#fff':rain?'#b8dcec':paper,2.2),[0,.8,.4,0,0],[0,.15,.48,.68,1],stepTime),['-15 0','-56 -1'],null,stepTime);
 const legs=localWalking+trace;
 const pose=(body,front)=>g(animate('opacity',front?[1,0,1,1]:[0,1,0,0],[0,walkBegin,walkEnd,1],D,'calcMode="discrete"')+body,
   'opacity="'+(front?1:0)+'" data-pose="'+(front?'front':'side')+'"');
 const figure=pose(getSprite('front',0,0,h),true)+pose(reverse?flip(legs):legs,false);
 const positions=reverse?[650,650,580,580]:[549,549,619,619];
 return g(move(shadow+figure+expressArrival(),positions.map(x=>x+' 560'),[0,walkBegin,walkEnd,1]),
  'data-role="walker" data-facing="'+(reverse?'left':'right')+'"');
}
function passenger(seat){
 const trim=tone(seat,white,.27);
 const cushion=at(434,585,pillowBack(seat),.95,-5);
 const passenger=move(getSprite('front',548,705,565),['0 0','1 -2','0 0','-1 1','0 0'],null,6.2);
 const sill=path('M0 593Q350 557 724 596L1200 614V1760H0Z',tone(seat,ink,.66))+
   stroke('M0 593Q350 557 724 596L1200 614',trim,4)+
   stroke('M0 623Q350 587 724 626L1200 644',seat,3)+
   rr(275,664,541,318,seat,36)+rr(287,677,517,295,tone(seat,ink,.48),29)+
   rr(476,665,136,31,trim,13)+rr(503,675,82,8,ink,4);
 return cushion+g(passenger,'data-pose="front" data-role="passenger"')+sill;
}
// Share the cut points so a vehicle and the people on the platform never
// overlap, including when seeking directly to a frame at a different speed.
const boarded=.138, alighted=.843;
function platform(waiting){
 const floor=boat?rr(0,538,1200,112,tint('#ae7d5d'))+all(5,i=>rr(0,543+22*i,1200,2,tint('#724741'))):
    rr(0,548,1200,98,useColor('walkway'))+rr(0,548,1200,98,useColor('street'))+
    rr(0,543,1200,6,metal)+rr(0,550,1200,4,amber)+
    all(20,i=>rr(i*66,560,54,3,amber));
 const gate=rr(0,485,1200,6,metal)+rr(0,487,1200,2,white)+all(10,i=>rr(15+137*i,484,6,65,metal))+
    (boat||air?'':rr(0,520,1200,4,metal)+rr(0,521,1200,1,white));
 const stage=gate+floor+waiting+at(464,607,el(0,0,79,12,useColor('shadow'))+atRest(217)+expressArrival());
 return fade(g(stage,'data-role="platform"'),[1,1,0,0,1,1],[0,.097,boarded,alighted,.882,1]);
}
 function pillowBack(seat){
   const rim=tone(seat,mid,.24);
   const f=path('M-26 4V-425Q-32 -485 12 -502Q47 -519 117 -497Q139 -484 148 -438L182 -29Q177 17 122 37L7 31Z',seat,'stroke="'+ink+'" stroke-width="4"')+
    path('M-27 -424Q-40 -508 16 -514Q98 -523 125 -496Q89 -506 38 -497Q6 -491 8 -445L-9 1L-23 16Z',rim)+
    path('M16 -464Q31 -486 99 -483Q127 -481 131 -463L155 -192Q137 -172 83 -160Q63 -158 22 -174Z',tone(seat,near,.22))+
    clip(path('M16 -464Q31 -486 99 -483Q127 -481 131 -463L155 -192Q137 -172 83 -160Q63 -158 22 -174Z',white),
         op(.61,all(28,i=>ln(23+i*4,-499,27+i*5,-146,mid,.68,'stroke-dasharray="1.2 3.2"'))))+
    stroke('M16 -470Q71 -486 123 -476M22 -183Q56 -166 100 -167M20 -459L19 -286',rim,1.8)+
    (air?path('M9 -491Q30 -521 102 -503Q120 -497 125 -484L132 -442Q84 -430 18 -442Z',white)+
     stroke('M15 -446Q86 -437 129 -445',metal,4):'');
   return f;
 }
 function wheel(r,motor=false){
  return circ(0,0,r,'#152136')+circ(0,0,r-(motor?7:3),motor?'#9dabaf':'#d9e5e3')+(!motor?circ(0,0,r-5,'#688098'):circ(0,0,r-10,'#54617b'))+
   turn(all(motor?6:10,j=>at(0,0,ln(0,motor?4:0,0,r-(motor?8:4),motor?'#d8e0e7':'#c2d3da',motor?3:1.2),1,j*(motor?60:36))),[0,360],0,0,motor?1.03333:1.55)+circ(0,0,4,navy)
 }
 function buildingPane(x,y,w,h,glow=false){
   return rr(x,y,w,h,glow?useColor('shoplight'):useColor('frontage'))+
    op(.24,path(`M${x+w*.35} ${y}h${w*.5}l${-w*.35} ${h}h${-w*.5}Z`,paper))+
    rr(x,y,w,5,navy)+rr(x,y,4,h,navy)+rr(x+w-4,y,4,h,navy)+rr(x,y+h-5,w,5,navy);
 }
 function homeTower(){
   const stone=tint('#f2e0cc'),edge=tint('#c8aa90'),body=tint('#936e60'),dark=tint('#655060');
   let floors=all(4,k=>at(-389,-594+k*93,
     rr(0,0,599,91,useColor('frontage'))+all(8,i=>buildingPane(i*74,5,73,73,i%4===k%3&&bright))+
     rr(0,69,598,18,edge)+rr(-12,76,635,18,stone)+rr(-14,91,639,9,body)+
     rr(-4,42,622,33,sky,0,'opacity=".36"')+ln(-4,40,614,40,dark,4)+ln(-4,41,614,41,stone,2)+
     all(16,i=>rr(i*39,41,3,35,dark))+
     path('M625 76L692 49V66L625 94Z',edge)+path('M625 94L692 66V74L625 101Z',dark)
     ));
   return rr(-435,-630,650,625,edge)+rr(208,-640,95,640,body)+rr(239,-640,27,495,useColor('frontage'))+rr(271,-640,16,500,dark)+floors+
    rr(-410,-317,560,312,body)+rr(-410,-307,560,294,useColor('smalltiles'))+
    rr(8,-503,26,310,stone)+rr(35,-503,19,310,edge)+rr(-359,-524,65,327,stone)+
    rr(-238,-201,448,181,navy)+all(6,i=>buildingPane(-232+i*71,-193,70,169,i===4||i===1))+
    rr(-63,-186,161,163,edge)+rr(-57,-181,149,158,useColor('glass'))+
    rr(-52,-167,68,142,useColor('pane'))+rr(20,-167,66,142,useColor('pane'))+
    op(.6,path('M-50 -167H-3L-46 -47H-52Z M41 -167H63L21 -33H20V-79Z',paper))+
    ln(12,-108,12,-68,paper,4)+ln(25,-108,25,-68,paper,4)+
    rr(-402,-279,238,258,stone)+rr(-403,-279,238,256,useColor('smalltiles'))+rr(-397,-260,14,218,edge)+
    path('M-315 -135l23 -24 22 24 -8 0 -14 -15 -14 15Z M-308 -129h31v4h-31Z',body)+
    text(-292,-102,'目白台',19,dark,700,'letter-spacing="4"')+text(-292,-86,'RESIDENCE',9,dark,600,'letter-spacing="2"')+
    rr(-157,-192,23,176,edge)+rr(205,-192,85,178,stone)+rr(207,-185,13,168,edge)+
    path('M-268 -218H352L294 -186H-232Z',dark)+rr(-268,-228,621,22,stone)+rr(-264,-207,616,5,edge)+text(22,-212,'目白台',14,dark,750,'letter-spacing="5"')+
    rr(-228,-199,521,3,lit)+all(5,i=>el(-185+i*103,-192,13,2.1,lit))+
    rr(-243,-28,572,13,stone)+rr(-251,-15,594,9,edge)+rr(-264,-6,614,6,stone)+
    rr(252,-201,12,179,body)+rr(252,-195,3,173,lit)+
    use('shrub',-360,-27,1.3)+use('shrub',-260,-27,1)+rr(-395,-27,239,24,dark,3)+
    at(277,-3,use('shrub',0,-24,.85)+rr(1,-25,94,25,dark,3)+rr(-3,-25,102,4,edge))+
    rr(-115,-153,32,61,dark,2)+rr(-113,-151,28,36,near)+all(4,j=>rr(-110+j%2*12,-112+Math.floor(j/2)*7,8,4,metal,1))+
    at(-371,-12,use('tree',0,0,1.56))+
    (bright?op(.55,el(23,-169,155,75,useColor('lamp'))):'');
 }
 function lampion(x,y,s=1){
  return at(x,y,turn(ln(0,-22,0,12,navy,2)+el(0,19,19,27,'#b63325')+el(2,17,15,23,'#f56137')+
   all(7,i=>ln(i===0||i===6?-11:-17,1+i*6,i===0||i===6?13:17,1+i*6,'#9f2819',.95))+
   rr(-11,-9,22,6,navy,2)+rr(-10,42,20,5,navy,2)+rr(-2,47,4,11,'#f6b34a',2)+text(0,27,'福',21,'#fff2bd',800)+(bright?circ(2,16,49,useColor('lamp'),'opacity=".45"'):''),[-5,5,-5],0,-19,3.1),s)
 }
 function teahouseRoof(){
   let c=tint('#264c58'),b=tint('#42766e'),h=tint('#72a98d');
   return path('M-233 4Q-166 -8 -125 -52H125Q160 -14 233 4L214 26H-212Z',c)+
    path('M-227 1Q-176 -12 -127 -53H129Q187 -3 222 1L218 11Q0 35 -219 11Z',b)+
    all(32,i=>{let x=-211+i*13.6;return stroke(`M${x*.57} -49Q${x*.67} -23 ${x} ${Math.round(20-11*Math.abs(x)/211)}`,c,4)})+
    stroke('M-238 -2Q-193 31 0 29Q196 30 236 -3',c,17)+stroke('M-238 -6Q-193 26 0 24Q196 26 236 -6',h,4)+
    rr(-137,-62,274,12,c,5)+rr(-138,-64,276,4,h,3)+
    all(31,i=>circ(-206+13.75*i,29-Math.round(Math.pow((i-15)/15,2)*16),3.3,h));
 }
 function tickets(){
   let red=tint('#ca412b'),dark=tint('#663339'),rust=tint('#a33c24'),wood=tint('#edbd77');
   let cat=path('M-20 1Q-27 -21 -14 -32L-17 -54L-5 -48L10 -50L20 -56L19 -38Q30 -29 17 -16L21 3Z','#fff4d6')+
    path('M-14 -50L-10 -44L-6 -47 M17 -51L12 -48L16 -43Z','#dd7156')+circ(2,-37,5,'#edb35c')+
    stroke('M-10 -31q3 -4 6 0 M6 -31q3 -4 6 0 M-1 -27q2 3 4 0',navy,1.65)+rr(-14,-20,31,4,red,2)+el(5,-7,8,10,'#f2bd43')+
    turn(stroke('M-12 -7Q-30 -15 -25 -31','#fbecd0',9)+circ(-25,-30,5,white),[-11,10,-11],-16,-8,1.55);
   return at(-288,-5,use('tree',0,0,1.33))+
    at(224,0,use('elm',0,0,1.14))+
    rr(-181,-260,362,242,red)+rr(-166,-226,330,206,rust)+rr(-143,-189,286,131,useColor('shoplight'))+
    rr(-139,-183,279,119,wood)+all(8,j=>rr(-136+j*35,-180,32,85,j%3===0?'#f9e3b4':'#f5c98b'))+
    all(5,i=>at(-124+i*56,-151,rr(0,0,48,48,dark,1)+all(6,j=>rr(2+j%2*23,2+Math.floor(j/2)*15,21,13,j%2?wood:'#ce8c51',1)+rr(8+j%2*23,6+Math.floor(j/2)*15,8,4,white,1))))+
    rr(-145,-103,290,5,dark)+rr(-142,-97,280,20,'#ffd981')+
    all(8,i=>at(-115+i*15,-77-i%3*2,rr(-4,-24,8,28,white,1)+rr(-3,-23,6,5,i%2?rust:'#417e76'),1,(i-3)*3))+
    rr(-143,-79,139,9,wood)+at(89,-77,cat)+
    rr(-193,-75,386,13,dark,4)+rr(-192,-75,383,5,wood,2)+
    rr(-180,-62,360,57,red)+rr(-163,-56,326,45,rust)+rr(-161,-54,322,42,red)+
    all(6,i=>at(-135+54*i,-33,el(0,0,15,12,'#ffbd58')+path('M-11 4L-12 -7L0 -2L12 -7L10 4Z',rust),.84))+
    rr(-191,-8,382,8,dark,2)+rr(-170,-207,20,132,rust)+rr(150,-207,20,132,rust)+
    rr(-180,-214,362,34,rust)+rr(-175,-208,350,3,wood)+
    at(0,-265,teahouseRoof())+rr(-105,-260,210,62,dark,4)+rr(-101,-256,202,54,'#f8cb68',3)+
    rr(-97,-252,194,46,'#ab3026',2)+text(5,-216,'福运亭',37,'#ffecac',800,'letter-spacing="10"')+
    all(5,j=>at(-136+55*j,-187,turn(path('M0 0h52v34Q32 29 0 34Z','#a52a29')+circ(26,15,8,wood)+circ(26,15,4,'#a52a29'),[0,-5,0],10,0,3.1)))+
    lampion(-189,-199,1.23)+lampion(189,-199,1.23)+
    at(170,-10,rr(0,-119,70,125,dark,4)+rr(4,-114,62,117,'#fff1c9',2)+text(35,-83,'御',26,rust,700)+text(35,-52,'神',26,rust,700)+text(35,-21,'籤',26,rust,700),1,6)+
    at(-252,-5,rr(0,-95,10,95,dark)+rr(81,-95,10,95,dark)+rr(-6,-99,104,9,red,2)+
     all(3,j=>ln(6,-78+j*25,84,-78+j*25,wood,2)+all(5,i=>at(13+i*14,-78+j*25,path('M-6 -2H7L2 4L7 16L0 12L-5 17L-2 4Z',i%4?white:'#ffbeb6'),1,j%2?-11:7))));
 }
 function guitar(col){
   return path('M-4 -78H4V-32Q19 -43 15 -24Q10 -16 21 -9Q34 17 0 21Q-29 17 -20 -8Q-11 -17 -15 -24Q-19 -41 -4 -32Z',col,'stroke="#4a3740" stroke-width="2"')+rr(-4,-84,8,14,navy,3)+circ(0,-7,7,navy)+rr(-8,6,16,3,navy)+ln(-1,-74,-1,6,white,1);
 }
 function musicFront(o){
   let venue=o.id==='ring-entrance',fg=venue?'#61d7ff':'#fae5b1',bg=venue?'#202345':'#78413a',name=venue?'RiNG':'江户川乐器店';
   return rr(-235,-372,470,369,tint('#667787'))+rr(-235,-370,468,142,useColor('facade'))+
    rr(-227,-266,454,260,navy)+rr(-232,-250,464,73,bg)+rr(-232,-179,464,4,fg)+
    (venue?circ(-78,-213,22,'none',`stroke="${fg}" stroke-width="3"`)+circ(-67,-213,16,'none',`stroke="${fg}" stroke-width="3"`):at(-137,-201,guitar('#ffb747'),.48,28))+
    text(18,-198,name,venue?47:34,fg,800,'letter-spacing="4"')+
    buildingPane(-201,-168,130,150,!venue)+buildingPane(-58,-168,116,150,false)+buildingPane(69,-168,132,150,!venue)+
    (venue?all(4,k=>at([-191,-135,80,136][k],-142,rr(0,0,46,78,['#3b558f','#b14d60','#555d9c','#a7658f'][k])+circ(22,29,18,fg)+text(22,64,'LIVE',12,white))):all(4,k=>at([-170,-112,101,158][k],-61,guitar(['#c23a31','#d47e3e','#43737d','#974e39'][k]),.97,k%2?7:-7)))+
    at(0,-113,text(0,0,venue?'LIVE HOUSE':'MUSIC',14,white,700))+ln(0,-161,0,-20,navy,4)+rr(-235,-14,470,14,ink)+
    at(-256,-14,use('shrub',0,0,.72))+at(200,-14,use('shrub',0,0,.65));
 }
 function bridge(){
   // Span coordinates are shared by the arch, the verticals and the bearings.
   // The arch is a symmetric quadratic: y = crown + rise * (x / halfSpan)^2.
   const halfSpan=280, spring=-28, rise=124, crown=spring-rise, soffit=-174;
   const arch=`M${-halfSpan} ${spring}Q0 ${spring-2*rise} ${halfSpan} ${spring}`;
   const red=tint('#a43430'), shade=tint('#743335'), trim=tint('#e28a61'), stone=tint('#9c928b');
   const wall='M309 -183H438Q503 -162 574 -58L623 0H309Z';
   const bank=path(wall,stone)+path(wall,useColor('smalltiles'))+
     path('M415 -176V-196Q491 -193 559 -80L603 -20H581Q518 -147 415 -176Z',leaf3)+
     use('shrub',440,-176,.69,31)+use('shrub',496,-132,.68,42)+use('shrub',547,-70,.66,49)+use('shrub',554,1,.84)+
     rr(315,-184,14,184,tone(stone,ink,.46))+rr(416,-193,28,193,tone(stone,ink,.26))+
     rr(410,-207,39,37,stone,2)+rr(406,-210,47,6,metal,1)+rr(312,-14,139,14,ink);
   const pier=rr(halfSpan-6,soffit-2,48,2-soffit,shade)+rr(halfSpan+2,soffit,33,-soffit,red)+
     rr(halfSpan+3,soffit,3,-soffit,trim)+rr(halfSpan-14,-34,70,34,stone,2)+
     rr(halfSpan-17,-37,76,6,metal,1)+rr(halfSpan-22,-8,86,8,ink);
   const posts=all(11,i=>{
     const x=(i-5)*50, foot=crown+rise*(x/halfSpan)**2;
     return ln(x,soffit,x,foot,red,7,'data-bridge-part="post"')+ln(x-1,soffit,x-1,foot,trim,1.8);
   });
   const deck=rr(-418,-204,836,soffit+204,shade,0,'data-bridge-part="deck"')+rr(-417,-196,834,17,red)+
     rr(-418,-198,836,4,trim)+rr(-418,-178,836,3,trim)+
     all(23,i=>circ(-396+i*36,-187,2,trim))+
     rr(-420,-207,840,10,ink)+rr(-420,-204,840,4,metal)+
     all(21,i=>rr(-402+i*40,-235,4,31,ink))+ln(-416,-234,416,-234,ink,4)+
     rr(-423,-240,14,35,stone,1)+rr(409,-240,14,35,stone,1)+
     lamp(-196,-204,.35)+lamp(232,-204,.35)+
     rr(-60,-201,120,31,navy,3)+text(0,-178,'千登世桥',20,white,700,'letter-spacing="4"');
   return g(bank+flip(bank)+posts+stroke(arch,shade,22,'data-bridge-part="arch"')+stroke(arch,red,17)+stroke(arch,trim,3)+
     pier+flip(pier)+deck,'data-landmark="chitose-bridge"');
 }
 function sunshine(){
  return rr(-240,-187,580,178,tint('#a8968e'))+rr(-191,-231,414,230,tint('#d5d7d5'))+
   at(-34,-8,rr(-75,-483,162,484,tint('#ebddd3'))+rr(87,-483,52,484,tint('#849bab'))+
    all(35,j=>rr(-72,-478+j*12,157,7,tint('#6996b0'))+rr(90,-478+j*12,47,7,tint('#405e81')))+
    all(10,i=>rr(-73+i*16,-478,3,420,metal))+rr(-78,-488,220,7,metal)+rr(-45,-497,113,10,metal)+
    rr(30,-507,38,11,ink)+ln(41,-516,41,-500,ink,2)+circ(41,-516,2.4,'#ff7147'))+
   rr(-251,-155,501,156,tint('#9faeb6'))+rr(-207,-190,455,135,useColor('frontage'))+
   rr(-185,-187,350,57,tint('#f5f3e7'))+text(-10,-149,'Sunshine City',32,tint('#235580'),750)+
   at(-155,-165,circ(0,0,10,'#ef7d40')+all(9,i=>at(0,0,ln(0,-14,0,-20,amber,2.6),1,i*40)))+
   all(10,j=>buildingPane(-244+j*49,-121,49,119,bright&&j%4===0));
 }
 function station(o,special){
   let name=abridge(o),big=name.length<9;
   return (special==='tower'?sunshine():broadBlock(16,tint('#aec8ce')))+
    at(0,0,rr(-251,-132,506,130,ink,5)+rr(-247,-120,498,113,useColor('pane'))+
    all(7,i=>rr(-239+77*i,-120,8,120,metal))+rr(-278,-148,560,19,white)+rr(-278,-138,560,6,near)+rr(-279,-151,560,4,tint('#408571'))+
    rr(-249,-129,10,128,navy)+rr(229,-129,10,128,navy)+rr(-263,-7,533,9,navy)+
    rr(52,-131,161,38,white,2)+rr(52,-97,161,5,'#467449')+text(130,-107,short(name,12),big?17:13,ink,700));
 }
 function londonWheel(){
   return ln(-72,4,0,-148,white,9)+ln(18,0,0,-148,white,7)+at(0,-148,
    circ(0,0,11,white)+turn(circ(0,0,136,'none','stroke="'+white+'" stroke-width="5"')+circ(0,0,127,'none','stroke="'+paper+'" stroke-width="3"')+
    all(32,j=>at(0,0,ln(0,0,0,-134,paper,1.2)+el(0,-139,8,5,bright?lit:metal),1,j*11.25)),[0,22.5],0,0,D));
 }
 function bigBen(){
  const stone=tint('#d6ac72'),dark=tint('#926044'),teal=tint('#355363'),face=bright?'#ffdc92':'#fff8dd';
  const spire=at(0,0,path('M-7 0V-28L0 -53L7 -28V0Z',stone)+rr(-4,-29,7,25,dark)+ln(0,-56,0,-42,dark,2));
  let palace=rr(-405,-157,695,157,stone)+rr(-404,-155,694,150,useColor('smalltiles'))+
   all(23,k=>at(-388+k*30,-1,
    rr(-13,-156,2,156,dark)+rr(-4,-146,14,96,dark,7)+rr(1,-146,3,96,stone)+all(3,j=>rr(-3,-129+j*27,12,3,stone))+
    rr(-4,-43,14,38,bright?lit:teal,7)+at(-10,-155,spire,k%4===0?1:.54)))+
   rr(-404,-157,699,6,stone)+rr(-402,-53,674,4,stone)+rr(-403,-11,693,15,dark);
  const tower=rr(-47,-333,94,332,stone)+rr(34,-337,23,337,dark)+
    all(5,i=>rr(-39+i*15,-228,9,223,dark,3)+rr(-38+i*15,-226,3,219,teal,2))+
    all(5,j=>rr(-50,-229+j*45,107,7,stone)+rr(-49,-223+j*45,107,3,dark))+
    rr(-51,-332,112,99,dark)+rr(-49,-330,95,96,stone)+rr(-44,-325,85,85,teal)+
    at(-2,-282,circ(0,0,39,face)+circ(0,0,35,'none',`stroke="${dark}" stroke-width="2"`)+
     all(12,j=>at(0,0,ln(0,-30,0,-36,teal,2.7),1,30*j))+stroke('M-16 -11L0 0L21 -16',teal,4)+circ(0,0,3.5,dark))+
    rr(-55,-341,117,11,stone)+rr(-54,-235,116,9,stone)+
    path('M-51 -342L-28 -392H29L51 -342Z',teal)+rr(-28,-418,57,29,stone)+
    all(5,i=>rr(-23+10*i,-414,6,22,teal,3))+path('M-31 -419L-10 -449L0 -493L10 -449L31 -419Z',teal)+
    ln(0,-505,0,-477,stone,4)+circ(0,-476,4,lit)+rr(-31,-421,63,4,dark)+rr(-31,-393,63,7,dark)+
    at(-47,-316,spire,1.16)+at(48,-316,spire,1.16);
  const turret=rr(-27,-96,54,96,stone)+rr(-30,-105,60,9,dark)+path('M-27 -105L0 -159L27 -105Z',teal)+at(-26,-80,spire,.78)+at(26,-80,spire,.78)+all(3,i=>rr(-19+i*14,-84,10,65,dark,5));
  return palace+at(-247,-145,turret,.96)+at(30,0,tower)+at(228,-145,turret,.86);
 }
 function towerBridge(){
  const a=tint('#eee0c6'),b=tint('#a28776'),d=tint('#344960'),c=tint('#3789b6');
  const tip=path('M-11 0V-75L0 -115L11 -75V0Z',a)+path('M-14 -74L0 -117L14 -74Z',d)+rr(-3,-65,6,29,d,3)+rr(-12,-20,24,5,b);
  const tower=rr(-69,-288,136,285,b)+rr(-65,-283,111,282,a)+rr(-65,-284,111,280,useColor('smalltiles'))+
   path('M-38 -56V-115Q-31 -144 0 -158Q34 -145 38 -115V-56Z',d)+
   rr(-53,-286,106,31,b)+rr(-49,-243,99,63,a)+all(4,i=>rr(-40+22*i,-236,13,39,d,6)+rr(-37+22*i,-230,7,27,vwin,3))+
   rr(-44,-294,89,21,a)+path('M-51 -297L0 -366L51 -297Z',d)+path('M-51 -297L0 -366L1 -297Z',near)+
   at(-52,-236,tip)+at(51,-236,tip)+at(0,-332,tip,.39)+rr(-65,-176,130,8,b)+rr(-72,-55,145,55,b)+rr(-78,-64,156,15,a)+
   rr(-71,-285,9,223,b)+rr(48,-285,11,223,b)+rr(-54,-177,7,111,a);
  const susp=stroke('M0 -259Q107 -80 345 -83',c,12)+stroke('M0 -265Q107 -85 345 -87',white,3)+
   all(12,i=>{let x=(i+1)*23;return ln(x,-85-144*Math.pow(1-x/310,2),x,-68,c,3)});
  return at(-164,0,flip(susp))+at(164,0,susp)+rr(-200,-271,400,32,c)+rr(-220,-264,440,18,white)+
   all(18,i=>stroke('M'+(-185+i*21)+' -264l11 17 9 -17',c,3))+
   at(-163,0,tower)+at(163,0,tower)+rr(-510,-81,1020,19,c)+ln(-509,-80,512,-80,white,3)+
   rr(-99,-74,198,11,ink)+all(14,i=>rr(-98+i*14,-73,5,10,white));
 }
 function eiffel(){
  const c=tint('#83503d'),h=tint('#bd8257');
  const side=path('M-157 0Q-41 -154 -8 -415L0 -443L0 -377Q-24 -143 -77 0Z',c)+
   stroke('M-146 -2Q-42 -153 -5 -411',h,5)+
   all(11,i=>{let t=i/11,x=Math.round(144*Math.pow(1-t,1.97)),w=Math.round(50*(1-t)+6);return stroke(`M${-x} ${-13-i*31}l${w} -25l${-w*.9} 2l${w} 22`,paper,1+.95*(1-t),'opacity=".67"')});
  return side+flip(side)+path('M-132 0Q0 -192 132 0H103Q0 -142 -103 0Z',c)+
   rr(-109,-108,218,19,c,2)+rr(-111,-110,222,4,h)+rr(-69,-195,138,14,c,2)+rr(-70,-197,140,4,h)+
   rr(-16,-419,32,12,c,2)+rr(-11,-431,22,9,c)+ln(0,-475,0,-425,c,4)+
   all(13,j=>rr(-98+15*j,-101,8,5,bright?lit:h))+circ(0,-477,3,lit);
 }
 function parisArch(){
   const c=tint('#f2d8b8'),b=tint('#c4a786'),d=tint('#977d71');
   let z=path('M-203 0V-348H168V0H69V-133A83 83 0 0 0 -97 -133V0Z',c)+
    path('M168 0V-348L232 -321V0Z',b)+path('M-97 0V-133A83 83 0 0 1 69 -133L53 -117Q32 -188 -21 -186Q-55 -180 -55 -124V0Z',d)+
    rr(-210,-360,386,54,c)+rr(-214,-309,390,11,d)+rr(-210,-298,383,12,c)+rr(-205,-285,373,24,b)+rr(-206,-260,377,6,d)+
    path('M175 -360L237 -334V-283L175 -308Z',b)+
    all(13,i=>rr(-201+i*29,-348,20,30,b)+rr(-198+i*29,-345,14,23,c))+
    all(20,i=>circ(-194+18*i,-273,5,i%3===0?c:d));
   return z+[-156,117].map(x=>at(x,0,
    rr(-45,-29,91,28,b)+rr(-40,-228,80,73,b)+rr(-36,-224,72,65,c)+
    path('M-36 -41L-31 -85L-17 -99L-32 -125L-22 -142L0 -122L21 -139L27 -103L14 -84L34 -58L31 -43Z',b)+
    stroke('M-28 -58L0 -110L23 -78M0 -115L-19 -133M0 -115L12 -145',d,5)+circ(0,-119,9,c)+
    all(3,i=>ln(-29,-210+i*13,28,-210+i*13,b,3))+rr(-41,-42,82,8,d))).join('');
 }
 function heaven(){
   const roof=tint('#21497c'),red=tint('#b93d36'),golden='#ffcc67',gaze=tint('#276985');
   const pagoda=(w,y,h)=>at(0,y,rr(-w*.65,-h,w*1.3,h,red)+
    all(10,i=>rr(-w*.58+i*w*.126,-h,w*.078,h,gaze)+rr(-w*.58+i*w*.126,-h+4,w*.078,3,golden))+
    path(`M${-w} ${-h-8}Q${-w*.5} ${-h-11} 0 ${-h-83}Q${w*.5} ${-h-11} ${w} ${-h-8}Q${w*.82} ${-h+15} 0 ${-h+19}Q${-w*.82} ${-h+15} ${-w} ${-h-8}Z`,roof)+
    all(17,j=>stroke(`M0 ${-h-78}Q${Math.round((j-8)*w/23)} ${-h-24} ${Math.round((j-8)*w/8.3)} ${-h+8-Math.abs(j-8)*1.7}`,near,2.3))+
    stroke(`M${-w} ${-h-8}Q0 ${-h+38} ${w} ${-h-8}`,gaze,9)+
    stroke(`M${-w} ${-h-6}Q0 ${-h+40} ${w} ${-h-6}`,golden,2.4));
   return all(3,i=>at(0,-i*33,rr(-284+i*32,-32,568-64*i,32,metal)+rr(-284+i*32,-17,568-i*64,9,mid)+all(19-i*2,j=>rr(-276+31*j+31*i,-51,7,30,paper,2)+circ(-273+31*j+31*i,-52,5,paper))))+
    pagoda(212,-99,87)+pagoda(168,-218,40)+pagoda(117,-289,31)+
    rr(-27,-217,54,78,roof,3)+text(0,-195,'祈',17,golden)+text(0,-173,'年',17,golden)+text(0,-151,'殿',17,golden)+
    el(0,-405,10,13,golden)+ln(0,-431,0,-411,golden,5)+circ(0,-427,4.5,golden);
 }
 function guomao(){
   return buildingPane(-282,-263,113,263,bright)+buildingPane(145,-276,89,276)+rr(250,-197,83,197,useColor('glass'))+
    path('M-65 0Q-15 -287 -60 -473Q2 -494 67 -473Q24 -283 84 0Z',useColor('frontage'))+
    path('M-65 0Q-15 -287 -60 -473L-32 -467Q-7 -232 -27 0Z',tint('#92c7d5'))+
    all(35,j=>{let w=31+Math.round(Math.pow((j-19)/18,2)*26);return ln(-w,-16-j*13,w+10,-15-j*13,j%3===0?beam:sky,1.8)})+
    at(-110,0,path('M-150 0L-116 -180L-30 -249L12 -230L-3 -52L-48 -38L-45 -183L-77 -151L-92 0Z',tint('#476d8c'))+
     stroke('M-131 0L-95 -171L-22 -231L-27 -59',sky,4)+
     all(11,i=>ln(-150+i*3,-10-i*14,-95+i*2,-27-i*14,beam,2)))+
    rr(-311,-42,587,53,navy)+rr(-280,-38,505,25,useColor('facade'));
 }
 function basil(){
  const red=tint('#af463a'),green=tint('#397e71');
  const tower=(c,k)=>rr(-31,-111,62,111,red)+rr(-25,-111,50,105,c)+rr(-20,-108,40,85,red,15)+
   rr(-9,-95,18,72,navy,9)+rr(-35,-120,70,14,white)+rr(-20,-150,40,29,red)+
   path('M0 -237C-7 -205 -81 -199 -26 -145Q0 -135 26 -145C81 -199 7 -205 0 -237Z',c)+
   all(4,i=>stroke(`M${-27+i*15} -146q${-27+i*7} -27 ${26-i*12} -67`,k,6))+
   ln(0,-257,0,-228,amber,3)+ln(-8,-248,8,-248,amber,3)+circ(0,-224,6,amber);
  return rr(-224,-94,446,95,red)+rr(-226,-91,454,12,white)+
   at(0,-42,tower(green,lit),1.63)+at(-119,-57,tower(red,paper),1.1)+at(121,-54,tower('#4086a0',lit),1.06)+
   at(-193,-8,tower(green,paper),.78)+at(202,-9,tower(red,lit),.82)+at(-59,-3,tower('#447e83',paper),1)+at(62,-3,tower('#d3724d',green),.91);
 }
 function theatre(){
   return rr(-250,-175,500,175,tint('#ddba96'))+rr(-180,-215,360,214,tint('#8a7065'))+
    all(8,j=>at(-166+j*47.4,0,rr(-10,-213,20,210,metal,5)+rr(-14,-217,29,12,white,3)+rr(-14,-16,29,11,white,1)+ln(6,-19,6,-204,mid,2)))+
    path('M-212 -216L0 -303L212 -216Z',metal)+path('M-165 -231L0 -292L165 -231Z',tint('#c29e7b'))+rr(-211,-225,422,8,white)+
    path('M-65 -276L-73 -314L-53 -336L-45 -320L-49 -305L-27 -302L-24 -338L0 -348L19 -312L37 -321L53 -338L68 -332L53 -303L51 -281L0 -296Z',tint('#396c69'))+
    all(3,j=>rr(-236-j*12,-5+j*7,472+j*24,7,metal));
 }
 function airport(o){
  const usa=o.id==='sfo-airport',haneda=o.id==='haneda-airport';
  const code=usa?'SFO':haneda?'HND':o.id==='cdg-airport'?'CDG':o.id==='london-heathrow'?'LHR':o.id==='moscow-svo'?'SVO':'';
  const caption=usa?'SAN FRANCISCO':haneda?'羽田机场   HANEDA':short(o.name,16);
  const canopy=usa?
    all(4,i=>at(-346+149*i,-121,
       path('M0 0Q74 -108 149 0L149 14H0Z',metal)+path('M8 0Q74 -92 141 0Z',useColor('pane'))+
       all(7,j=>ln(75,0,75+61*Math.cos(j*.52),-36*Math.sin(j*.52),white,3))+ln(0,0,148,0,white,7))):
    path('M-356 -125Q-299 -163 -192 -154L29 -148Q86 -159 234 -139L273 -121L260 -102L-356 -108Z',metal)+
    stroke('M-349 -123Q-275 -146 -190 -139L24 -128Q83 -143 253 -122',mid,5);
  const tower=usa?
    path('M-40 0Q-27 -108 -36 -222L43 -241Q14 -97 47 0Z',metal)+
     path('M-21 0Q-17 -119 -22 -229L21 -232Q-10 -108 19 0Z',useColor('pane'))+
     path('M-38 -219L55 -247L63 -277L-59 -265Z',useColor('glass'))+
     path('M-62 -272L64 -289L81 -271L-59 -256Z',metal)+ln(-46,-253,51,-265,white,3)+ln(1,-284,1,-308,ink,3)+circ(1,-308,3,lit):
    rr(-22,-279,46,278,metal)+rr(-15,-275,9,277,near)+rr(17,-266,8,239,mid)+
     path('M-18 -251L-49 -279H49L16 -252Z',metal)+rr(-49,-276,98,8,ink)+path('M-52 -315H52L40 -279H-40Z',useColor('glass'))+
     all(7,i=>ln(-47+15*i,-314,-37+12*i,-280,metal,2))+rr(-55,-319,110,8,white,2)+rr(-31,-331,62,13,metal,2)+ln(0,-329,0,-362,ink,3)+ln(15,-329,15,-346,ink,2)+circ(0,-362,3,'#ff7644');
  return at(188,0,tower)+rr(-357,-112,629,114,useColor('pane'))+rr(-357,-105,629,106,useColor('facade'))+canopy+
   all(16,i=>rr(-353+i*40,-110,6,110,metal))+rr(-360,-33,635,11,metal)+
   rr(-312,-104,374,66,tint('#153962'),3)+text(-248,-58,code,39,white,800)+ln(-194,-89,-194,-52,metal,2)+text(-70,-62,caption,usa?19:22,white,700)+
   all(4,j=>at(-340+j*160,-6,rr(-34,-18,76,15,metal)+rr(-6,-8,37,7,navy)+circ(-28,0,4,navy)+circ(30,0,4,navy)))+
   rr(-363,0,662,6,near);
 }
 function broadBlock(n,c){
  return rr(-251,-290,502,289,c)+rr(-247,-284,487,281,useColor('smalltiles'))+
   all(3,j=>all(7,k=>buildingPane(-230+68*k,-265+j*72,56,56,bright&&(n+j+k)%3===0)))+
   rr(-260,-297,520,8,metal)+rr(-258,-129,515,11,metal);
 }
 function gateScene(o){
  return at(-55,0,broadBlock(2,tint('#cdb394')),.91)+
   rr(-92,-328,112,327,tint('#d2b594'))+rr(-106,-326,142,10,white)+path('M-105 -327L-35 -375L36 -327Z',near)+
   circ(-36,-281,32,white)+circ(-36,-281,29,navy)+circ(-36,-281,25,paper)+stroke('M-42 -299L-36 -281L-18 -284',navy,3)+
   rr(-73,-198,68,186,tint('#436485'),32)+
   at(-246,0,use('tree',0,0,1.2))+at(209,0,use('tree',0,0,1.05))+
   rr(-297,-83,180,84,tint('#a3745f'))+rr(123,-83,177,84,tint('#a3745f'))+
   [-121,123].map(x=>rr(x-21,-131,42,131,tint('#c39572'))+rr(x-28,-143,56,12,metal)+circ(x,-153,10,bright?lit:metal)).join('')+
   rr(153,-66,147,53,navy,4)+text(226,-35,o.id==='gate'?'星见丘大学':short(o.name,9),o.id==='gate'?21:15,white,600);
 }
 function parkScene(o,n){
   return use('elm',-137,0,1.19)+use('tree',-277,0,1.53)+use('tree',242,0,1.38)+
    all(4,j=>use('shrub',-298+j*160,1,1.52))+
    at(-16,-2,rr(-91,-47,182,12,tint('#a3674b'),4)+rr(-91,-76,182,22,tint('#cf9d76'),4)+
    rr(-78,-64,6,65,ink)+rr(69,-64,6,65,ink)+rr(-92,-43,181,5,ink))+
    at(146,-1,rr(-7,-147,14,147,ink)+rr(-87,-149,174,60,tint('#1d6557'),6)+
    text(0,-115,short(o.name,11),o.name.length>8?14:18,white,600));
 }
 function shopScene(o,n){
   let c=choose(['#ba5135','#2b6958','#a65173','#375779','#3d716e','#b48e45'],n);
   let items=all(2,j=>at(j?110:-185,-85,rr(-3,-53,92,77,navy)+
    all(3,k=>all(5,i=>rr(4+i*16,-45+22*k,12,17,choose(['#fcbf62','#bb5447','#729bbc','#f5ebbe'],n+i+k),2)))));
   return broadBlock(n,tint('#e3d8b9'))+
    rr(-240,-167,480,167,c)+buildingPane(-201,-126,112,121,bright)+buildingPane(92,-126,111,121,bright)+
    buildingPane(-74,-129,147,128,false)+ln(0,-121,0,-8,navy,5)+ln(12,-78,12,-48,white,3)+items+
    rr(-251,-209,502,59,c)+text(0,-168,short(o.name,17),o.name.length>13?24:30,white,700)+
    all(16,i=>rr(-255+32*i,-151,32,27,i%2?c:'#fff5d7',4))+use('shrub',182,2,.94);
 }
 function residential(o,n){
   const walls=choose(['#e3caad','#f0e1cc','#c1d1d7','#d7b697','#eac2bb'],n),roof=choose(['#68414a','#365259','#713932','#32455c'],n>>2);
   let place=o.name.split(' · ')[0].split('·')[0];
   return use('tree',182,1,1.35)+rr(-233,-272,466,271,tint(walls))+rr(-232,-268,464,268,useColor('smalltiles'))+
    path('M-263 -265L-130 -350L139 -350L266 -265Z',tint(roof))+rr(-263,-267,530,11,navy)+
    all(3,j=>buildingPane(-210+149*j,-233,112,73,bright&&n%3!==j))+rr(-244,-148,487,10,metal)+
    rr(-224,-190,434,45,useColor('ribs'))+rr(-57,-130,119,123,navy)+rr(-48,-125,99,116,tint('#996143'))+rr(-40,-120,79,75,useColor('ribs'))+rr(31,-57,6,25,metal,3)+
    buildingPane(-199,-103,113,82,bright)+buildingPane(92,-103,113,82,false)+rr(-96,-11,188,11,metal)+
    rr(147,-83,113,83,tint('#8e9092'))+rr(142,-86,123,6,metal)+rr(157,-75,93,38,navy,3)+
    text(203,-50,short(place,8),place.length>5?10.8:16,white,600)+
    use('shrub',-246,0,1.36)+use('shrub',227,0,.96)+use('elm',-260,2,1.05);
 }
  function bookfront(){
  const pine=tint('#105154'), spruce=tint('#2b7371'), trim=tint('#f8dfa5'), walnut=tint('#704132'),brown=tint('#a5653b');
  const covers=['#efa048','#389e92','#f8e6b5','#bf5863','#664160','#4873a1','#dfa252','#fff5df','#94ad95'];
  const rack=(x,code)=>at(x,-138,rr(-70,-5,140,128,walnut,2)+rr(-65,0,130,116,useColor('shoplight'),1)+
    all(3,j=>at(-61,j*35+32,all(13,i=>{
     const id=i*19+j*7+code,h=16+(id*13)%13;
     return at(i*9.5,0,rr(0,-h,8,h,tint(covers[id%9]),.65)+rr(.8,3-h,6.4,1.5,trim)+rr(1,-5,6,1.2,trim),1,i===12?-9:0);
    })+rr(-4,0,130,4,brown)+rr(-4,4,130,2,walnut)))+rr(-66,109,132,9,brown)+
    op(.17,path('M-32 0H16L-28 113H-64V92ZM30 0H47L1 113H-16Z','#fff'))+rr(-3,0,6,116,pine));
  const openBook=path('M0 12Q-10 4-26 6V-16Q-12-18 0-11Q13-18 26-16V6Q10 4 0 12Z',trim)+
    ln(0,-11,0,10,pine,2.5)+stroke('M-31-10V11Q-10 9 0 17Q10 9 31 11V-10',trim,2.6)+path('M15-19V-3L18-6L21-3V-19Z','#cb5652');
  const sill=rr(-240,-292,480,289,tint('#e6b896'))+rr(-240,-292,480,289,useColor('smalltiles'))+
    rr(-250,-301,500,13,walnut)+rr(-248,-299,496,3,brown)+
    all(5,i=>at(-184+92*i,-282,rr(-33,0,66,49,walnut,4)+buildingPane(-30,3,60,45,true)+rr(-2,3,4,45,brown)+rr(-38,46,76,6,brown,1)))+
    rr(-242,-227,484,226,pine)+rr(-238,-219,476,53,spruce)+
    rr(-235,-217,470,1.5,trim)+rr(-235,-171,470,1.5,trim)+
    text(22,-184,'街角书店',30,trim,700,'letter-spacing="6"')+at(-81,-194,openBook,.87)+
    bothSides()+rack(-148,65)+rack(148,82)+rr(-65,-148,130,146,brown)+rr(-58,-143,116,134,walnut)+
    buildingPane(-52,-136,104,120,true)+rr(-4,-139,8,128,brown)+rr(-56,-106,112,4,brown)+
    rr(-16,-81,5,23,trim,2)+rr(11,-81,5,23,trim,2)+rr(-82,-7,164,7,metal)+rr(-95,-3,190,6,metal);
  function bothSides(){return [-1,1].map(a=>at(169*a,-193,ln(-47,0,-10,0,trim,1.5)+ln(10,0,47,0,trim,1.5)+path('M0-6L5 0L0 6L-5 0Z',trim))).join('')}
  const awning=all(19,i=>at(-247+i*26,-167,rr(0,0,26,29,i%2?tint('#c95d45'):tint('#fff2ce'),4)+rr(0,0,26,19,i%2?tint('#e47856'):tint('#ffe7ac'))));
  const stand=at(99,-1,path('M-27 0L-18-72H25L32 0H25L18-9H-17L-21 0Z',walnut)+rr(-21,-68,43,56,spruce,2)+
    at(0,-50,openBook,.49)+text(0,-23,'新刊',13,trim,650));
  const basket=rr(-22,-18,44,20,walnut,4)+all(13,i=>circ(-21+3.5*i,-18-i*73%27,7,[leaf1,leaf2,leaf3][i%3]))+all(7,i=>circ(-21+6.5*i,-18-i*73%22,3.7,i%2?'#ffa4aa':lit));
  return use('elm',243,2,1.13)+sill+awning+stand+at(223,1,basket)+at(-230,1,basket)+use('shrub',-274,4,.7);
 }
 // A trip between the park and the bridge shows it at the actual bridge stop.
 const bridgeSite=['chitose-bridge','city-park'].find(id=>id===A.id||id===B.id);
 function terminal(o){
  if(o.id==='minami-ikebukuro-park')return emmaPark();
  if(o.id==='bookshop')return bookfront();
  const n=hash(o.id),b=o.id;
  if(b==='soyo-house'||b.startsWith('soyo-house-'))return homeTower();
  if(b==='shikine-nobushi'||b==='takeshiba-pier')return rr(-244,-11,513,18,tint('#959b99'))+
    rr(-134,-93,254,84,metal,3)+rr(-152,-107,286,17,tint('#266590'),3)+all(6,i=>glassPanel(-117+i*39,-74,33,60))+
    rr(-127,-146,234,39,navy,2)+text(-10,-118,b==='shikine-nobushi'?'野伏港　式根岛':'东京　竹芝',22,white,700)+
    all(4,i=>rr(-206+i*136,-22,14,26,ink,4)+rr(-208+i*136,-25,18,6,lit,2))+
    rr(170,-142,4,136,metal)+path('M174 -142L235 -127 174 -114Z',tint('#e95d49'));
  if(b==='fortune-kiosk')return tickets();
  if(b==='edogawa-music'||b==='ring-entrance') return musicFront(o);
  if(b==='chitose-bridge')return at(0,0,bridge(),1.12);
  if(b==='observation-roof')return station(o,'tower');
  if(b==='london-big-ben')return bigBen();
  if(b==='london-tower-bridge')return towerBridge();
  if(b==='london-eye')return londonWheel();
  if(b==='paris-eiffel')return eiffel();
  if(b==='paris-arc')return parisArch();
  if(b==='beijing-temple-of-heaven')return heaven();
  if(b==='beijing-cbd')return guomao();
  if(b==='moscow-st-basils')return basil();
  if(b==='moscow-bolshoi')return theatre();
  if(b==='gate')return gateScene(o);
  if(b==='city-park')return (bridgeSite===b?at(90,0,bridge(),.46):'')+parkScene(o,n);
  if(o.kind==='airport'&&o.icon!=='train')return airport(o);
  if(o.kind==='station'||o.icon==='train')return station(o);
  if(o.kind==='park'||/公园|森林|观景台|山顶|山间|海德/.test(o.name))return parkScene(o,n);
  if(o.kind==='shop'||/馆|店|市场|乐器|咖啡|街区/.test(o.name))return shopScene(o,n);
  if(o.kind==='school'||/校园|大学|学院|高中|学园|研究|学部/.test(o.name))return gateScene(o);
  if(o.kind==='home'||o.kind==='room'||/住宅|家|公寓|实验室/.test(o.name))return residential(o,n);
  return broadBlock(n,tint(choose(['#e6d5c1','#c7c9ca','#adb5b5','#d19d86'],n)))+
   rr(-184,-175,368,49,navy)+text(0,-143,short(o.name,15),23,white,700)+buildingPane(-77,-117,144,112,bright)+use('tree',242,1,1.09)+use('shrub',-223,2,1.3);
 }
 function seated(){
   return fade(clip(rr(-38,-114,75,48,navy,4),getSprite('front',0,-20,95)),[0,0,1,1,0,0],[0,boarded,.15,.83,alighted,1]);
 }
 function roadWheel(x,y,s=1){
   return at(x,y,wheel(28,true),s)
 }
 function glassPanel(x,y,w,h){
   return rr(x,y,w,h,useColor('glass'),6)+path(`M${x+7} ${y+3}h${w*.27}l${-w*.16} ${h-7}h${-w*.17}Z`,sky,'opacity=".18"')
 }
 function omni(){
   const red=tint(izu?'#fff7de':london?'#e53831':'#278aa4'),roof=tint(izu?'#116d71':london?'#ae2326':'#1f6e82'),cab=london?-215:-139;
   let row=all(6,i=>glassPanel(-195+i*67,0,62,65));
   return el(0,-2,214,13,useColor('shadow'))+
    rr(-207,cab,416,-cab-24,red,19)+rr(-207,-46,414,26,roof,7)+rr(-208,cab+7,416,6,roof,3)+
    rr(-201,cab+18,406,-cab-64,'#222d3a',8)+
    (london?at(0,-191,row)+rr(-210,-125,422,19,red,4)+
     rr(-140,-129,208,26,'#f6d283',4)+text(-37,-112,'RIVERSIDE',13,navy,800,'letter-spacing="3"'):'')+
    at(0,-101,row)+
    rr(-209,-45,417,13,red,1)+rr(78,-101,57,81,navy,4)+rr(82,-98,22,70,useColor('frontage'),3)+rr(108,-98,22,70,useColor('frontage'),3)+
    rr(150,cab+15,50,22,'#192339',3)+text(175,cab+31,izu?(B.id==='shikine-nobushi'?'野伏港':'弦卷家'):london?'CITY':'BUS',13,lit,700)+
    (izu?ln(180,cab+3,180,cab-33,navy,2)+path('M180 -172L139 -164L180 -153Z',roof)+
      circ(167,-163,5,lit)+ln(-202,-48,75,-48,tint('#edae4a'),3)+text(-22,-27,'TSURUMAKI',11,lit,700,'letter-spacing="3"'):'')+
    at(-34,london?-131:-41,seated(),.51)+ln(-64,london?-129:-40,-1,london?-129:-40,navy,6)+
    rr(-174,-37,69,21,navy,8)+rr(104,-37,73,21,navy,8)+roadWheel(-139,-28)+roadWheel(146,-28)+rr(-209,-32,8,9,'#ff794a',3)+rr(198,-35,11,9,lit,3)+
    rr(203,-24,10,8,navy,3)+stroke('M208 -109h10v14',navy,4)+rr(214,-103,8,16,navy,3)+ln(-197,cab+5,186,cab+5,white,1.2)
 }
 function tram(){
   return el(0,-7,351,15,useColor('shadow'))+rr(-324,-43,619,23,navy,4)+
    all(4,i=>at(-262+166*i,-20,circ(-9,0,15,navy)+circ(9,0,15,navy)+rr(-22,-8,44,18,ink,5)))+
    stroke('M-97 -171L-40 -205L-102 -240H-47M-137 -240H-100',ink,5)+
    rr(-271,-183,113,23,metal,7)+rr(-266,-179,97,7,useColor('ribs'))+rr(103,-183,96,23,metal,8)+
    path('M-350 -174H275Q306 -174 313 -136L333 -63Q334 -39 312 -33H-350Z',useColor('silver'))+
    path('M244 -164H282Q300 -156 305 -128L318 -81L251 -82Z',navy)+
    path('M261 -145L294 -145L309 -93L261 -93Z',useColor('pane'))+rr(-347,-151,591,73,navy,6)+
    all(7,i=>glassPanel(-337+i*82,-146,76,65))+
    rr(-350,-75,671,25,tint('#258764'))+rr(-350,-75,670,5,'#d0e873')+
    [0,1,2].map(j=>at(-253+j*164,-38,rr(-5,-122,77,121,metal,3)+rr(-4,-117,74,113,near,4)+
      glassPanel(0,-114,30,68)+glassPanel(35,-114,30,68)+rr(32,-112,2,105,metal)+rr(-5,-37,77,25,tint('#258764'))+rr(-5,-37,77,6,'#d0e873'))).join('')+
    rr(-356,-186,14,148,navy,4)+at(-47,-82,seated(),.55)+rr(-88,-84,75,7,navy)+
    rr(159,-148,74,21,'#19263a',2)+text(196,-133,short(abridge(B),5),12,lit)+
    rr(262,-68,41,8,lit,4)+rr(312,-65,9,10,lit,4)+rr(277,-39,34,11,navy,2)+
    ln(-341,-165,264,-165,white,2)+ln(-343,-47,313,-47,near,1.5);
 }
 function car(){
  const c=tint(A.region==='beijing'?'#2a8a88':'#2f4f72');
  return el(0,-2,165,14,useColor('shadow'))+
   path('M-161 -40L-147 -74L-108 -81L-67 -128Q-15 -140 43 -127L90 -83L145 -71Q167 -69 168 -31L151 -19H-157Z',c)+
   path('M-103 -80L-63 -121Q-2 -131 39 -120L83 -78Z',useColor('glass'))+
   at(-43,-83,seated(),.39)+ln(-9,-127,-9,-77,c,7)+ln(-99,-80,84,-78,c,4)+
   path('M-155 -68Q-35 -82 130 -69L152 -58L150 -41L-153 -44Z',tint('#f4b744'))+
   rr(-43,-143,52,14,lit,4)+text(-17,-132,'TAXI',10,navy,800)+
   rr(-71,-69,15,4,navy,1)+rr(5,-69,15,4,navy,1)+rr(134,-62,31,9,'#fff1bd',4)+
   rr(-159,-59,16,11,'#ff7655',4)+rr(-167,-33,332,8,ink,3)+
   roadWheel(-110,-25,.9)+roadWheel(110,-25,.9)+
   (bright?path('M162 -61L387 -42V-6L162 -54Z',lit,'opacity=".18"'):'');
 }
 function ferry(){
   return move(
    path('M-212 -54H254L206 -2H-157Z',tint('#174368'))+
    path('M-189 -57L-171 -125L109 -125L183 -57Z',white)+
    rr(-183,-125,306,10,tint('#e65938'),4)+rr(-143,-153,71,27,navy,3)+rr(-143,-151,71,9,tint('#e55b39'),3)+
    path('M-18 -122V-168H85L111 -122Z',metal)+rr(-28,-173,113,6,white)+
    all(3,j=>glassPanel(-11+j*32,-161,29,28))+all(6,j=>glassPanel(-165+j*51,-110,46,45))+
    at(12,-67,seated(),.39)+
    ln(24,-173,24,-213,navy,3)+ln(5,-198,44,-198,navy,3)+
    ln(-206,-76,-206,-53,paper,3)+ln(-206,-76,237,-76,paper,2)+ln(237,-76,237,-53,paper,3)+
    rr(-214,-60,469,9,white,3)+rr(-157,-23,370,5,tint('#db573e'))+
    text(153,-32,izu?'IZU':'RIVER',13,white,700,'letter-spacing="3"')+
    path('M-402 7Q-206 0 -183 -15Q-120 -2 130 -4Q228 -4 249 -31Q246 -14 218 -7L206 9Z',white,'opacity=".78"'),
     ['0 1','0 -5','0 1'],null,3.1);
 }
 function jet(){
   let whiteJet=night?'#e9eaf9':'#fffefa',belly=tint('#9cb6c8'),paint=tint('#157b91');
   const gear=rr(-124,9,7,23,navy,2)+rr(113,7,6,24,navy,2)+circ(-126,33,9,navy)+circ(-113,33,9,navy)+circ(117,34,7,navy);
   return fade(gear,[1,1,0,0,1,1],[0,.235,.268,.696,.732,1])+
    path('M-188 -19L-230 -115L-193 -114Q-161 -80 -130 -38L-79 -24Z',paint)+
    path('M-214 -84L-161 -57L-151 -44L-210 -68Z',whiteJet)+
    path('M-42 -15L-149 -83L-122 -84L39 -23Z',belly)+
    path('M-224 -26Q-120 -36 73 -34Q139 -36 159 -16Q185 -3 188 8Q174 27 86 24L-83 19Q-176 14 -224 -14Z',whiteJet)+
    path('M-213 -14Q-147 3 -64 3H184Q190 15 150 20Q122 27 4 22L-85 19Q-176 14 -215 -12Z',belly)+
    path('M-217 -23L-170 -23L-110 11Q-164 7 -217 -14Z',paint)+
    path('M130 -26L151 -20L165 -9H142Z',navy)+ln(150,-20,156,-10,whiteJet,1.5)+
    all(29,j=>rr(-118+j*8,-14,4.5,7,tint('#214358'),2))+
    rr(-144,-22,9,23,metal,2)+rr(117,-23,10,22,metal,2)+text(66,-19,'PACIFIC',9,paint,800,'letter-spacing="2"')+
    path('M-219 -17L-256 -42L-235 -44L-166 -16Z',belly)+
    path('M-20 -2L-145 63L-176 64L-54 -2Z',tint('#647f99'))+
    path('M-43 -3L44 -2L-145 61L-169 61Z',whiteJet)+
    path('M-169 61L-183 35L-182 28L-145 61Z',paint)+
    path('M-64 18L-39 5L-10 5L-10 28Z',navy)+rr(-55,15,68,28,paint,13)+el(7,29,9,14,metal)+el(10,29,7,11,navy)+
    ln(-45,20,-8,20,sky,2)+fade(circ(-171,58,5,'#ff7253'),[.2,1,.2],null,1.55);
 }
 function inside(){
   const seat=air?'#173751':train?'#286762':bus?'#343f75':'#4f4650';
   let wall=air?tint('#d8dcdf'):train?tint('#d4d0c2'):bus?tint('#374568'):tint('#51465a');
   let frame,windowScene,seatDetails='';
   if(air){
     let planeView=rr(0,0,1200,640,useColor('sky'))+
      (wet?'':circ(792,174,130,useColor('sunlight'))+circ(792,174,33,sun))+
      drift(-398,0,all(6,j=>use('cloud',j*340-100,294+45*(j%3),1.15)))+
      path('M400 428L861 264L913 197L927 192L902 271L655 476Z',metal)+
      path('M912 197L927 192L902 271L862 263Z','#2a8e9d')+
      stroke('M428 428L877 270M718 363L781 361M623 387L661 412',near,2)+
      drift(-512,0,all(7,j=>use('plume',j*312-90,477+27*(j%3),1.25)));
     frame=rr(0,0,1200,640,wall)+all(3,j=>{let x=555+(j-1)*536;
      return rr(x-46,20,489,571,metal,202)+rr(x-25,39,446,530,near,182)+rr(x-10,59,416,488,ink,159)+
        clip(rr(x,69,396,468,navy,151),planeView)+rr(x+155,36,90,9,ink,4);
     })+ln(0,599,1200,599,near,4)+rr(0,606,1200,34,tint('#8e9ba9'));
   }else{
     windowScene=rr(0,0,1200,640,useColor('sky'))+farScene()+river(412,180)+
       (london?drift(-412,0,at(933,418,londonWheel(),1.17)):train?'':A.region==='beijing'?drift(-406,0,at(962,418,guomao(),.66)):'')+
       drift(-1360,0,all(10,j=>lamp(j*290,505,.98)+use('shrub',j*293,526,1.7)))+
       ((rain||snow)?drizzle():'');
     frame=rr(0,0,1200,640,wall)+rr(100,29,1060,530,navy,51)+clip(rr(112,42,1035,500,navy,40),windowScene)+rr(974,33,19,510,ink)+
       rr(974,34,5,510,metal)+rr(92,550,1081,17,metal,7)+
       op(.14,path('M636 48H721L524 539H445Z M765 48H783L590 539H569Z',white));
     if(train)seatDetails=ln(0,46,1200,46,metal,13)+all(4,i=>at(196+i*252,46,
      turn(rr(-6,1,12,63,metal,4)+stroke('M-5 55L-25 96Q-27 105 -16 105H18Q27 106 22 95L5 55Z',paper,8),[-5,5,-5],0,0,3.1)));
     if(bus)seatDetails=ln(948,0,948,640,'#eeb853',14)+ln(944,0,944,640,'#ffdf81',2)+ln(32,50,1170,50,'#deb449',7)+rr(929,287,38,66,navy,12)+rr(938,298,19,38,'#de503c',9);
   }
   const ceiling=rr(0,-1700,1200,1702,wall)+rr(0,-118,1200,76,near)+rr(0,-118,1200,9,navy)+
     all(6,i=>rr(i*220+4,-103,190,46,metal,9)+rr(i*220+9,-97,180,34,white,7));
   return ceiling+rr(0,638,1200,1500,seat)+frame+seatDetails+
    passenger(seat)+
    (air?rr(995,282,235,410,seat,61)+rr(991,258,243,131,white,48):'')+
    op(.095,rr(0,-1700,1200,3600,sky));
 }
 function doorwayScene(){
   const wall=tint('#f7e7cd'), timber=tint('#97624d'), frame=tint('#5a3d3b');
   const panels=all(10,i=>at(180*i,0,rr(0,-1250,5,1750,timber)+rr(9,370,160,95,wall,4)+
     rr(24,385,130,65,tint('#eddbb9'),3)+rr(0,502,176,4,frame)));
   const door=(x,label)=>at(x,0,rr(-108,126,216,375,frame,5)+rr(-99,135,198,365,timber)+
     rr(-83,147,166,178,navy,5)+rr(-77,153,154,166,vwin,3)+
     path('M-77 231L-4 153H43L-77 276Z',white,'opacity=".35"')+
     rr(-83,340,166,145,frame,3)+rr(-80,343,160,139,timber,3)+
     rr(55,325,13,47,metal,4)+rr(31,343,35,7,amber,3)+
     rr(-118,76,236,40,ink,6)+text(0,103,short(label,11),20,paper));
   const start=reverse?-240:0, end=reverse?0:-240;
   const hall=panels+door(458,reverse?B.name:A.name)+door(973,reverse?A.name:B.name)+
     rr(634,177,161,115,frame,4)+rr(643,186,143,97,paper)+rr(652,194,125,80,sky)+
     path('M652 258L686 227L721 251L748 217L777 244V274H652Z',leaf2)+circ(685,211,12,amber);
   return g(rr(-50,-1800,1500,2300,wall)+rr(0,355,1200,145,timber)+rr(0,500,1200,2000,tint('#bc896a'))+
     all(22,i=>rr(0,522+i*54,1200,2,timber))+
     move(hall,[start,start,end,end].map(v=>v+' 0'),[0,walkBegin,walkEnd,1])+streetTraveler(),'data-passage="true"');
 }
 function streetScene(){
  const length=walk?1610:bike?cycleDistance:boat?2210:air?2940:2740;
  const key=walk||bike?[0,walkBegin,walkEnd,1]:[0,.104,.205,.796,.899,1];
  const pct=walk||bike?[0,0,1,1]:[0,.018,.109,.892,.981,1];
  const pan=(z,s=1)=>move(z,pct.map(t=>Math.round(-s*length*(reverse?1-t:t))+' 0'),key);
  let figure;
  if(walk||bike){
   figure=walk?streetTraveler():drawBicycle({
     rig:skin.rig, vector:skin.vector, reverse, duration:D, start:walkBegin, end:walkEnd,
     g,at,flip,op,el,circ,rr,path,stroke,ln,move,turn,animate,fade,clip,use,atRest,expressArrival,night,
   });
  }else if(air){
    const plane=turn(jet(),[0,0,-12,-11,-2,2,-3,0,0],0,0,D,[0,.14,.21,.27,.44,.635,.747,.835,1]);
    figure=fade(el(557,525,215,13,useColor('shadow')),[.95,.94,0,0,.89,.97],[0,.175,.25,.723,.837,1])+
      move(plane,['453 483','528 483','575 436','616 258','623 203','595 194','595 318','608 459','631 483','673 483'],[0,.17,.232,.329,.403,.61,.708,.805,.832,1]);
  }else{
    const vehicle=bus?omni():train?tram():boat?ferry():car();
    figure=move(at(0,boat?538:train?550:566,vehicle,train?.94:bus?1.02:taxi?1.18:1.13),['503 0','554 0','589 0','638 0','677 0'],[0,.19,.48,.81,1]);
    if(!boat)figure=fade(g(figure,'data-role="vehicle"'),[0,0,1,1,0,0],[0,boarded,.171,.81,alighted,1]);
  }
  let people = { road: '', platform: '' };
  const hasAtlas = !campus && !!atlas && !atlas.startsWith('data:image/gif;');
  if (!campus || Object.keys(residents).length) {
    if (hasAtlas) defs += '<image id="pedestrian-atlas" width="1536" height="1024" xlink:href="'+esc(atlas)+'"/>';
    people = streetCast({
      from:A, to:B, mode, mood, day, seed, length, duration:D, reverse, start:walkBegin, end:walkEnd,
      hasAtlas, campus, residents, esc, g, at, el, circ, path, stroke, rr, flip, clip, use, fade, move, turn,
    });
  }
  if (izu && (boat || bus || walk || bike)) return drawIslandJourney({
    A, B, boat, bus, reverse, length, people, figure, pan, skyLayer, drizzle, platform, passenger,
    rr, circ, el, path, stroke, ln, g, at, op, flip, use, text, all, adopt, useColor, clip, pattern,
    move, fade, turn, drift, tint, tone, bright, night, gold, snow, wet, ink, navy, metal, white,
    leaf1, leaf2, leaf3, leaf4, lit, sky, sun, cloud, horizon, near, mid, far, deep, paper, vwin,
    gradient:(id,stops)=>{defs+=grad(id,stops)},
  });
  if (campus && (walk || bike)) return drawCampusYard({
    campus, length, reverse, students, people, figure, pan, skyLayer, drizzle, lamp,
    rr, circ, el, path, stroke, ln, g, at, op, flip, use, text, all, adopt, useColor, esc,
    move, fade, tint, tone, bright, night, gold, snow, wet, ink, navy, metal, white, leaf1, leaf2, leaf3, leaf4, lit,
  });
  const start=A.id==='soyo-house'?398:walk||bike?478:510, end=walk||bike?746:695;
  const baseline=walk||bike?496:boat?416:air?405:train?425:431;
  const anchor=(o,x)=>{
   let unit=1;
   if(!walk&&!bike&&!air)unit=.79;
   if(air)unit=.92;
   if(o.id==='emma-yuki-home'&&x>length+685)x-=75;if(o.id==='amaori-family-home'&&x>length+685)x-=68;return at(x,baseline,terminal(o),unit)
  };
  let midNodes='';
  if(!air&& !boat){
   if(A.region==='tokyo'){
    // A landmark fixed at an endpoint must not slide past a second copy in parallax.
    if(walk||bike){
      if(!bridgeSite)midNodes=at(962,420,bridge(),.85);
    }else midNodes=all(4,i=>at(1067+i*172,423,buildingBlock(i),.67));
   }else if(A.region==='london'){
    midNodes=at(1350,417,londonWheel(),1.08)+all(6,i=>at(983+144*i,422,buildingBlock(i),.68));
   }else midNodes=all(7,i=>at(877+i*151,420,buildingBlock(i),.63));
  }
  if(boat)midNodes=at(1234,423,londonWheel(),1.05);
  let city=farScene()+pan(midNodes,.6)+drift(-174,0,river(416,109));
  if(air)city=op(.4,hills())+pan(at(307,399,tokyoSpire(),.94)+urban(133,-23,22,125,.78)+at(length+293,416,hills(),.78),.9)+rr(0,402,1200,238,pool);
  let bed=boat?'':air?rr(0,406,1200,234,tint('#9daba5'))+rr(0,449,1200,191,tint('#56677b'))+
    rr(0,451,1200,5,metal)+rr(0,545,1200,7,metal)+rr(0,596,1200,6,lit):
    rr(0,baseline-4,1200,645-baseline,useColor('walkway'))+rr(0,baseline-5,1200,8,ink)+rr(0,baseline-6,1200,2,metal);
  if(boat)bed=drift(-207,0,river(411,229));
  let line='';
  if(walk||bike){
    line=rr(0,496,length+1240,144,useColor('street'))+rr(0,587,length+1240,8,metal)+rr(0,595,length+1240,45,ink)+
     rr(0,597,length+1240,5,near)+rr(0,618,length+1240,3,metal)+
     all(21,i=>rr(i*156,604,98,3,mid,1));
  } else if(air){
    line=all(29,i=>rr(i*180,513,97,11,white)+rr(i*180,570,67,4,metal)+circ(i*180+90,461,5,lit)+circ(i*180+90,461,13,useColor('lamp')));
  } else if(train){
    line=rr(0,495,length+1260,160,ink)+all(57,i=>path(`M${i*76} 506h27l-15 74h-31Z`,near))+
     [518,548].map(y=>rr(0,y,length+1260,15,navy)+rr(0,y,length+1260,6,metal)).join('')+rr(0,589,length+1260,12,near);
  } else if(!boat)line=rr(0,478,length+1260,170,tint('#626e83'))+
    rr(0,469,length+1260,8,white)+rr(0,492,length+1260,3,lit)+rr(0,498,length+1260,3,lit)+
    all(25,i=>rr(i*192,591,108,7,metal));
  else line=all(57,i=>el(i*71,501+(i*797)%116,20+i%5*7,1.8,i%3?metal:mid,'opacity=".51"'));
  let nodes='';
  if(!air&&!boat){
   const n=walk?3:5;
   const interval=(length-692)/(n-1);
   nodes+=all(n,i=>{let x=Math.round(904+i*interval);
      return use(inBloom&&i%2===0?'flowering-tree':i%2===0?'tree':'elm',x,baseline,i%2===0?1.04:1.22)+
       use('shrub',x-83,baseline-1,.95)+use('shrub',x-22,baseline-1,.7)+(i===n-1?'':lamp(x+141,baseline,.89))
    })+use('elm',-1,baseline,1.54)+use('tree',length+1180,baseline,1.47);
   if(A.region==='tokyo')nodes+=all(Math.ceil((length+1200)/683),j=>cables(92+j*683,baseline,683,1.06));
  }
  nodes+=reverse?anchor(B,455)+anchor(A,length+735):anchor(A,start)+anchor(B,length+end);
  if(air){
    const wall=hasRunway(A)?'':at(180,410,runwayMarker(abridge(A)));
    nodes+=wall+(hasRunway(B)?'':at(length+909,410,runwayMarker(abridge(B))));
  }
  // The arch and park are open at street level, unlike a solid facade.
  const railStart=(reverse?B:A).id===bridgeSite?0:570;
  const railEnd=length+((reverse?A:B).id===bridgeSite?1200:890);
  let rail=(walk||bike)?waterFence(railStart,431,railEnd-railStart):train?rr(0,313,length+1400,4,navy)+all(7,i=>rr(i*673+55,177,11,248,ink)+rr(i*673+26,296,143,7,ink)+
    stroke(`M${i*673+55} 193q291 117 673 0L${(i+1)*673+55} 196`,ink,2)):'';
  let front='';
  if(!air&&!boat){
    if(!walk&&!bike)front=all(7,i=>rr(i*735,593,477,9,ink,2)+all(5,j=>rr(i*735+j*118,591,7,49,ink)));
    if(walk||bike)front+=use('tree',-18,673,2.24)+use('elm',Math.round(length*1.36)+1257,677,2.2);
  }
  if(boat)front=all(22,i=>el(170*i,588+(i*319)%52,52,2,white,'opacity=".65"'));
  const ground=rr(0,639,1200,1500,useColor('foreground'))+
    (walk||bike ? rr(0,739,1200,9,near)+rr(0,746,1200,4,metal)+
      pan(all(22,i=>rr(i*295,690,183,6,metal,2,'opacity=".22"'))+
        rr(0,845,6100,800,leaf4)+all(33,i=>use('shrub',-138+i*185,845,1.96+(i*31%16)/14))+
        rr(0,936,6400,700,leaf3)+all(26,i=>use('shrub',-133+i*234,936,2.7+(i*97%14)/9)),1.36) :
      op(.6,rr(0,640,1200,480,useColor('street'))));
  const pavement=city+bed+pan(rail+line+nodes+people.road);
  const street=skyLayer()+ground+(walk||bike?pavement:clip(rr(0,-1700,1200,2340,white),pavement))+
    (gold?circ(804,153,260,useColor('glare')):'')+
    (rain&&!boat?pan(op(.5,all(41,i=>el(i*115,516+i*13%88,47,1.6,metal)))):'')+
    figure+pan(front,1.36)+(air?fade(drizzle(),[1,1,0,0,1,1],[0,.19,.31,.71,.87,1]):drizzle());
  const inset=walk||bike?'':fade(inside(),[0,0,1,1,0,0],[0,.382,.408,.61,.636,1]);
  return street+inset+(walk||bike?'':platform(people.platform));
 }
 function hasRunway(o){return o.kind==='airport'&&o.icon!=='train'}
 function runwayMarker(name){return rr(-80,-68,160,54,navy,5)+text(0,-34,short(name,10),17,white,700)}
 function buildingBlock(i){
  let width=212,h=130+(i*79)%103,c=choose([tint('#b68777'),tint('#e0b599'),tint('#ceaa90')],i);
  return rr(-110,-h,width,h,c)+rr(-116,-h-12,width+14,15,metal)+rr(-65,-h-49,32,44,c)+
   all(4,k=>all(3,j=>rr(-92+k*48,-h+19+j*43,27,32,bright&&j%2===1?lit:near,5)+rr(-95+k*48,-h+49+j*43,33,5,metal)));
 }
 prepareTraveler();
 return scoped(passage?doorwayScene():streetScene());
}
