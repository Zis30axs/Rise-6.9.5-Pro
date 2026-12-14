// Cyanotype plate artwork adapted from the selected A2 design. Drawn only when the motif changes.
export type CyanotypeMotif = 0 | 1 | 2 | 3;

export function drawCyanotype(c: CanvasRenderingContext2D, B: CyanotypeMotif) {
 const tau=Math.PI*2,ink='#163b5d',rust='#b84129';
 let seed=92187+B*7701;const rand=()=>((seed=seed*48271%2147483647)-1)/2147483646,R=(a: number,b: number)=>a+(b-a)*rand(),choose=<T>(a: readonly T[]): T=>a[Math.floor(Math.min(.999,rand())*a.length)],P=(r: number,t: number): [number, number]=>[r*Math.sin(t),-r*Math.cos(t)];
 function line(p: readonly (readonly number[])[],color: string,width=1,fill=false){c.strokeStyle=c.fillStyle=color;c.lineWidth=width;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(fill)c.fill();else c.stroke()}
 function circle(x: number,y: number,r: number,color: string | CanvasGradient,width=1,fill=false){c.strokeStyle=c.fillStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,tau);if(fill)c.fill();else c.stroke()}
 function stroke(fn: () => void,col: string,width=1){c.beginPath();fn();c.strokeStyle=col;c.lineWidth=width;c.stroke()}
 function glow(x: number,y: number,r: number,col: string){let d=c.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,col);d.addColorStop(1,col.slice(0,7)+'00');circle(x,y,r,d,0,true)}
 c.clearRect(0,0,1000,1000);c.save();c.translate(500,500);c.lineJoin='round';
 let wheel=c.createRadialGradient(-45,-130,210,0,0,492);wheel.addColorStop(0,'#faf4e5');wheel.addColorStop(.9,'#f2e9d1');wheel.addColorStop(1,'#efe2bf');
 circle(0,0,494,wheel,0,true);for(const [r,l] of [[493,2.8],[487,1],[458,1.4],[422,1.5],[416,3.5]])circle(0,0,r,ink,l);
 for(let i=0;i<360;i++){
   let a=i*tau/360,k=i%15===0?0:i%5===0?1:2;line([P(485,a),P([458,465,476][k],a)],i%90===0?rust:ink,[3.4,1.6,1][k])
 }
 for(let i=0;i<24;i++){
  let t=i*tau/24;c.save();c.rotate(t);
  if(i%6===0) {
    let col=i?ink:rust;line([[0,-457],[8,-441],[0,-424],[-8,-441],[0,-457]],col,2);line([[0,-457],[8,-441],[0,-424]],col,1,true)
  } else {
    c.fillStyle=ink;c.font='500 23px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i).padStart(2,'0'),0,-439)
  }
  c.restore()
 }
 c.save();c.beginPath();c.arc(0,0,413,0,tau);c.clip();
 let blue=c.createRadialGradient(-175,48,35,0,0,430);
 blue.addColorStop(0,['#12649c','#256387','#254c78','#2a6887'][B]);blue.addColorStop(.76,['#0d477e','#154370','#17335c','#15486e'][B]);blue.addColorStop(1,'#07294e');c.fillStyle=blue;c.fillRect(-420,-420,840,840);
 c.save();c.rotate([.53,-.32,1.14,.66][B]);c.globalCompositeOperation='screen';
 for(let i=0;i<185;i++){
  let y=R(-460,460),m=50+Math.sin(y/125)*62,x=(rand()+rand()+rand()-1.5)*190+m;
  glow(x,y,R(9,126),choose(['#1891920e','#1e679b14','#8db2b708','#9fd0ca0a']))
 }
 for(let i=0;i<12500;i++){
  let y=R(-480,480),x=(rand()+rand()+rand()+rand()-2)*145+39+Math.sin(y/125)*62;
  c.globalAlpha=R(.05,.54);let r=R(.4,1.6);c.fillStyle=choose(['#e4fedf','#ead8bf','#f4fff4','#cff1ff']);c.fillRect(x,y,r,r);
 }
 c.restore();
 for(let i=0;i<1300;i++){let a=rand()*tau,r=Math.sqrt(rand())*414,[x,y]=P(r,a),size=rand()**9*1.6+.45;
   c.globalAlpha=R(.18,.94);circle(x,y,size,'#fffdea',.5,true);
   if(size>1.92&&rand()<.55){line([[x-5,y],[x+5,y]],'#fffbe4',1.1);line([[x,y-5.5],[x,y+5.5]],'#fffbe4',1.1)}
 }
 c.globalAlpha=1;
 for(let r=75;r<418;r+=82)circle(0,0,r,'#e0f3eb40',1.25);
 for(let i=0;i<12;i++){let a=i*tau/12;line([P(16,a),P(413,a)],'#e3efd937',1.12)}
 c.setLineDash([2,5]);for(let i=0;i<12;i++){let a=(i+.5)*tau/12;line([P(72,a),P(413,a)],'#e3efd940',1.1)}c.setLineDash([]);
 c.save();c.rotate(-.55);for(let y of [-690,-750,750,690])circle(0,y,635,'#d7f7f036',1.2);
 c.setLineDash([7,9]);circle(0,695,680,'#f1e1ae98',1.6);c.setLineDash([]);c.restore();
 function contour(points: readonly (readonly number[])[],col: string,l=1.7) {line(points,col,l)}
 function etch(points: readonly (readonly number[])[],tone: string,slant: number,step: number,width=1.3){
  c.save();c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.clip();
  for(let i=-700;i<700;i+=step){let yy=i+R(-1,1);line([[-320,yy-slant*320],[320,yy+slant*320]],tone,width*R(.5,1.3))}
  c.restore()
 }
 const light='#cce9df9f',dim='#d5ebd876',soft='#c9eeef5c',gold='#ffe4ae96';
 if(B===0){
   c.save();c.rotate(-.065);
   let A=[218,-154],D=[-226,-42],F=[-78,26],G=[-61,161],H=[-18,62],I=[65,120],J=[-42,23];
   let p1=[D,A,F,D],p2=[A,F,G,A],p3=[J,I,A,J];
   line(p1,'#b5f0de25',0,true);line(p2,'#182b4d9f',0,true);line(p3,'#b5e5d81e',0,true);
   etch(p1,dim,.19,7,1.25);etch(p2,light,.21,5.5,1.7);etch(p3,soft,.49,8,1.28);
   [p1,p2,p3,[H,G,J],[[-187,-39],[-77,16],[159,-130]],[[-36,34],[61,103],[189,-116]]].forEach((p,i)=>contour(p,i<4?light:soft,i<4?2.65:1.8));
   c.setLineDash([6,9]);stroke(()=>{c.moveTo(-136,54);c.bezierCurveTo(-275,174,-132,243,-139,145);c.bezierCurveTo(-143,83,-298,136,-343,273)},light,2.7);c.setLineDash([]);
   c.restore()
 }else if(B===1){
   c.save();c.rotate(.22);let W=225;
   for(let i=0;i<5;i++){
     const xs=[-W,-150,-56,56,150,W],l=xs[i],r=xs[i+1],m=(l+r)/2;
     c.beginPath();c.moveTo(0,-167);c.quadraticCurveTo(l*.92,-148,l,31);c.quadraticCurveTo(m,-11,r,31);c.quadraticCurveTo(r*.92,-148,0,-167);
     c.fillStyle=i%2?'#ebfbd329':'#10305a82';c.fill();c.strokeStyle=light;c.lineWidth=2.6;c.stroke();
     for(let j=l+6;j<r-2;j+=6){let dy=31-88*(j-l)*(r-j)/(r-l)**2;
       stroke(()=>{c.moveTo(0,-165);c.quadraticCurveTo(j*.92,-146,j,dy)},soft,1)}
     circle(l,33,3.2,light,.5,true)
   }
   stroke(()=>{c.moveTo(0,-190);c.lineTo(0,-165);c.moveTo(0,16);c.lineTo(0,178);c.bezierCurveTo(0,234,-74,230,-74,178)},light,7);
   stroke(()=>{c.moveTo(-4,14);c.lineTo(-4,174);c.bezierCurveTo(-4,221,-69,224,-69,176)},dim,2);
   for(let i=0;i<51;i++){let x=R(-250,240),y=R(-219,171);if(y<44&&Math.abs(x)<220&&(x/250)**2+(y/182)**2<1.13)continue;line([[x,y],[x,y+R(7,28)]],dim,1.6)}
   c.restore()
 }else if(B===2){
  c.save();c.rotate(-.17);
  for(let side of [1,-1]){c.save();c.scale(side,1);
    stroke(()=>{c.moveTo(0,-39);c.bezierCurveTo(53,-113,163,-23,221,-108);c.bezierCurveTo(218,50,155,122,72,72);c.bezierCurveTo(23,37,25,51,0,111)},light,3.6);
    stroke(()=>{c.moveTo(0,-30);c.bezierCurveTo(50,-99,146,-14,207,-79);c.bezierCurveTo(195,54,140,102,76,62);c.bezierCurveTo(37,32,19,33,0,90)},dim,2);
    stroke(()=>{c.moveTo(42,9);c.quadraticCurveTo(72,-40,148,-13);c.quadraticCurveTo(120,59,42,9);c.closePath()},light,3);
    for(let i=0;i<19;i++){let t=i/19;line([[49+106*t,-11-13*Math.sin(t*Math.PI)],[42+143*t,-47+17*Math.sin(t*2.8)]],dim,1.8)}
    for(let i=0;i<12;i++){let t=i/12;line([[67+91*t,30-13*t],[66+93*t,51+22*Math.sin(t*3)]],dim,1.6)}
    for(let i=0;i<4;i++){
      let x=44+i*48;stroke(()=>{c.moveTo(x,91);c.quadraticCurveTo(x+16,115,x-33,123);c.quadraticCurveTo(x-83,144,x-13,169)},soft,1.7)
    }
    c.restore()
  }
  contour([[0,-27],[14,3],[0,55],[-14,3],[0,-27]],gold,2.7);
  c.beginPath();c.arc(0,-144,45,.47,4.78);c.bezierCurveTo(-39,-163,-14,-116,40,-125);c.strokeStyle=light;c.lineWidth=3.2;c.stroke();
  c.restore()
 }
 c.restore();
 for(let i=0;i<3900;i++){
   let [x,y]=P(Math.sqrt(rand())*492,rand()*tau);c.fillStyle=i%2?'#fff8da33':'#0b2e4e33';c.fillRect(x,y,R(.55,1.65),R(.6,1.8))
 }
 c.restore()
}
