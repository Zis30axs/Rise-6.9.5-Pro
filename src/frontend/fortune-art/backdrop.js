/* Illustrated night market backdrop; dynamically composed vector painting. */
export const artLane = () => {
let seed=81727;
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const fix=(v)=>Math.round(v*10)/10;
const pts=(p)=>p.map(x=>x.map(fix).join(',')).join(' ');
const pg=(p,f,a=1,s='',w=1)=>'<polygon points="'+pts(p)+'" fill="'+f+'" opacity="'+fix(a*100)/100+'"'+(s?' stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round"':'')+'/>';
const path=(d,f='none',s='none',w=1,a=1)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" opacity="'+fix(a*100)/100+'" stroke-linecap="round" stroke-linejoin="round"/>';
const line=(x1,y1,x2,y2,c,w=1,a=1)=>path('M'+fix(x1)+' '+fix(y1)+'L'+fix(x2)+' '+fix(y2),'none',c,w,a);
const el=(x,y,rx,ry,f,a=1)=>'<ellipse cx="'+fix(x)+'" cy="'+fix(y)+'" rx="'+fix(rx)+'" ry="'+fix(ry)+'" fill="'+f+'" opacity="'+fix(a*100)/100+'"/>';
const re=(x,y,w,h,f,a=1)=>'<rect x="'+fix(x)+'" y="'+fix(y)+'" width="'+fix(w)+'" height="'+fix(h)+'" fill="'+f+'" opacity="'+fix(a*100)/100+'"/>';
const grad=(id,stops,coords='x1="0" y1="0" x2="0" y2="1"')=>'<linearGradient id="lane'+id+'" '+coords+'>'+stops.map(z=>'<stop offset="'+z[0]+'" style="stop-color:'+z[1]+'"'+(z.length>2?' stop-opacity="'+z[2]+'"':'')+'/>').join('')+'</linearGradient>';
const radial=(id,c)=>'<radialGradient id="lane'+id+'"><stop offset="0" stop-color="'+c+'" stop-opacity=".8"/><stop offset=".3" stop-color="'+c+'" stop-opacity=".31"/><stop offset=".67" stop-color="'+c+'" stop-opacity=".09"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient>';
const url=(id)=>'url(#lane'+id+')';
let s='<defs>'+
grad('Sky',[[0,'var(--fk-sky0,#10172f)'],[.25,'var(--fk-sky1,#202c58)'],[.4,'var(--fk-sky2,#3e4e80)'],[.57,'var(--fk-sky3,#5475a0)'],[.72,'#354b75'],[1,'#242d52']])+
grad('Street',[[0,'#4d6684'],[.25,'#263e5a'],[.62,'#222d47'],[1,'#101b2a']])+
grad('LShop',[[0,'#1b2339'],[.45,'#313443'],[1,'#4c506b']],'x1="0" y1="0" x2="1" y2="0"')+
grad('RShop',[[0,'#4a4b69'],[.48,'#393948'],[1,'#1a2338']],'x1="0" y1="0" x2="1" y2="0"')+
grad('Roof',[[0,'#131a30'],[.55,'#1d293f'],[1,'#314159']])+
grad('Glass',[[0,'#ffdb83'],[.28,'#e9a662'],[.65,'#a76650'],[1,'#3d3b47']])+
grad('BlueGlass',[[0,'#9dd3ca'],[.28,'#66a5ad'],[.75,'#395b71'],[1,'#32334e']])+
grad('Glass2',[[0,'#ffc673'],[.45,'#b67355'],[1,'#3e3c51']])+
grad('WetGlow',[[0,'#df9e65',.64],[.3,'#dd8462',.35],[1,'#e9ab73',0]])+
grad('WetNeon',[[0,'#81c3c1',.59],[.35,'#54abb8',.31],[1,'#4e9aac',0]])+
grad('Lantern',[[0,'#ff8c6a'],[.3,'#dc674d'],[.8,'#af4447'],[1,'#853741']])+
grad('Tower',[[0,'#e7a490'],[.65,'#c2828e'],[1,'#766c90']])+
radial('Haze','#a6a6d5')+radial('Light','#f9b370')+radial('Ice','#58c0c9')+radial('TowerHalo','#f89579')+
'</defs><g aria-hidden="true">'+re(0,0,2240,1350,url('Sky'));
s+=el(1089,500,930,435,url('Haze'),.42);
s+=el(1089,541,560,103,url('Light'),.17);
[[200,295,660,11],[1320,328,870,11],[1260,407,913,8],[650,363,888,13],[1644,260,568,16],[450,237,540,15],[810,435,650,8]].forEach(([x,y,w,h],i)=>{
 s+=path('M'+(x-w/2)+' '+y+' Q'+x+' '+(y+h*1.1)+' '+(x+w/2)+' '+(y-9)+' Q'+(x+w*.17)+' '+(y+h)+' '+(x+w*.06)+' '+(y+h*1.7)+' Q'+(x-w*.21)+' '+(y+h*1.8)+' '+(x-w/2)+' '+y+'Z',i%2?'#7c82ac':'#3c4b78','none',1,.14+i*.024);
});
for(let i=0;i<122;i++){
 const x=r()*2240,y=78+r()*384,a=(r()*.33+.16)*(1-y/648), rad=r()<.93?r()*.82+.28:1.35;
 s+=el(x,y,rad,rad,'#d3dbed',a);
 if(rad>1.2&&r()<.6)s+=line(x-3,y,x+3,y,'#d7ddea',.55,a)+line(x,y-3,x,y+3,'#d7ddea',.55,a);
}
// Rooftop silhouettes layered through dusk.
for(let z=0;z<3;z++){
 let x=635-z*145;
 while(x<(1550+z*150)){
  const w=(10+r()*26)*(1+z*.56),y=511-z*13-r()*(34+z*5),h=60+r()*25;
  const c=['#5a678b','#475a7d','#374a6e'][z];
  s+=pg([[x,y+h],[x,y],[x+w*.35,y],[x+w*.35,y-4],[x+w*.77,y-4],[x+w*.77,y],[x+w,y],[x+w,y+h]],c,.7+z*.12);
  if(r()<.3)s+=line(x+w*.52,y-1,x+w*.52,y-10-r()*10,c,1,.88);
  if(r()<.6){for(let j=0;j<2;j++){const y2=y+5+j*5+r()*2;for(let i=0;i<3;i++)if(r()<.32)s+=re(x+w*.18+i*w*.24,y2,1.1+z*.3,1.4+z*.2,r()<.7?'#f2b576':'#88caca',.46);}}
  x+=w*.83;
 }
}
// Far landmark. Lattice and two guarded platforms rendered lighter in atmospheric perspective.
{
const x=1185,y=365,foot=552;
s+=el(x,y+78,95,122,url('TowerHalo'),.34);
s+=path('M1184 366 L1186 417 M1180 397 L1190 397 M1181 402 L1189 402 M1182 414 L1167 507 L1148 555 M1188 414 L1202 507 L1222 555 M1185 418 L1185 522', 'none',url('Tower'),2.1,.96);
const frames=[[416,4],[433,6],[447,8],[461,10],[476,13],[491,16],[504,19],[516,23],[528,27],[542,33],[553,37]];
frames.forEach(([yy,ww],i)=>{
 s+=line(x-ww,yy,x+ww,yy,'#d69388',i===3||i===6?2.6:1.15,.78);
 if(i<s.length && frames[i+1]){const [yy2,ww2]=frames[i+1];s+=line(x-ww,yy,x+ww2,yy2,'#d69388',.8,.59)+line(x+ww,yy,x-ww2,yy2,'#d69388',.8,.59);}
 for(let j=-1;j<=1;j++)s+=el(x+ww*j,yy,1.35,1.5,j?'#ffb899':'#ff975e',.9);
});
s+=el(x,y,1.7,1.7,'#ffc2a1',.95)+el(x,y,13,13,url('TowerHalo'),.62);
}
// Wet avenue and reflected lights.
s+=pg([[1101,543],[1212,551],[1549,647],[2240,935],[2240,1350],[0,1350],[0,979],[623,693],[989,573]],url('Street'));
s+=pg([[1093,553],[1049,563],[724,673],[290,936],[0,1046],[0,910],[846,589]],'#172740',.76);
s+=pg([[1118,550],[1161,545],[1520,606],[2240,879],[2240,1035],[1819,828],[1276,606]],'#192a40',.76);
for(let i=0;i<24;i++){
 const side=i%2===0?-1:1, v=r(), x=1093+side*(15+v*v*780),y=550+v*v*230, spread=5+v*v*65, h=40+r()*191+v*330;
 const c=i%5===0?'WetNeon':'WetGlow';
 s+=pg([[x-spread*.17,y],[x+spread*.23,y],[x+spread*.55,y+h*.37],[x+spread*.29,y+h*.54],[x+spread*1.2,y+h],[x-spread*.91,y+h],[x-spread*.44,y+h*.49]],url(c),.36+r()*.36);
}
for(let i=0;i<815;i++){
 const v=r(),y=548+802*v*v,d=(y-540)/810, dx=(r()-.5)*2240*d*1.65, x=1097+dx, len=(r()**3+.06)*(4+110*d);
 const c=['#101d32','#71869d','#647a90','#c9b2a5','#a17465','#57abc2','#1b304b','#162541','#bd795d','#929fba'];
 s+=line(x,y,x+len,y+(r()-.5)*2,c[Math.floor(r()*c.length)],.24+3*d*r(),.11+r()*.32);
}
for(let i=0;i<8;i++){
 const y=565+i*i*4.3,xl=1097-(y-545)*.8,xr=1097+(y-545)*.8;
 s+=line(xl,y,xr,y+1,'#182839',.45+i*.15,.2);
}
s+=path('M1091 559 Q797 688 16 1115 M1105 557 Q1567 736 2194 1115','none','#5d6580',1.6,.48);
s+=path('M1085 560 Q765 704 27 1144 M1112 559 Q1563 751 2169 1135','none','#0f2035',3,.72);
// Sketch rows of projecting eaves, shop windows, signs and balconies.
function building(xo,xi,to,ti,bo,bi,idx,side){
 const far=Math.abs(xo-xi)<104;
 const x=(u)=>xo+(xi-xo)*u;
 const Y=(u,v)=>to+(ti-to)*u+v*(bo+(bi-bo)*u-(to+(ti-to)*u));
 const P=(u,v)=>[x(u),Y(u,v)];
 const q=(u0,v0,u1,v1,c,a=1,st='',sw=1)=>pg([P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)],c,a,st,sw);
 const ln=(u0,v0,u1,v1,c,w=1,a=1)=>line(...P(u0,v0),...P(u1,v1),c,w,a);
 const ink=far?'#26334d':'#142133';
 let b=q(0,0,1,1,url(side===-1?'LShop':'RShop'),1,ink,far?1.15:3);
 b+=q(0,.447,1,.866,idx%2?'#293041':'#424052',.85);
 b+=q(0,.85,1,1,'#232b39',.85);
 for(let j=0;j<12;j++)b+=ln(0,j*.085,1,j*.085,j%3===0?'#667086':'#1d253c',far?.5:1.15,.24+r()*.34);
 const opts=['#5a655d','#776454','#4d5369','#675262','#3d6270'];
 b+=q(.012,.14,.985,.393,opts[idx%5],.47);
 for(let j=0;j<20;j++){
  const u=r(),v=r()*.42;
  b+=ln(u,v,Math.min(1,u+.03+r()*.62),v+(.02*r()),r()<.78?'#537282':'#b0a4a1',.5+r()*.6,.08+r()*.2);
 }
 // Tile roof with stepped ceramic ribs.
 const roof=[[xo-side*.02*Math.abs(xi-xo),to+6],[xo+side*.14*Math.abs(xi-xo),to-46+(far?19:0)],[xi+side*.06*Math.abs(xi-xo),ti-26+(far?9:0)],[xi+side*5,ti+4]];
 b+=pg(roof,url('Roof'),1,ink,far?1:2.8);
 for(let j=0;j<20;j++){
   const u=j/20;
   const up=[roof[1][0]+(roof[2][0]-roof[1][0])*u,roof[1][1]+(roof[2][1]-roof[1][1])*u];
   const dn=[roof[0][0]+(roof[3][0]-roof[0][0])*u,roof[0][1]+(roof[3][1]-roof[0][1])*u];
   const mid=[up[0]*.55+dn[0]*.45+(far?1:3),up[1]*.55+dn[1]*.45];
   b+=path('M'+pts([up])+' Q'+pts([mid])+' '+pts([dn]),'none',j%3?'#0e192a':'#5b6b85',far?.5:1.15,.7);
 }
 b+=ln(0,.015,1,.015,'#667186',far?1:1.15,.85)+ln(0,.045,1,.045,ink,far?2:4,.9);
 // Upper-story sash windows, shade and guardrail.
 for(let j=0;j<(far?2:3);j++){
 const u=j*(far?.4:.31)+.08,w=far?.28:.22;
 b+=q(u,.106,u+w,.339,'#121c2d',1,ink,1.6);
 b+=q(u+.012,.126,u+w-.012,.316,url((j+idx)%4===0?'Glass2':'BlueGlass'),(j+idx)%3===0?.76:.41);
 b+=q(u+.017,.142,u+w-.015,.192,'#beb8ac',.22);
 b+=ln(u+w*.48,.112,u+w*.48,.33,ink,far?.7:1.9);
 b+=ln(u,.217,u+w,.217,ink,far?.8:1.4);
 for(let k=0;k<5;k++)b+=ln(u+.008+k*w/5,.259,u+.008+k*w/5,.345,'#0c1a2b',far?.45:1,.72);
 b+=ln(u-.015,.26,u+w+.016,.26,'#778691',far?.5:1.1,.78);
 b+=ln(u-.021,.344,u+w+.026,.344,'#151e32',far?1.8:3.4);
 }
 b+=ln(0,.386,1,.386,ink,far?2.2:4);
 const aw=[[xo,to+(bo-to)*.425],[xi,ti+(bi-ti)*.425],[xi+side*4,ti+(bi-ti)*.53],[xo+side*11,to+(bo-to)*.558]];
 b+=pg(aw,idx%3===0?'#7e4b48':idx%3===1?'#425c6f':'#6d6756',1,ink,far?1.3:2);
 for(let j=0;j<15;j++){
  const u=j/15,a=[aw[0][0]+(aw[1][0]-aw[0][0])*u,aw[0][1]+(aw[1][1]-aw[0][1])*u],d=[aw[3][0]+(aw[2][0]-aw[3][0])*u,aw[3][1]+(aw[2][1]-aw[3][1])*u];
  b+=line(...a,...d,j%2?'#803f48':'#e0b49b',far?.8:1.3,.28);
 }
 b+=line(...aw[3],...aw[2],'#e1a77b',far?.6:1.8,.64);
 b+=q(.06,.575,.94,.905,'#1f2533',1,ink,far?1:2.3);
 const cold=idx%4===1;
 b+=q(.085,.599,.908,.861,url(cold?'BlueGlass':'Glass'),.97);
 b+=el(...P(.5,.721),Math.abs(xo-xi)*.81,Math.abs(Y(.5,.955)-Y(.5,.28)),url(cold?'Ice':'Light'),far?.37:.32);
 for(let i=0;i<24;i++){
  const u=.097+r()*.795,v=.657+r()*.201,ww=.013+r()*.027;
  b+=q(u,v,Math.min(u+ww,.899),Math.min(.873,v+.017+r()*.048),['#4a413b','#65494d','#b58965','#62918e','#d9b080','#2b393c'][Math.floor(r()*6)],.23+r()*.25);
 }
 for(const v of [.685,.782,.855])b+=ln(.09,v,.908,v,'#453b41',far?.8:2,.7);
 for(const u of [.086,.336,.615,.902])b+=ln(u,.596,u,.9,'#352d37',far?1.4:3.1,.88);
 b+=ln(.086,.606,.905,.606,cold?'#c6e5d6':'#ffe1a1',far?1.25:2.8,.95);
 b+=ln(.08,.874,.91,.874,'#372832',far?1.8:3.6,.9);
 // Draped noren sections with small emblem flourishes.
 if(idx%2===0){
 for(let i=0;i<4;i++){
 const u=.13+i*.119;const c=idx%4?'#753d49':'#393f66';
 b+=pg([P(u,.605),P(u+.111,.604),P(u+.11,.727),P(u+.055,.718),P(u+.008,.725)],c,.92,ink,.65);
 if(i===1||i===2){const z=P(u+.055,.66);b+=el(...z,far?1.7:4.4,far?2.4:5.7,'#dec4a0',.88)+el(z[0]+1,z[1]-1,far?.9:2.7,far?1.3:3.3,c,.96);}
 }
 }
 // Small paper lantern and storefront sign.
 const near=(idx%2?.21:.76),[lx,ly]=P(near,.584), k=far?.48:Math.min(1.24,Math.abs(xo-xi)/224+.2);
 b+=el(lx,ly+17*k,43*k,45*k,url('Light'),.58)+line(lx,ly-10*k,lx,ly+3*k,'#332d3f',1.5*k);
 b+=el(lx,ly+13*k,8.3*k,11.8*k,url('Lantern'),1)+el(lx,ly+5*k,4.3*k,4.1*k,'#ffa77d',.7);
 for(let j=0;j<6;j++)b+=path('M'+fix(lx-(6.3-(j===0||j===5?2:0))*k)+' '+fix(ly+(4+j*3.4)*k)+'q'+fix(6*k)+' '+fix(2.8*k)+' '+fix((j===0||j===5?8.6:12.6)*k)+' 0','none','#762f3e',.75*k,.55);
 b+=line(lx-4*k,ly+24*k,lx+4*k,ly+24*k,'#412c3b',1.5*k,.95);
 const un=idx%2?.68:.238, signP=P(un,.262),sw=far?10:21, sh=far?33:68;
 b+=re(signP[0]-sw/2-1,signP[1],sw+2,sh+2,'#182738',.95)+re(signP[0]-sw/2+1,signP[1]+2,sw-2,sh-2,cold?'#84bdb9':'#f2bd79',.91)+el(signP[0],signP[1]+sh/2,sw*1.5,sh*.8,url(cold?'Ice':'Light'),.47);
 const labels=['珈琲','古本','夜食','文具','茶房','花屋','小料理','酒処','軒下'];
 const label=labels[idx%labels.length];
 b+='<text x="'+fix(signP[0])+'" y="'+fix(signP[1]+sh*.32)+'" text-anchor="middle" fill="'+(cold?'#2f5661':'#633742')+'" font-size="'+(far?7:13)+'" font-family="serif" font-weight="bold" opacity=".95">'+Array.from(label).map((j,i)=>'<tspan x="'+fix(signP[0])+'" dy="'+(i===0?0:far?8.5:16)+'">'+j+'</tspan>').join('')+'</text>';
 b+=ln(.01,.961,.99,.961,ink,far?1.5:3.2,.9);
 for(let i=0;i<4;i++)b+=ln(.039+i*.274,.852,.039+i*.274,1,ink,far?1.05:2.8,.88);
 return b;
}
[
 [1059,1087,506,521,564,558,8,-1],[1011,1067,474,506,579,566,7,-1],[950,1020,452,478,600,586,6,-1],[877,960,417,450,631,609,5,-1],[784,898,387,429,674,642,4,-1],[676,805,342,394,729,688,3,-1],[510,706,284,349,806,751,2,-1],[275,553,207,299,907,841,1,-1],[-31,328,129,229,1029,949,0,-1],
 [1132,1105,505,520,559,556,7,1],[1178,1125,477,507,578,565,8,1],[1243,1169,449,481,602,584,4,1],[1317,1230,407,455,632,609,6,1],[1424,1297,375,423,681,642,5,1],[1556,1394,324,383,739,698,1,1],[1738,1504,271,334,821,758,7,1],[1973,1688,204,285,924,848,6,1],[2273,1929,134,224,1049,960,3,1]
].forEach(row=>{s+=building(...row);});
// Puddles sit on top of the shop frontage geometry along the gutter.
for(let i=0;i<83;i++){
 const v=r(),y=575+503*v*v, side=i%2?1:-1, x=1102+(y-548)*(1.1+r()*.35)*side;
 s+=line(x,y,x+(4+72*v)*r(),y+.6,i%5?'#8a7a81':'#6bb4c1',.6+r()*1.3,.18+r()*.28);
}
// Small, uneven things left next to the shops. A mamachari, chalk menus and planters.
function pavementProps(){
 let b='';
 for(const [x,y,k,mirror] of [[793,662,.95,1],[1377,651,.85,-1],[941,612,.51,1],[1265,599,.48,-1],[579,752,1.47,1],[1635,757,1.33,-1]]){
  b+='<g transform="translate('+x+' '+y+') scale('+k*mirror+' '+k+')">';
  b+=el(10,2,40,8,'#122134',.53);
  b+=pg([[-22,-3],[-34,0],[-31,-39],[-18,-54],[4,-51],[9,-44],[7,-7]],'#212d3c',.98,'#101d2b',1.15);
  b+=pg([[-27,-5],[-24,-43],[-6,-47],[3,-43],[2,-10]],'#55505a',.99,'#ad846b',1);
  for(let j=0;j<7;j++){
    const xx=-23+r()*5,yy=-39+j*4;
    b+=line(xx,yy,-4-r()*8,yy-1.2,r()<.23?'#d29077':'#cfb299',.75,.5+r()*.3);
  }
  b+=line(4,-7,7,.8,'#715358',1.4,.92);
  b+=pg([[16,-17],[33,-21],[31,-4],[20,-1]],'#73534e',.95,'#2d3344',1.3);
  b+=pg([[15,-18],[31,-23],[35,-20],[17,-15]],'#8b5f55',.91,'#2c3948',1);
  for(let j=0;j<22;j++){
    const a=r()*6.28,rd=(r()**.55)*14;const xx=25+Math.cos(a)*rd,yy=-26+Math.sin(a)*rd*.72;
    b+=el(xx,yy,1.9+r()*2.4,.95+r()*2.2,['#4f716e','#668179','#355e61','#315558','#71908a'][Math.floor(r()*5)],.8+r()*.2);
    if(j%4===0)b+=el(xx-1,yy-1,1.08,1.02,'#9b8fbc',.77);
  }
  b+='</g>';
 }
 b+='<g transform="translate(1308 625) scale(.79)">';
 b+=el(0,3,40,3,'#1a2335',.59);
 for(const x of [-23,24]){
  b+='<ellipse cx="'+x+'" cy="-10" rx="13" ry="14" fill="none" stroke="#162337" stroke-width="2.7"/>';
  b+='<ellipse cx="'+x+'" cy="-10" rx="11" ry="12" fill="none" stroke="#7b8491" stroke-width=".78" opacity=".84"/>';
  for(let j=0;j<12;j++){const a=j/12*6.28;b+=line(x,-10,x+Math.cos(a)*11,-10+Math.sin(a)*11,'#697788',.5,.67);}
 }
 b+=path('M-24 -10L-7 -32 -3 -10 18 -29 -7 -31 M24 -10L18 -29 19 -42 15 -44 M-7 -32L-9 -38','none','#294857',2.55,.98);
 b+=path('M-12 -39L-5 -39 M14 -45Q22 -45 24 -41','none','#192637',2.6,1);
 b+=pg([[21,-37],[34,-38],[32,-29],[23,-28]],'#58616b',1,'#313d4b',1.1);
 b+=line(22,-35,34,-36,'#95918b',.75,.69)+line(22,-32,33,-33,'#95918b',.6,.6)+'</g>';
 return b;
}
s+=pavementProps();
for(let i=0;i<118;i++){
  const y=584+Math.pow(r(),2)*360, side=i%2?1:-1;
  const x=1100+side*(y-544)*(.48+r()*1.18), len=(r()**1.7+.1)*(5+(y-544)*.17);
  const hue=i%9===0?'#ecaf82':i%4===0?'#91bbd0':'#455a73';
  s+=path('M'+fix(x)+' '+fix(y)+'q'+fix(len*.28)+' -1 '+fix(len*.54)+' 0t'+fix(len*.45)+' 0','none',hue,.45+r()*.9,.12+r()*.23);
}
// Utility poles, ceramic insulators, sagging cables, and the small dropped wires.
const pole=(x,y,h,k)=>{
 s+=path('M'+fix(x)+' '+(y+h)+' L'+fix(x-6*k)+' '+y+' L'+fix(x+3*k)+' '+y+' L'+fix(x+8*k)+' '+(y+h)+'Z','#142031','#0d1729',.7,.91);
 s+=line(x-3*k,y+8*k,x+2*k,y+h,'#536078',1.3*k,.7);
 for(const off of [0,11,25]) {
   s+=line(x-21*k,y+off*k,x+23*k,y+off*k,'#151f31',3.1*k,.98);
   for(const a of [-18,1,19])s+=el(x+a*k,y+(off-1)*k,2.45*k,3.4*k,'#465166',.98);
 }
 s+=re(x-8*k,y+38*k,12*k,27*k,'#303f53',.94)+line(x-5*k,y+44*k,x+1*k,y+44*k,'#727789',1.2*k,.73);
};
pole(644,287,450,1.1);pole(1523,274,477,1.11);pole(897,393,256,.59);pole(1282,378,255,.68);pole(1046,459,123,.37);
[
 ['M-40 246 Q331 372 625 289',2.9,.88],['M-40 268 Q323 405 644 300',1.55,.83],['M-20 290 Q321 418 666 313',2,.93],
 ['M625 286 C934 478 1190 464 1504 274',2.1,.87],['M643 296 C932 486 1201 488 1521 284',1.4,.81],['M663 312 Q1090 523 1544 301',2.3,.86],
 ['M-25 438 Q372 516 887 396',1.6,.72],['M650 316 Q793 444 887 407',1.6,.86],['M905 396 Q1072 514 1270 381',1.35,.77],['M908 409 Q1115 515 1292 395',1,.82],
 ['M1272 380 Q1413 441 1522 283',1.7,.87],['M1297 398 Q1425 465 1542 301',1.2,.84],['M1520 274 Q1882 407 2287 169',2.9,.91],['M1543 285 Q1928 445 2287 208',2.45,.91],
 ['M1532 300 Q1863 518 2260 420',1.25,.86],['M1538 306 Q1800 510 2259 438',1.45,.78],
 ['M682 360 Q956 515 1041 460',.9,.65],['M1054 463 Q1163 510 1276 396',1.1,.69],
 ['M1509 284 Q1494 397 1531 414 L1535 542',1.25,.9],['M665 297 Q693 431 648 456 L648 555',1.2,.86]
].forEach(([p,w,a])=>s+=path(p,'none','#132139',w,a));
// Asymmetrical paper-light strand over one last-awake side alley.
s+=path('M750 477 Q851 488 977 509','none','#211e37',.9,.88);
for(let i=0;i<9;i++){
 const x=763+i*23,y=477+(x-750)*.14+(i%3?0:2),k=1-i*.042;
 s+=line(x,y,x,y+4*k,'#29243e',.78,.81)+el(x,y+8*k,12*k,11*k,url('Light'),.63);
 s+=el(x,y+8*k,2.5*k,3.3*k,i%3===0?'#e7937b':'#ffd483',.85)+el(x-.4,y+7*k,1.12*k,1.43*k,'#ffdf9e',.79);
}
// A few people, mostly their shoulders and umbrellas, silhouetted against the shopfronts.
function walker(x,y,k,c,u,lean=0){
 let b=el(x+4*k,y+24*k,21*k,3.5*k,'#141d32',.56);
 const p=(d,f,a=1)=>'<path d="'+d+'" fill="'+f+'" opacity="'+a+'"/>';
 b+='<g transform="translate('+x+' '+y+') scale('+k+')">';
 b+=p('M-6 -8L-4 7-5 22-9 24-2 24 1 3 6 21 5 24 12 24 7 18 7 -8Z','#232940',.88);
 b+=p('M-5 -28Q0 -31 7 -26L11 -12 9 -8 5 -16 6 -2Q3 0 -8 -1L-7 -16 -12 -8 -14 -9 -10 -23Z',c,.99);
 b+=el(lean,-36,5.25,6.65,'#252c42',.97);
 b+=path('M'+(lean-2)+' -33 q5 0 6 -5','none','#a48d92',.85,.59);
 if(u){
   b+=line(6,-14,7,-47,'#2d344d',1.35,.9);
   b+=p('M-29 -43 Q-24 -54 4 -56 Q23 -60 33 -43 Q20 -47 13 -42 Q3 -46 -5 -42 Q-14 -45 -20 -42 Q-24 -42 -29 -43 Z',u);
   b+=path('M-28 -43Q-17 -55 4 -56Q24 -59 33 -43 M4 -56Q-5 -54 -5 -42 M4 -56Q15 -55 13 -42','none','#8491a6',.83,.65);
   b+=line(4,-56,4,-59,'#1b2b45',1.25,.95);
 }
 return b+'</g>';
}
s+=walker(1045,564,.48,'#414762',null)+walker(1071,560,.37,'#49496b',null)+walker(1101,565,.45,'#4c546a','#526283')+walker(1128,565,.56,'#535469',null,2)+walker(1037,584,.67,'#454e6a','#766577')+walker(1089,586,.75,'#46475b',null,+1)+walker(1106,586,.82,'#474c69','#3d5774')+walker(1392,639,1.08,'#414558','#5f617b');
s+=path('M958 592l-4 19m210 -31 l4 24 m215 48l16 23','none','#7395a3',1.7,.18);
// Overpaint with sparse drizzle and foreground wet highlights.
for(let i=0;i<235;i++){
 const x=r()*2240,y=293+r()*618, length=3+r()*13;
 s+=line(x,y,x-1.5,y+length,r()<.7?'#a4b6d4':'#c5c7d8',.47+r()*.29,.08+r()*.17);
}
s+=el(1100,735,440,110,url('Ice'),.13);
return s+'</g>';
};
