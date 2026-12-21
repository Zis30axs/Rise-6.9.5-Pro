// Original Tokyo miniatures, expressed as offline SVG. Inputs are local drawing
// constants only; never inject a location name or player text into an SVG.
const cache = new Map<string, string>();
const point = (v: number) => Math.round(v * 100) / 100;
export function tokyoArt(which: string) {
  const cached = cache.get(which);
  if (cached) return cached;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-52 -88 104 102" stroke-linecap="round" stroke-linejoin="round">';
  const dot = (x:number,y:number,rx:number,ry:number,col:string) => {
    svg += `<ellipse cx="${point(x)}" cy="${point(y)}" rx="${point(rx)}" ry="${point(ry)}" fill="${col}"/>`;
  };
  const pg = (ps:number[],col:string) => {svg += `<path d="M${ps.map(point).join(' ')}Z" fill="${col}"/>`;};
  const b = (x:number,y:number,w:number,h:number,col:string,r=0) => {
    svg += `<rect x="${point(x)}" y="${point(y)}" width="${point(w)}" height="${point(h)}" rx="${r}" fill="${col}"/>`;
  };
  const line = (p:number[],col:string,w:number) => {svg += `<path d="M${p.map(point).join(' ')}" stroke="${col}" stroke-width="${w}" fill="none"/>`;};
 const cream='#fff4d8',slate='#3f5870',win='#638ca3',light='#c8ebf5'
 function tree(x:number,y:number,h:number,pink=false){
  const w=h*.38
  dot(x+2,y,w*1.35,w*.41,'#2e4b6040');b(x-1,y-h*.6,2,h*.6,'#6f6352')
  dot(x,y-h*.6,w,h*.48,pink?'#c27493':'#318968')
  dot(x-1,y-h*.69,w*.92,h*.39,pink?'#f3a6bd':'#59b675')
  dot(x-w*.36,y-h*.84,w*.52,h*.19,pink?'#ffd1dc':'#a7d872')
 }
 function slab(x:number,y:number,w:number,h:number,d:number,front:string,side:string,top:string){
  const q=d*.55
  pg([x,y-h,x+w,y-h,x+w+d,y-h-q,x+d,y-h-q],top)
  pg([x+w,y,x+w+d,y-q,x+w+d,y-h-q,x+w,y-h],side)
  b(x,y-h,w,h,front)
  line([x,y-h,x+w,y-h,x+w+d,y-h-q],'#ffffffa8',.9)
 }
 function windows(x:number,y:number,cols:number,rows:number,g:number,h:number,tone=win,w=3,hh=5){
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const u=x+g*i,v=y+j*h;b(u-.65,v-.65,w+1.3,hh+1.3,'#fdfdf679')
   b(u,v,w,hh,tone);b(u,v,w,1.1,'#27445e87');b(u,v+hh-1,w,1,light)
  }
 }
 function roof(x:number,y:number,w:number,d:number,h:number,col:string,side:string){
  pg([x-2,y,x+w+2,y,x+w+d*.65,y-h,x+d*.6,y-h],col)
  pg([x+w+2,y,x+w+d+2,y-d*.53,x+w+d*.65,y-h],side)
  line([x-2,y,x+w+2,y,x+w+d+2,y-d*.53],side,1.5)
  line([x+d*.65,y-h,x+w+d*.64,y-h],'#e0f3ee',1.2)
  for(let j=4;j<w-3;j+=5)line([x+j,y-.85,x+j+d*.51,y-h+.7],'#ffffff42',.8)
 }
 dot(1,1,47,10,'#1b435026');dot(0,-1,42,7,'#1b435024')
 if(which==='kiosk'){
  tree(31,1,25)
  slab(-28,1,46,29,9,'#b4452f','#7e2e25','#e5b050')
  b(-23,-25,36,15,'#432d32');b(-24,-11,38,3,'#f4d8ac')
  for(const x of [-21,6]){b(x,-22,6,9,'#ffe7aa',2);b(x+2,-14,2,4,'#d9843d')}
  roof(-31,-28,51,10,13,'#414957','#2f3446')
  b(-12,-35,14,10,'#d89845',2)
  svg+='<text x="-5" y="-27" text-anchor="middle" font-size="8" font-weight="800" fill="#7b3124">福</text>'
  tree(-34,1,14,true)
 }else if(which==='hane'){
  tree(-32,-6,24);tree(31,-8,25,true)
  slab(-41,-4,64,35,11,'#e6edf2','#657e94','#fcf8ef')
  for(let j=0;j<4;j++){
   b(-40,-36+j*8,62,6,'#7598b6');b(-40,-36+j*8,62,1,'#395b89')
   for(let n=-38;n<22;n+=5)b(n,-35+j*8,1,5,'#bdd7e3')
  }
  for(let j=-36;j<24;j+=20)b(j,-39,3,34,'#fff2dd')
  slab(-20,-2,19,48,9,'#edc298','#b0795a','#fff9e9')
  b(-16,-46,11,23,'#c18469')
  dot(-10.5,-38,5,5,'#fff6de');line([-10.5,-41,-10.5,-38,-8,-37],slate,1.2)
  b(-17,-15,13,13,'#263e60');b(-11,-15,1,13,light)
  slab(-22,-14,22,3,4,'#50647f','#243753','#d3e6ef')
  slab(4,-39,15,5,6,'#7c90ae',slate,cream)
  dot(13,-45,8,8,'#4772a0');dot(11,-47,6,6,'#76a6dc')
  line([13,-49,22,-58],'#364e71',3);line([21,-59,24,-56],slate,2)
  b(3,-46,20,2,cream);b(-22,-1,23,2,'#c5cccf');b(-23,1,25,2,'#e1d9cd')
  tree(30,1,21);tree(-36,0,16,true);tree(16,2,13)
 }else if(['moon','hana','uni'].includes(which)){
  const ix=['moon','hana','hane','uni'].indexOf(which)
  const [wall,side,top,dark]=[['#fee7c1','#c5886a','#428384','#285866'],['#fff3e0','#cc8c88','#d77568','#954960'],['#e7ecf9','#9eafca','#52729c','#344a77'],['#d48465','#96554b','#4f7e91','#334d74']][ix]
  tree(-40,-6,21,ix===1);tree(35,-7,26,ix===0)
  slab(-39,-5,66,26,10,wall,side,top)
  roof(-39,-31,66,10,10,top,dark)
  b(-39,-20,66,2,cream);b(-39,-8,66,3,side)
  windows(-36,-28,10,2,6.4,11,dark,3.4,7)
  for(let i of [-40,19]){
   slab(i,-3,12,32,7,side,dark,top);b(i+1,-34,10,31,wall);roof(i,-35,12,7,8,top,dark);windows(i+2,-31,2,3,5,10,win,3,6)
  }
  slab(-14,1,22,39,7,side,dark,cream);b(-12,-37,18,37,wall)
  if(ix===0||ix===3){
   slab(-10,-34,14,16,6,wall,side,cream)
   b(-11,-52,17,3,cream);roof(-11,-51,16,6,ix===0?13:7,top,dark)
   if(ix===0){pg([-9,-61,-1,-79,5,-61],top);pg([-1,-79,5,-61,9,-57],dark);line([-1,-76,-1,-82],'#856842',1.7);dot(-1,-82,1.8,1.8,'#fcd570')}
  }else if(ix===2){
   dot(-3,-41,11,11,'#6996c2');dot(-5,-43,8,8,'#9fc7df');b(-15,-42,24,4,cream);line([-5,-51,0,-57],dark,2)
  }else roof(-13,-39,20,6,13,top,dark)
  pg([-16,-31,-3,-44,10,-31],dark);pg([-13,-31,-3,-41,7,-31],cream)
  dot(-3,-34,4.7,4.7,dark);dot(-3,-34,3.7,3.7,'#fffae5');line([-3,-36,-3,-34,-1,-33],dark,.9)
  b(-14,-28,22,2,cream);windows(-10,-24,3,1,5.5,8,dark,3,7)
  b(-11,-14,16,14,side);b(-8,-9,10,10,dark);dot(-3,-9,5,5,dark);b(-3.5,-12,1,13,'#bdd6db')
  b(-14,-16,22,2,dark)
  for(let j of [-13,-10,2,5])b(j,-14,2,15,cream)
  b(-15,0,24,2,'#cbb79b');b(-17,2,28,2,'#f5ebd8')
  tree(-39,1,ix===1?26:17,ix===1);tree(-27,3,12);tree(36,0,ix===1?25:18,ix===0||ix===1);tree(26,3,11)
 }else if(which==='ring'){
  slab(-34,-4,57,34,12,'#3b435e','#222d48','#7c8196')
  slab(-27,-39,16,7,5,'#626b86','#434f66','#adbbbf');slab(1,-39,9,10,5,'#a185ac','#59476e','#d5b6d7')
  for(let i=0;i<5;i++)line([26+i*2,-11-i,26+i*2,-32-i],'#6e5d88',1.1)
  b(-34,-35,57,1.8,'#c493ef');b(-34,-20,57,1.8,'#ec659f')
  b(-29,-17,49,12,'#1b1b3c');for(let j=-25;j<=17;j+=6)b(j,-16,2.8,9,'#f0aec2')
  slab(-37,-14,59,3,5,'#e55292','#b34487','#ffadd5')
  b(-26,-33,43,12,'#262841',1);svg+='<text x="-5" y="-23" text-anchor="middle" fill="#f7f8ff" font-family="Arial" font-style="italic" font-weight="900" font-size="12">RiNG</text>'
  b(-14,-13,16,13,'#6e4b84');b(-12,-12,12,11,'#253451');b(-6,-12,1,10,'#c2a3de')
  b(-17,0,20,2,'#8b92ad');b(-19,2,24,1.7,'#d8dbe8')
  tree(-35,0,13);tree(29,0,17)
  svg+='<path d="M22-47v-10l9-3v10M22-47a3 2.5 0 1 1-6 1 3 2.5 0 1 1 6-1M31-50a3 2.5 0 1 1-6 1 3 2.5 0 1 1 6-1" fill="none" stroke="#9c51ce" stroke-width="2.5"/>'
 }else if(which==='aqua'||which==='aki'){
  for(let [x,h,w,color] of [[-10,65,19,'#8db3d4'],[-29,38,18,'#96c9d8'],[10,45,14,'#76afc7']] as const){
   slab(x,-9,w,h,7,color,'#4b749d','#eefbff')
   for(let j=-h-5;j<-19;j+=4)b(x+.8,j,w-1.6,2,'#5686a9')
   for(let j=x+3;j<x+w;j+=4)b(j,-h-8,.9,h-2,'#cde5ed')
   b(x,-h-9,2,h,'#f2f1ea');b(x+w-2,-h-9,2,h,'#e6fbff')
   if(h>60){b(x+6,-h-16,1,7,slate);b(x+11,-h-14,1,5,slate)}
  }
  slab(-37,-2,62,22,10,'#eef5ed','#557f9e','#c5e8f4')
  b(-34,-21,55,15,'#2076a9');b(-34,-21,55,8,'#42bddd')
  for(let i=-30;i<17;i+=9)b(i,-21,1,15,'#f1faff')
  if(which==='aqua'){
   dot(-6,-25,17,12,'#ecffff');dot(-6,-25,15,10,'#3899c4');dot(-8,-27,12,7,'#75d2ed')
   line([-23,-23,11,-23],cream,2)
   svg+='<path fill="white" d="M-18 -24 Q-11 -34 -1 -27 L4 -30 3 -24 5 -21 -2 -23Q-8 -19 -18 -24Z"/>';dot(-13,-25,.9,.9,'#407caf')
  }else{b(-27,-37,42,19,'#eb5e6d');windows(-25,-33,5,1,8,0,'#ffca54',5,10)}
  tree(-35,1,16);tree(28,0,16);tree(18,2,9)
 }else if(which==='park'||which==='asuka'){
  dot(1,-3,43,12,'#62b674');dot(-1,-5,41,10,'#a6d979')
  for(let [a,b,h] of [[-30,-6,20],[-19,-9,27],[-7,-11,19],[12,-10,31],[25,-6,24],[34,-4,14],[-32,0,15]])tree(a,b,h,which==='asuka'&&a<0)
  dot(-1,-3,21,6,'#fef5db');dot(-1,-4,18,4.2,'#64c9ec')
  for(let j=-2;j<=2;j++) svg+='<path fill="none" stroke="#f1fdff" stroke-width="1.7" d="M-1 -4Q'+(j*3)+' '+(-32+Math.abs(j)*6)+' '+(j*6)+' -4"/>'
  b(17,-4,11,2,'#b97946');b(17,-8,11,3,'#dc955c');b(18,-3,1,3,slate);b(26,-3,1,3,slate)
 }else if(which==='ship'){
  dot(0,-2,48,10,'#5eb9de'); b(-24,-41,48,27,cream,4); b(-15,-55,30,17,cream,4);
  windows(-11,-51,3,1,8,6,slate,6,8); windows(-20,-36,5,1,9,9,slate,6,8);
  pg([-42,-23,0,-17,42,-24,32,-3,0,4,-32,-3],slate);line([-36,-14,0,-7,36,-14],'#f48a50',5);
 }else if(which==='budo'){
  slab(-31,-1,55,23,9,cream,'#bf9770','#71989b');windows(-27,-21,7,2,7,10,slate,5,7)
  for(let j=0;j<2;j++){let y=-22-j*12,w=43-j*10;pg([-w,y-4,-w*.55,y-8,0,y-24,w*.6,y-8,w,y-4,w*.64,y,-w*.6,y],'#397f79');line([-w,y-4,-w*.6,y,w*.64,y,w,y-4],'#215d66',2)}
  dot(0,-47,5,5,'#e4aa48');tree(-36,1,16);tree(36,2,22)
 }else if(which==='mt'){
  pg([-47,1,-19,-39,-9,-25,6,-60,44,1],'#599883');pg([6,-60,44,1,20,1],'#386f6e');pg([-7,-32,6,-60,20,-37,8,-41,2,-35],'#eef9f8')
  for(let j=-34;j<=32;j+=10)tree(j,1,14+7*Math.sin(j))
 }else{
  slab(-43,-3,78,13,9,light,slate,'#fff');b(-41,-13,74,6,'#80a4c1');b(-7,-17,11,30,'#fff');slab(-13,-43,22,10,6,win,slate,'#fff')
  pg([-33,-29,-27,-25,-3,-34,29,-24,34,-29,4,-43,2,-62,-3,-62,-6,-43],'#759fcc');b(-3,-61,5,32,'#f0f4fc',2)
 }

  const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg+'</svg>');
  cache.set(which,src);
  return src;
}
export const pinPaths: Record<string, string> = {
school:'m2 9 10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6M22 9v7',
music:'M9 17V6l11-3v12M9 17a3.3 2.8-18 1 1-6.5 1.8A3.3 2.8-18 1 1 9 17M20 15a3.3 2.8-18 1 1-6.5 1.8A3.3 2.8-18 1 1 20 15M9 10l11-3',
tree:'M12 2C8 2 7 5 7 7c-5 1-6 10 1 10h8c7 0 6-9 1-10 0-2-1-5-5-5ZM12 11v11m-3 0h6m-3-8 3-3',
bag:'M4.5 8h15l1 12H3.5ZM8.5 10V6A3.5 3.5 0 0 1 15.5 6v4',
coffee:'M3 9h14v4q0 6-6 6H9q-6 0-6-6ZM17 10h1q4 0 3 3t-5 2M7 5V3M11 5V3M15 5V3M3 21h15',
house:'m2 11 10-8 10 8M5 9v11h5v-6h4v6h5V9',
city:'M3 21V6l11-3v18M14 9h6v12M1 21h22M7 9h3M7 13h3M7 17h3',
rail:'M5 15V6q0-3 3-3h8q3 0 3 3v9q0 3-3 3H8q-3 0-3-3ZM5 11h14M8 15h.1m7.8 0h.1M9 18l-3 3M15 18l3 3M9 6h6',
pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
medical:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
food:'M4 3v5q0 4 3 4t3-4V3M7 3v18M19 21V3q-5 3-5 10h5',
star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
bridge:'M2 15h20M5 19V7m14 0v12M2 10q3 0 3-3 7 11 14 0 0 3 3 3M9 12v3m6-3v3',
};
