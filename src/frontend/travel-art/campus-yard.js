// The school grounds have their own elevation. Their only shared geometry
// with a street is the ground plane used for foot contact and encounter hits.
export function drawCampusYard({
 campus, length, reverse, students, people, figure, pan, skyLayer, drizzle, lamp,
 rr, circ, el, path, stroke, ln, g, at, op, flip, use, text, all, adopt, useColor, esc,
 move, fade, tint, tone, bright, night, gold, snow, wet, ink, navy, metal, white, leaf1, leaf2, leaf3, leaf4, lit,
}) {
 const { school, name } = campus.from;
 const moon = school === 'tsukinomori', flower = school === 'hanasakigawa', star = school === 'haneoka';
 const wall = tint(moon?'#c27560':flower?'#f7e7d7':star?'#e8edf0':'#e6d4ae');
 const trim = tint(moon?'#5c3841':flower?'#317873':star?'#36567b':'#214e56');
 const accent = tint(moon?'#dda360':flower?'#e48592':star?'#78a8cf':'#68b7a2');
 const stone = tint(moon?'#f1d2ab':'#faf3df');
 const shade = tone(wall,ink,.31);
 const left = reverse ? campus.to : campus.from, right = reverse ? campus.from : campus.to;
 const emblem = moon ? path('M8-13A15 15 0 1 0 14 8A13 13 0 0 1 8-13',lit)
   : flower ? all(5,i=>at(0,0,el(0,-9,5.7,9,accent),1,i*72))+circ(0,0,4,lit)
   : star ? path('M0-17L4-5L17-4L7 4L10 16L0 9L-10 16L-7 4L-17-4L-4-5Z',lit)
   : path('M-17-11Q-9-13-1-6V15Q-10 8-17 9ZM17-11Q9-13 1-6V15Q10 8 17 9Z',stone);
 const clock = circ(0,0,39,trim)+circ(0,0,34,stone)+
   all(12,i=>at(0,0,ln(0,-30,0,-25,trim,2.5),1,i*30))+
   at(0,0,ln(0,1,0,-19,trim,4),1,campus.minutes*.5)+at(0,0,ln(0,0,0,-24,trim,3),1,campus.minutes*6)+circ(0,0,3.5,accent);
 const pane = useColor('pane');
 const bay = rr(-40,-76,80,79,shade,2)+rr(-36,-73,72,72,trim,2)+
   rr(-33,-70,66,67,pane)+(bright?op(.42,rr(-33,-70,66,23,lit)):'')+
   op(.24,path('M-33-41L-11-70H10L-33-10ZM-18-3L33-70V-57L-9-3Z',white))+
   stroke('M0-71V-3M-34-48H34',metal,4)+rr(-43,0,86,7,stone,1);
 adopt('quad-bay',bay);
 const gable = moon ? path('M-101-8L-46-89H46L101-8Z',trim)+path('M-45-94H45L50-87H-50Z',stone)+
   all(4,i=>at(i*25-38,-69,rr(-8,-8,16,17,stone)+rr(-5,-7,10,14,navy)))+
   ln(0,-87,0,-136,navy,3)+circ(0,-137,5,lit)
   : star ? path('M-78-8A78 78 0 0 1 78-8Z',useColor('silver'))+
     stroke('M-72-36Q-22-50 72-34 M-25-81Q-48-54-41-11',ink,3)+path('M-19-84Q-2-90 17-84Q47-59 47-8H11Q10-62-19-84Z',trim)+
     at(18,-66,rr(-4,-14,94,27,ink,3)+rr(6,-12,77,19,metal)+rr(71,-17,12,34,trim),1,-23)
   : path('M-108-8L0-62L108-8Z',trim)+path('M-79-14L0-53L79-14Z',accent)+at(0,-30,emblem,.75);
 const tower = rr(-90,-7,180,342,wall)+(moon?rr(-90,-7,180,342,useColor('smalltiles')):'')+
   rr(-92,-12,184,11,stone)+rr(-101,-19,202,10,trim)+gable+
   rr(-74,1,12,319,stone)+rr(62,1,12,319,stone)+at(0,52,clock)+
   rr(-90,99,180,10,stone)+all(2,i=>use('quad-bay',0,195+102*i,1.03));
 const roof = moon ? path('M-2 0L55-52H724L779 0Z',trim)+op(.22,rr(55,-50,669,54,useColor('ribs')))
   : rr(4,-29,768,34,shade)+rr(0,-33,777,5,metal)+all(6,i=>rr(i*128+16,-30,5,30,trim));
 const wing = roof+rr(0,0,775,328,wall)+(moon?rr(0,0,775,328,useColor('smalltiles')):'')+
   all(3,j=>at(0,j*101,rr(0,0,775,7,trim)+rr(0,7,775,5,stone)+all(8,i=>use('quad-bay',52+i*96,90,.86))))+
   rr(-5,-8,785,10,stone)+rr(0,305,775,23,shade);
 adopt('quad-wing',wing);
 const rear = op(.89,pan(all(5,i=>use('quad-wing',i*775-540,115))+at(597+length*.22,49,tower,1.14),.44))+
   pan(all(14,i=>use(i%3?'elm':'tree',i*257-150,444,.48+(i%4)*.061)),.63);
 const pot = at(-75,-8,use('shrub',0,0,1.05)+use('shrub',49,0,.84)+
   all(28,i=>at(9+(i*31)%138,-17-(i*13)%24,el(0,0,4.5,3.4,i%3?accent:stone)+circ(0,1,1.6,lit),1,(i*23)%180))+
   rr(0,-14,151,21,shade,2)+rr(-3,-16,157,6,stone,2));
 adopt('quad-pot',pot);
 const strap = path('M0 0H64V151L32 128L0 151Z',trim)+rr(4,0,3,147,accent)+rr(57,0,3,147,accent)+
   at(32,54,emblem,1.27)+all(3,i=>rr(19,92+6*i,26,1.6,stone));
 const plaque = (label,y) => {
   const w = Math.max(222,Math.min(368,Array.from(label).length*29+89));
   return at(0,y,rr(-w/2,-33,w,70,navy,4)+rr(-w/2+3,-31,w-6,61,trim,3)+
     ln(-w/2+7,-26,w/2-7,-26,accent,2)+ln(-w/2+7,25,w/2-7,25,accent,2)+
     at(-w/2+32,0,emblem,.90)+text(21,9,label,Math.min(27,(w-78)/Array.from(label).length),white,680));
 };
 const gate = () => all(2,i=>at(i?211:-211,0,
   rr(-29,-247,58,247,wall)+rr(-29,-247,58,247,useColor('smalltiles'))+rr(-29,-242,9,242,shade)+
   rr(-36,-248,72,12,stone)+rr(-35,-21,70,21,trim)+rr(-16,-293,32,45,metal,4)+
   rr(-12,-285,24,32,lit)+circ(0,-270,63,useColor('lamp'))+path('M-24-290L0-312L24-290Z',trim)))+
   stroke('M-184-227Q0-305 184-227 M-184-196Q0-274 184-196',trim,7)+
   all(19,i=>at(i*19-171,Math.round(Math.pow(i-9,2)*.39)-261,rr(-2,-3,4,29,trim)+circ(0,-6,4,accent)))+
   plaque(name,-244);
 const entry = label => rr(-240,-343,480,333,wall)+(moon?rr(-240,-343,480,333,useColor('smalltiles')):'')+
   rr(-248,-349,496,11,trim)+all(5,i=>use('quad-bay',i*91-182,-264,.88))+
   rr(-234,-235,468,222,shade)+rr(-196,-203,392,190,trim)+
   all(6,i=>at(-158+i*63,0,rr(-29,-191,57,171,pane)+rr(-29,-151,57,4,metal)+
     op(.24,path('M-28-78L27-150V-108L-28-36Z',white))+rr(-29,-29,57,10,metal)))+
   rr(-9,-118,3,41,stone)+rr(6,-118,3,41,stone)+
   all(2,i=>at(i?212:-212,0,rr(-17,-236,35,224,stone)+rr(-17,-232,7,219,shade)+rr(-24,-41,48,34,trim)))+
   rr(-252,-249,504,28,trim)+rr(-256,-251,512,7,stone)+rr(-243,-221,486,6,accent)+
   rr(-232,-17,464,17,shade)+rr(-243,-13,486,4,stone)+rr(-258,-7,516,7,stone)+plaque(label,-241);
 const amenity = (o) => {
   const sports = o.kind === 'field';
   return (sports?rr(-254,-58,508,43,tint('#bf6a59'))+all(3,i=>rr(-254,-48+i*11,508,2,stone))+
     stroke('M-194-40V-164H-22V-40',stone,7)+op(.6,all(9,i=>ln(-192+i*21,-160,-192+i*21,-46,stone,2))+
     all(5,i=>ln(-192,-160+i*26,-22,-160+i*26,stone,2))):
     all(5,i=>use('quad-pot',-276+i*138,-6,1.06)))+
     rr(-76,-224,8,224,trim)+rr(68,-224,8,224,trim)+plaque(o.title,-206);
 };
 const terminal = (o,x) => at(x,492,o.kind==='gate'?gate():['garden','field','quad'].includes(o.kind)?amenity(o):entry(o.building||o.title));
 const courtyard = rr(0,421,1200,113,useColor('grass'))+rr(0,469,1200,1400,useColor('walkway'))+
   rr(0,474,1200,5,white)+pan(rr(0,471,length+1220,448,useColor('street')))+
   pan(all(Math.ceil((length+1510)/171),i=>use('shrub',i*171-55,474,1.58)),.91);
 const ends = terminal(left,543)+terminal(right,length+658);
 const interval = (length-654)/3;
 const walk = all(4,i=>{
   const x=911+i*interval;
   return at(x,487,use(flower&&!snow&&i%2===0?'flowering-tree':i%2?'tree':'elm',0,0,1.22+i%2*.31)+
    use('quad-pot',0,4,.94)+(i%2?lamp(-144,0,.92):rr(99,-269,6,269,trim)+rr(99,-269,89,5,trim)+at(114,-262,strap)));
 });
 const globe = g(ends+walk+use('quad-pot',301,500)+use('quad-pot',length+904,500),'data-ground="quad"');
 const pupil = (n,x,y,side=false) => {
   const p = students[n];
   if (!p || wet) return '';
   const image = (url)=>'<image x="-152" y="-396" width="304" height="400" xlink:href="'+esc(url)+'"/>';
   const sprite = side ? move(image(p.side),['0 0','0 -6','0 0'],[0,.5,1],.49):image(p.front);
   const body = at(x,y,el(0,0,108,13,useColor('shadow'))+sprite,.392);
   return g(side?move(body,['330 0','-320 0'],[0,1]):body,'opacity=".93" data-student="'+esc(p.id)+'"');
 };
 const extras = pupil(0,741,498)+pupil(1,length+472,498)+pupil(2,590+length/2,499,true);
 const nearLength = Math.ceil((length*1.33+1500)/142);
 const edge = rr(-80,660,1200+1.4*length+120,1550,leaf4)+
   all(nearLength,i=>use('shrub',i*142-85,721,1.64+i%3*.21))+
   all(nearLength,i=>at(i*142,684,all(7,j=>el(j*21,(j*37)%45,6,5,j%3?accent:metal))))+
   all(nearLength,i=>use('shrub',185*i-110,911,2.8+i%3*.41))+
   rr(-30,654,1500+1.4*length,13,shade)+rr(-30,654,1500+1.4*length,4,snow?white:stone);
 const light = gold ? circ(787,143,306,useColor('glare')) : '';
 return g(skyLayer()+rear+courtyard+pan(globe)+
   (wet?pan(op(.47,all(41,i=>el(i*115,516+i*13%89,47,1.6,metal)))):'')+
   pan(extras+people.road)+light+figure+pan(edge,1.33)+drizzle(),'data-campus-yard="'+esc(school)+'"');
}
