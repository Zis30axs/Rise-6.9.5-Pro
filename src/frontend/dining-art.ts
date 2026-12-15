import { diningMenu } from '../runtime/dining';

/** Shared scene plate and Xitter photograph. Local vectors, no camera permission, canvas or external art.
 * Unit space: centre (0,0) on a glazed 286px plate. Nothing here is interpolated from text or save input. */
const points = (n:number, fn:(i:number)=>string) => Array.from({length:n}, (_,i)=>fn(i)).join('');
const group = (body:string,x=0,y=0,r=0,s=1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const oval = (x:number,y:number,a:number,b:number,color:string) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${color}"/>`;
const path = (d:string,f:string,s='none',w=2) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const stroke = (d:string,s:string,w=2) => path(d,'none',s,w);
const round = (x:number,y:number,w:number,h:number,r:number,color:string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const rim = (r:number,color:string,w=2) => `<circle r="${r}" stroke="${color}" fill="none" stroke-width="${w}"/>`;
const shadow = (w:number,h:number) => oval(4,9,w,h,'#58270e32');
const grain = (n:number,w:number,h:number,color:string) => points(n,i=>{
  const a=i*2.39996, radius=Math.sqrt((i+1)/n);
  return group(oval(0,0,3.4,1.6,color), Math.round(Math.cos(a)*radius*w), Math.round(Math.sin(a)*radius*h), i*55);
});
const leaf = path('M-18 3 Q-7-17 20-3 Q7 13-18 3','#648441') + path('M-18 3Q-7-17 20-3','#a5c65c') + stroke('M-14 2L10-2','#d5db7d',1.5);
const herb = group(leaf,-12,1,24)+group(leaf,11,-2,-34)+group(leaf,3,-14,-73,.9);
const tomato = oval(2,4,17,17,'#641c1655')+oval(0,0,17,17,'url(#red)')+oval(-6,-5,6,3,'#fff6d5af');
const berry = path('M-17-3Q-18-17 0-15Q25-19 14 7Q7 21-1 20Q-16 13-17-3','url(#red)')+grain(10,13,13,'#ffdda3')+group(herb,0,-14,15,.58);
const butter = oval(2,3,30,27,'#914c1c59')+oval(0,0,29,26,'url(#toast)')+stroke('M-23 5Q-8 15 0 7T24 1','#ffc96b',5)+grain(9,25,20,'#ae632d');
const slice = oval(0,0,26,26,'#ffbb39')+oval(0,0,23,23,'#fff8b8')+points(8,i=>group(path('M0 0L1-21Q8-22 14-16Z','#fabe53'),0,0,i*45));
const rice = oval(0,3,53,49,'#dbc8ab') + oval(0,0,54,47,'#fff8df') + grain(75,51,43,'#eddec3') + grain(11,22,16,'#4d4937');
const egg = path('M-23-12Q-6-33 14-18Q42 7 12 22Q-13 35-27 8Z','#fff5cf')+oval(2,1,15,15,'#f5a329')+oval(-3,-5,7,4,'#ffdf6c');
const steak = shadow(66,45)+oval(0,0,66,43,'url(#grill)') + grain(40,60,34,'#b35728')
  +stroke('M-36-23L-21 21M-12-31L8 23M14-30L33 19M41-26L52 10','#693323',5)+stroke('M-47-16Q-37-31-16-33','#d69452',6);
const toast = round(-72,-72,150,154,28,'#87401f')+round(-75,-78,148,149,26,'url(#toast)')+round(-66,-69,130,130,21,'#ffd58b')+grain(56,59,61,'#ecb267');
const cup = (drink:string, kind:'plain'|'latte'|'citrus'|'leaf'='plain')=>shadow(98,94)
  +stroke('M72-29C159-46 151 43 72 32','#c2ad95',22)+stroke('M72-31C157-49 146 39 72 29','#fffcdf',15)
  +oval(0,4,94,94,'#c5baa3')+oval(0,0,94,94,'url(#china)')+rim(91,'#fffce5',3)+oval(0,0,81,81,drink)+rim(79,'#76341659',3)
  +stroke('M-68-28Q-54-64-12-73','#ffffff6e',4)+stroke('M48 52L60 37','#f6c77d86',3)
  +(kind==='latte' ? group(points(5,i=>group(path('M0 0C-68 11-59-23-8-4C-38-48 8-49 0 0','#fff5d1'),i*10-18, i*-10+21,45,1-i*.12))
      +stroke('M-39 38Q-15 14 30-29','#fff5d1',6),0,0,44) : kind==='citrus'?group(slice,38,-48,-12,1.1)+group(herb,6,-20,-16) : kind==='leaf'?group(leaf,-9,-20,-28,1.2)+group(leaf,12,-4,6,.85):'');
const glass=(drink:string)=>shadow(91,91)+oval(0,0,91,91,'#f6ffffc0')+rim(90,'#b1ded9',4)+oval(0,0,81,81,drink)
  +points(5,i=>group(round(-21,-20,42,41,9,'#ecffff8a')+stroke('M-15 4V-11Q-16-16-10-16H7','#fff9',4),44*Math.cos(i*1.25),44*Math.sin(i*1.25),i*53))
  +points(20,i=>group(rim(1+i%4,'#fffacd9e',1.6),Math.sin(i*2)*75,Math.cos(i*2)*70))
  +stroke('M25 0L108-87','#47786b',9)+stroke('M25-2L106-88','#a9d6c1',3);
const soup=(base:string)=>shadow(109,106)+oval(0,0,111,111,'#59392f')+rim(106,'#e78452',4)+oval(0,0,99,99,base);
const noodles = points(15,i=>group(stroke('M-42-49Q0-92 44-36T11 51T-53 22Q-88-4-21-41T46 15Q68 47-34 53',i%2?'#e8a749':'#ffdc91',4),i%7,i%3,i*39,.52+i*.034));
const grillBall=shadow(34,33)+oval(0,0,35,35,'url(#grill)')+stroke('M-27-8Q-25-23-6-27','#e9aa5e',5);
const dumpling=path('M-30 3Q0-51 30 3Q0 26-30 3','url(#china)','#d4ac74')+stroke('M-22-3L-13 1M-12-11L-5-3M0-16V-6M13-10L7-4M21-2L14 1','#c69d65',2);
const salad=points(8,i=>group(herb,31*Math.sin(i),25*Math.cos(i),i*65,1.1))+group(tomato,16,-1)+group(tomato,-6,23,0,.76);
const parfait=shadow(90,89)+oval(0,0,90,89,'#e4f4d9')+rim(88,'#fcffeb',4)+oval(0,0,81,81,'#7f9a44')
  +points(9,i=>group(oval(0,0,23,22,'#fff7d9'),53*Math.cos(i*.7),53*Math.sin(i*.7)))
  +group(oval(0,3,44,43,'url(#matcha)')+grain(42,33,32,'#a2ae47'),-23,18)
  +group(berry,30,-14,16,1.45)+group(herb,-17,-40,24,1.2)+group(round(-9,-40,18,80,6,'#dda747')+points(6,i=>stroke(`M-7 ${i*12-32}l15 -6`,'#f8d27c',4)),43,-57,32);
const teaPair=(food:string,tea:string)=>group(cup(tea,'leaf'),71,-48,6,.5)+group(food,-28,18,-26,.81);
const skewers=(bit:string)=>stroke('M-117 0H114','#9c6438',9)+stroke('M-117-2H114','#f4ce92',3)+points(3,i=>group(bit,-65+i*57,0,12,.85));
const pie=oval(0,4,99,94,'#965125')+oval(0,0,97,93,'url(#toast)')+points(27,i=>group(oval(0,0,11,6,'#efac50'),85*Math.sin(i*.2327),83*Math.cos(i*.2327),-i*13.333))
  +stroke('M-55-24L8 38M-19-45L44 18M-46 13L13-44M-6 33L48-22','#ad6626',6);
const strawberryCake=path('M-67 75L-69 58 43-73Q88-49 85 39L80 52Z','#b77545')+path('M-72 60L34-81Q99-50 82 47Z','#fff6d7')
  +group(berry,44,-22,34,1.45)+group(berry,38,16,54,1.18)+group(herb,13,4,-12);
function food(id:string):string {
  switch(id){
    case 'drink-latte': return cup('url(#latte)','latte');
    case 'matcha-latte': return cup('url(#matcha)','latte');
    case 'bookcafe-coffee': return cup('url(#coffee)')+group(butter,-96,38,0,.58);
    case 'drink-coffee': return cup('url(#coffee)');
    case 'drink-tea': return cup('url(#amber)','leaf');
    case 'teahouse-tea': return glass('#acb850')+group(herb,-28,20);
    case 'market-ginger-tea': return cup('url(#amber)','citrus');
    case 'margo-peach-oolong': return cup('#d59157','leaf')+group(path('M-21 0Q-6-19 19-6Q-2-5-8 12Z','#ffc1a0'),-23,30);
    case 'market-yuzu-soda': case 'margo-yuzu-soda': return glass('#ffd263')+group(slice,-42,-36,15,1.3)+group(herb,-19,-4,8);
    case 'margo-mango-juice': return glass('#ffa51c')+group(herb,5,-12);
    case 'market-ramune': return glass('#64c8d0')+oval(3,7,16,16,'#42889ea1')+rim(16,'#fff7');
    case 'diner-drink-bar': return glass('#cc5a3b')+group(slice,-29,-41);
    case 'market-barley-tea': return glass('#9c6022');
    case 'aquarium-soda': return group(glass('#51bedd'),-30,16,0,.89)+group(oval(0,0,41,37,'#fffde9')+oval(-14,-4,3,4,'#332524')+oval(14,-4,3,4,'#332524')+oval(0,3,5,4,'#473733')+stroke('M-13 3H-24M13 3H24M-12 8L-24 12M12 8L24 12','#83543a'),72,-48);
    case 'beijing-qianmen-douzhi': return group(cup('#ccc19a'),-15,15,0,.8)+group(rim(27,'#ae5a18',15)+rim(25,'#f9b341',7),65,-56);
    case 'eat-dessert': return strawberryCake;
    case 'matcha-parfait': return parfait;
    case 'matcha-warabi': return teaPair(points(6,i=>group(round(-29,-27,59,53,10,'url(#matcha)')+grain(15,24,21,'#808b3e'),(i%3-1)*61,(i>2?28:-29),i%2?2:-4)),'#9ca83c');
    case 'margo-caramel-pudding': return shadow(93,87)+oval(0,0,95,90,'url(#latte)')+oval(0,0,79,78,'#ffc951')+oval(-3,-5,66,65,'url(#amber)')+stroke('M-60-7Q-54-49-16-57','#fff6b980',7)+group(tomato,18,-31)+group(herb,-3,-42);
    case 'margo-basque-cheesecake': return path('M-84 62L25-77Q88-65 92 34L85 44Z','#f4b75a')+path('M-84 46L25-86Q88-72 89 36Z','url(#grill)')+grain(24,47,32,'#e39747')+group(herb,41,-18);
    case 'margo-butter-scone': return group(butter,-20,5,-14,2.6)+group(herb,55,-35)+group(round(-25,-14,50,28,6,'#ffef89'),-19,-7,-12);
    case 'london-covent-cream-tea': return teaPair(group(butter,-10,-9,15,2.2)+oval(22,34,24,23,'#fff3db')+oval(45,5,24,22,'#b12439'),'#af5d28');
    case 'takao-teahouse': case 'teahouse-snack': return teaPair(skewers(grillBall),'#acb94a');
    case 'market-dango': return group(skewers(grillBall),0,0,-38,1.16);
    case 'market-fruit-candy':return group(skewers(group(berry,0,0,-86,1.65)),0,0,-33,1.14);
    case 'market-castella':return points(7,i=>group(butter,60*Math.sin(i),60*Math.cos(i),i*20))+butter;
    case 'market-shaved-ice':return oval(0,0,92,92,'#f6faf4')+grain(105,77,81,'#fdd36c')+group(slice,20,-45,0,1.47)+group(herb,-14,-23);
    case 'market-taiyaki':return group(path('M-73-3L-110-42L-118 33L-75 14Q16 110 102 4Q27-91-73-3','url(#toast)','#aa6226',5)+oval(69,-7,6,6,'#714424')+stroke('M47-35Q26-6 47 31M-38-8q17 9 0 18M-6-24q19 9 0 18M-6 0q19 9 0 18M-6 22q19 9 0 18M20-19q14 9 0 18M20 5q14 9 0 18','#b76a21',4),0,0,-24);
    case 'market-karaage': return points(3,i=>group(group(butter,0,0,0,1.55),52*Math.sin(i*2.1),52*Math.cos(i*2.1),i*35))+group(slice,67,25);
    case 'market-takoyaki': return points(3,i=>group(grillBall+stroke('M-23-19L6-26 -30-1 22-13 -17 18 24 5 0 24','#fff7d3',3)+grain(15,26,20,'#729249'),49*Math.sin(i*2.1),49*Math.cos(i*2.1),i*14,1.24));
    case 'market-yakitori': return group(skewers(group(steak,0,0,0,.48)),0,0,-34,1.1)+group(slice,32,55);
    case 'market-yaki-onigiri': return path('M-82 36L-24-68Q-5-101 20-74L90 34Q106 73 60 81H-55Q-111 80-82 36','url(#toast)')+grain(83,53,60,'#bd7b2e')+round(-33,27,66,57,5,'#393d29');
    case 'market-edamame': return points(10,i=>group(path('M-39-4Q0-15 45-1Q0 25-39-4','#6b9838')+points(3,j=>oval((j-1)*21,0,10,6,'#b3cf55')),Math.cos(i*2.4)*Math.sqrt(i)*24,Math.sin(i*2.4)*Math.sqrt(i)*24,i*61));
    case 'market-oden': return soup('#cd934c')+oval(-32,-28,49,49,'#fff1c4')+oval(-32,-28,44,44,'#e9cf79')+path('M13 70L66-41L-62 58Z','#8b8374')+group(herb,-35,32);
    case 'moscow-pelmeni':return soup('#ddd0aa')+points(11,i=>group(dumpling,Math.cos(i*2.4)*Math.sqrt(i)*23,Math.sin(i*2.4)*Math.sqrt(i)*23,i*64))+oval(0,0,36,26,'#fffdeb')+herb;
    case 'eat-noodles':return soup('#a64d25')+noodles+group(egg,39,24,14,1.44)+group(herb,-48,-26,22,1.23)+group(steak,-16,31,-30,.47);
    case 'beijing-qianmen-noodles':return soup('#edae4a')+noodles+oval(-4,-9,54,41,'#7c3d24')+grain(63,45,38,'#ae6037')+points(8,i=>group(round(-3,-30,6,66,2,i%2?'#4c8541':'#a5c563'),(i-3)*9,54,60+i*3));
    case 'bookcafe-sandwich': return group(toast,0,0,24,1.17)+group(stroke('M-58-62L58 61','#874518',13)+stroke('M-58-62L58 61','#689444',6),0,0,24,1.17)+group(tomato,72,49);
    case 'london-covent-stargazy-pie':return pie+points(5,i=>group(path('M-14 8L-10-22Q0-44 11-20L17 7Z','#617278')+oval(4,-14,5,5,'#fff')+oval(4,-16,2,2,'#342c26'),55*Math.cos(i*1.25),55*Math.sin(i*1.25),i*72));
    case 'london-paddington-pasty':return group(path('M-106 0A106 106 0 0 0 106 0Z','url(#toast)')+points(15,i=>group(oval(0,0,12,8,'#d08331'),90*Math.cos(i*.22),91*Math.sin(i*.22),i*12)),22,-41,-30)+group(herb,-50,-43);
    case 'london-paddington-beans':return group(toast,0,0,-18,1.14)+points(68,i=>group(oval(0,0,11,7,i%2?'#b54217':'#d95f26')+oval(-3,-2,5,2,'#efac63'),Math.cos(i*2.4)*Math.sqrt(i)*10,Math.sin(i*2.4)*Math.sqrt(i)*10,i*11));
    case 'paris-notre-dame-baguette':return group(round(-43,-109,86,220,43,'url(#toast)')+round(-32,-91,64,183,28,'#de7872')+round(-32,-92,57,187,26,'#fff1ad')+round(-29,-98,55,194,26,'url(#toast)')+points(4,i=>stroke(`M-18 ${i*40-48}l36 -21`,'#ffe297',7)),0,0,43);
    case 'paris-notre-dame-escargots':return points(6,i=>group(grillBall+stroke('M23 4Q14 30-8 17T-10-9T11-5Q13 8 0 5','#f9d381',5)+group(herb,-13,-13,26,.5),70*Math.cos(i*Math.PI/3),70*Math.sin(i*Math.PI/3),i*60))+herb;
    case 'paris-notre-dame-foie-gras':return group(toast,0,0,19)+points(3,i=>group(round(-50,-24,102,51,17,i%2?'#c98568':'#e3957a'),4,i*34-35,-20))+herb;
    case 'fresno-burger-king-whopper':case 'eat-mall-meal':return group(oval(0,6,87,89,'#6f4123')+points(14,i=>group(leaf,82*Math.cos(i*.45),82*Math.sin(i*.45),i*66,1.4))+oval(0,0,83,83,'url(#toast)')+grain(49,68,66,'#ffedb2'),-15,4)+points(6,i=>group(round(-5,-43,11,86,2,'#f3b039'),67+i*6,15-i*7,i*8));
    case 'monterey-clam-chowder':return soup('#fff1b9')+grain(38,75,75,'#d29162')+group(herb,-18,14)+group(butter,68,-46,55,1.6);
    case 'uni-set-meal':case 'eat-meal':case 'diner-hamburg':
      return group(rice,-43,39,-30)+group(salad,51,37,18,.83)+group(steak,-6,-41,18,1.22)+(id==='eat-meal'?group(egg,-15,-37,8,1.2):'')+
        (id==='uni-set-meal'?group(soup('#a96a38')+grain(11,64,63,'#fff3db')+herb,204,-71,0,.57):'');
    default:return '';
  }
}
const washes = {
  china:['#fffdf3','#ddcead'], red:['#f86742','#b22d21'], toast:['#ffde89','#c36820'], latte:['#dda267','#a85b27'],
  grill:['#cf7731','#673220'], amber:['#eaaa45','#9f4e18'], coffee:['#733e25','#321d1c'], matcha:['#acc85e','#587d39'],
};
const defs = `<defs>
 ${Object.entries(washes).map(([id,[a,b]])=>`<radialGradient id="${id}" cx=".35" cy=".26" r=".76"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('')}
 <linearGradient id="oak" x2=".86" y2=".78"><stop stop-color="#db9c59"/><stop offset="1" stop-color="#90512e"/></linearGradient>
 <linearGradient id="day" x2="1" y2=".38"><stop stop-color="#ffeabe" stop-opacity=".48"/><stop offset=".64" stop-color="#ffecb5" stop-opacity="0"/><stop offset="1" stop-color="#3c1e17" stop-opacity=".19"/></linearGradient>
 <pattern id="grain" patternUnits="userSpaceOnUse" width="600" height="75" patternTransform="rotate(-14)">
  ${points(15,i=>stroke(`M0 ${i*5}q120 ${Math.round(13*Math.cos(i))} 300 0t300 0`,i%2?'#64351118':'#ffefab14',1+i%2))}
 </pattern></defs>`;
const memo = new Map<string,string>();
export function diningPicture(id:string):string {
  if (!diningMenu.has(id)) return '';
  const prior=memo.get(id); if (prior) return prior;
  const subject=food(id); if (!subject) return '';
  const drink=diningMenu.get(id)?.course==='饮品';
  const scene=defs+round(0,0,640,380,0,'url(#oak)')+round(0,0,640,380,0,'url(#grain)')
    +group(round(-232,-160,466,330,12,'#6b301d40')+round(-237,-168,466,330,12,drink?'#395f54':'#9e4431')
     +points(27,i=>stroke(`M-237 ${i*12-158}h466`,'#fef8d21c',1))+points(37,i=>stroke(`M${i*12-223}-166v326`,'#fff8d212',1))
     +stroke('M-216-160V154M206-160V154','#e8ca8c8a',3),305,196,-8)
    +group(round(-42,-123,84,246,3,'#6d361a46')+round(-47,-130,84,246,3,'#f1dbac')+stroke('M-32-130V116M-26-130V116','#bf6239',3),128,224,-18)
    +group(shadow(152,149)+oval(1,4,151,150,'#a99876')+oval(0,0,151,150,'url(#china)')+rim(148,'#f9f1dc',4)+rim(140,'#39736b',3)+rim(134,'#69988a',1.5)+rim(119,'#c0ae8f83',5)+oval(0,1,118,118,'#f8edcf')+subject,304,189,-8)
    +group(drink?stroke('M0-95V116','#5f534a',15)+stroke('M-2-99V114','#e0d5be',12)+oval(0,-94,29,45,'#9b8f80')+oval(-3,-99,27,43,'#f6ebd8')+oval(-5,-103,22,34,'#bcad9f')+stroke('M-21-93Q-24-123-7-130','#fff',5)
      :points(2,i=>group(path('M-3-138H3L6 131Q0 138-6 131Z','#4a2921')+stroke('M0-118V111','#a26042',2)+round(-5,60,10,48,3,'#d88a34')+stroke('M-5 88H5M-5 94H5','#efd69e',3),i*22,0,i*2)),489,202,12)
    +group(herb,21,89,-31,2.7)+group(herb,22,16,22,3.2)+group(herb,604,356,-27,2.3)
    +round(0,0,640,380,0,'url(#day)')+path('M0 40L96 0H242L0 220ZM0 247L289 0H346L0 301Z','#fff4bd23');
  const picture='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="380" viewBox="0 0 640 380">${scene}</svg>`);
  if(memo.size>=20)memo.delete(memo.keys().next().value!);
  memo.set(id,picture);
  return picture;
}

