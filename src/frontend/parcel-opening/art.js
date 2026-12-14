import { studentSignaturePaths } from '../student-signature';

export const escapeMarkup = (value) => String(value).replace(/[&<>"']/g, ch =>
 ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

/* Hand-authored art from the approved opening, scoped to one mounted desk.
 * Color and line work are CSS/SVG; canvas makes only the material and light. */
export function createParcelArt(el, ids, document, actors, tokyo, dates) {
 const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const star=(x,y,s,fill)=>'<path transform="translate('+x+' '+y+') scale('+s+')" d="M0 -1 Q.11 -.12 .85 0 Q.11 .12 0 1 Q-.11 .12 -.85 0 Q-.11 -.12 0 -1Z" fill="'+fill+'"/>';
 const svg=(view,content,cls='')=>'<svg aria-hidden="true" class="'+cls+'" viewBox="'+view+'">'+content+'</svg>';
 function text(x,y,size,value,fill='#1e3757',cls='',anchor='start',extra=''){return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" class="'+cls+'" text-anchor="'+anchor+'" '+extra+'>'+escapeMarkup(value)+'</text>'}

 function crest(x,y,size,tint) {
  return `<g transform="translate(${x} ${y}) scale(${size/100})" fill="none" stroke="${tint}" stroke-width="2.6" stroke-linejoin="round">
  <circle r="48"/><circle r="43" stroke-width="1.3"/>
  <path d="M0 -33 4 -18 14 -23 9 -12 27 -8 9 -4 14 7 4 2 0 15 -4 2 -14 7 -9 -4 -27 -8 -9 -12 -14 -23 -4 -18Z" fill="${tint}" stroke="none"/>
  <path d="M-29 5 Q-8 4 0 19 Q8 4 29 5 L29 18 Q10 19 0 30 Q-10 19 -29 18Z M-33 23 Q-13 23 0 34 Q13 23 33 23 M0 19V30"/>
  <circle cy="-8" r="3.5" fill="#1d3654" stroke="none"/>
  ${rep(2,i=>`<g transform="scale(${i===0?1:-1} 1)" fill="${tint}" stroke="none"><path d="M-34 2q-6-9 1-15q3 8-1 15m2-15q-3-10 5-13q1 9-5 13m6-14q3-9 13-8q-3 7-13 8"/></g>`)}
  </g>`
 }
 function campus(x,y,width,ink,windowColor){
  const wing=`<path d="M36 234V136L53 110H217V234ZM50 113V92H61V113M145 111V95H156V111" fill="${ink}"/>
  <path d="M34 136H226M38 183H226M38 188H226M38 139H226" stroke="${windowColor}" stroke-width="1.6"/>
  ${rep(8,i=>`<path d="M${49+21*i} 174v-19a5 5 0 0 1 10 0v19zm0 50v-28h10v28z" fill="${windowColor}"/>`)}
  <path d="M38 163h189M38 209h189" stroke="${ink}" stroke-width="2"/>
  <path d="M13 234v-90l15-23 16 23v90zM28 121V103" stroke="${ink}" stroke-width="3" fill="${ink}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${width/480})">${wing}<g transform="translate(480 0) scale(-1 1)">${wing}</g>
  <path d="M199 235V132H209V72H205L214 62H217V45L240 2L263 45V62H266L275 72H271V132H281V235ZM186 144L240 103L294 144Z" fill="${ink}"/>
  <path d="M240 4v-15m-30 84h60" stroke="${ink}" stroke-width="3"/>
  <circle cx="240" cy="88" r="16" fill="${windowColor}"/><circle cx="240" cy="88" r="13" fill="none" stroke="${ink}" stroke-width="1.5"/>
  <path d="m240 76v12l9 3" fill="none" stroke="${ink}" stroke-width="2"/>
  <path d="M222 48h36v3h-36zM223 233v-28a17 17 0 0 1 34 0v28zM209 110h62v2h-62z" fill="${windowColor}"/>
  ${rep(3,i=>`<rect x="${222+14*i}" y="117" width="8" height="17" fill="${windowColor}"/>`)}
  <path d="M180 168 240 136 300 168ZM186 169h108m-108 5h108" stroke="${windowColor}" stroke-width="2" fill="${ink}"/>
  ${rep(4,i=>`<path d="M${201+i*12+(i>1?42:0)} 178v54" stroke="${windowColor}" stroke-width="4"/>`)}
  <path d="M240 195v43" stroke="${ink}" stroke-width="3"/>
  </g>`
 }
 function metal(id){
  return `<linearGradient id="${id}" x1="0" y1="0" x2=".9" y2=".55">
  ${['#8f5a32','#d4a061','#f9d38e','#fff7ce','#bb823e','#f6c982','#fff2bd','#c58b46'].map((c,i)=>`<stop offset="${i/7}" stop-color="${c}"/>`).join('')}</linearGradient>`
 }
 function clasp(){
  el('clasp').innerHTML=`<defs>${metal('brass')}</defs>
  <path d="M151 -32h50v21q0 8-9 8h-32q-9 0-9-8z" stroke="#08122b" fill="#24334f"/>
  <path d="M159 -11h34v20q0 19-17 19T159 9Z" fill="none" stroke="#694722" stroke-width="9"/>
  <path d="M159 -11h34v20q0 19-17 19T159 9Z" fill="none" stroke="url(#brass)" stroke-width="6.7"/>
  <rect x="150" y="-33" width="52" height="24" rx="5" fill="url(#brass)" stroke="#815c33"/>
  <path d="M155 -28H197M155 -14H197" fill="none" stroke="#8a582c"/>
  <path d="M156 -26H197M155 -15H197" fill="none" stroke="#fff2c8"/>
  <circle cx="176" cy="-21" r="4" fill="url(#brass)" stroke="#8a582c"/>`;
 }
 function charm(i,p){
  const item=[
   '<path d="M-13-6H11Q12 8 0 9Q-12 9-13-6M11-4Q20-5 15 2Q12 5 9 4M-13 11H13M-4-10Q-8-14-4-17M3-10Q-1-14 3-17" stroke-linecap="round" stroke-width="2.5" fill="none"/>',
   '<path d="M6-17A16 16 0 1 0 14 8A18 18 0 0 1 6-17" stroke="none"/>'+star(7,-4,6,'#ffedba'),
   rep(5,j=>`<path d="M0 0Q-14-14-3-17L0-14 3-17Q14-14 0 0" transform="rotate(${72*j})" stroke="none"/>`),
   '<rect x="-16" y="-10" width="32" height="20" fill="none" stroke-width="2.5" rx="3"/><path d="M-16-8L0 3L16-8" fill="none" stroke-width="2.4"/>',
   '<path d="M0-17 4-6 13-13 9-4 18 0 9 4 13 13 4 8 0 18-4 8-13 13-9 4-18 0-9-4-13-13-4-6Z" stroke="none"/>'
  ][i]??'';
  el('charm').setAttribute('aria-label','轻碰'+p.item+'挂件，查看夹页');
  el('charm').innerHTML=svg('0 0 80 125',`<defs>${metal('chain')}</defs><path d="M17 3Q56 0 48 54" stroke="#92633d" fill="none" stroke-width="6"/><path d="M17 3Q56 0 48 54" stroke="url(#chain)" fill="none" stroke-width="5.5" stroke-dasharray=".2 5" stroke-linecap="round"/><circle cx="48" cy="53" r="6" fill="none" stroke="url(#chain)" stroke-width="4"/><g transform="translate(47 84) rotate(9)"><path d="M0-27Q24-22 24 0Q24 22 0 27Q-24 22-24 0Q-24-22 0-27Z" fill="${p.accent}" stroke="url(#chain)" stroke-width="5"/><g fill="#ffebbd" stroke="#ffebbd">${item}</g><path d="M-17 4Q-21-15 1-20" stroke="#fff9da8c" stroke-width="1.5" stroke-linecap="round" fill="none"/></g>`)
 }

 function sleeve(id){
  return `<defs>${metal(id+'edge')}
  <linearGradient id="${id}leather" x1=".1" y1=".2" x2=".84" y2="1"><stop stop-color="#354d75"/><stop offset=".5" stop-color="#1c3053"/><stop offset="1" stop-color="#122440"/></linearGradient>
  <pattern id="${id}weave" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1L1 2M3 3L4 4" stroke="#c0d7f744" stroke-width=".7"/></pattern></defs>
  <rect x="1.5" y="1.5" width="349" height="477" rx="23" stroke="url(#${id}edge)" stroke-width="2" fill="url(#${id}leather)"/>
  <rect x="3" y="3" width="346" height="474" rx="21" fill="url(#${id}weave)"/>
  <rect x="7.6" y="7.6" width="336.8" height="464.8" rx="17.5" fill="none" stroke="#e2be86" stroke-width="1" stroke-dasharray="3.2 3.4"/>
  <rect x="13.5" y="43" width="325" height="423" rx="15" fill="#071830" stroke="#c6a873"/>
  <rect x="135" y="16" width="82" height="14" rx="7" fill="#0f1d39" stroke="url(#${id}edge)" stroke-width="3.3"/>
  <circle cx="340" cy="14.5" r="6.5" fill="#10203f" stroke="url(#${id}edge)" stroke-width="3"/>
  ${rep(2,i=>star(115+i*122,23,5,'#efd29a'))}`
 }
 function guilloche(id){
  return `<defs><clipPath id="${id}paper"><rect width="318" height="416" rx="12"/></clipPath>
  <linearGradient id="${id}stock" x2="1" y2=".8"><stop stop-color="#fffdf2"/><stop offset="1" stop-color="#f3e5ca"/></linearGradient>
  <linearGradient id="${id}wash" x2="1" y2="1"><stop stop-color="#1d365a"/><stop offset="1" stop-color="#2b5480"/></linearGradient></defs>
  <rect width="318" height="416" rx="12" fill="url(#${id}stock)"/>
  <g clip-path="url(#${id}paper)">
  <g stroke="#987239" fill="none" opacity=".15" stroke-width=".55">
  ${rep(40,i=>`<path d="M-20 ${164+i*4}Q140 ${450-i*2} 240 ${166+i*4}T400 266"/>`)}</g>
  <path d="M0 0H318V82H0z" fill="url(#${id}wash)"/>
  <g stroke="#c0dae9" fill="none" opacity=".18" stroke-width=".5">
  ${rep(22,i=>`<path d="M-32 ${19+i*4}C60 ${112+i*2} 130 ${27+i*5} 242 ${54-i*4}S316 10 357 51"/>`)}</g>
  <path d="M0 81H318" stroke="#c89d55" stroke-width="3.4"/>
  <path d="M0 78H318" stroke="#f9de9c"/>
  </g>`
 }
 function header(id,reverse=false){
  return guilloche(id)+crest(40,40,54,'#ffe3a4')+
  text(77,39,22,reverse?'校园纪念章':'星见丘大学','#fff5d9','serif','start','letter-spacing="1.6"')+
  text(78,58,9,reverse?'CAMPUS  SOUVENIRS':'HOSHIMIGAOKA UNIVERSITY','#f5d79c','latin','start','letter-spacing=".64"')+
  `<path d="M228 20V60" stroke="#caac79"/>`+
  text(266,40,17,reverse?count()+' / 4':'学生证','#ffefc7',reverse?'num':'serif','middle','letter-spacing="1.8"')+
  text(266,58,10,reverse?'STAMPS':'STUDENT ID','#f0d194','latin','middle','letter-spacing=".65"')
 }
 function foil(id){
  return `<defs><linearGradient id="${id}foil" x1="0" y1="1" x2=".9" y2=".18"><stop stop-color="#739cbc"/><stop offset=".25" stop-color="#80ced8"/><stop offset=".45" stop-color="#f1e9ae"/><stop offset=".62" stop-color="#afc4e9"/><stop offset=".8" stop-color="#e8b6ce"/><stop offset="1" stop-color="#d3b676"/></linearGradient></defs>
  <g transform="translate(117 237) rotate(-12)"><circle r="24" fill="url(#${id}foil)" stroke="#87979d"/>
  ${rep(18,i=>`<path d="M-24 0 0 0 -21 -5Z" transform="rotate(${i*20})" fill="#fff" opacity=".21"/>`)}
  ${crest(0,0,45,'#fcf5e1')}</g>`
 }
 const iconPaths={
  audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  dots:'<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="19" cy="12" r="1.65"/></g>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  pen:'<path d="M3 21l2-8L17 1l6 6-12 12zM5 13l6 6m3-15 6 6M3 21l5-5M14 21h7"/>',
  flip:'<path d="M7 7C0 8 0 16 7 17m10 0c7-1 7-9 0-10m2-2-3 2 3 3M5 14l3 3-3 3M9 4h6v16H9Z"/>',
  check:'<path d="m4 13 5 5L21 5"/>',
  arrow:'<path d="M3 12h17M14 5l7 7-7 7"/>'
 };
 const icon=k=>svg('0 0 24 24','<g stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none">'+iconPaths[k]+'</g>','icon');
 function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 const between=(v,a,b)=>Math.max(a,Math.min(b,v));
 const wrap=(w,h,s)=>svg(`0 0 ${w} ${h}`,s);
 const ink=(d,c,w=1,fill='none')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="${fill}"/>`;
 function stops(cols){return cols.map((c,i)=>`<stop offset="${i/(cols.length-1)}" stop-color="${c}"/>`).join('')}
 const grad=(id,cols,dir='x2="1" y2="0"')=>`<linearGradient id="${id}" ${dir}>${stops(cols)}</linearGradient>`;
 const rg=(id,cols,dir='')=>`<radialGradient id="${id}" ${dir}>${stops(cols)}</radialGradient>`;
 const fontCaps=(x,y,z,s,c,sp=1)=>text(x,y,z,s,c,'num','middle',`letter-spacing="${sp}" font-weight="700"`);
 function bar(w,h,c,n=67){
  const rand=rng(2216);
  return rep(n,i=>`<rect x="${(w/n*i).toFixed(2)}" y="0" width="${(w/n*(.27+rand()*.565)).toFixed(2)}" height="${h}" fill="${c}"/>`)
 }
 function makeOak(){
  const canvas=el('oak'), W=canvas.width=1540,H=canvas.height=1120,ctx=canvas.getContext('2d',{alpha:false});
  if (!ctx) return;
  const pix=ctx.createImageData(W,H),data=pix.data,rand=rng(3719);
  const field=new Float32Array(65536);
  for(let j=0;j<65536;j++)field[j]=rand()-.5;
  function n(x,y){
   let ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
   const a=(iy&255)<<8,b=((iy+1)&255)<<8,p=ix&255,q=ix+1&255;
   fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
   return (field[a+p]*(1-fx)+field[a+q]*fx)*(1-fy)+(field[b+p]*(1-fx)+field[b+q]*fx)*fy;
  }
  const plank=224, stains=[4,-4,1,-3,6,0], knots=[250,1296,704,1023,452,153];
  for(let y=0;y<H;y++){
   let board=Math.floor(y/plank),v=y%plank,oy=(v-72-board*10);
   for(let x=0;x<W;x++){
    let ox=(x-knots[board])*.22;
    let r=ox*ox+oy*oy,warp=y+n(x*.0019,board*5.3+v*.0081)*17+n(x*.007,board*9+v*.014)*1.81+oy*783/(655+r);
    let f=n(x*.0031,warp*.106), g=n(x*.0098,warp*.283),h=n(x*.047,warp*1.06);
    let hard=.5+.5*Math.sin(warp*.9+10*n(x*.00086,warp*.018)+2*g+f*n(x*.025,y*.024));
    let lum=stains[board]+f*18+g*13+h*11+n(x*.0009,warp*.021)*16+n(x*.29,warp*1.2)*9+7*(rand()-.42)-10*hard*hard*hard*hard*hard-18*(h>.26?h:0)-19*380/(r+200);
    if(v<3)lum+=[-57,-17,9][v]+10*rand();
    if(v===plank-1)lum-=8-7*rand();
    const i=4*(y*W+x),sun=12*Math.cos((x-480)/688+(y-420)/1231);
    data[i]=220+lum*.88+sun;data[i+1]=167+lum+sun*.91;data[i+2]=116+lum*1.05+sun*.78;data[i+3]=255;
   }
  }
  ctx.putImageData(pix,0,0);
  for(let i=0;i<1300;i++){
   let x=rand()*W,y=rand()*H,l=5+rand()**3*133;
   ctx.lineWidth=.4+rand()*.8;ctx.strokeStyle=rand()>.52?'#4e1b120e':'#ffefbd24';
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+l*.6,y+rand()*2-1,x+l,y+rand()*2-1);ctx.stroke();
  }
 }
 function materials(){
  const rs=rng(2825);
  function grain(type){
   let dim=type==='kraft'?320:170,c=document.createElement('canvas');c.height=c.width=dim;
   let d=c.getContext('2d');
   if (!d) return 'none';
   let im=d.createImageData(dim,dim);
   for(let j=0;j<im.data.length;j+=4){
    let k=rs()*255;im.data[j]=k;im.data[j+1]=k;im.data[j+2]=k;
    im.data[j+3]=type==='kraft'?13+rs()*29:180;
   }
   d.putImageData(im,0,0);
   if(type==='kraft')for(let i=0;i<3500;i++){
    const x=rs()*dim,y=rs()*dim,r=rs()*6.28,l=rs()**2*9;
    d.strokeStyle=rs()>.54?'#723b1645':'#ffe4b553';d.lineWidth=.3+rs()*.6;
    d.beginPath();d.moveTo(x,y);d.quadraticCurveTo(x+Math.cos(r)*l*.5,y+Math.sin(r)*l*.5+rs(),x+Math.cos(r)*l,y+Math.sin(r)*l);d.stroke();
   }
   return 'url("'+c.toDataURL()+'")';
  }
  const style=el('world').style;style.setProperty('--noise',grain('noise'));style.setProperty('--kraft',grain('kraft'));
  const holes=rep(13,i=>rep(2,j=>`<circle cx="${i*10}" cy="${j*150}" r="2.6"/>`))+rep(16,i=>rep(2,j=>`<circle cy="${i*10}" cx="${j*120}" r="2.6"/>`));
  let shape=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150" preserveAspectRatio="none"><defs><mask id="m"><rect width="120" height="150" fill="#fff"/>${holes}</mask></defs><rect width="120" height="150" fill="#fff" mask="url(#m)"/></svg>`;
  style.setProperty('--stampmask','url("data:image/svg+xml,'+encodeURIComponent(shape)+'")');
  style.setProperty('--rip','polygon('+rep(180,i=>`${i/1.79}% ${(6*rs()).toFixed(1)}%,`)+rep(180,i=>`${100-i/1.79}% ${(100-6*rs()).toFixed(1)}%${i<179?',':''}`)+')');
 }
 function deskArt(){
  const gold='#e6c282',rand=rng(434);
  const navmark=`<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8"><path d="M4 18L24 7 44 18V39H4ZM4 18l20 13 20-13M4 39l14-12m26 12L30 27"/></g>${star(25,15,8,'currentColor')}${star(43,5,5,'currentColor')}`;
  el('city').innerHTML=wrap(48,44,navmark);
  el('journal').innerHTML=wrap(430,505,`<defs>${metal('bookfoil')}</defs><g stroke="#d5ab65" stroke-width="1.2" fill="none">
  <rect x="13" y="12" width="404" height="480" rx="10"/><rect x="18" y="18" width="394" height="468" rx="8" stroke-dasharray="3 4" opacity=".63"/>
  <path d="M286 473H77q-5-14-35-24V309M330 466q28-17 60-8V250" opacity=".65"/>
  <g transform="translate(272 409) rotate(16)">
  <circle r="44"/><circle r="32" stroke-dasharray="1 4"/><circle r="50" stroke-width=".6"/>
  <ellipse rx="77" ry="24" transform="rotate(-35)"/><ellipse rx="78" ry="17" transform="rotate(38)" opacity=".85"/>
  ${rep(32,i=>`<path transform="rotate(${i*11.25})" d="M0 44v${i%4===0?8:3}"/>`)}
  ${star(0,0,33,gold)}${star(39,-33,8,gold)}${star(-46,26,4,gold)}</g>
  <path d="M127 430l-12-28 10-28 39 4 16-34 18 6 14-22" opacity=".6"/>
  </g>${[[127,430],[115,402],[125,374],[164,378],[180,344],[198,350],[212,328]].map(([x,y],i)=>star(x,y,4+i%3,gold)).join('')}
  ${rep(52,i=>`<circle cx="${76+rand()*312}" cy="${324+rand()*148}" r="${.3+rand()*1.3}" fill="#fce1a9" opacity=".75"/>`)}
  <rect x="360" width="16" y="0" height="505" fill="#0f233a" stroke="#1b3048"/>
  <path d="M361 0V505M374 0V505" stroke="#d9b67b" stroke-width="1"/>
  <path d="M363 0V505M368 0V505M372 0V505" stroke="#507083" stroke-width=".7" stroke-dasharray="1 1.5"/>`);
  el('print').innerHTML=`<img alt="" src="${tokyo}">`+wrap(380,60,`<g fill="none" stroke="#223d57" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(66 5) rotate(-4)">
  <path d="M7 20Q21 9 55 10M34 8Q18 45 26 42M45 27Q30 47 44 36Q52 29 51 25Q50 21 42 29Q44 35 57 32L72 6L55 39M58 33Q74 21 76 25L62 32Q69 48 82 27Q75 47 96 25Q83 58 76 53Q70 50 104 31M110 27Q95 43 107 38Q118 30 117 25Q114 22 107 28Q109 36 125 29M12 53Q51 42 95 44"/>
  </g>${text(265,38,14,dates.postcardDate,'#374c54','num','middle','letter-spacing="2.5"')}
  <defs>${metal('paperclip')}</defs><g transform="translate(302 -227) rotate(19)"><path d="M14 53V3q-1-14 10-14Q36-11 35 2L33 64Q32 76 22 76Q6 76 6 63V4" stroke="#34261566" stroke-width="5" fill="none"/><path d="M13 51V3q-1-14 10-14Q35-11 34 1L32 63Q31 75 21 75Q5 75 5 62V3" stroke="url(#paperclip)" stroke-width="4.3" fill="none" stroke-linecap="round"/></g>`);
  el('scatter').innerHTML=wrap(155,120,`<defs>${metal('clip')}</defs>${rep(2,i=>`<g transform="translate(${i?89:21} ${i?47:8}) rotate(${i?18:39})"><path d="M13 51V3q-1-14 10-14Q35-11 34 1L32 63Q31 75 21 75Q5 75 5 62V3q0-6 6-6Q21-3 21 2V55" stroke="url(#clip)" stroke-width="4.3" fill="none" stroke-linecap="round"/></g>`)}`);
  const colors=['#091425','#334d67','#152944','#4d6582','#27384c','#0b1828','#081828'];
  el('pen').innerHTML=wrap(52,432,`<defs>${metal('nib')}${grad('barrel',colors)}${grad('trim',['#80612d','#fff1ba','#cb9249','#faf1c0','#f8c968','#73502e'])}</defs>
  <path d="M8 299L4 84Q3 28 9 11Q14 0 26 0Q39 0 43 11Q49 23 48 84L44 299Z" fill="url(#barrel)" stroke="#071424"/>
  <path d="M9 353Q15 303 7 294H45Q37 310 43 353L41 363H11Z" fill="url(#barrel)" stroke="#091b30"/>
  <path d="M8 14Q24 10 44 14V21Q25 18 8 21ZM7 282H45V289H7ZM7 292H45V296H7ZM10 353H42V363H10Z" fill="url(#trim)" stroke="#6b451b" stroke-width=".6"/>
  <path d="M12 363L9 380Q22 411 26 432Q30 408 43 380L40 363Z" fill="url(#nib)" stroke="#64401a" stroke-width=".85"/>
  <path d="M26 428V391M13 380L17 368H35L39 381L26 410Z" fill="none" stroke="#90612b" stroke-width="1"/>
  <circle cx="26" cy="390" r="2.8" fill="#28282b"/>
  ${star(26,376,6,'#916338')}${star(26,237,9,'#eacf8f')}<path d="M12 30Q9 69 13 277" stroke="#f1f9ff64" stroke-width="3.2" fill="none" stroke-linecap="round"/>`);
  el('penCap').innerHTML=wrap(33,148,`<defs>${grad('cap',colors)}${metal('captrim')}</defs>
  <path d="M1 142V18Q1 0 16 0Q31 0 32 18V142Z" fill="url(#cap)" stroke="#112442"/>
  <path d="M1 17H32V21H1ZM1 125H32V135H1ZM1 138H32V142H1Z" fill="url(#captrim)"/>
  <path d="M12 17H21L20 95Q24 107 16 108Q9 106 13 95Z" fill="url(#captrim)" stroke="#78512e" stroke-width=".6"/>
  <ellipse cx="16.5" cy="143" rx="15.5" ry="3" fill="#081528" stroke="#906a4a"/>`);
  teaArt();
  const leaves=rep(9,j=>{
    let x=[30,660,240,1430,1580,1370,1590,26,19][j], y=[-24,-35,-67,-99,17,941,760,846,598][j],a=[7,22,58,130,110,194,-123,-21,-32][j];
    let l=110+rand()*180;
    return `<g transform="translate(${x} ${y}) rotate(${a})" opacity="${.55+rand()*.35}"><path d="M0 0Q100 -40 ${l} 54" stroke="#58465c" stroke-width="5" fill="none"/>${rep(13,i=>{
     let t=rand(),x=(1-t)*2*t*100+t*t*l,y=54*t*t-80*(1-t)*t;
     return `<path d="M0 0Q36 -46 109 -2Q58 33 0 0" transform="translate(${x} ${y}) rotate(${(rand()>.5?1:-1)*(10+rand()*90)}) scale(${.4+rand()*.75})" fill="#564861" opacity="${.55+rand()*.35}"/>`;
    })}</g>`;
  });
  el('leaf').innerHTML=`<svg viewBox="0 0 1570 910" preserveAspectRatio="none">${leaves}</svg>`;
 }
 function teaArt(){
  const rand=rng(28294),lobes=rep(10,i=>`<g transform="rotate(${36*i})"><path d="M2 3Q8 4 27 34Q15 46 1 42Z" stroke="#fff3a9" stroke-width="1.5" fill="url(#pulp)"/>${rep(11,j=>`<ellipse cx="${(rand()-.5)*8+2}" cy="${14+rand()*25}" rx="${.25+rand()*.7}" ry="${1+rand()*3}" fill="#fffad0" opacity="${.2+rand()*.53}" transform="rotate(-17)"/>`)}</g>`);
  const ice=`<path d="M-30-30Q-25-43-10-43L25-35Q40-32 42-14L37 20Q32 39 15 39L-24 34Q-40 32-40 13Z" fill="url(#icegl)" stroke="#fff7e2aa" stroke-width="2"/>
  <path d="M-24-24Q-21-31-9-30L21-24Q30-22 31-12L24 18L12 26L-19 23Q-29 20-28 12Z" fill="none" stroke="#fff2c588" stroke-width="2"/>
  <path d="M-24-25-8-37 18-31 32-18 17-15 -13-19M-29 9-31-18-33 24 -14 31 -17 21 M21 24 29-9 33 18" fill="#fff3e187"/>
  <path d="M-32 -18Q-32-36-13-39L16-35M7 35Q31 39 34 20" fill="none" stroke="#fffbf1cc" stroke-width="4" stroke-linecap="round"/>
  ${rep(19,()=>`<circle cx="${-26+rand()*45}" cy="${-25+rand()*46}" r="${.4+rand()*1.8}" fill="#fffee98f"/>`)}`;
  const defs=`<defs>${rg('tea',['#ffbc42','#da7816','#99400b','#9c3908','#611d0d'],'cx=".6" cy=".58" r=".59"')}${rg('pulp',['#ffb82a','#ffdd44','#ffe977'])}
  ${grad('icegl',['#f8fbf9c9','#f2fabda1','#d3ffd653','#ceeffd74','#fafbe9c5'],'x1=".2" x2=".9" y1="0" y2="1"')}
  ${grad('rim',['#f4fbfef0','#744a30bb','#fcf6c599','#fff9d9','#d8b98e99','#f9fffde0'],'x1=".1" x2=".9" y1=".1" y2=".95"')}
  ${rg('caustic',['#fff1ae','#f5b03d86','#be551f66','#7d3d277a','#43242700'])}
  <clipPath id="glass"><circle r="115"/></clipPath>
  <filter id="softer"><feGaussianBlur stdDeviation="6"/></filter><filter id="smallblur"><feGaussianBlur stdDeviation="1.3"/></filter></defs>`;
  el('drink').innerHTML=wrap(300,300,defs+`<g transform="translate(150 150)">
  <ellipse cx="27" cy="63" rx="147" ry="138" fill="url(#caustic)" opacity=".76"/>
  <circle cx="10" cy="16" r="143" fill="#2d15265c" filter="url(#softer)"/>
  <circle r="146" fill="#8c5c31"/><circle cy="-4" r="145" fill="#c89456"/>
  ${rep(20,i=>`<circle r="${142-i*2}" stroke="${i%3===0?'#78453283':'#f7cf8e'}" fill="none" stroke-width="${i%2===0?1.2:1.4}"/>`)}
  <circle r="128" cy="4" cx="2" fill="#4423229e" filter="url(#softer)"/>
  <circle r="125" fill="#a75b19" stroke="url(#rim)" stroke-width="7"/>
  <circle r="115" fill="url(#tea)" stroke="#d99f4a" stroke-width="2.4"/>
  <g clip-path="url(#glass)">
  ${[[-54,43,-26,.95],[20,75,29,.83],[71,0,14,.77],[5,-33,-13,1.09],[-79,-37,38,.81]].map(([x,y,t,s])=>`<g transform="translate(${x} ${y}) rotate(${t}) scale(${s})">${ice}</g>`).join('')}
  <g transform="translate(51 -57) rotate(-26) scale(1.12 .92)">
  <ellipse cy="7" rx="55" ry="53" fill="#ab4f0f99" filter="url(#softer)"/><circle r="52" fill="#ffd131" stroke="#fceb6a" stroke-width="2"/><circle r="47" fill="#fff5af" stroke="#fff9b9" stroke-width="2"/>
  ${lobes}<circle r="6" fill="#fff5b5"/></g>
  <path d="M-83-74Q-99-9-64 55L-38 37Q-67-16-49-86Z" fill="#fffbe430"/>
  ${rep(74,i=>{let a=rand()*6.28,l=105+rand()*8;return `<circle cx="${Math.sin(a)*l}" cy="${Math.cos(a)*l}" r="${.45+rand()*2.1}" fill="none" stroke="#fff3b992" stroke-width=".85"/>`})}
  </g>
  <circle r="123" fill="none" stroke="url(#rim)" stroke-width="5"/><circle r="128" fill="none" stroke="#fffde2" stroke-width="1.5"/><circle r="119" fill="none" stroke="#fcf8c5aa" stroke-width="1.5"/>
  ${ink('M-113 52A124 124 0 0 1-83-93M101 66A124 124 0 0 1 35 118M-57 -111Q-32-123-9-124','#fffef3',4)}
  ${ink('M-105-21Q-92-91-32-95M111 20Q102 54 72 69','#fff9d7bb',3)}
  ${rep(18,i=>{let a=rand()*6.28,l=119+rand()*7;return `<ellipse cx="${Math.sin(a)*l}" cy="${Math.cos(a)*l}" rx="${.8+rand()*2.5}" ry="${1+rand()*3}" fill="#fffde9" opacity=".8"/>`})}
  </g>`);
 }
 const silhouette=svg('0 0 100 100','<circle cx="50" cy="36" r="20" fill="currentColor" opacity=".45"/><path d="M13 92Q14 64 50 64Q86 64 87 92Z" fill="currentColor" opacity=".47"/>','stamp-silhouette');
 function actorPhoto(p,alt=''){
  return p.photo?`<img class="${p.id==='custom'?'persona-photo':'id-photo'}" src="${escapeMarkup(p.photo)}" alt="${escapeMarkup(alt)}">`:silhouette;
 }
 function stamp(p){
  return `<span class="stamp" style="--tint:${p.accent};--wash:${p.color}"><span class="printimg">${actorPhoto(p)}<i>✦</i></span><b>${escapeMarkup(p.name)}</b>${p.id==='custom'?'<em>酒馆</em>':''}</span>`
 }
 function mailArt(){
  const inkc='#203c57',red='#af331e';
  el('waycode').innerHTML=wrap(168,40,bar(168,26,inkc)+fontCaps(84,38,10,'HU '+dates.deliveryDate.slice(5).replace('.', ' ')+' '+dates.deliveryDate.slice(2,4)+' 091',inkc,2));
  el('bird').innerHTML=wrap(52,32,`<g fill="${inkc}"><path d="M2 7h12l6 5H6Zm3 10h12l5 5H10ZM12 1h12L37 13 50 2H32L29 0H51V31H18l6-6h23V10L37 18Z"/><path d="M11 26H25L14 32H0Z"/></g>${star(25,17,7,red)}`);
  el('tip-symbol').innerHTML=icon('pen');
  el('slot-art').innerHTML=wrap(110,140,`<rect x="1" y="1" width="108" height="138" stroke="${inkc}" stroke-width="1.7" stroke-dasharray="3 3" fill="#e2d6c645"/>
  <g opacity=".82">${crest(55,45,67,inkc)}${campus(3,73,104,inkc,'#f6efd8')}${fontCaps(55,134,6.8,'HOSHIMIGAOKA',inkc,1.1)}</g>`);
  el('cancel').innerHTML=wrap(250,103,`<g stroke="${red}" stroke-width="3" fill="none" opacity=".89">
  ${rep(4,i=>`<path d="M87 ${36+i*10} Q120 ${21+i*10} 139 ${36+i*10} T199 ${36+i*10}T245 ${36+i*10}" stroke-width="2"/>`)}
  <circle cx="49" cy="50" r="44"/><circle cx="49" cy="50" r="39" stroke-width="1.4"/>
  <path d="M9 36H89M9 63H89" stroke-width="1.6"/>
  </g>${text(49,31,13,'东　京',red,'serif','middle')}${fontCaps(49,55,15,dates.deliveryDate.slice(2),red,0)}${text(49,78,12,'签　收',red,'serif','middle')}`);
  el('sorting').innerHTML=wrap(125,86,`<g fill="#724823"><path d="M6 0H32V5H6ZM1 8H38V14H1ZM16 12H22V36H16Z"/>
  ${text(49,29,24,'17−2','#724823','num','start','font-weight="700"')}
  <path d="M2 45H114V47H2ZM2 74H114V76H2Z"/>${fontCaps(59,65,16,'TOKYO  03','#724823',1.6)}</g>`);
  el('fragile').innerHTML=wrap(132,103,`<g transform="rotate(-1 65 54)" opacity=".96"><rect x="4" y="4" width="124" height="95" rx="4" fill="none" stroke="${red}" stroke-width="3.5"/><rect x="9" y="9" width="114" height="85" rx="2" fill="none" stroke="${red}" stroke-width="1.2"/>
  ${text(66,51,35,'亲 启',red,'serif','middle','font-weight="700"')}
  <path d="M12 60H120" stroke="${red}" stroke-width="1.5"/>
  ${text(66,84,19,'请勿折叠',red,'serif','middle','letter-spacing="3"')}</g>`);
  el('handling').innerHTML=wrap(135,42,`<g fill="none" stroke="#714529" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
  ${rep(3,j=>`<rect x="${2+j*46}" y="1" width="39" height="39" rx="2"/>`)}
  <path d="M8 34h26M15 29V9l-5 6m5-6 5 6M28 29V9l-5 6m5-6 5 6m26 5q14-23 29 0q-7-5-10 0q-6-5-10 0q-5-5-9 0M68 8v22q-1 6-6 3M56 5v3m20-3v4M105 7H121v8a8 8 0 1 1-16 0zM113 24v9m-6 0h12"/>
  </g>`);
  el('booklet').innerHTML=wrap(142,170,crest(71,72,117,'#f8da97')+text(71,159,24,'星见丘大学','#f8da97','serif','middle'));
  el('slip').innerHTML=wrap(212,274,crest(106,37,65,inkc)+text(106,107,25,'新生登记表',inkc,'serif','middle')+rep(5,i=>ink('M13 '+(139+23*i)+'H200',inkc,1.3)));
  const people=Object.values(actors),five=people.length===5;
  el('world').classList.toggle('five-stamps',five);
  el('choices').innerHTML=people.map((p,i)=>`<button class="pick" data-actor="${p.id}" aria-label="${p.id==='custom'?'用酒馆 Persona 签收：':'以'}${escapeMarkup(p.name)}${p.id==='custom'?'':'的名字签收'}" style="--angle:${(five?[-7,-3,1.2,4.3,7]:[-7,-2,2.6,7])[i]}deg;--off:${[8,-3,-4,8,3][i]}px">${stamp(p)}</button>`).join('');
  el('menu').innerHTML=icon('dots');el('close').innerHTML=icon('close');
 }
 function autograph(name,color='#143d68',reveal=false){
  const paths=studentSignaturePaths(name);
  if(paths.length)return paths.map(p=>`<path d="${p.d}" stroke="${color}" stroke-width="${p.width}" stroke-linecap="round" stroke-linejoin="round" fill="none" transform="${p.transform}"/>`).join('');
  const chars=Array.from(name), display=chars.length>22?chars.slice(0,20).join('')+'…':name;
  const fontSize=chars.length>12?43:56;
  const fit=chars.length>7?'textLength="418" lengthAdjust="spacingAndGlyphs"':'';
  const word=text(225,72,fontSize,display,color,'persona-ink','middle',fit);
  if(!reveal)return word;
  return `<defs><clipPath id="native-signature-clip"><rect data-ink-reveal x="0" y="0" width="450" height="106"/></clipPath></defs><g clip-path="url(#native-signature-clip)">${word}</g>`;
 }
 return {rep,svg,text,star,crest,campus,foil,header,sleeve,metal,clasp,charm,rng,between,wrap,ink,rg,fontCaps,icon,materials,deskArt,mailArt,makeOak,stamp,actorPhoto,autograph,silhouette};
}
