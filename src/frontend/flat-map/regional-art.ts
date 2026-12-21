import type { Pin } from './maps';

// The approved regional atlas miniatures. These draw only local vector geometry;
// no saved world or player text is ever interpolated into an SVG.
const path=(d: string, f: string,s='none',w=1)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const rect=(x: number, y: number, w: number, h: number, f: string,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const ball=(x: number, y: number, r: number, f: string)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const g=(x: number, y: number, a: string,t=1)=>`<g transform="translate(${x},${y}) scale(${t})">${a}</g>`;
const rep=(n: number, f: (i: number) => string)=>Array.from({length:n},(_,i)=>f(i)).join('');
const tree=(x: number, y: number,z=1,t=0)=>g(x,y,rect(-1,-7,2,8,'#93694d',1)+ball(0,-8,5.2,t?'#4c9d79':'#519e64')+ball(-1.3,-10,4.2,t?'#60bd8b':'#81c667')+ball(-2,-11,2.1,t?'#95dca5':'#b2df7a'),z);
const base=(f='#add880',s='#74ae72')=>path('M4 45Q2 47 5 50L27 61Q32 64 37 61L59 50Q62 47 60 45Z',s,'#fff',2.2)+path('M4 44 29 32Q32 31 35 32L60 44Q62 46 59 48L35 60Q32 61 29 60L5 48Q2 46 4 44Z',f,'#fff',1.5)+path('m11 46 20 10 19-10-19-8Z','#417e7d44');
const box=(x: number, y: number, w: number, h: number,s='#e08e63',e='#b65d46',r='#ffe7ad')=>g(x,y,path(`M0 ${-h}l${w} 3v${h}L0 0Z`,s)+path(`M${w} ${3-h}l${w*.54}-4v${h}l${-w*.54} 4Z`,e)+path(`M0 ${-h}l${w*.54}-4 ${w} 3 ${-w*.54} 4Z`,r));
const windows=(x: number, y: number, n: number, m: number,s='#47708e',d=5.3)=>rep(n,i=>rep(m,j=>rect(x+d*i,y+.64*i+j*6,3,3.5,s,.5)));
const roof=(x: number, y: number,z=1)=>g(x,y,path('M-22 4Q-16 5-10 0L-4-4Q0-6 5-4L11 1Q17 5 22 3L19 7 3 10-19 8Z','#c26c25')+path('M-22 4Q-14 4-7-3L-4-5Q0-7 5-4L11 1Q17 4 22 3L18 6 3 8-18 6Z','#ffbe3f')+path('M-18 4 3 5 18 4M-5-4 4-3','none','#ffe78d',1.7),z);
const temple=(high=false)=>base()+tree(51,46,.85)+box(10,45,28,12,'#d25640','#9c4844','#ffb065')+rep(3,i=>path(`M${14+i*8} ${45+i}v-4a2.5 2.5 0 0 1 5 0v4Z`,'#7a4444'))+box(15,33,22,10,'#dc4935','#ae3f37','#ffde94')+windows(17,26,4,1,'#7c4441')+roof(31,25,1.16)+(high?box(20,24,15,10,'#d54c35','#ad4733','#ffffc7')+roof(31,14,.86):'')+tree(10,48,.75);
const house=(color='#d7644b')=>base()+tree(48,42,1.1)+box(14,46,21,15,'#ffedba','#d6ac84','#f7f0bf')+path('M10 32 23 18 36 33 50 29 36 15 22 17Z',color)+path('M13 32 23 22 34 33Z','#ffedba')+path('M10 32 23 19 36 33','none','#ae4938',3)+windows(17,35,3,1)+rect(23,39,5,8,'#9a715d')+tree(9,49,.85);
const tower=(x: number, y: number, h: number, f: string, side: string)=>box(x,y,12,h,f,side,'#d9f8ff')+rep(Math.floor((h-4)/5),i=>path(`M${x+2} ${y-h+4+i*5}l8 2`,'none','#d3f5ff',1.8));
const dome=(x: number, y: number, c: string,z=1)=>g(x,y,rect(-3,-18,6,18,'#fde7be')+rect(-1,-14,2,7,'#765c58')+path('M0-30Q-10-20-3-17L3-17Q10-20 0-30Z',c)+path('M0-30Q-5-23 3-18','none','#ffd985',1.6)+path('M0-36v6m-2-4h4','none','#d48c29',1.7),z);

const shapes = {
gate:temple(),palace:temple(true),house:house(),
school:base()+tree(51,43,.9)+box(10,44,29,19,'#f5be83','#c4876b','#ee7350')+windows(12,29,5,2)+box(20,47,12,28,'#fff2c3','#cd9273','#e36745')+path('M17 20 26 11 36 22 43 18 33 8 26 10Z','#bd654c')+ball(26,24,4.5,'#fff')+path('M26 21v3l2 1','none','#476078',1.6)+rect(24,39,5,9,'#835947')+tree(11,49,.9),
tower:base()+tower(11,43,25,'#80bee2','#517da3')+tower(29,42,34,'#5e9ecb','#3a658f')+tower(22,47,17,'#a1d7ea','#638ba6')+tree(47,48,.9,1),
park:base()+path('M16 47Q19 41 29 45T49 45Q46 54 36 54T16 47Z','#62b3d8','#c8edca',1.5)+tree(15,44,1.5)+tree(29,38,2.05,1)+tree(45,43,1.3)+tree(11,49,.68,1),
museum:base()+box(11,47,28,20,'#fff5d9','#c7a783','#ffdfaa')+path('M7 27 25 14 44 28 55 22 37 10 25 12Z','#b88261')+path('M7 27 25 14 44 29Z','#f8ca83','#ffefbf',1.7)+rep(4,i=>rect(13+i*7,30+i,3.8,13,'#bd916c',.9))+path('M9 45 40 48 53 43M8 49l32 3 13-6','none','#fff4db',2.4)+tree(9,48,.74),
shop:base()+box(12,44,26,23,'#ffeaaf','#d59065','#ffa86e')+path('M15 43V33l19 2v10Z','#6fb2ca')+rep(6,i=>path(`M${12+i*5} ${23+i*.42}l-3 8q2.5 4 5 0l3-8Z`,i%2?'#fff2df':'#e65e54'))+rect(20,39,5,7,'#548ba4')+tree(48,48,.88),
train:base('#c8d5dd','#99aabd')+path('M8 47 42 36m-25 17 34-13','none','#6b7a88',2.2)+box(14,44,22,23,'#f7fdff','#9ab4c7','#d6e9f1')+path('M14 37l22 3 12-4','none','#4584c2',5)+rect(16,24,18,10,'#345977',2)+path('M24 24v10','none','#d7edf8',1.6)+ball(19,39,2,'#fff49e')+ball(31,41,2,'#fff49e')+rect(19,18,10,4,'#6794c3',1),
airport:base('#b3d3ca')+path('M7 47 48 36l7 7-40 9Z','#809aa8')+path('M11 48 52 39','none','#edf3ff',1.6)+path('M8 28 13 26 20 29 29 24 13 17 18 14 39 19Q53 12 55 16T39 29L31 45 26 47 27 33 15 37Z','#4289bd')+path('M8 25 13 23 20 26 29 21 13 14 18 11 39 16Q53 9 55 13T39 26L31 42 26 44 27 30 15 34Z','#fff','#75aac8',1.2)+path('m8 25 4-2 6 4-5 2Z','#f67f48'),
pin:house('#6193c8'),
eiffel:base()+tree(13,45,.88)+tree(50,45,.75)+path('M11 49Q28 32 31 7H34Q37 31 53 49H42Q32 30 22 49Z','#a96647','#89553c',1.5)+path('M31 16 22 41 35 30 29 25m4-6 9 22-12-9 6-5','none','#f2ba7a',1.8)+path('M31 8V3m-4 16h10m-17 15h24','none','#794f43',3)+tree(9,50,.8,1),
kremlin:base()+box(11,44,29,13,'#d96143','#a84841','#fde0a0')+dome(16,41,'#1e9a88',.82)+dome(41,42,'#e14b46',.92)+dome(29,41,'#e19c32',1.13)+dome(21,46,'#4484bc',.75)+dome(35,47,'#49a884',.7)+tree(49,49,.72),
clock:base()+box(11,44,20,16,'#ffe1a1','#c28f62','#d1a865')+windows(14,31,3,2,'#865d45')+box(28,46,12,30,'#e7ac5e','#bb794a','#ffe68a')+path('M26 17 36 2 48 15 40 19Z','#448c8c')+ball(34,24,4.9,'#fff7d5')+path('M34 21v3l-2 2m0 6v11m4-11v11','none','#77523d',1.6)+tree(11,48,.86),
bridge:base('#8ccde7','#61aacb')+rep(2,i=>g(11+26*i,3-i*4,box(0,41,9,21,'#e8d2ad','#b39482','#ffedc2')+path('M-2 21 6 9 15 19 9 24Z','#57788f')+windows(2,24,1,2)))+path('M5 45 57 37M18 24 41 20','none','#568fb0',3.3)+path('M17 26Q33 41 43 22','none','#fbffff',2.4),
arc:base()+box(10,45,27,30,'#ffecbd','#c2a77f','#fff9dd')+path('M17 46V34a7 7 0 1 1 14 0v14Z','#877465')+path('M21 46V35a5 5 0 1 1 10 0v13Z','#c1dd95')+path('M9 21 37 24 53 19M12 26v15m22-13v16','none','#d8ae77',2.2)+tree(48,47,.83),
mountain:base()+path('M5 40 22 12 39 42Z','#529687')+path('M15 24 22 12 30 25 22 21Z','#e8fbff')+path('M14 45 37 8 57 41Z','#658da1')+path('M37 8 30 38 57 41Z','#547382')+path('M26 25 37 8 47 25 38 20 34 24 31 21Z','#f1fbff')+tree(11,48,1)+tree(43,50,.94,1)
};

const oval=(x: number, y: number, a: number, b: number, f: string,c='none',w=1)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;
const newArt = {
wheel:base('#a2debf')+ball(31,24,20,'#def3fb')+rep(8,i=>`<g transform="rotate(${i*22.5} 31 24)">${path('M31 4v40','none','#88b5cd',1.15)}</g>`)+oval(31,24,20,20,'none','#4286ae',2.5)+rep(10,i=>`<g transform="rotate(${i*36} 31 24)">${ball(31,4,2.8,'#45658c')}</g>`)+path('M20 49 31 24 41 50','none','#44678c',3)+ball(31,24,3.5,'#e47561'),
louvre:base('#e7cf9a')+box(8,38,29,14,'#d7aa74','#bb9055','#608097')+windows(11,28,5,2,'#665d54')+path('M8 46 33 14 55 41 36 52Z','#95e4ee','#fafdfa',1.6)+path('M36 51 33 15 55 41Z','#4c97af')+path('M36 51 33 15m-14 17 17 3 11-5M16 38l20 4 15-6M21 48l12-33 12 31','none','#fffce5',1.35),
church:base()+box(13,45,24,24,'#f0d09c','#bc9066','#a97956')+rep(2,i=>g(9+i*22,12+i*2,box(0,31,11,29,'#f6dca6','#c18f5c','#996f4f')+rect(2,7,2,10,'#836547',.8)+rect(7,7,2,10,'#836547',.8)+path('M0 6h11m-11 14h11','none','#d8af7a',1.8)))+ball(26,30,5,'#8a684c')+ball(26,30,3.4,'#7babc0')+path('M22 46v-5q4-9 8 0v6Z','#836547')+tree(9,49,.7,1),
dome:base()+box(10,45,27,14,'#f4d6a5','#b88d60','#d4ae73')+windows(13,36,5,1,'#7f7369')+path('M12 30Q14 12 29 12Q45 12 46 30Z','#d19c49')+path('M14 27Q18 12 29 12Q25 16 25 29Z','#ffe7a3')+rect(25,7,7,6,'#a97f46',1)+ball(28,6,3,'#ffd683')+path('M13 30h33m-25 6v9m6-9v9m6-9v9','none','#fff1d2',2.8)+tree(49,46,.85),
soviets:base('#cdddb2')+rep(4,i=>g(32,47-i*8,oval(0,0,22-i*5,5-i*.65,'#8399ab')+rect(-22+i*5,-9,44-i*10,9,'#ccd7da')+rep(9,j=>rect(-20+i*5+j*(5-i*1.22),-7,2,7,'#90a6b1'))+oval(0,-9,22-i*5,5-i*.65,'#fbf3d7')))+path('M29 15 31 7 35 7 36 14ZM31 9l-7-4m11 4 2 3','#627888','#627888',2)+ball(33,4,2.6,'#627888')+tree(11,49,.7),
spire:base()+box(7,44,31,12,'#f4d3a5','#bb8b5f','#a16946')+windows(10,36,6,1,'#8c6653')+box(20,47,15,26,'#edd4a6','#bd936b','#f8dfb8')+windows(22,25,3,4,'#705649')+box(24,22,9,10,'#ecd1a2','#b07b52','#ddae6f')+path('M26 14 30 2 34 15Z','#b77844')+ball(30,4,2,'#da4e47'),
redgate:base()+box(7,44,31,12,'#c35743','#a04937','#ffc09b')+windows(11,36,5,1,'#8c4238')+box(22,46,12,24,'#cc523f','#a33d30','#ffb892')+path('M18 22 30 5 44 21Z','#437e6c','#edecb1',1.6)+ball(29,29,4.9,'#42586c')+path('M29 26v3l3 1','none','#ffd87d',1.5)+ball(30,5,2.3,'#ef5448')+tree(47,49,.65),
stadium:base()+path('M6 30Q30 8 58 27L51 45Q30 56 11 43Z','#a2aebe')+oval(32,28,26,12,'#e4e6ef')+oval(32,28,18,7,'#c35144')+oval(32,30,13,4,'#8bc883')+path('M8 33 24 47 35 40 48 46 56 33M10 39 17 36 31 48 45 38 49 46M24 39 41 48','none','#f7fafc',1.7),
shard:base()+path('M15 45 34 4 45 46 31 52Z','#68a6bc')+path('M31 52 34 4 45 46Z','#47778e')+path('M19 40 34 4 27 44Z','#aadbec')+path('M18 39 30 44 43 39M22 32 31 36 41 32M25 26 32 29 39 26','none','#e2f7ff',1)+tree(13,49,.8),
apple:base()+oval(31,38,25,13,'#6594a0')+oval(31,34,25,13,'#bbd9de','#f7faff',2.3)+oval(31,34,17,8,'#8ec677','#fafeff',2)+tree(28,37,.65)+tree(34,36,.8),
heaven:base()+oval(32,44,24,8,'#dbe7ea')+oval(32,41,19,6,'#f1f8fa')+rep(3,i=>g(32,40-i*10,rect(-13+i*3,-10,26-i*6,12,'#cf4e40',2)+path(`M${-23+i*5}-5Q0 ${-11+i} 0 -19Q0 -11 ${23-i*5}-5Q0 0 ${-23+i*5}-5Z`,'#386899','#254e7c',1.5))),
observatory:base()+box(11,44,26,12,'#f4deb9','#c4996d','#fae8d0')+windows(13,36,5,1)+path('M13 33Q13 16 29 16T45 33Z','#6b949c')+path('M28 18 43 9 46 14 30 25Z','#466e7c')+tree(49,46,.82)
};
const lagoon=base('#76d4e5','#529ac6');
const ivory='#fff6d9', navy='#275073', tile='#41778b', rose='#dc6476';
const islandArt = {
  ship:lagoon+rect(17,25,29,15,ivory,3)+rect(24,17,14,10,ivory,2)+rect(26,20,10,4,tile)+
    rep(5,i=>rect(19+i*5,28,4,6,tile,1))+path('M7 36L33 40 58 32 51 46 32 53 13 47Z',navy,'#fff',2)+path('M12 42L32 47 53 40','none','#f28b48',3),
  sail:lagoon+path('M32 6V43','none',navy,2.5)+path('M29 9L9 36 29 37Z',ivory,'#fff',1.5)+
    path('M35 16L53 36 35 37Z','#fe7d52','#fff',1.6)+path('M7 39L29 43 56 39 47 48 26 52 13 48Z',navy,'#fff',2),
  beacon:lagoon+path('M21 47L26 16H38L43 47Z',ivory,navy,1.6)+path('M24 25H40L41 34H23Z',rose)+
    rect(23,9,18,10,'#ffda77',1)+path('M20 10L32 2 44 10ZM20 18H44V22H20Z',rose)+rect(29,39,6,9,navy,2),
  manor:base()+rep(2,i=>g(5+i*36,2,rect(0,22,18,20,ivory)+path('M-2 22L9 4 20 22Z',tile,'#fff',1.3)+windows(3,25,2,2,navy,8)))+
    rect(18,19,28,31,ivory,2)+path('M15 21L22 9 32 5 42 9 49 21Z',navy,'#fff',2)+path('M15 28L32 14 49 28Z',ivory,'#dbac65',1.8)+
    windows(21,31,4,1,navy,6)+rect(28,37,8,14,navy,3)+ball(32,23,3,'#efa941')+tree(6,46,1.1)+tree(58,46,1.1),
  fountain:base()+oval(32,44,23,10,'#5dbbdd','#fffbe6',3)+path('M32 42V17M14 41Q19 8 32 40Q44 8 51 41','none','#fff',4)+
    path('M25 43L30 30H34L39 43Z','#d09d55')+oval(32,27,11,5,'#f5ce89')+ball(32,14,5,'#68bef5'),
  glass:base()+path('M9 43V26Q31 -8 54 26V44L30 51Z','#83c7b7',navy,2)+path('M10 27L30 33 53 27M31 50V31Q31 19 25 14M17 45V30L22 16M42 47V30L37 14','none','#fff',2.4)+tree(9,46,1.3),
  music:base()+box(12,43,27,17,'#fee5cf','#c78775','#d37069')+windows(14,31,4,2)+path('M26 28V11L46 6V23M27 16L46 11','none',navy,4)+ball(22,28,6,navy)+ball(42,23,6,navy),
  rose:base()+tree(13,45,1.35)+tree(51,45,1.35)+path('M31 50L38 21M31 49Q12 43 22 31Q32 34 31 49M34 43Q50 27 47 43Z','#288063','#288063',3)+
    rep(6,i=>ball(31+10*Math.cos(i*1.047),22+10*Math.sin(i*1.047),9,rose))+ball(31,22,10,'#ffa5a5')+ball(31,22,5,'#ffd68a'),
  hedge:base()+path('M8 43V18H53V47H19V28H42V36H30','none','#408353',8)+path('M8 41V16H53V45H19V26H42V34H30','none','#7cc66a',5),
  swan:lagoon+path('M47 39Q54 11 42 12Q29 13 40 30L12 27Q13 52 38 47Q44 46 47 39Z','#fff',navy,2)+path('M45 16L57 21 47 22Z','#f49841')+ball(42,16,1.8,navy),
  mill:base()+path('M17 47L26 19H40L47 48Z',ivory,'#b68357',2)+path('M19 21L32 8 45 21Z',rose)+rect(28,38,7,10,navy,2)+
    rep(4,i=>'<g transform="rotate('+(i*90+32)+' 32 24)">'+path('M32 25V3H40L37 17H32Z','#fff2bc','#a66b33',2)+'</g>')+ball(32,24,4,navy),
  blimp:base()+rect(25,34,15,9,'#af6840',3)+path('M8 23L2 10 15 16M8 23L2 35 15 30Z',rose)+oval(33,23,25,14,'#ffcc61',navy,1.5)+path('M10 25Q36 32 56 23','none',rose,4),
  circus:base()+rect(13,30,38,18,ivory)+rep(4,i=>rect(14+i*10,30,5,18,rose))+path('M8 34Q26 24 32 7Q41 24 56 34Z',rose,'#fff',2)+path('M22 34L32 9 40 34Z',ivory)+rect(28,36,8,13,navy,3),
  coaster:base()+rep(6,i=>rect(10+i*8,19+i*4,3,27-i*4,navy))+path('M5 28Q15 -11 30 29T58 15','none','#fff',8)+path('M5 28Q15 -11 30 29T58 15','none',rose,5),
  beach:lagoon+oval(26,43,20,8,'#ffdf98')+path('M27 45L33 17','none','#92592d',3)+path('M9 22Q27 -12 55 30Z',rose,'#fff',2)+path('M22 24Q29 13 34 9L39 27Z',ivory),
};
const art: Record<string, string> = { ...shapes, ...newArt, ...islandArt };
const pinArt: Readonly<Record<string, string>> = {
'london-eye':'wheel','london-big-ben':'clock','london-st-pauls':'dome','london-greenwich':'observatory','london-buckingham':'museum','london-westminster-abbey':'church','london-shard-borough':'shard',
'paris-louvre':'louvre','paris-notre-dame':'church','paris-invalides':'dome',
'moscow-palace-soviets':'soviets','moscow-palace-alley':'park','moscow-narkomtiazhprom':'spire','moscow-kremlin':'redgate','moscow-eighth-sister':'spire','moscow-aeroflot-house':'spire','moscow-kotelnicheskaya':'spire','moscow-ukraina-hotel':'spire','moscow-mid-tower':'spire','moscow-pantheon':'dome','moscow-luzhniki':'stadium','moscow-novodevichy':'kremlin','moscow-msu':'spire','moscow-belorussky':'train','paris-roissypole':'train',
'beijing-bird-nest':'stadium','beijing-ice-ribbon':'stadium','beijing-water-cube':'stadium','beijing-temple-of-heaven':'heaven','beijing-ncp':'dome','beijing-jingshan':'palace',
'apple-park':'apple',griffith:'observatory',bixby:'bridge',capitol:'dome','california-los-angeles':'tower','california-san-diego':'tower','california-death-valley':'mountain','california-sacramento':'tower',
};


const byCategory: Readonly<Record<string, string>> = {
  transit: 'train', culture: 'museum', school: 'school', shopping: 'shop',
  office: 'tower', park: 'park', landmark: 'museum',
};
const placePatterns: [RegExp, string][] = [
  [/eiffel|埃菲尔/, 'eiffel'],
  [/forbidden|故宫|颐和园/, 'palace'],
  [/red-square|圣瓦西里|红场|克里姆林/, 'kremlin'],
  [/westminster|大本钟|威斯敏斯特/, 'clock'],
  [/tower-bridge|亚历山大三世桥|塔桥|alexandre|金门大桥/, 'bridge'],
  [/凯旋门|paris-arc/, 'arc'],
  [/yosemite|优胜美地/, 'mountain'],
  [/长城|城门|天安门|鼓楼/, 'gate'],
  [/airport|机场/, 'airport'],
  [/学校|大学|学院/, 'school'],
];
function iconKey(pin: Pin): string {
  if (Object.hasOwn(pinArt, pin.id)) return pinArt[pin.id];
  for (const [pattern, key] of placePatterns) {
    if (pattern.test(pin.id + ' ' + pin.name)) return key;
  }
  if (pin.icon && Object.hasOwn(art, pin.icon)) return pin.icon;
  return pin.cat && Object.hasOwn(byCategory, pin.cat) ? byCategory[pin.cat] : 'house';
}

// Self-contained URLs work inside the Tavern shadow root and its mobile WebView;
// a place marker and the same place in the directory reuse a single decoded asset.
const imageUrls = new Map<string, string>();
export function regionalIcon(pin: Pin): string {
  const key = iconKey(pin);
  const cached = imageUrls.get(key);
  if (cached) return cached;
  const image = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' + art[key] + '</svg>';
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(image);
  imageUrls.set(key, url);
  return url;
}