/**
 * The live plate is separate from the at-service Xitter illustration above.
 * Every state uses the same viewpoint; crockery stays put while actual food
 * components disappear or the liquid level falls. No time advances in these frames.
 */
export type TableGesture = 'chopsticks' | 'spoon' | 'fingers' | 'sip';
const threePieceDishes = new Set(['market-takoyaki','market-karaage','market-yakitori','market-dango','market-fruit-candy']);
const pairedTea = new Set(['takao-teahouse','teahouse-snack','london-covent-cream-tea','matcha-warabi']);
const braised = new Set(['eat-noodles','beijing-qianmen-noodles','moscow-pelmeni','monterey-clam-chowder','market-oden']);
const mainCourse = new Set(['uni-set-meal','eat-meal','diner-hamburg']);
export function servingPortions(id:string): number {
  return threePieceDishes.has(id) ? 3 : mainCourse.has(id) || braised.has(id) || pairedTea.has(id) || id==='matcha-parfait' ? 5 : 4;
}
export function servingGesture(id:string, portion:number): TableGesture {
  if (id==='aquarium-soda') return portion>2?'sip':'spoon';
  if (id==='beijing-qianmen-douzhi') return portion>2?'sip':'fingers';
  if (diningMenu.get(id)?.course==='饮品' || (pairedTea.has(id) && portion>(id==='matcha-warabi'?4:3))) return 'sip';
  if (['matcha-parfait','margo-caramel-pudding','market-shaved-ice','monterey-clam-chowder','eat-dessert'].includes(id)) return 'spoon';
  if (braised.has(id) || mainCourse.has(id) || ['market-takoyaki','market-edamame','paris-notre-dame-escargots'].includes(id)) return 'chopsticks';
  return 'fingers';
}

