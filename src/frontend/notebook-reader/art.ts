const repeat=(count: number, f: (i:number)=>string)=>Array.from({length:count}, (_,i)=>f(i)).join('');
// Decorative illustration only. Inputs are controlled enums and a bounded hash.
export function printArt(type: 'room' | 'street' | 'machine' | 'train', tone: 'sunset' | 'dusk' | 'warm' | 'day' | 'rain', seedValue: number, uid: string) {
const colors={
 sunset:['#34659a','#ae9dd1','#ffb695','#fff29a','#f8ac9d','#ffdaae','#835e87','#695779','#44486b','#23334e','#182539'],
 dusk:['#263261','#5b60a2','#db8794','#ffcf8f','#ab7199','#efb29a','#714f7b','#515379','#353756','#212744','#101927'],
 warm:['#517da7','#83bcdb','#f8d4be','#fff4c9','#c4d9e7','#fff4dd','#b69192','#6c8093','#5e7189','#384861','#2f3d50'],
 day:['#317cbc','#76bfeb','#addced','#fff7d6','#c6e0e8','#fffffb','#86adbd','#68979f','#536d8b','#2c4d69','#273e52'],
 rain:['#526f95','#889dbc','#ced7dd','#fee1c8','#a8bad1','#d6e3ea','#a5a1ae','#8293a2','#56617c','#33405c','#283448']};
const [a,b,c,d,e,f,g,h,j,k,n]=colors[tone], late=tone==='dusk'||tone==='sunset', xSun=type==='machine'?306:type==='street'?480:type==='room'?562:605,ySun=late?222:126;
let seed=Math.max(1, seedValue % 2147483647);
const rand=(m=1)=>{seed=seed*16807%2147483647;return seed/2147483647*m}, R=(x:number,y:number,w:number,z:number,col:string,r=0,o=1)=>'<rect x="'+~~x+'" y="'+~~y+'" width="'+w+'" height="'+z+'" rx="'+r+'" fill="'+col+'" opacity="'+o+'"/>',O=(x:number,y:number,rx:number,ry:number,col:string,o=1)=>'<ellipse cx="'+~~x+'" cy="'+~~y+'" rx="'+rx+'" ry="'+ry+'" fill="'+col+'" opacity="'+o+'"/>',L=(s:string,col:string,w=1,o=1)=>'<path d="'+s+'" stroke="'+col+'" stroke-width="'+w+'" fill="none" opacity="'+o+'"/>',P=(s:string,col:string,o=1)=>'<path d="'+s+'" fill="'+col+'" opacity="'+o+'"/>',G=(s:string,x:number,y:number,z=1)=>'<g transform="translate('+x+' '+y+') scale('+z+')">'+s+'</g>';
let canvas='<svg class="nr-scene" viewBox="0 0 960 455" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset=".29" stop-color="'+b+'"/><stop offset=".5" stop-color="'+c+'"/><stop offset=".63" stop-color="'+d+'"/><stop offset="1" stop-color="'+g+'"/></linearGradient><radialGradient id="glow"><stop stop-color="#fffedd"/><stop offset=".31" stop-color="#ffedac" stop-opacity=".63"/><stop offset=".65" stop-color="#ffc47b" stop-opacity=".18"/><stop offset="1" stop-color="#ffc99b" stop-opacity="0"/></radialGradient><linearGradient id="window" x2="0" y2="1"><stop stop-color="'+j+'"/><stop offset=".55" stop-color="'+h+'"/><stop offset="1" stop-color="'+f+'"/></linearGradient><linearGradient id="ground" x2="0" y2="1"><stop stop-color="'+d+'"/><stop offset=".3" stop-color="'+e+'"/><stop offset="1" stop-color="'+j+'"/></linearGradient></defs>'+R(0,0,960,455,'url(#sky)');
function clouds(x:number,y:number,s:number){
 let w='',u='';
 for(let i=0;i<23;i++){let X=i*10,Y=Math.sin(i*.52)*8-rand(10)-Math.sin(i*.14)*17,r=2+Math.sin(i*.14)*23+rand(7);
 w+=O(X,Y,~~(r*1.77),~~r,e,.8);u+=O(X,Y+r*.5,~~(r*1.2),~~(r*.5),f,.69)}
 return G(w+u+O(110,-12,132,4,f,.78),x,y,s);
}
canvas+='<g class="airmass">'+clouds(52,155,1.52)+clouds(650,112,1.47)+clouds(340,178,.58)+clouds(495,81,.38)+clouds(-14,58,.4)+'</g>';
canvas+=repeat(56,()=>{let x=~~rand(940),y=~~rand(220);return L('M'+x+' '+y+'l'+~~rand(143)+' -5',f,rand(2)+.5,rand(.43))});
canvas+=O(xSun,ySun,200,200,'url(#glow)',late?.87:.37)+O(xSun,ySun,25,25,'#ffffdf',late?.95:.52);
canvas+=P('M0 240L130 196 182 216 201 207 339 246 515 224 558 243 683 222 730 233 836 206 960 228V332H0Z',g,.55);
for(let layer=0;layer<3;layer++){
 let city='',y=294+layer*31;
 for(let x=-10;x<970;){let H=~~rand(43)+15, W=~~rand(27)+20, X=~~x,Y=y-H,col=[g,h,j][layer];
 city+=R(x,Y,W,H+55,col)+R(x+3,Y-4,~~(W*.58),5,col)+R(x+W-6,Y-9,3,10,col)+R(x,Y,3,H,d,0,.25);
 for(let r=0;r<4;r++)for(let q=0;q<3;q++) if(rand()<.42)city+=R(x+6+q*6,Y+5+r*9,4,4,rand()>.5?f:k,0,.43);
 if(rand()<.19)city+=L('M'+(X+7)+' '+Y+'v-22m-6 6h12',col,1.5);
 x+=W-1}
 canvas+='<g opacity="'+(.66+layer*.14)+'">'+city+'</g>'
}
canvas+=O(xSun,248,268,120,'url(#glow)',late?.6:.18);
function pole(x:number,y:number,s:number) {
 let group=R(-4,0,9,389,k)+R(-4,2,2,336,g)+R(-31,18,66,5,k)+R(-24,42,59,4,k)+R(-19,54,39,4,k)+R(8,60,15,30,k,3)+R(-19,62,12,25,k,2)+R(6,90,17,3,k)+R(-18,98,40,3,k)+L('M13 57C53 91 7 124 13 101M-16 43L2 74 27 43M2 20l18 25m-37-25 13 23',k,2);
 for(let i=-1;i<2;i++)group+=R(i*25-2,11,4,9,k)+R(i*25-3,13,6,2,k)+R(i*20-1,37,4,7,k);
 return G(group,x,y,s)
}
const birds=(x:number,y:number)=>G(L('M0 8Q6 6 10 10Q11 5 21 3M21 21Q25 19 28 23Q32 18 39 19M39 2Q43 0 47 5Q48 1 54 1',k,1.7),x,y);
canvas+='<g class="flock">'+birds(481,114)+'</g>';
function plants(x:number,y:number,s:number,col:string,leaf:string) {
 let out='';
 for(let i=0;i<19;i++){let u=~~rand(115),v=~~rand(42)+Math.sin(i)*5;
 out+=O(u,v,~~rand(17)+9,~~rand(19)+10,col)+repeat(5,()=>O(u+rand(17),v-rand(32),~~rand(6)+2,~~rand(5)+2,rand()>.57?leaf:col,.9))}
 return G(out,x,y,s)
}
function train(x:number,y:number,s:number) {
 const carriage=(i:number)=>{
 let group=R(0,0,190,62,'#d9c0ab',7)+R(10,-5,67,7,h,2)+R(114,-5,52,6,h,2)+R(1,41,188,12,'#aa4c48')+R(1,48,188,4,'#f3975d')+R(8,59,177,9,k)+R(0,4,189,4,h)+R(0,55,188,4,h);
 for(let t=0;t<3;t++){
 let xx=9+t*62;
 group+=R(xx,10,20,49,h,1)+R(xx+1,10,18,48,'#e0c3aa')+R(xx+3,14,14,21,'url(#window)',2)+R(xx+9,11,1,46,j)+R(xx,41,20,10,'#ac5040')+R(xx+24,13,33,22,k,3)+R(xx+26,15,29,18,'url(#window)',1)+R(xx+27,16,27,2,f,0,.91)+R(xx+39,15,2,19,k)+R(xx+26,35,29,2,d);
 if(rand()<.6)group+=O(xx+34,27,4,5,k)+O(xx+34,34,6,4,k)
 }
 return G(group,i*193,0);
 };
 return G(R(14,8,747,52,k)+repeat(4,carriage)+P('M767 1h10q11 4 11 52l-3 9h-26V2Z',k)+R(760,8,20,23,'url(#window)',5)+R(757,42,30,9,'#bb5640')+R(769,45,14,3,'#fff9c8')+L('M274 0l-24-14 25-16h-34M654 0l-24-14 25-16h-34',k,3),x,y,s)
}
function cat(x:number,y:number,s:number){
 return G('<g class="tail">'+L('M14 54Q65 68 54 40Q44 19 66 28',n,6)+'</g>'+P('M-4 55Q-10 24 6 15L6 -4 18 4 32 -4 33 17Q50 52 35 56Z',n)+L('M1 23l33 -2',f,2)+'<g class="whiskers">'+O(11,14,2.1,2.6,f)+O(25,13,2.1,2.6,f)+'</g>' +O(18,24,2,3,'#e8aa45'),x,y,s)
}
if(type==='train'||type==='street'){
 canvas+=pole(334,122,.68)+pole(750,61,1.03)+pole(169,12,1.43)+pole(869,-31,1.74);
 canvas+=L('M-30 -10Q140 84 199 41Q292 136 343 135Q560 205 771 78Q882 54 1020 -80M-22 40Q103 99 128 40Q274 151 319 136Q545 228 725 79Q873 106 998 -20M-2 57Q117 123 165 73Q240 141 341 152Q599 222 763 107Q864 139 1000 33',k,2.1);
 canvas+=L('M-5 138Q104 181 168 148Q265 214 334 185Q570 263 752 155Q852 190 986 121M-5 119Q104 163 168 141Q265 210 334 182Q570 260 752 151Q852 183 986 119M-25 211Q93 213 171 159Q256 181 341 189Q529 225 744 162Q869 161 965 124',k,2);
 canvas+=L('M-15 25Q365 267 836 68Q871 69 993 -2M-15 35Q365 283 836 72Q875 74 993 4',k,2.6);
}
if(type==='train'){
 canvas+=L('M0 196H960M0 187H960M0 213H960',k,1.8)+L('M0 194Q220 222 420 194Q622 221 810 194T1220 194',k,1.6)+repeat(4,i=>G(R(0,0,7,170,k)+L('M0 9h64M0 44 52 9M0 30h64',k,4),i*309+76,182));
 canvas+='<g class="express">'+train(-113,237,1.11)+O(755,288,58,32,'url(#glow)',.7)+'</g>'+R(0,309,960,18,k)+R(0,314,960,5,h)+R(0,337,960,25,n)+R(0,328,960,8,j)+R(0,321,960,4,'#c68662');
 canvas+=repeat(29,i=>L('M'+i*36+' 326l17 27 17-27',k,5))+repeat(3,i=>G(P('M0 0h120v18l-30 21v79H28V40L0 16Z',k)+R(0,7,120,6,n)+R(23,22,72,6,n),55+425*i,356));
 canvas+=R(0,366,960,89,'url(#window)',0,.65)+plants(0,313,1.6,k,j)+plants(730,340,1.5,n,k)+plants(168,385,1.2,n,j);
 canvas+=R(0,383,960,9,n)+R(0,406,960,4,n)+repeat(40,i=>R(i*25,385,3,80,n))+R(0,428,960,29,n)+R(0,429,960,4,g);
 canvas+=G(R(0,0,141,9,k)+R(0,11,141,9,k)+R(0,24,141,7,n)+R(9,26,5,26,n)+R(128,28,5,24,n),434,379);
 canvas+=plants(-10,394,1.5,n,k)+plants(656,415,1.26,n,k)+plants(790,320,2,n,k)+O(622,249,157,157,'url(#glow)',.54);
}
if(type==='room'){
 canvas+=pole(697,123,.86)+pole(183,78,1.1)+L('M0 86Q88 131 199 100Q460 236 711 141Q890 162 993 50M0 107Q88 145 159 100Q386 275 681 141Q867 196 993 89M0 145Q88 181 171 137Q409 280 687 169Q883 209 993 138',k,2)+plants(91,280,1.75,k,j)+plants(640,290,1.5,k,h);
 canvas+=R(0,332,960,119,k)+R(0,360,960,90,n)+R(0,321,960,12,j)+R(0,311,960,13,n)+R(0,311,960,3,e);
 for(let xx of [130,408,786])canvas+=R(xx,0,18,315,k)+R(xx+18,0,4,317,h)+R(xx+9,0,3,316,j);
 canvas+=R(0,54,960,9,k)+R(0,63,960,2,g)+P('M0 0H265Q320 133 165 278L212 455H0Z',k,.72)+P('M0 0H228Q271 130 158 272L194 455H0Z',n,.69)+P('M960 0H850Q791 129 879 258L823 455H960Z',j,.8)+P('M960 0H864Q819 129 889 258L865 455H960Z',n,.54);
 canvas+=P('M0 390L960 351V455H0Z',n)+P('M240 385L960 357V425L294 450Z',h)+repeat(35,i=>G(P('M0 0h19l14 58H14Z','#e8d5bc')+([1,4].includes(i%7)?'':P('M-4 0h10l9 33H5Z',n)),245+i*20,385-i*.8));
 canvas+=G(P('M0 0l154 7 106-22-10 155-115 11L5 141Z','#ffeac4')+P('M0 0l154 7-19 144-130-10Z','#e5c29f')+repeat(3,i=>G(repeat(5,q=>L('M9 '+(q*4)+'l129 7 100-16',j,1))+repeat(23,q=>{let x=rand(204)+8;return O(x,rand(15)+(x>140?-4:3),3,2,j)+L('M'+~~x+' 8v-8',j)}),0,24+i*41)),143,225);
 canvas+=G(R(4,35,85,35,n,9)+O(44,37,41,9,k)+R(13,31,62,3,h)+P('M36 31L32 -7H52L56 31Z',k)+O(44,-7,18,4,j)+L('M45 25Q61 -59 22-81M38 29Q23-41 54-67M39 21Q45-25 91-53','#657457',3)+repeat(9,i=>O(30+rand(45),-rand(65),10,4,i%2?j:k)),666,279);
 canvas+='<g class="slantlight">'+P('M416 71H646L408 403L153 397Z','#ffeda3',.085)+O(565,237,200,182,'url(#glow)',.36)+'</g>';
 canvas+=repeat(14,t=>'<g class="mote" style="--beat:-'+(t*1.91)+'s">'+O(225+t*35,175+(t*71)%213,t%3+1,t%3+1,'#fff9d5',.85)+'</g>');
 canvas+=repeat(3,t=>'<g class="music-ink" style="--beat:-'+(t*2.1)+'s">'+G(O(0,0,5,3.5,'#fff4bc')+L('M4 0v-18l9 4','#fff3bd',2),415+t*45,380-t*6)+'</g>');
}
if(type==='machine'||type==='street'){
 canvas+=P('M343 305H646L970 455H0Z','url(#ground)')+P('M366 309 262 455H0V244Z',k)+P('M589 310 706 455H960V245Z',j)+repeat(70,()=>{let x=rand(340)+290,y=rand(132)+323;return R(x,y,~~rand(35)+7,2,rand()>.4?d:g,0,.42)});
 canvas+=P('M0 99 192 135 330 244V360L0 442Z',j)+P('M0 120 193 133V393L0 442Z',k)+P('M0 70 200 103 355 260 330 247 193 142 0 115Z',n)+P('M637 227 836 89 960 113V444L634 346Z',k)+P('M616 222 837 76 960 91V108L837 95 625 237Z',n);
 canvas+=L('M0 194 180 207 327 275M177 135V405M637 258 833 159 960 170',n,7)+repeat(5,i=>P('M'+(184+i*29)+' '+(220+i*14)+'l21 10v51l-21 -8Z',i%2?f:h))+repeat(5,i=>P('M'+(815-i*36)+' '+(170+i*16)+'l-26 14v53l26 -11Z',i%3?g:f));
 canvas+=plants(166,257,1.2,k,j)+plants(595,284,.74,j,h)+plants(809,217,1.5,n,k);
 canvas+=pole(348,196,.57)+pole(550,219,.5)+L('M0 109Q235 213 350 204Q492 279 555 225Q815 223 995 3M0 102Q216 216 338 204Q442 285 542 225Q870 212 1001 -14',k,2);
 canvas+=G(R(0,0,6,238,n)+L('M3 18Q3 0 20 0h28',n,5)+R(27,-1,39,8,d,3)+O(45,5,52,51,'url(#glow)',.43),289,149);
 canvas+=G(R(0,0,7,265,n)+L('M4 15Q4 0 -20 0h-31',n,6)+R(-61,-2,39,8,d,3)+O(-43,5,48,48,'url(#glow)',.47),714,116);
 if(type==='street'){
 canvas+=plants(-16,330,1.5,n,k)+plants(724,342,1.4,n,k)+R(0,428,290,29,n)+R(697,425,264,30,n)+cat(643,368,1.09);
 }else{
 let vending=R(0,0,192,303,'#953d46',7)+R(3,2,186,298,'#c44f43',6)+P('M192 0l38-13v291l-38 25Z',n)+P('M0 0l33-13h196L192 0Z',g)+R(10,14,171,139,n,4)+R(14,18,163,128,'#ffedb1')+R(25,246,146,26,n,3)+R(27,248,142,5,h)+R(95,169,79,38,k,5)+R(99,173,27,10,'#c2d5a6')+R(132,182,34,4,n)+O(156,192,6,6,f)+R(14,173,67,51,'#943f43',4)+O(48,196,22,22,'#f8cb8e')+L('M36 197Q42 185 48 197T60 197','#bd493f',4);
 for(let i=0;i<3;i++)vending+=G(repeat(9,q=>G(R(0,0,11,22,[h,'#b85341','#b4895a','#578996'][q%4],3)+R(3,-4,5,6,j)+R(0,6,11,8,f)+R(1,26,9,5,'#b35f52',2),18*q+20,0))+R(14,22,163,3,h)+R(12,33,166,4,k),0,26+i*42);
 canvas+=G(vending,516,85,1.08)+'<g class="flick">'+O(611,173,171,140,'url(#glow)',.48)+R(532,105,175,135,'#ffedb1',2,.18)+'</g>'+repeat(9,t=>'<g class="vend-signal" style="--beat:-'+(t*.11)+'s">'+O(543+t*19.44,145,3.5,2,'#fff9be')+O(543+t*19.44,190,3.5,2,'#fff9be')+O(543+t*19.44,235,3.5,2,'#fff9be')+'</g>')+plants(736,353,1.2,n,k)+plants(25,374,1.3,n,k);
 }
}
if(tone==='rain')canvas+=repeat(22,t=>'<g class="rainfall" style="--beat:-'+(t*.28)+'s">'+L('M'+(46+t*43)+' '+((t*179)%360-60)+'l-13 58','#c3e8ff',2.3,.42)+'</g>');
 if(type==='street')canvas+=repeat(4,t=>'<g class="breeze" style="--beat:-'+(t*2.48)+'s">'+G(P('M-8 0Q-1-8 7 0Q3 6-8 0Z',t%2?'#e8bd77':'#bfa55d',.87),260+t*100,235+t*22)+'</g>');
 return (canvas+'</svg>').replace(/id="(sky|glow|ground|window)"/g,'id="'+uid+'$1"').replace(/url\(#(sky|glow|ground|window)\)/g,'url(#'+uid+'$1)');
}
