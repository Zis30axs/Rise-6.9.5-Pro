import { estatePath, estatePin } from '../../runtime/tsurumaki-estate.ts';
import { nobushi, tomari, lookout, takeshiba } from '../../runtime/shikine.ts';

// Keep all layers on the same clock as the traveller, including when the
// player seeks, changes speed, or replays a journey in the opposite direction.
export function drawIslandJourney({
  A,B,boat,bus,reverse,length,people,figure,pan,skyLayer,drizzle,platform,passenger,
  rr,circ,el,path,stroke,ln,g,at,op,flip,use,text,all,adopt,useColor,clip,pattern,
  move,fade,turn,drift,tint,tone,bright,night,gold,snow,wet,ink,navy,metal,white,
  leaf1,leaf2,leaf3,leaf4,lit,sky,sun,cloud,near,mid,far,deep,paper,gradient,
}) {
  const route=estatePath(A.id,B.id);
  const pins=route || [A.id,B.id];
  if(reverse) pins.reverse();
  const has=id=>pins.includes(id);
  const theme=boat?'crossing':bus?'shuttle':route?'estate':
    has(nobushi.id)?'beach':has(tomari.id)?'cape':'forest';
  const span=length+1200;
  const cream=tint('#fff2ce'), brass=tint('#e8af50'), coral=tint('#e55753'), teal=tint('#086b70');
  const wood=tint('#925341'), bark=tint('#553942'), jade=tint('#0d504e');
  const foam=tone(white,sky,.21);
  const sea=night?['#6d8dc7','#315782','#193460','#101f46']:
    gold?['#ffc790','#bc8292','#536894','#284d71']:
    wet?[far,mid,tint('#399b9f'),deep]:['#4a96c2','#1ca3b6','#42d4c7','#196888'];
  gradient('izu-sea',[sea[0],[sea[1],1,.20],[sea[2],1,.55],sea[3]]);
  gradient('izu-sand',[foam,tint('#ffefcb'),tint('#d6a577')]);
  gradient('izu-reef',[leaf3,leaf4,tint('#384458'),ink]);
  gradient('izu-lawn',[leaf1,leaf2,leaf3]);
  gradient('izu-tile',[tone(teal,white,.3),teal,jade]);
  gradient('izu-wall',[white,cream,tint('#d4986e')]);
  const rim=(c,w=3)=>'stroke="'+c+'" stroke-width="'+w+'"';
  const glass=bright?lit:useColor('pane');
  const twinkle=path('M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12',white);
  const bob=(content,h=5,d=3.7)=>move(content,['0 0','0 -'+h,'0 0'],null,d);
  const flag=(x,y,c=coral)=>ln(x,y,x,y-40,brass,3)+circ(x,y-40,4,lit)+
    at(x,y-39,path('M0 0Q16 -5 39 6L30 10L39 18Q11 10 0 17Z',c)+circ(10,8,4,cream));
  adopt('izu-sail',el(0,1,65,4,sea[0])+path('M-56 -15H52L34 -2H-38Z',navy)+
    ln(-9,-13,-9,-103,wood,2)+path('M-6 -99Q35 -56 41 -21H-6Z',white)+
    path('M-13 -85L-50 -21H-13Z',cream)+path('M-6 -40H34L37 -33H-6Z',coral)+
    path('M-9 -104L-31 -99L-9 -94Z',coral));
  adopt('izu-pine',path('M-12 0L-3 -160H3L12 0Z',bark)+all(4,i=>at(0,-57-i*42,
    path('M-66 18Q-33 -12 0 -99Q21 -32 66 18L43 14L55 26Q-4 45 -68 25Z',i%2?jade:leaf4)+
    path('M-66 18Q-33 -12 0 -99L-14 -12L-4 -18L-9 4L-25 -1L-38 12L-37 3Z',snow?white:leaf3),1-i*.11)));
  adopt('izu-cliff',path('M-242 0L-229 -19L-158 -51L-129 -110L-81 -129L-44 -127L5 -168L49 -163L75 -142L110 -145L155 -106L177 -46L228 -18L240 0Z',useColor('izu-reef'))+
    path('M-216 -13L-161 -49L-169 -8L-127 -98L-86 -115L-107 -35L-75 -64L-94 -6L-35 -95L-50 -31L-8 -142L15 -150L-10 -37L15 -57L-9 -2Z M100 -112L136 -85L169 -15L126 -60L124 -10Z',tone(ink,mid,.38))+
    path('M-184 -45L-157 -63L-139 -104L-92 -134L-39 -137L-17 -162L24 -177L78 -147L106 -151L157 -111L170 -71L101 -97L66 -86L19 -121L-30 -90L-56 -100L-128 -72L-138 -43Z',leaf3)+
    all(10,i=>at(-141+i*31,-88-57*Math.sin(i*.36),use('shrub',-38,3,.75),.69+i%3*.17))+
    path('M-257 1L-222 -7L-159 -2L-96 -9L-19 -5L17 -14L120 -3L172 -8L258 1L138 5L8 3L-112 7Z',foam));
  adopt('izu-light',path('M-40 0L-22 -166H22L40 0Z',paper,rim(ink))+
    path('M-28 -116H28L32 -80H-32Z',coral)+path('M7 -164H22L40 0H14Z',ink,'opacity=".26"')+
    rr(-11,-40,22,40,teal,10)+rr(-37,-169,74,11,navy)+rr(-22,-209,44,40,navy,4)+
    rr(-16,-202,32,28,lit,2)+ln(0,-207,0,-169,ink,3)+path('M-34 -206L0 -232L34 -206Z',coral)+
    ln(0,-230,0,-248,ink,3)+circ(0,-248,4,lit)+circ(0,-188,bright?92:34,useColor('lamp')));
  adopt('izu-archipelago',path('M-85 0L-24 -13L28 -21L66 -44L101 -42L150 -65L169 -61L209 -89L246 -96L269 -84L298 -81L356 -42L398 -41L449 -18L538 0Z',mid)+
    path('M6 0L97 -24L127 -18L204 -44L267 -37L312 -52L354 -31L387 -33L447 0Z',near));
  function islands(){
    return pan(op(.68,all(4,i=>use('izu-archipelago',-118+i*526,306,.76+(i*7%5)*.142))),.12);
  }
  const waves=all(16,i=>el((i*131)%321,(i*57)%123,7+i*13%29,1+i%3*.43,i%3?foam:sea[3]));
  pattern('izu-wavelets',330,127,waves);
  function surf(){
    // The sea continues below the frame on tall phones.
    return rr(0,305,1200,480,useColor('izu-sea'))+rr(0,784,1200,1770,sea[3])+
      rr(0,305,1200,2,foam)+op(.34,drift(-330,0,rr(0,310,1540,1220,useColor('izu-wavelets')),9))+
      (wet?'':op(.64,all(21,i=>el(836+(i*67%101-50)*(1+i*.055),311+i*9,5+i*11%60,1.75,sun)))+
        all(3,k=>fade(all(8,i=>at(79+(i*311+k*533)%1061,328+(i*91+k*71)%292,twinkle,.28+i%4*.19)),
          [.1,1,.1],null,1.5+k*.63)));
  }
  function gulls(){
    const wing=stroke('M-28 -6Q-11 -13 0 3Q8 -12 28 -11',navy,3)+stroke('M-23 -7Q-9 -11 0 3Q6 -10 23 -11',white,1.8);
    return drift(-174,-27,all(5,i=>at(448+153*i,108+i*61%127,bob(wing,8,2.3+i*.3),.55+(i%3)*.31)));
  }
  function jetty(w){
    return rr(-w/2,-16,w,16,wood)+rr(-w/2,-18,w,5,cream)+
      all(5,i=>rr(-w*.45+i*w*.22,-30,12,63,bark,3)+rr(-w*.45+i*w*.22,-31,12,8,brass));
  }
  function pierTokyo(){
    const tower=rr(-14,-193,28,193,metal)+rr(-8,-185,9,185,white)+rr(-16,-201,32,13,ink)+circ(0,-203,4,coral);
    const wires='M-579 -72Q-402 -85 -285 -192Q0 49 285 -192Q408 -87 579 -72';
    return all(18,i=>{
      const h=66+(i*91)%162;
      return at(-594+i*68,0,rr(-32,-h,66,h,i%2?mid:near)+rr(-32,-h,13,h,far)+
        rr(-27,-h-10,39,10,mid)+all(6,j=>rr(-11,-h+7+j*9,37,3,bright&&j%2?lit:cloud)));
    })+stroke(wires,navy,8)+stroke(wires,paper,5)+all(31,i=>{
      const x=i*18-270;
      return ln(x,-69,x,-72-120*(x/285)**2,paper,2);
    })+at(-285,0,tower)+at(285,0,tower)+rr(-578,-75,1156,12,ink)+rr(-578,-78,1156,7,white);
  }
  function portName(label,x,y){
    return at(x,y,rr(-113,-28,226,56,navy,7,rim(brass,4))+text(0,10,label,27,white,700,'letter-spacing="3"'));
  }
  function dock(id){
    const tokyo=id===takeshiba.id;
    return g((tokyo?at(15,-52,pierTokyo()):use('izu-cliff',-182,-29,1.37)+
      use('izu-cliff',210,-26,.77)+use('izu-light',-168,-126,.78)+
      at(-168,-122,el(0,0,58,7,leaf4)+use('shrub',-53,0,.39)+use('shrub',12,0,.4)))+
      rr(-439,-38,878,31,ink)+rr(-447,-42,894,7,metal)+el(0,1,472,9,foam)+
      rr(-72,-125,315,98,cream)+all(7,i=>rr(-61+43*i,-108,36,66,glass))+
      path('M-106 -118L-75 -148H255L278 -118Z',tokyo?navy:teal)+
      portName(tokyo?'东京 · 竹芝':'式根岛 · 野伏港',85,-141)+
      all(5,i=>rr(-356+i*160,-47,24,15,brass,3)+circ(-342+i*160,-20,13,navy,rim(ink,5))),
      'data-shore="'+id+'"');
  }
  function crossing(){
    const start=pins[0],end=pins[1];
    const coastline=pan(at(539,382,dock(start))+at(length*.83+553,382,dock(end))+
      use('izu-cliff',1518,343,.59)+use('izu-light',1518,267,.44),.83);
    const wake=move(path('M-380 548Q160 521 314 522L259 539L365 546L148 550L-162 578Z',foam,'opacity=".47"')+
      all(22,i=>el(69+i*13,531+i*17%25,12+i%8,2,white)),['0 0','-28 5','0 0'],null,1.7);
    return coastline+pan(bob(use('izu-sail',874,385,.69)+use('izu-sail',1226,373,.44)+use('izu-sail',1824,404,.94)),.51)+
      gulls()+move(wake,['-86 0','-35 0','0 0','49 0','88 0'],[0,.19,.48,.81,1])+figure+pan(all(37,i=>el(109*i,568+(i*157)%117,18+i*11%47,2.8,foam,'opacity=".55"')),1.24);
  }

  function guardRail(w,wooden=false){
    const c=wooden?wood:metal;
    return all(Math.ceil(w/109),i=>rr(i*109,0,10,75,wooden?bark:ink,3)+rr(i*109,-2,10,10,brass,2))+
      rr(0,36,w,5,c)+rr(0,6,w,9,c)+rr(0,6,w,3,white);
  }
  function windowView(){
    const color=boat?navy:teal, frame=boat?wood:cream, radius=boat?170:42;
    const coastline=boat?pan(use('izu-cliff',1240,410,.88)+use('izu-light',1246,303,.82)+
        bob(use('izu-sail',859,427,.87)),.43):
      pan(use('izu-cliff',1026,363,1.16)+use('izu-cliff',1852,373,.7),.41)+
      pan(all(7,i=>use('izu-pine',205+i*419,509,.83+i%3*.35))+at(0,454,guardRail(3900)),.95);
    const view=skyLayer()+islands()+surf()+coastline+gulls()+drizzle()+
      op(.16,path('M508 30H622L392 539H280Z M653 30H683L458 539H427Z M994 30H1042L817 539H769Z',white));
    const trim=boat?
      all(7,i=>circ(317+96*i,43,6,cream)+circ(317+96*i,43,3,wood))+
      rr(532,-50,136,38,color,8,rim(brass))+text(600,-24,'IZU',20,lit,700,'letter-spacing="7"'):
      ln(88,43,1092,43,brass,10)+ln(934,43,934,592,brass,13)+all(4,i=>at(268+i*182,42,
        turn(rr(-5,0,10,52,teal,3)+stroke('M0 52L-22 88Q-25 95 -17 95H17Q25 95 22 88Z',cream,7),[-6,6,-6],0,0,2.9)));
    return g(rr(0,-1800,1200,4200,frame)+rr(0,-1800,1200,1725,color)+rr(0,-87,1200,8,brass)+
      all(7,i=>at(75+i*175,-142,el(0,0,51,12,ink)+el(0,2,44,8,lit)+circ(0,0,90,useColor('lamp'))))+
      rr(0,-233,1200,4,brass)+rr(0,-242,1200,2,cream)+
      rr(85,16,1030,558,color,radius+28)+rr(97,27,1006,537,brass,radius+16)+
      rr(104,34,992,523,ink,radius+10)+clip(rr(117,47,966,497,white,radius),view)+trim+
      rr(0,569,1200,18,color)+rr(0,568,1200,4,brass)+passenger(color),'data-island-window="'+(boat?'ferry':'shuttle')+'"');
  }

  // Landmark origins sit on the ground. Use the same gate, pier and forest on
  // both sides of a transfer so walking and travelling by coach join up.
  function gate(){
    const post=rr(-19,-187,38,187,useColor('izu-wall'))+rr(-24,-179,48,11,brass)+rr(-25,-30,50,30,cream)+
      rr(-24,-196,48,17,cream)+circ(0,-210,15,lit,rim(brass))+circ(0,-210,54,useColor('lamp'));
    const wing=all(8,i=>{const x=97+i*13,y=-108-i*6;
      return ln(x,y,x,0,jade,5)+at(x,y,path('M-6 0L0 -16L6 0Z',brass));
    })+stroke('M95 -100Q140 -110 192 -145M94 -29H194',teal,8)+at(210,0,post)+at(88,0,post);
    return wing+flip(wing)+stroke('M-89 -188Q0 -303 89 -188',jade,12)+stroke('M-89 -188Q0 -272 89 -188',brass,5)+
      circ(0,-235,30,jade,rim(brass,5))+at(0,-236,all(8,i=>at(0,0,el(0,-12,4,10,brass),1,45*i)))+
      ln(-86,-186,86,-186,brass,5)+rr(-81,-207,162,43,jade,10,rim(brass))+
      text(0,-178,'弦卷家',23,cream,700,'letter-spacing="4"');
  }
  function house(roof,wall=cream){
    return rr(-137,-155,274,155,wall)+rr(-130,-110,260,110,useColor('izu-wall'))+
      path('M-166 -137L-113 -213H102L162 -137Z',roof)+rr(-166,-144,328,11,brass)+
      path('M-83 -133L0 -213L83 -133Z',wall,rim(cream,7))+
      circ(0,-158,20,glass,rim(brass,4))+ln(0,-177,0,-139,cream,3)+ln(-20,-158,20,-158,cream,3)+
      all(5,i=>at(i*51-102,0,rr(-20,-110,40,107,white,20)+rr(-16,-103,32,102,glass,16)+
        ln(-16,-68,16,-68,cream,4)+ln(0,-102,0,-2,cream,3)))+rr(-144,-13,288,13,wall);
  }
  function manor(music=false){
    const roof=music?coral:useColor('izu-tile');
    const side=at(-164,0,house(roof),.81);
    return side+flip(side)+rr(-77,-245,154,245,useColor('izu-wall'))+
      path('M-96 -225L-55 -290H55L96 -225Z',roof)+flag(0,-290)+
      house(roof)+circ(0,-231,26,cream,rim(brass,5))+
      (music?text(0,-221,'♫',30,teal):stroke('M0 -251V-231L12 -228',teal,4));
  }
  function fountain(){
    const water=night?lit:foam;
    const jets=all(4,i=>stroke('M0 -140Q'+(70+i*22)+' '+(-251+i*15)+' '+(89+i*17)+' -40',water,4));
    return el(0,-35,168,31,cream)+el(0,-36,149,21,sea[2])+
      rr(-15,-161,30,130,metal,7)+el(0,-93,69,16,cream)+el(0,-146,38,10,brass)+
      circ(0,-168,13,brass)+stroke('M0 -170Q-4 -239 0 -210',foam,6)+
      bob(op(.86,jets+flip(jets)),5,2.4)+all(13,i=>at(i*22-132,-53-i*59%119,twinkle,.37))+
      path('M-166 -34Q0 8 166 -34L155 1H-155Z',useColor('izu-wall'));
  }
  function greenhouse(){
    const dome='M-195 0V-107A195 148 0 0 1 195 -107V0Z';
    return path(dome,glass)+clip(path(dome,white),all(6,i=>use('tree',i*67-166,27,.52+i%2*.24)))+
      path(dome,sky,'opacity=".28"')+path(dome,'none',rim(cream,8))+
      all(3,i=>{const r=42+i*54;return stroke('M-'+r+' 0V-107A'+r+' 148 0 0 1 '+r+' -107V0',white,5)})+
      ln(-185,-163,185,-163,cream,5)+ln(-195,-109,195,-109,cream,7)+ln(-195,-47,195,-47,cream,5)+
      rr(-39,-111,78,111,glass,5,rim(cream,7))+ln(0,-112,0,0,cream,5)+flag(0,-255,teal);
  }
  function flower(c){
    return all(5,i=>at(0,0,circ(0,-6,5,c),1,i*72))+circ(0,0,4,lit);
  }
  adopt('izu-rose',flower(tint('#ff879e')));
  adopt('izu-daisy',flower(cream));
  adopt('izu-bed',use('shrub',-57,0,1.23)+all(11,i=>use(i%3?'izu-rose':'izu-daisy',-46+i*10,-14-i*19%41,.46+i%4*.12)));
  function arbor(violet){
    const stem=rr(-139,-170,13,170,cream)+rr(-98,-164,9,164,cream)+
      all(4,i=>stroke('M-137 '+(-29-i*33)+'l45 -33M-92 '+(-29-i*33)+'l-45 -33',cream,3))+
      all(5,i=>use('izu-bed',-117,-i*27,.55));
    return stem+flip(stem)+rr(-170,-176,340,18,cream)+
      (violet?all(16,i=>at(-151+i*20,-174,use('shrub',-27,12,.49)+
        all(6,k=>el(3*Math.sin(k*7),14+k*9,10-k,12,tint(k%2?'#c698e2':'#e4bef3'))),.67+i%4*.2)):
        path('M-182 -169Q-62 -200 0 -261Q45 -206 182 -169Z',useColor('izu-tile'))+flag(0,-256)+
        ln(-180,-168,180,-168,brass,6)+all(8,i=>use('izu-bed',-152+i*43,-151,.6)));
  }
  function mill(){
    const blade=ln(0,0,0,-163,bark,7)+rr(4,-161,33,119,cream,2,rim(wood,4))+
      all(5,i=>rr(4,-143+i*21,33,3,wood));
    return path('M-98 0L-56 -220H56L98 0Z',useColor('izu-wall'))+
      path('M-83 -214Q0 -342 83 -214Z',coral)+rr(-90,-221,180,13,wood)+rr(-25,-68,50,78,wood,20)+
      at(0,-197,turn(all(4,i=>at(0,0,blade,1,i*90)),[21,381],0,0,14)+circ(0,0,17,brass,rim(wood,5)));
  }
  function wheel(){
    const paints=[coral,brass,teal,tint('#bd80dd'),tint('#ed789b')];
    const ring=circ(0,0,158,'none',rim(coral,9))+circ(0,0,141,'none',rim(cream,5))+
      all(20,i=>at(0,0,ln(0,0,0,-156,cream,3)+ln(0,-141,48,-150,brass,3)+circ(0,-151,5,lit),1,i*18));
    const cabins=all(20,i=>at(0,0,at(0,-158,turn(
      ln(0,0,0,15,wood,3)+rr(-14,8,28,29,paints[i%5],9,rim(cream,2))+rr(-9,12,18,12,glass,4),
      [-i*18,-i*18-360],0,0,49)),1,i*18));
    return at(0,-213,stroke('M-98 213L0 0L98 213',cream,21)+stroke('M-98 213L0 0L98 213',coral,9)+
      turn(ring+cabins,[0,360],0,0,49)+circ(0,0,36,brass,rim(cream,6))+circ(0,0,19,lit));
  }
  function observatory(){
    return rr(-135,-148,270,148,useColor('silver'))+
      path('M-144 -142A144 144 0 0 1 144 -142Z',useColor('silver'),rim(ink,4))+
      path('M-68 -143Q-70 -247 -13 -286H34Q-18 -237 -10 -143Z',navy)+
      at(-23,-205,rr(-18,-137,36,144,ink,5)+rr(-27,-152,54,41,teal,6)+rr(-28,-149,56,8,metal),1,-47)+
      rr(-155,-153,310,16,teal)+rr(-138,-114,276,39,navy)+all(9,i=>rr(-130+i*29,-108,22,27,glass,3));
  }
  function dirigible(){
    return bob(path('M-74 0L-156 -55L-185 -55L-170 0L-187 52L-155 54Z',coral)+
      rr(-29,38,83,43,teal,12)+all(4,i=>rr(-22+i*19,53,12,12,lit,3))+
      el(0,0,162,64,brass)+el(0,-8,161,48,lit)+
      path('M-159 2Q-10 -38 162 -3Q70 32 -159 2Z',cream)+
      circ(39,0,25,teal,rim(brass,4))+at(39,0,twinkle,1.53),9,5.3);
  }

  function tent(ride){
    const canopy=path('M-174 -137Q-51 -179 0 -259Q47 -185 174 -137Z',cream)+
      all(5,i=>at(0,0,path('M0 -259Q'+(i*25-59)+' -191 '+(i*70-174)+' -137h35Z',coral)))+
      rr(-175,-145,350,19,brass,7)+all(17,i=>circ(i*20-160,-135,5,lit))+flag(0,-255);
    const horse=path('M-29 0Q-38 -12 -24 -14H7L20 -40L35 -28L37 -18L19 -21L13 1L23 21H14L0 3H-17L-28 25H-36L-24 0Z',white)+rr(-12,-17,20,11,teal,3);
    return (ride?rr(-53,-141,106,141,coral)+all(4,i=>at(-118+i*78,0,ln(0,-126,0,0,brass,6)+
      at(0,-44,bob(horse,12,i%2?2.4:3.6)))):rr(-148,-143,296,143,cream)+
      all(7,i=>rr(i*44-141,-133,20,133,coral))+path('M-57 0L0 -116L57 0Z',navy))+canopy+rr(-165,-11,330,11,brass);
  }
  function lookoutDeck(){
    return at(0,-26,jetty(365))+at(-179,-110,guardRail(360,true))+
      at(24,-49,rr(-7,-92,14,87,navy)+at(0,-96,rr(-45,-12,96,28,cream,9,rim(ink,3))+rr(38,-22,21,46,teal,5),1,-18))+
      at(-135,-55,ln(0,0,0,-112,wood,9)+rr(-46,-112,92,63,cream,2,rim(wood,5))+
        path('M-43 -54L-21 -79L-4 -72L17 -98L43 -54Z',leaf3));
  }
  function sailPier(){
    return at(0,-19,jetty(379))+bob(use('izu-sail',-61,-36,2.28)+use('izu-sail',103,-27,1.43))+
      circ(11,-24,21,'none',rim(coral,11))+ln(11,-46,11,-41,white,10)+ln(11,-8,11,-2,white,10);
  }
  function swans(){
    const swan=el(0,0,60,6,sea[1])+path('M-58 -29Q0 -22 18 -24Q34 -22 37 -8Q-21 10 -58 -29',white)+
      stroke('M27 -17C0 -57 19 -93 44 -69',white,13)+circ(43,-70,10,white)+circ(46,-72,2,navy)+path('M51 -71L65 -64L51 -63Z',coral);
    return bob(at(-65,0,swan,1.32)+at(44,-4,swan,.6)+at(113,2,swan,.42));
  }
  function coaster(){
    const rail='M-236 -63C-153 -56 -188 -281 -89 -281S17 -42 104 -73S166 -207 241 -185';
    return all(9,i=>ln(i*49-195,0,i*49-195,-[97,221,281,262,161,96,68,102,169][i],metal,7))+
      stroke(rail,cream,17)+stroke(rail,coral,9)+
      at(-88,-294,rr(-45,-12,92,21,teal,7)+all(4,i=>circ(i*21-32,-12,6,brass)),1,7);
  }
  function landmark(id){
    switch(id){
      case nobushi.id: return at(-5,0,dock(id),.76);
      case tomari.id: return all(3,i=>at(-139+136*i,0,
        ln(0,-116,0,0,wood,5)+path('M-85 -75Q0 -169 85 -75Z',i%2?teal:coral)+
        path('M-43 -75Q0 -169 43 -75Z',cream)+rr(-53,-13,105,10,white,5),.8+i%2*.26));
      case lookout.id: return lookoutDeck();
      case 'tsurumaki-estate': return gate();
      case 'tsurumaki-salon': return manor();
      case 'tsurumaki-music-hall': return manor(true);
      case 'tsurumaki-glasshouse': return greenhouse();
      case 'tsurumaki-fountain': return at(55,-55,manor(),.87)+fountain();
      case 'tsurumaki-rotunda': return arbor(false);
      case 'tsurumaki-arch': return arbor(true);
      case 'tsurumaki-maze': return all(3,i=>at(-188+i*37,-80+i*40,rr(0,-67,298,72,leaf4,14)+
        rr(0,-68,298,29,leaf2,12)+all(5,j=>use('izu-rose',j*60+27,-60,.6))));
      case 'tsurumaki-bee': return house(brass)+all(3,i=>at(-142+i*50,0,all(4,j=>rr(-23+j*3,-15-j*14,46-j*6,13,brass,6))+circ(0,-20,6,bark)));
      case 'tsurumaki-tea': return at(0,0,house(teal,wood),.77)+at(0,0,jetty(309));
      case 'tsurumaki-pier': return sailPier();
      case 'tsurumaki-beacon': return use('izu-cliff',0,0,.57)+use('izu-light',0,-60,1.21);
      case 'tsurumaki-swan': return swans();
      case 'tsurumaki-cottage': return house(tint('#6a8c95'))+jetty(346);
      case 'tsurumaki-shell': return all(7,i=>at(0,-14,el(0,-120,55,112,cream,rim(brass,3)),1,(i-3)*21))+rr(-216,-30,432,36,wood);
      case 'tsurumaki-mill': return mill();
      case 'tsurumaki-stable': return house(coral,wood)+rr(-65,-105,130,105,wood)+stroke('M-60 -6L60 -100M-60 -100L60 -6',cream,9);
      case 'tsurumaki-orchard': return all(4,i=>at(-159+i*105,0,use('tree')+all(9,j=>circ(j*51%125-62,-136-j*46%85,8,coral)),.88+i%2*.21));
      case 'tsurumaki-dairy': return rr(85,-198,75,198,metal,27)+house(teal)+at(113,-25,rr(-21,-55,42,59,metal,12)+rr(-17,-71,34,18,metal,3));
      case 'tsurumaki-field': return all(3,i=>at(-130+i*124,0,rr(0,-143,12,143,white)+flag(6,-138,i%2?teal:coral)+
        (i===2?'':all(3,j=>rr(0,-41-j*28,126,10,j%2?coral:white)))));
      case 'tsurumaki-dome': return observatory();
      case 'tsurumaki-lodge': return rr(-102,-229,33,115,bark)+house(wood,bark);
      case 'tsurumaki-airship': return at(0,-244,dirigible())+ln(0,0,0,-129,ink,5)+flag(0,-129);
      case 'tsurumaki-library': return at(0,-99,house(navy))+house(navy,wood);
      case 'tsurumaki-falls': return use('izu-cliff',0,0,1.53)+path('M-60 -203H24L48 0H-103Z',sea[2])+
        all(9,i=>ln(-55+i*9,-199,-92+i*17,-16,foam,i%3+2))+bob(el(-28,0,106,14,foam),4,2);
      case 'tsurumaki-wheel': return wheel();
      case 'tsurumaki-carousel': return tent(true);
      case 'tsurumaki-circus': return tent(false);
      case 'tsurumaki-coaster': return coaster();
      case 'tsurumaki-candy': return house(tint('#e06b97'))+all(3,i=>at(-138+i*53,0,ln(0,-120,0,0,white,6)+
        circ(0,-120,32,i%2?coral:teal,rim(cream,4))+stroke('M0 -120q-16 12 -16 -5t24 -15q24 18 -4 42',cream,6)));
      default: return '';
    }
  }

  function coast(){
    const cliffRoad=theme==='shuttle'||theme==='forest';
    const cove=has(tomari.id);
    const x=pins[0]===tomari.id?483:length*.72+716;
    const headlands=pan(all(4,i=>use('izu-cliff',126+i*697,328+i%2*28,.67+i%3*.18))+
      bob(use('izu-sail',637,372,.48)+use('izu-sail',1183,395,.69)+use('izu-sail',2053,359,.53)),.36);
    const beach=cove?pan(at(x,0,use('izu-cliff',-464,396,1.5)+use('izu-cliff',420,394,1.29)+
      bob(path('M-908 516Q-777 370 -507 397Q-41 469 427 394Q632 372 860 516Z',foam),6,4.2)+
      path('M-908 528Q-777 382 -507 409Q-41 481 427 406Q632 384 860 528Z',useColor('izu-sand'))+
      all(5,i=>at(-431+i*211,467+i%2*7,el(0,0,29,4,tint('#dec18d'))+el(-2,-5,6,3,cream)))),.72):'';
    const ridge=theme==='forest'?pan(all(22,i=>use('izu-pine',i*117,470,.78+(i*7%11)*.084)),.55):'';
    const slope=cliffRoad?rr(0,425,1200,80,useColor('izu-lawn'))+
      pan(all(12,i=>at(i*368-100,431,use('shrub',0,0,1.22)+use('izu-pine',69,0,.95+i%3*.28)+use('shrub',102,0,.87))),.78):'';
    return headlands+beach+ridge+slope+gulls();
  }
  const anchorX=i=>495+i*(length+210)/(pins.length-1);
  const zone=id=>estatePin.get(id)?.zone;
  const segments=route?pins.map((id,i)=>{
    const x=anchorX(i);
    const left=i?(anchorX(i-1)+x)/2:0;
    const right=i<pins.length-1?(x+anchorX(i+1))/2:span;
    return {key:zone(id),x,left,right};
  }):[];
  function gardens(){
    // Spread the actual connecting hubs over a single uninterrupted walk.
    // Each stretch shares the trail's coordinate system, including on return.
    const rear=segments.map(({key,x,left:l,right:r})=>{
      const w=r-l;
      const slope=key==='lake'?'':at(l,0,
        path('M-143 507Q-19 276 '+w*.47+' 319Q'+w+' 303 '+(w+151)+' 507Z',useColor('izu-lawn')));
      const forest=key==='peak'?all(Math.ceil(w/68),j=>use('izu-pine',l+64*j,392,1.09+(j*7%5)*.128)):'';
      const row=key==='home'||key==='rose'?all(Math.ceil(w/193),j=>use(j%2?'tree':'elm',l+193*j,399,.67+.21*(j%3))):'';
      const water=key==='lake'?at(x,0,bob(use('izu-sail',-242,370,.59)+use('izu-sail',228,391,.48))):'';
      const grazing=key==='farm'?at(l,379,guardRail(w,true)+
        all(Math.ceil(w/34),i=>use('izu-daisy',12+i*34,21+i*37%51,.32+i%4*.09))):'';
      const thicket=key==='rose'?all(Math.ceil(w/115),i=>at(l+i*115,424,
        rr(-9,-86,125,86,leaf4,13)+rr(-9,-86,124,34,leaf2,13)+use('izu-bed',52,-60,1.11))):'';
      const ducks=key==='lake'&&w>710?at(l+w*.5,393,swans(),.53):'';
      const park=key==='park'?at(l,0,all(Math.ceil(w/265),k=>at(k*265,0,
        ln(0,182,0,447,brass,6)+flag(0,182)+stroke('M0 185Q132 279 265 185',wood,3)+
        all(9,j=>at(12+29*j,191+41*Math.sin((j+.5)*Math.PI/9),
          path('M-10 0H10L0 23Z',[coral,brass,teal][j%3])+circ(0,0,4,lit)))))):'';
      return g(slope+forest+row+water+ducks+grazing+thicket+park,'data-garden="'+key+'"');
    }).join('');
    const airship=pins.some(id=>zone(id)==='home')&&!has('tsurumaki-airship')?
      pan(at(670,88,dirigible(),.64),.23):'';
    return pan(op(.65,all(9,i=>use('izu-cliff',i*301,329,.52+i%4*.13))),.28)+pan(rear)+airship;
  }
  function stops(){
    return all(pins.length,i=>{
      const id=pins[i], x=anchorX(i);
      const edge=!i||i===pins.length-1, scale=edge?1:pins.length>4?.66:.79;
      const y=zone(id)==='lake'?421:bus?432:edge?464:436;
      const name=estatePin.get(id)?.short||(id===tomari.id?tomari.name:id===lookout.id?lookout.name:'');
      const side=i===0?-1:1;
      const sign=edge&&name&&!(bus&&id==='tsurumaki-estate')?at(side*114,482,
        rr(-5,-174,10,174,bark)+rr(-64,-181,128,45,teal,6,rim(brass))+
        circ(0,-183,6,lit)+text(0,-152,name,19,cream,700)):'';
      const bed=['home','rose'].includes(zone(id))?all(3,k=>use('izu-bed',-122+k*120,473-y,1.14)):'';
      return g(at(x,y,at(0,0,landmark(id),scale)+bed)+at(x,0,sign),'data-island-stop="'+id+'"');
    });
  }
  function trail(){
    const sections=segments.length?segments:[{left:0,right:span,key:theme}];
    const road=bus?rr(0,467,span,224,tint('#59687a'))+rr(0,470,span,6,cream)+
      rr(0,484,span,4,brass)+all(26,i=>rr(i*166,599,83,7,white,3))+rr(0,642,span,6,white):
      sections.map(({key,left,right})=>{
        const w=right-left+1;
        const boards=key==='cape'||key==='lake';
        const floor=boards?tint('#c18b61'):key==='beach'?tint('#f7deb1'):useColor('walkway');
        const timber=all(8,i=>rr(0,486+i*20,w,2,wood)+
          all(Math.floor((w-(i%2)*118)/235),k=>rr(k*235+(i%2)*118,486+i*20,2,20,wood)))+
          rr(0,483,w,5,cream)+rr(0,627,w,19,bark);
        const stone=rr(0,482,w,8,metal)+rr(0,488,w,130,useColor('street'))+rr(0,616,w,9,cream)+rr(0,625,w,19,ink);
        return at(left,0,rr(0,482,w,172,floor)+(boards?timber:stone));
      }).join('');
    const verge=sections.map(({key,left,right})=>{
      const w=right-left;
      if(bus||key==='lake'||key==='cape'||key==='forest')
        return at(left,bus?393:407,guardRail(w,!bus));
      return all(Math.ceil(w/126),i=>use(key==='home'||key==='rose'?'izu-bed':'shrub',
        left+37+i*126,484,.72+i%3*.21));
    }).join('');
    const puddles=wet&&!snow?op(.4,all(29,i=>el(45+i*111,511+i*47%82,49,2,sky))):'';
    const waterfront=theme==='beach'||theme==='cape'||segments.every(s=>s.key==='lake')&&segments.length>0;
    const margin=waterfront?'':rr(0,629,1200,1760,useColor('izu-reef'))+rr(0,678,1200,6,leaf2);
    const front=waterfront?
      all(11,i=>at(i*341,0,rr(-13,608,26,303,bark,5)+el(0,609,13,6,cream)+
        stroke('M0 634Q170 751 341 634',wood,11)+stroke('M0 630Q170 747 341 630',brass,4)+
        rr(-17,629,34,12,brass,3))):
      all(Math.ceil((length*1.29+1200)/154),i=>at(i*154,0,
        use('shrub',-67,758,2.3+(i%4)*.38)+use('shrub',-73,833,3.3+(i%3)*.5)+
        use('izu-daisy',-21,678+i*29%89,.9)+use('izu-rose',-49,689+i*19%71,.78)));
    return margin+pan(stops()+verge+road+puddles+people.road)+figure+pan(front,1.29);
  }
  const outside=skyLayer()+islands()+surf()+(boat?crossing():(route?gardens():coast())+trail())+drizzle();
  const inside=bus||boat?fade(windowView(),[0,0,1,1,0,0],[0,.382,.408,.61,.636,1])+platform(people.platform):'';
  return g(outside+inside,'data-island-route="'+theme+'"');
}