const porcelainPlate = shadow(150,145)+oval(2,6,150,145,'#9a8e72')+oval(0,0,150,145,'url(#china)')
  +oval(0,0,145,140,'none').replace('/>',' stroke="#fffbec" stroke-width="4"/>')
  +rim(138,'#497c71',2.5)+rim(133,'#497c7166',1)+oval(-1,1,116,112,'#f3e7c8')+stroke('M-114-23Q-114-75-45-106','#fff9e1',2.6);
const spoonArt = stroke('M0-96V109','#826b52',14)+stroke('M-2-111V108','#ded3b8',11)
  +oval(1,-94,32,49,'#8a806b')+oval(-1,-98,30,47,'#f7ecce')+oval(-1,-99,25,40,'#afa290')
  +stroke('M-22-99Q-23-122-10-131','#fff3db',5);
const chopstickArt = points(2,i=>group(path('M-3-139H3L7 129Q1 139-7 129Z','#4c2b22')
  +stroke('M-1-130L-2 127','#9c592e',1.7)+round(-6,65,12,54,2,'#bb6729')+stroke('M-6 78H6M-6 84H6','#cfa47b',1.2),i*17,0,i*2));
const fragments = (taken:number, shade='#895122') => taken===0 ? '' : points(Math.min(15,taken*4),i=>{
  const a=i*2.4+.52, radius=48+(i%5)*13;
  return group(path('M-4-2L3-4L5 2 0 4-4 2Z',shade),Math.cos(a)*radius,Math.sin(a)*radius,i*49,.24+(i%4)*.13);
});
const sequence = (length:number,taken:number,max:number,render:(index:number)=>string)=>points(length,i=>i>=Math.floor(taken*length/max)?render(i):'');
const liveNeedle = (body:string, progress:number, total:number, localEdge=0, facing=1)=>{
  if (!progress) return body;
  if (progress>=total) return '';
  // Each bite creates an irregular edge rather than shrinking the whole dish.
  const x = 105-205*progress/total+localEdge;
  const edge = 'M-290-235H'+(x+28)+'V-110q-21 16-10 35q-31 11-21 31q-34 13-20 36q-21 8-12 26q-12 20 11 35q-10 17 11 32L'+(x+25)+' 230H-290Z';
  const clip = 'n'+progress+'p'+total+'o'+(localEdge+80)+(facing<0?'r':'l');
  return '<clipPath id="'+clip+'">'+path(edge,'#fff')+'</clipPath><g transform="scale('+facing+' 1)"><g clip-path="url(#'+clip+')"><g transform="scale('+facing+' 1)">'+body+'</g></g></g>';
};
const innerDish = (radius:number, hue:string)=>oval(0,3,radius,radius,'#bfbbab')+oval(0,0,radius,radius,'url(#china)')+
  rim(radius-3,'#fffdf3',3)+oval(0,2,radius-13,radius-13,hue)+stroke('M-56-37Q-53-55-29-60','#fffdf1d1',3);
