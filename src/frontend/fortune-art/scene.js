import { artLane } from "./backdrop.js";
import { ticketArt } from "./papers.js";


const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
let seed=344;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
const N=n=>+n.toFixed(2);
const grad=(id,col,degree=0)=>'<linearGradient id="'+id+'" x1="0%" x2="'+(degree?'0%':'100%')+'" y1="0%" y2="'+(degree?'100%':'0%')+'">'+col.split(' ').map((a,i,l)=>'<stop offset="'+(i/(l.length-1))+'" stop-color="#'+a+'"/>').join('')+'</linearGradient>';
const halo=(id,col)=>'<radialGradient id="'+id+'"><stop stop-color="#'+col+'"/><stop offset=".35" stop-color="#'+col+'" stop-opacity=".55"/><stop offset="1" stop-color="#'+col+'" stop-opacity="0"/></radialGradient>';
const use=(id,x=0,y=0,s=1,rot=0)=>'<use href="#'+id+'" transform="translate('+x+' '+y+') rotate('+rot+') scale('+s+')"/>';
const text=(x,y,s,col,words,other="")=>`<text x="${x}" y="${y}" text-anchor="middle" font-weight="bold" fill="${col}" font-size="${s}" ${other}>${words}</text>`;
const path=(d,c,a=1)=>`<path d="${d}" fill="${c}" opacity="${a}"/>`;
const stroke=(d,c,w=1,a=1)=>`<path d="${d}" stroke="${c}" fill="none" stroke-width="${w}" opacity="${a}"/>`;
const oval=(x,y,rx,ry,c,a=1)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${a}"/>`;
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c==='transparent'?'none':c}" ${c==='transparent'?'pointer-events="all"':''} rx="${r}"/>`;
const deco=(x,y,z,color)=>`<g fill="${color}" transform="translate(${x} ${y}) scale(${z})">${series(5,i=>`<path transform="rotate(${i*72})" d="M0 -4Q-14 -14 -7 -22Q-5 -25 0 -21Q5 -25 7 -22Q14 -14 0 -4"/>`)}<circle r="2.3"/></g>`;
function wood(n,w,h) {
 return series(n,i=>{
  const x=~~(rand()*w-100), y=~~(rand()*h), l=~~(50+rand()*250), a=N(rand()*3);
  return stroke(`M${x} ${y}q${l/4} ${a*3} ${l*.6} 0t${l*.45} ${N(a*1.5)}`,rand()<.4?'#ffc76d':'#341226',N(.4+rand()*1.8),N(.06+rand()*.31))
 })
}
const defs=()=>`<defs>
${grad("pole","220f23 51242a 8d4025 54262a 361424 250f1e 8d4324")}
${grad("beam","291022 431d20 75311d 532122 2e1422 180f1d",1)}
${grad("oak","702f23 b4632f e09d4f fcd281 bb6f36 5f2826 2e1622")}
${grad("teak","431822 803428 d47836 d97f38 9a462a 652825 321422 100f20")}
${grad("ink","190e1e 34202b 150f1c 0f0a1c 453239")}
${grad("brass","844627 d49545 ffea9a ad662f 78311b e29f50 73371d")}
${grad("gild","fff5bd fbc361 fff4ad d17d38",1)}
${grad("cup","2c1120 89301d d97428 ffa439 e9701a c54d17 8d2914 621818 301120")}
${grad("bamboo","9e4323 f1bd61 ffdb83 c17b35 9f4c27")}
${grad("red","4c0c1e 9f1021 f03820 bf1917 620e18")}
${grad("lamp","86231b e13e0e ff8e17 ffd661 ffbd42 ff6720 f03610 8c1e14")}
${grad("goldface","fcdc8b ffeec0 feca62",1)}
${grad("bluesilk","080b1b 172341 11172c 2a3553 0e1024 212a47 070d1d")}
${grad("silk","490e24 982839 c04434 942033 4e1428 862431 c93c2a")}
${grad("counter","4c2227 c0602c c96e32 6b301d 471a19 8c4021 f0a24a",1)}
${grad("mat","184143 22504e 113637 0f242e",1)}
${grad("cat","f8aa57 fff1bd fffad6 ffc772 a24939")}
${grad("shade","0e1126 28162a 371527 462431")}
${halo('warm','ffb743')}${halo('redlight','f7650d')}${halo('drop','170819')}${halo('ray','fff5af')}${halo('azure','5fb8df')}
<pattern id="grain" width="430" height="160" patternUnits="userSpaceOnUse"><g opacity=".7">${wood(128,430,160)}${series(3,i=>`<g transform="translate(${~~(rand()*290+60)} ${~~(rand()*145)}) skewX(40)">${series(4,j=>`<ellipse rx="${j*8+5}" ry="${j*1.9+1}" stroke="#311526" opacity=".25" fill="none"/>`)}</g>`)}</g></pattern>
<pattern id="waves" patternUnits="userSpaceOnUse" width="64" height="36"><g stroke="#ffe093" stroke-width="1.6" opacity=".6" fill="none">${series(3,j=>series(2,k=>series(5,i=>`<circle cx="${64*k+(j%2?32:0)}" cy="${36-18*j}" r="${3+i*3}"/>`)))}</g></pattern>
<pattern id="weave" width="7" height="7" patternUnits="userSpaceOnUse"><path stroke="#f2d589" opacity=".08" d="M0 0H7M0 4H7M0 0V7M4 0V7"/></pattern>
<pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse"><path stroke="#380e17" opacity=".13" d="M0 0V5M4 0V5"/></pattern>
<path id="spark" d="M0 -26 C2 -5 3 -3 16 0 C3 2 2 4 0 25 C-2 4 -3 2 -16 0 C-3 -3 -2 -5 0 -26" fill="#fff9bf"/>
<g id="rivet">${oval(0,1,7,7,'#2b101e')}${oval(0,0,5,5,'url(#brass)')}${oval(-1,-2,2,1.6,'#fff9cc')}</g>
<g id="bowl">${oval(0,0,90,28,'url(#drop)')}${path('M-62 -38Q-53 -2 -23 0Q0 6 23 0Q52 -5 62 -38Z','url(#cat)')}${oval(0,-38,62,16,'#ffe3ad')}${oval(0,-38,58,13,'#52252c')}${stroke('M-57 -31Q0 -8 57 -31M-52 -21Q0 -1 52 -21','#355574',4)}${deco(0,-16,.38,'#c74030')}</g>
<g id="coin">${oval(0,2,23,10,'#66331e')}${oval(0,0,23,10,'url(#brass)')}${oval(0,-2,20,8,'#ffcf75')}${oval(0,-2,17,6,'#bc7b37')}${oval(0,-2,6,3,'#85452d')}${stroke("M-18 2l2 2M-16 3l2 2M-13 6l2 2M4 7l2 2M9 6l2 2M14 5l2 2","#fcd575",1.5)}</g>
<g id="bell">${oval(0,2,18,18,'url(#brass)')}${oval(-5,-6,6,5,'#fff9bb')}${stroke("M-15 5Q0 7 15 5M-1 7v9","#632b25",3)}${oval(-1,15,4,3,'#461627')}</g>
<g id="tassel">${stroke('M0 0v37','#cf4328',4)}${oval(0,34,10,12,'url(#brass)')}${path('M-8 46Q-9 78 -25 111Q1 125 20 114Q8 71 7 46Z','url(#red)')}${series(9,i=>stroke(`M${i*1.7-7} 49q${N(rand()*6-3)} 31 ${i*3-14} ${64+~~(rand()*9)}`,i%2?'#ff7536':'#6d1420',1.4,.65))}${rect(-9,44,18,9,'url(#brass)',3)}</g>
</defs>`;
function lantern(label='福') {
 return `<g>${oval(0,110,170,220,'url(#redlight)',.84)}${oval(0,130,260,290,'url(#warm)',.3)}
 ${stroke('M0 -180V8','#220f21',7)}${rect(-44,-8,88,34,'url(#ink)',8)}${rect(-43,0,86,5,'url(#brass)')}
 <path d="M-43 16 C-93 24 -93 206 -43 218 Q0 230 43 218 C93 206 93 24 43 16Q0 8 -43 16Z" fill="url(#lamp)" stroke="#682016" stroke-width="3"/>
 ${oval(-7,121,89,127,'url(#ray)',.74)}
 ${series(25,i=>{const a=(i-12)/12, w=N(44+36*Math.sqrt(1-a*a)),y=20+i*8.23; return stroke(`M-${w} ${y}q${w} ${N(a*20)} ${w*2} 0`,'#9b2816',2.3,.52)+stroke(`M-${w} ${y+1.6}q${w} ${N(a*20)} ${w*2} 0`,'#ffe975',1.1,.48)})}
 ${oval(0,115,53,64,'#ffdfa3',.18)}${label?text(0,148,92,'#471415',label,'font-family="Kaiti SC,STKaiti,KaiTi,serif"'):deco(0,116,2.1,'#a81d1e')}
 ${stroke('M-34 40Q-62 108 -41 169','#fff4bd',9,.24)}${stroke('M30 58q-30 -10 -60 0M30 173q-30 10 -60 0','#831e14',3,.62)}
 ${rect(-44,215,88,26,'url(#ink)',8)}${rect(-43,232,86,4,'url(#brass)')}${use('tassel',0,240,.78)}
 </g>`
}
function cat(){
 return `<g>${oval(3,0,119,29,'url(#drop)')}${oval(0,-9,85,19,'url(#red)')}${oval(0,-17,84,16,'#ff5536')}
 ${path('M-47 -95Q-83 -11 -35 -14L39 -14Q77 -13 48 -86Z','url(#cat)')}
 ${path('M19 -66Q43 -93 46 -133Q54 -163 72 -142Q95 -121 78 -64Q71 -40 47 -31Z','url(#cat)')}
 ${oval(61,-133,22,22,'url(#cat)')}${stroke('M42 -140q21 10 35 0M58 -140v10m7 -10v10','#943324',2)}
 ${path('M-57 -110L-55 -165Q-44 -182 -18 -151Q-5 -155 18 -152Q54 -178 54 -157L55 -113Z','url(#cat)')}
 ${path('M-47 -124L-46 -158L-19 -139M48 -125L47 -155L23 -140','#bf3c2b')}
 ${oval(0,-108,59,46,'url(#cat)')}${path('M-46 -137Q-29 -155 1 -153Q0 -139 -8 -134Q-20 -124 -46 -137','#34212a')}${path('M-2 -153Q17 -155 35 -144Q16 -125 -2 -145','#e58633')}
 ${stroke("M-36 -108q9 -16 22 -1M16 -109q10 -15 22 1M-10 -97q4 8 10 0q5 8 10 0M-51 -102l15 -1M-48 -93l13 -4M51 -102l-15 -1M48 -93l-13 -4",'#472020',3)}
 ${oval(0,-99,5,3,'#c24321')}${oval(-34,-93,7,4,'#f06c45',.7)}${oval(34,-93,7,4,'#f06c45',.7)}
 ${stroke("M-46 -76Q0 -56 46 -76","#b3111d",12)}${use('bell',0,-63,.68)}
 ${oval(-23,-39,23,29,'url(#brass)')}${text(-23,-30,23,'#82331c','招')}${oval(-46,-45,14,12,'url(#cat)')}${oval(-32,-15,19,8,'url(#cat)')}${oval(32,-15,19,8,'url(#cat)')}
 </g>`;
}