const fluid = (fill:string,h:number,high=80) => {
  if(h<=0)return '';
  const y = 23*(1-h), rx=high*(.37+.63*h), ry=high*(.48+.52*h);
  return oval(0,y,rx,ry,fill)+oval(0,y,rx,ry,'none').replace('/>',' stroke="#6b3f3070" stroke-width="2"/>')
    +group(stroke('M-72-9Q-63-47-37-58','#fff8d386',3),0,y,0,rx/80);
};
const pinkPeach = group(path('M-21 0Q-6-19 19-6Q-2-5-8 12Z','#ffc1a0'),19,-34);
const latteHeart = points(5,i=>group(path('M0 0C-68 11-59-23-8-4C-38-48 8-49 0 0','#fff5d1'),i*10-18,i*-10+21,45,1-i*.12))
  +stroke('M-39 38Q-15 14 30-29','#fff5d1',6);
function sippedCup(fill:string,h:number,kind:'plain'|'latte'|'leaf'|'citrus'|'peach'='plain'){
  return shadow(98,94)+stroke('M72-29C159-46 151 43 72 32','#a99d87',22)
    +stroke('M72-31C157-49 146 39 72 29','#fffcdf',15)+innerDish(94,'#dfcdb1')
    +oval(0,14,46,56,'#efddbd')+fluid(fill,h,81)
    +(h>0?group(kind==='latte'?group(latteHeart,0,0,42):kind==='leaf'?group(leaf,-9,-20,-28,1.17)+group(leaf,12,-4,6,.85)
       :kind==='citrus'?group(slice,38,-42,-12,1.1)+group(herb,6,-20,-16):kind==='peach'?pinkPeach+group(leaf,-9,-20,-28,1.16):'',0,23*(1-h),0,.42+.58*h)
      :stroke('M-32 49Q0 68 23 51','#ab7a5360',3));
}
function sippedGlass(fill:string,h:number,kind:'plain'|'citrus'|'mint'|'ramune'='plain'){
  return shadow(92,92)+oval(0,0,92,92,'#eaf6e3da')+rim(89,'#b8e0d2',4)+oval(0,13,63,71,'#f6ffff85')+fluid(fill,h,80)
    +points(h>0?Math.round(4*h)+1:2,i=>group(round(-19,-18,38,37,9,'#ecffffad')+stroke('M-14 4V-9Q-15-14-8-14H8','#ffffffe0',3),
      46*h*Math.cos(i*1.84)+(1-h)*(i*35-15),40*h*Math.sin(i*1.84)+21*(1-h),i*53,.77+.23*h))
    +(h>0?points(Math.ceil(15*h),i=>group(rim(1+i%4,'#fffacf9e',1.5),Math.sin(i*2.5)*76*h,Math.cos(i*1.6)*70*h+18*(1-h))):'')
    +(kind==='ramune'?oval(3,20,13,13,'#589f9ab6'):kind==='citrus'?group(slice,-44,-48,15,1.23):kind==='mint'&&h>0?group(herb,-13,-21+h*8):'')
    +stroke('M27 2L107-85','#356c62',8)+stroke('M27 0L107-87','#c2e7d2',2);
}
function bowl(h:number,color:string,body:string){
  return shadow(110,105)+oval(0,5,111,109,'#402a26')+oval(0,0,112,109,'#674238')
    +rim(106,'#e3a36b',4)+oval(0,2,99,97,'#755849')+oval(0,16,73,77,'#9d7355')+fluid(color,h,99)+body
    +stroke('M-101-25Q-96-53-66-82','#f9d2a8a8',3);
}
const noodleStrand=(i:number)=>group(stroke('M-42-49Q0-92 44-36T11 51T-53 22Q-88-4-21-41T46 15Q68 47-34 53',i%2?'#e8a749':'#ffdc91',4),i%7,i%3,i*39,.52+i*.034);
const friedBall=grillBall+stroke('M-23-19L6-26 -30-1 22-13 -17 18 24 5 0 24','#fff7d3',3)+grain(15,26,20,'#729249');
const liveSkewer=(bit:string,taken:number)=>stroke('M-117 0H114','#9c6438',9)+stroke('M-117-2H114','#f4ce92',3)
   +points(3,i=>i<(3-taken)?group(bit,-65+i*57,0,12,.85):'');
function liveFood(id:string, taken:number, total:number):string {
  const left=1-taken/total;
  const some=(until:number,markup:string)=>taken<until?markup:'';
  switch(id){
    case 'drink-latte': return sippedCup('url(#latte)',left,'latte');
    case 'matcha-latte': return sippedCup('url(#matcha)',left,'latte');
    case 'drink-coffee': return sippedCup('url(#coffee)',left);
    case 'bookcafe-coffee': return group(sippedCup('url(#coffee)',left),8,-7)+some(2,group(butter,-96,58,12,.67));
    case 'drink-tea': return sippedCup('url(#amber)',left,'leaf');
    case 'market-ginger-tea': return sippedCup('url(#amber)',left,'citrus');
    case 'margo-peach-oolong': return sippedCup('#d59157',left,'peach');
    case 'beijing-qianmen-douzhi': return group(sippedCup('#ccc19a',1-Math.max(0,taken-2)/2),-24,11,0,.8)
      +some(2,group(liveNeedle(rim(27,'#ae5a18',15)+rim(25,'#f9b341',7),taken,2,-26),79,-61));
    case 'teahouse-tea': return sippedGlass('#a8b52d',left,'mint');
    case 'diner-drink-bar': return sippedGlass('#cc5a3b',left,'citrus');
    case 'market-barley-tea': return sippedGlass('#a46526',left);
    case 'market-ramune': return sippedGlass('#5cbad0',left,'ramune');
    case 'market-yuzu-soda': case 'margo-yuzu-soda': return sippedGlass('#eab546',left,'citrus');
    case 'margo-mango-juice': return sippedGlass('#f69822',left,'mint');
    case 'aquarium-soda':
      return group(sippedGlass('#46aece',1-Math.max(0,taken-2)/2),-31,14,0,.86)+some(2,group(liveNeedle(oval(0,0,41,37,'#fffde9')
        +oval(-14,-4,3,4,'#332524')+oval(14,-4,3,4,'#332524')+oval(0,3,5,4,'#473733'),taken,2,-37),77,-52));
    case 'market-takoyaki': return sequence(3,taken,3,i=>group(friedBall,51*Math.sin(i*2.1),51*Math.cos(i*2.1),i*14,1.24));
    case 'market-karaage': return sequence(3,taken,3,i=>group(butter,54*Math.sin(i*2.1),54*Math.cos(i*2.1),i*35,1.55))+group(slice,69,25,6,.75);
    case 'market-dango': return group(liveSkewer(grillBall,taken),0,0,-38,1.16);
    case 'market-yakitori': return group(liveSkewer(group(steak,0,0,0,.48),taken),0,0,-34,1.10)+group(slice,36,57,8,.74);
    case 'market-fruit-candy': return group(liveSkewer(group(berry,0,0,-86,1.65),taken),0,0,-33,1.14);
    case 'market-castella': return sequence(8,taken,total,i=>i===7?butter:group(butter,60*Math.sin(i),60*Math.cos(i),i*20));
    case 'market-edamame':
      return sequence(12,taken,4,i=>group(path('M-39-4Q0-15 45-1Q0 25-39-4','#689345')
        +points(3,j=>oval((j-1)*21,0,10,6,'#c8d673')),Math.cos(i*2.4)*Math.sqrt(i)*23,Math.sin(i*2.4)*Math.sqrt(i)*23,i*61));
    case 'paris-notre-dame-escargots':
      return sequence(6,taken,4,i=>group(grillBall+stroke('M23 4Q14 30-8 17T-10-9T11-5Q13 8 0 5','#f9d381',5)
        +group(herb,-13,-13,26,.5),70*Math.cos(i*Math.PI/3),70*Math.sin(i*Math.PI/3),i*60))+some(4,herb);
    case 'matcha-warabi':
      return group(sippedCup('#9ca83c',taken<5?1:0,'leaf'),74,-59,6,.52)
        +group(sequence(6,Math.min(4,taken),4,i=>group(round(-26,-25,53,50,10,'url(#matcha)')+grain(15,24,21,'#808b3e'),
          (i%3-1)*57,i>2?29:-25,i%2?2:-4)),-33,20,-19,.83);
    case 'takao-teahouse': case 'teahouse-snack':
      return group(sippedCup('#acb94a',taken<4?1:taken===4?.5:0,'leaf'),68,-51,6,.59)
        +group(liveSkewer(grillBall,Math.min(taken,3)),-28,31,-29,.9);
    case 'london-covent-cream-tea':
      return group(sippedCup('#af5d28',taken<4?1:taken===4?.5:0),78,-55,10,.52)
        +group(liveNeedle(group(butter,-10,-9,15,2.2)+oval(22,34,24,23,'#fff3db')+oval(45,5,24,22,'#b12439'),
          Math.min(taken,3),3,22),-40,23,-12,.9);
    case 'margo-caramel-pudding':
      return liveNeedle(food(id),taken,total,8,-1)+some(4,stroke('M8 67q10 5 22 1','#8150219e',3));
    case 'matcha-parfait': {
      const inset=oval(0,3,91,89,'#a3b3a0')+oval(0,0,90,89,'#e4efdc')+rim(87,'#fffdf0',4)+oval(0,0,76,76,'#c6d0ac');
      if(!left)return inset+stroke('M-43 47Q-21 59 2 53M24 24l16-8','#6d7c416b',3);
      return inset+some(5,oval(taken*-6,taken*3,84*left+5,75*left+8,'#8b9a45'))
        +sequence(9,taken,total,i=>group(oval(0,0,23,22,'#fff7d9'),57*Math.cos(i*.698),52*Math.sin(i*.698)))
        +liveNeedle(group(oval(0,3,46,44,'url(#matcha)')+grain(42,38,36,'#aeb554'),-23,14),taken,total,35)
        +some(3,group(berry,38,-15,16,1.48))+some(2,group(herb,-17,-40,24,1.15))
        +some(1,group(round(-9,-40,18,80,6,'#dda747')+points(6,i=>stroke('M-7 '+(i*12-32)+'l15 -6','#f8d27c',4)),43,-58,32));
    }
    case 'market-shaved-ice':
      return innerDish(97,'#c4dfcd')+some(4,liveNeedle(oval(0,0,83,82,'#f6faf4')+grain(105,74,70,'#f7b767')
        +group(slice,20,-42,0,1.5)+group(herb,-14,-23),taken,total,14))
        +stroke('M-40 45q21 21 46 11','#d7a8538a',3);
    case 'market-oden':
      return bowl(left,'#cd934c',some(1,oval(-32,-28,49,49,'#fff1c4')+oval(-32,-28,43,43,'#e9cf79'))
        +some(3,path('M13 70L66-41L-62 58Z','#8b8374')+group(herb,-35,32)));
    case 'moscow-pelmeni':
      return bowl(left*.65,'#a98251',sequence(11,taken,total,i=>group(dumpling,Math.cos(i*2.4)*Math.sqrt(i)*23,
        Math.sin(i*2.4)*Math.sqrt(i)*23,i*64))+some(4,oval(0,0,36,26,'#fffdeb')+herb));
    case 'eat-noodles': case 'beijing-qianmen-noodles':
      return bowl(left*(id==='eat-noodles'?1:.83),id==='eat-noodles'?'#a64d25':'#edae4a',
        sequence(21,taken,total,i=>noodleStrand(i*.72))
        +(id==='eat-noodles'?some(2,group(steak,-16,31,-30,.47))+some(3,group(egg,39,24,14,1.44))+some(4,group(herb,-48,-26,22,1.23))
          :some(3,oval(-4,-9,54,41,'#7c3d24')+grain(63,45,38,'#ae6037'))+some(4,points(8,i=>group(round(-3,-30,6,66,2,
            i%2?'#4c8541':'#a5c563'),(i-3)*9,54,60+i*3)))));
    case 'monterey-clam-chowder':
      return bowl(left,'#f9e7b8',taken<total?group(grain(50,76,76,'#d29162'),0,13*(1-left),0,.46+.54*left)+
          some(3,group(butter,68,-46,55,1.6))+some(4,group(herb,-18,14)):'');
    case 'uni-set-meal':case 'eat-meal':case 'diner-hamburg': {
      const meat = steak+(id==='eat-meal'?group(egg,-12,-14,8,1.05):'');
      return group(liveNeedle(meat,Math.min(taken,3),3,18),-6,-41,18,1.22)
        +group(liveNeedle(salad,Math.max(0,taken-2),2,-14),55,37,18,.86)
        +(taken===4 ? '<g data-last-morsel="rice">'+group(rice,-43,39,-24,.33)+'</g>'
          : group(liveNeedle(rice,Math.max(0,taken-1),4,-7,-1),-50,41,-30))
        +(id==='uni-set-meal'?group(bowl(taken<4?1:taken===4?.54:0,'#a96a38',some(5,grain(11,64,63,'#fff3db')+herb)),195,-64,0,.56):'');
    }
    default: return liveNeedle(food(id),taken,total,id==='london-paddington-pasty'?28:id==='eat-dessert'||id==='margo-basque-cheesecake'?16:0);
  }
}