function booth(){
const canvas=rect(-50,-310,2380,580,'url(#beam)')+rect(-50,-310,2380,580,'url(#grain)');
return `<g>
${[615,1615].map(x=>`<g transform="translate(${x} 0)">
 ${rect(-53,-200,106,1000,'url(#pole)')}${rect(-52,-200,106,1000,'url(#hatch)')}
 ${[294,320,653,675,691,703].map(y=>rect(-56,y,112,9,'url(#ink)')+rect(-56,y,112,2,'url(#brass)')).join('')}
 ${use('rivet',-20,625,1.35)}${use('rivet',21,625,1.35)}
 </g>`).join('')}
<g transform="translate(0 61) skewY(-3.2)">${canvas}
${series(17,i=>stroke(`M${135*i} -100l${N(145*(i-8))} 410`,'#100a16',7,.8))}
${rect(-40,208,2390,75,'url(#beam)')}${rect(-40,212,2390,65,'url(#grain)')}${rect(-40,268,2390,14,'#100913')}
${series(11,i=>`<g transform="translate(${i*214-40} ${i%2?114:98})">
 ${path('M0 0H219L211 210Q105 230 1 211Z','url(#bluesilk)')}
 ${rect(0,0,212,214,'url(#weave)')}
 ${stroke('M8 0L9 205Q96 217 202 204L210 0M9 196Q98 208 202 196','#ddab63',2,.66)}
 ${deco(104,136,1.7,'#f5d792')}
 ${series(5,j=>deco(63+j*21,183+~~(rand()*9),.27,'#d0a96c'))}
 </g>`)}
 ${rect(-20,90,2320,17,'url(#teak)')}${rect(-20,108,2320,6,'#37121d')}
</g>
<g transform="translate(1120 254) rotate(-3.2)">
${[-182,184].map(x=>stroke('M'+x+' -200v219','#190d1b',14)+stroke('M'+x+' -200v219','#b6783b',4)).join('')}
${rect(-249,-73,498,162,'#170c17',19)}${rect(-249,-82,498,158,'url(#teak)',17)}${rect(-244,-78,488,151,'url(#grain)',19)}
${rect(-234,-69,468,133,'#220e1a',11)}${rect(-229,-65,458,124,'url(#beam)',9)}
${rect(-226,-61,452,116,'url(#grain)',8)}
<path fill="none" stroke="url(#brass)" stroke-width="3" d="M-197 -57H197Q198 -34 220 -34V32Q196 33 196 52H-196Q-197 31 -220 31V-34Q-198 -34 -197 -57Z"/>
${text(4,38,94,'#1b0b15','福 运 亭')}${text(0,33,94,'url(#gild)','福 运 亭')}
${deco(-187,-5,.74,'#ffcc68')}${deco(187,-5,.74,'#ffcc68')}${use("rivet",-216,-51)}${use("rivet",216,-51)}${use("rivet",-216,46)}${use("rivet",216,46)}
</g>
${[[-10,310,.96],[230,300,.8],[463,312,1.12],[758,244,1.21],[1491,217,1.17],[1773,210,.88],[2018,155,1.2],[2213,198,.95]].map(([x,y,z],i)=>`<g transform="translate(${x} ${y}) scale(${z})"><g class="swing" style="animation-delay:${-i*1.2}s">${lantern(i%3===0?'福':'')}</g></g>`).join('')}
</g>`
}
function table(){
return `<g transform="translate(0 120) skewY(-5.6)">
${rect(-300,698,2810,1300,'url(#beam)')}
${series(14,i=>`<g transform="translate(${i*176-82} 1050)">
${path('M0 0H174L169 330Q76 340 9 321Z','url(#bluesilk)')}
${rect(0,0,170,322,'url(#weave)')}
${i%3===0?deco(87,162,2.7,'#b69563'):deco(94,Math.round(rand()*160+96),.7,'#b69563')}
<g opacity=".4">${rect(7,242,162,78,'url(#waves)')}</g></g>`)}
${rect(-100,990,2600,102,'url(#beam)')}${rect(-100,990,2600,102,'url(#grain)')}${rect(-100,1078,2600,19,'#190d19')}
${series(12,i=>use("rivet",90+i*205,1057,1.25))}
${rect(-200,717,2640,305,'url(#counter)')}${oval(1110,833,796,305,'url(#warm)',.75)}
${rect(-150,717,2630,304,'url(#grain)')}
${[718,756,803,860,931,1018].map(y=>stroke('M-100 '+y+'h2510','#3b151e',4,.9)+stroke('M-100 '+(y+3)+'h2510','#f7a955',2,.8)).join('')}
${rect(-130,1022,2600,15,'url(#beam)')}${rect(-130,1021,2600,3,'#ffd67c')}${rect(-130,1031,2600,4,'#ad5b25')}
${series(12,i=>stroke('M'+(i*200-350)+' 717l'+(268-29*i)+' 301','#733012',1,.23))}
${oval(744,824,260,176,'url(#warm)',.71)}${oval(1506,805,260,128,'url(#warm)',.8)}
<g transform="translate(754 743) skewX(12)">
 ${rect(-5,8,690,232,'#411c1b',12)}${rect(-4,0,690,235,'url(#mat)',11)}
 ${rect(0,0,682,235,'url(#weave)')}
 <rect x="7" y="7" width="668" height="218" rx="7" stroke="#b6905a" stroke-width="2" fill="none"/>
 <rect x="13" y="12" width="657" height="208" rx="5" stroke="#ffe19c" stroke-width=".8" fill="none"/>
 <g opacity=".24">${rect(16,143,648,73,'url(#waves)')}</g>
 ${deco(42,30,.5,'#d89151')}${deco(637,32,.6,'#d89151')}${deco(36,203,.5,'#d89151')}${deco(640,196,.55,'#d89151')}
</g>
${use('coin',747,895,1.1)}${use('coin',695,873,.84)}${use('coin',727,874,.91)}${use('coin',712,872,.95)}
${use('bowl',1581,884,1.6)}${use('coin',1550,823)}${use('coin',1583,829)}${use('coin',1605,817)}
</g>`
}
function drawer(){
return `<g transform="translate(1466 541) skewY(-6)">
${path('M-42 40L0 0H375V244H0L-42 191Z','url(#beam)')}
${rect(0,0,375,244,'url(#teak)')}${rect(6,10,363,225,'#180e17')}
${series(20,i=>`<g transform="translate(${9+i%5*72} ${13+Math.floor(i/5)*55})">
 ${rect(0,0,69,49,'url(#beam)',3)}${rect(0,0,69,49,'url(#grain)',3)}
 ${rect(14,7,40,21,'url(#goldface)',1)}${text(33,23,15,'#452323',['一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十'][i])}${use('rivet',33,38,.9)}
</g>`)}
${rect(-6,-5,386,12,'url(#beam)')}${rect(-6,-3,386,2,'#c98244')}
</g>`
}
function cup(){
return `<g class="cylinder">
${oval(0,-221,93,29,'url(#brass)')}${oval(0,-222,86,24,'#471a14')}${oval(0,-221,82,21,'#1c101b')}
${series(34,i=>{const x=~~(rand()*128-64), y=-226-~~(rand()*15), h=74+~~(rand()*79);return `<g transform="translate(${x} ${y}) rotate(${~~(x*.18+rand()*12-6)})">
 <rect x="-7" y="${-h}" width="14" height="${h+60}" rx="2" fill="url(#bamboo)" stroke="#74311b" stroke-width="1.3"/>
 ${rect(-7,-h,14,14,'url(#red)',2)}${rect(-6,-h+17,12,2,'#8d251e')}${oval(0,-h,7,1.5,'#f59554')}
 ${series(4,k=>stroke(`M-3 ${-h+28+5*k}l${5+~~(rand()*3)} ${~~(rand()*3)}`,'#612118',1.4))}
 </g>`})}
${path('M-94 -222C-92 -184 92 -184 94 -222L89 -5Q89 24 0 24Q-88 24 -89 -5Z','url(#cup)')}
${series(18,i=>{let x=10*i-85,y=-192-~~(15*(x*x)/7225);return stroke(`M${x} ${y}l${N(x*-.052)} 214`,'#51171c',1.6,.44)+stroke(`M${x+2} ${y}l${N(x*-.05)} 213`,'#ffa44c',1,.36)})}
${[-226,-207,-40,-18].map((y,i)=>`<g transform="translate(0 ${y}) scale(${i>1?.955:1} 1)">${path('M-94 0C-92 37 92 37 94 0L94 13C92 50 -92 50 -94 13Z','url(#brass)')}${stroke('M-94 0C-92 37 92 37 94 0','#ffcf74',1.6)}${stroke('M-94 13C-92 50 92 50 94 13','#481e1b',3)}</g>`).join('')}
${rect(-40,-161,80,140,'#e8a344',13)}${rect(-37,-158,74,134,'url(#red)',10)}${rect(-31,-154,62,126,'url(#goldface)',8)}
${text(0,-101,49,'#a62520','一')}${text(0,-43,53,'#a62520','签')}
${deco(-61,-115,.52,'#f5ac4a')}${deco(61,-64,.51,'#d58032')}
${stroke('M-88 -193Q-109 -159 -103 -117M-92 -190Q-112 -174 -104 -140','#b52b1e',6)}<path d="M-102 -132v51q-3 19 -16 39q21 6 31 -3q-9 -22 -11 -36v-51" fill="url(#red)" stroke="#74311b" stroke-width="1.3"/>
</g>`
}
function plaque(x,y,w,label,str){
 return `<g transform="translate(${x} ${y}) rotate(-5.5)">
 ${oval(0,4,w*.78,18,'url(#drop)')}
 ${path('M'+(-w/2)+' 0l23 -57h'+w+'l-16 57Z','#451818')}
 ${rect(-w/2,-61,w,60,'url(#teak)',7)}${rect(-w/2+5,-56,w-10,50,'#39191a',4)}
 <rect x="${-w/2+7}" y="-54" width="${w-14}" height="46" rx="4" fill="#fff0bb" stroke="#bd733a" stroke-width="2"/>
 ${text(-w*.16,-20,28,'#311520',label)}${text(w*.237,-20,28,'#ae2518',str)}
 </g>`
}
function scratch(price){
 return `<g transform="translate(795 819) skewY(-5)">
 ${oval(173,109,212,49,'url(#drop)')}
 ${path('M0 0H271L341 87V121H68L0 31Z','url(#beam)')}
 ${path('M0 0H271L341 87H68Z','url(#teak)')}${path('M17 8H255L315 81H78Z','#2b101a')}
 ${rect(69,91,271,26,'url(#teak)')}${rect(69,92,271,26,'url(#grain)')}${use('rivet',91,104,.8)}${use('rivet',316,104,.8)}
 <g transform="matrix(.371 0 .158 .244 12 -10)">
 ${series(9,i=>`<g transform="translate(${2*~~(rand()*16)-16} ${12-i*6}) rotate(${N(rand()*6-3)} 330 194)">
 ${rect(0,2,660,390,'#481215')}${rect(0,0,660,387,i%2?'#feeab1':'#e6a954')}${rect(10,10,640,367,'#9c2119')}</g>`)}
 <g id="topCard" transform="translate(-1 -41) rotate(3 330 194)">
 ${ticketArt({id:'onDesk',num:'见本',mult:0,price,payout:0})}
 ${rect(204,146,396,156,'url(#silver)',7)}${rect(205,147,394,154,'url(#shinePattern)',6)}${text(400,245,58,'#474757','刮 开 此 处')}
 </g></g>
 </g>`
}
function garlands(){
return `<g>
${series(3,j=>{
const x=[78,490,1923][j], y=[883,788,737][j];
return `<g transform="translate(${x} ${y}) scale(${j===0?1.2:.87})">
 ${oval(2,0,155,43,'url(#drop)')}
 ${series(18,i=>`<g transform="rotate(${N(rand()*150-75)}) scale(${N(.51+rand()*.65)})">${path('M0 -39Q-72 -185 1 -261Q55 -200 0 -39Z',i%3===0?'#28624f':i%3===1?'#163b38':'#1b5245')}${stroke('M0 -33Q-15 -156 0 -249','#98a356',3,.42)}</g>`)}
 ${series(7,i=>`<g transform="translate(${~~(rand()*280-144)} ${~~(-rand()*90-143)})">
 ${oval(0,6,42,42,'#142440')}${series(24,j=>deco(~~(rand()*65-35),~~(rand()*66-35),N(.3+rand()*.4),['#47538a','#536da6','#8194b6','#5768ab','#a7ade0'][j%5]))}</g>`)}
 ${path('M-100 -133H100L74 -10Q0 10 -74 -10Z','url(#bluesilk)')}${oval(0,-130,101,19,'#2a425b')}${oval(0,-138,97,16,'#171325')}${deco(0,-69,1.7,'#c3a37e')}
 </g>`})}
</g>`
}
// Deterministic vector layers rendered once per mounted cabinet.
export function renderStall(prefix, price) {
  seed = 344;
  return `
${defs()}
<defs>
${grad("silver","96999c e6e6d9 9aa2ac c0c2c0 efebe3 b4b6ad 8f969b")}
<pattern id="shinePattern" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M0 0L30 30M30 0L0 30" stroke="#fff" opacity=".3" stroke-width="3"/></pattern>
</defs>
<rect x="-100" width="2500" height="1500" y="-140" fill="#18172c"/>
<g id="horizon" pointer-events="none">${artLane()}</g>
<g id="frame" pointer-events="none">${booth()}</g>
<g pointer-events="none">${table()}${drawer()}${garlands()}</g>
<g pointer-events="none" transform="translate(829 761) scale(.89)">${cat()}</g>
${oval(1263,898,145,49,'url(#drop)')}${oval(1274,889,121,44,'url(#drop)')}
<g class="fk-scene-sign" pointer-events="none">
<g transform="translate(1266 866)">${cup()}</g>
${plaque(1270,974,215,'求签','免费')}

<g class="sparkle">${use('spark',1352,656,.86)}${use('spark',1370,636,.47)}${oval(1352,656,52,65,'url(#ray)',.72)}</g>
</g>
<g class="fk-scene-ticket" pointer-events="none">
${scratch(price)}${plaque(990,1001,237,'刮刮乐','¥'+price)}

<g class="sparkle" style="animation-delay:-1.2s">${use('spark',923,779,.85)}${use('spark',942,756,.5)}${oval(923,779,51,61,'url(#ray)',.7)}</g>
</g>
${use('coin',1135,966,.77,-12)}${use('coin',1150,939,.69)}
${oval(643,506,338,490,'url(#redlight)',.13)}${oval(1536,490,370,426,'url(#warm)',.16)}
<g id="embers" pointer-events="none">${series(30,i=>`<g class="drift" style="animation-delay:-${N(rand()*13)}s">${oval(~~(rand()*1570+300),~~(rand()*446+397),N(1+rand()*2),1.6,'#ffec93',N(.38+rand()*.57))}</g>`)}</g>
`.replace(/\bid="([\w-]+)"|\b(href|xlink:href)="#([\w-]+)"|url\(#([\w-]+)\)/g,
    (_, id, href, ref, url) => id ? `id="${prefix}-${id}"` : href ? `${href}="#${prefix}-${ref}"` : `url(#${prefix}-${url})`);
}

export function renderSignTube(prefix) {
  seed = 344;
  return `<defs>${grad("cup","2c1120 89301d d97428 ffa439 e9701a c54d17 8d2914 621818 301120")}${grad("bamboo","9e4323 f1bd61 ffdb83 c17b35 9f4c27")}${grad("red","4c0c1e 9f1021 f03820 bf1917 620e18")}${grad("brass","844627 d49545 ffea9a ad662f 78311b e29f50 73371d")}${grad("goldface","fcdc8b ffeec0 feca62",1)}</defs>
    <g transform="translate(0 390)">${cup()}</g>`
    .replace(/\bid="([\w-]+)"|url\(#([\w-]+)\)/g, (_, id, url) => id ? `id="${prefix}-${id}"` : `url(#${prefix}-${url})`);
}