const tableArtMemo = new Map<string,string>();
export function tableServing(id:string,taps=0):string {
  const dish = diningMenu.get(id);
  if (!dish) return '';
  const total=servingPortions(id);
  const taken=Math.max(0,Math.min(total,Number.isFinite(taps)?Math.trunc(taps):0)), key=id+':'+taken;
  const prior=tableArtMemo.get(key); if(prior)return prior;
  const drinks=dish.course==='饮品';
  const scene=defs+round(75,0,508,380,0,'url(#oak)')+round(75,0,508,380,0,'url(#grain)')
    +group(round(-201,-141,406,302,12,'#5a2d2455')+round(-201,-147,400,297,12,drinks?'#375e52':'#85432f')
      +points(27,i=>stroke('M-200 '+(i*11-141)+'h400','#fff6d31d',1))
      +points(37,i=>stroke('M'+(i*11-197)+'-144v293','#ffdbb412',1))
      +stroke('M-177-143V145M174-141V142','#e6ba799e',2),320,189,-9)
    +group(porcelainPlate+(drinks || braised.has(id)?'':fragments(taken, dish.course==='甜点'?'#9f6a3e':'#97784c'))+
      liveFood(id,taken,total),307,187,-7)
    +group(drinks || servingGesture(id,1)==='spoon'?spoonArt:chopstickArt,502,191,16,.86)
    +group(herb,533,342,-27,2.1)+group(herb,100,43,12,1.86)
    +round(75,0,508,380,0,'url(#day)')+path('M78 37L180 0H269L74 158ZM75 181L306 0H341L75 219Z','#fff2be20');
  const data='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="380" viewBox="76 0 500 380" data-serving="'+id+'" data-taken="'+taken+'">'+scene+'</svg>');
  if(tableArtMemo.size>=24) tableArtMemo.delete(tableArtMemo.keys().next().value!);
  tableArtMemo.set(key,data);
  return data;
}
