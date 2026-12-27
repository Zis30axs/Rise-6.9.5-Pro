import { createParcelArt, escapeMarkup } from './art';
import { normalizeParcelAccent } from '../../runtime/parcel-opening-state';
import { colorAtCanvasPoint, personaAvatarSample, personaInkColors } from './persona-palette';

/**
 * Interaction/animation only. The shell supplies all authoritative dates,
 * actors, enrollment data and write operations. No globals or storage.
 */
export function mountParcelRenderer(root, options) {
 const document=root.ownerDocument,window=document.defaultView;
 const {dates,actors,majors,postcard,persona}=options;
 const el=id=>root.getElementById(id),ids=(...keys)=>keys.map(el);
 const {svg,text,star,crest,campus,foil,header,sleeve,metal,clasp,charm,rng,between,wrap,ink,rg,fontCaps,icon,materials,deskArt,mailArt,makeOak,stamp,actorPhoto,autograph,silhouette}=createParcelArt(el,ids,document,actors,postcard,dates);
 const world=el('world'),screenNames=['delivery','enroll','personal'];
 const mql=window.matchMedia('(prefers-reduced-motion:reduce)');
 const requestAnimationFrame=window.requestAnimationFrame.bind(window),cancelAnimationFrame=window.cancelAnimationFrame.bind(window);
 const performance=window.performance;
 const exists=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
 const settings={},state={ phase:options.initial.phase,active:options.initial.recipient,opened:!!options.initial.recipient,signature:null,draft:null };
 let alive=true,lock=false,stage='delivery',layout='wide',reduced=false,resizeRAF=0;
 let personaChoice=persona?.accent, personaPalette=null, userPickedColor=false, pendingEyeDropper;
 function setBusy(on){
   lock=on;world.classList.toggle('busy',on);el(stage).inert=on;
 }
 function errorText(error){
  const node=el('saveError');node.textContent=error instanceof Error?error.message:'这次没有保存，请再试一次。';node.hidden=false;
 }
 function commit(action){
  el('saveError').hidden=true;
  try{options.commit(action);return true}
  catch(error){errorText(error);return false}
 }
 const query=selector=>root.querySelector(selector);
 function localRect(node){
  const r=node.getBoundingClientRect(),base=world.getBoundingClientRect();
  return {x:r.x-base.x,y:r.y-base.y,left:r.left-base.x,top:r.top-base.y,width:r.width,height:r.height,right:r.right-base.x,bottom:r.bottom-base.y};
 }
 function announce(s){el('live').textContent=s}
 function configure(){
  reduced=mql.matches||!!settings.quietMotion;world.classList.toggle('still',reduced);
  el('sound').setAttribute('aria-pressed',String(settings.sound!==false));el('sound').innerHTML=icon(settings.sound===false?'mute':'audio');
 }
 function positionPen(){
  const W=world.clientWidth,H=world.clientHeight,r=localRect(el('pkg-position'));
  let s=Math.min(1.23,H/822,W/1230), y=H*.91, x=Math.max(W*.775,r.right+23);
  if(layout==="tall"){s=Math.min(.66,W/678);x=W*.76;y=H*1.01}
  if(layout==='side'){s=.45;x=W*.89;y=H*.92}
  el('pen').style.transform=penT(x,y,24,s);
 }
 function penT(x,y,a,s){return `translate(${x-26}px,${y-432}px) rotate(${a}deg) scale(${s})`}
 function fit(){
  const W=world.clientWidth,H=world.clientHeight;
  layout=(W/H>1.42&&H<590)?'side':W/H<.92||W<630?'tall':'wide';
  world.classList.remove('side','tall','wide');world.classList.add(layout);
  let p=el(stage), h=localRect(el('hud')).bottom;
  let maxW=W-(layout==='tall'?12:layout==='side'?8:64),maxH=H-h-(layout==='wide'?24:14);
  if(stage==='delivery') {
   let scale=Math.min(maxW/p.offsetWidth,maxH/p.offsetHeight,layout==='wide'?1.34:1.32);
   p.style.setProperty('--scale',scale);p.style.top=`calc(50% + ${Math.round(h*.36)}px)`;
  }
  if(stage==='enroll')fitEnroll(maxW,maxH,h);
  if(stage==='personal')fitID(maxW,maxH,h);
  positionPen();
 }
 function go(k){
  stage=k;world.dataset.scene=k;
  const title=k==='delivery'?'新生包裹':k==='enroll'?'新生登记':'学生证';
  world.setAttribute('aria-label',title);
  el('stage').setAttribute('aria-label','未读之城 · '+title);
  el('menu').setAttribute('aria-label',k==='delivery'?'开场设置':'入学设置');
  for(let name of screenNames){el(name).hidden=k!==name;el(name).inert=false}
  fit();
 }

 /* Short, event-driven choreography. No timeouts are needed to continue a save. */
 const soft='cubic-bezier(.2,.76,.21,1)',spring='cubic-bezier(.25,.9,.37,1.16)';
 const ease=t=>1-(1-t)**3,smooth=t=>t*t*(3-2*t);
 function anim(node,frames,duration,easing=soft,delay=0){
  if(!alive||reduced||!node.animate)return Promise.resolve();
  const a=node.animate(frames,{duration,easing,delay,fill:'backwards'});
  return a.finished.catch(()=>{});
 }
 function drive(ms,cb){
  if(reduced){cb(1);return Promise.resolve()}
  const start=performance.now();
  return new Promise(done=>{
    function frame(t){
     if(!alive){done();return}
     if(reduced){cb(1);done();return}
     const p=between((t-start)/ms,0,1);
     try{cb(p)}catch(e){console.warn(e);done();return}
     if(p<1)requestAnimationFrame(frame);else done();
    }
    requestAnimationFrame(frame);
  });
 }
 function pop(node,ms=330){return anim(node,[{opacity:.05,scale:'1.75'},{opacity:1,scale:'.95',offset:.49},{scale:'1.03',offset:.73},{scale:'1'}],ms,'ease-out')}
 function focusFirst(node){if(alive&&node)node.focus({preventScroll:true})}
 let ctx;
 function prime(){
  if(settings.sound===false)return;
  try{if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}
 }
 function tone(f,life,vol,t=0,end=f,type='sine'){
  if(!alive||!ctx||ctx.state==='closed'||settings.sound===false)return;
  const now=ctx.currentTime+t,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;
  o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(end,now+life);
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(vol,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+life);
  o.connect(g);g.connect(ctx.destination);o.start(now);o.stop(now+life+.02);o.onended=()=>{o.disconnect();g.disconnect()};
 }
 function paper(time=.2,fc=1380,v=.08,t=0,rough=false){
  if(!alive||!ctx||ctx.state==='closed'||settings.sound===false)return;
  const n=Math.ceil(ctx.sampleRate*time),b=ctx.createBuffer(1,n,ctx.sampleRate),s=b.getChannelData(0);let pulse=1;
  for(let i=0;i<n;i++){
   if(rough&&i%341===0)pulse=Math.random()**2;
   s[i]=(Math.random()*2-1)*pulse*(Math.sin(Math.PI*i/n)**.6);
  }
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();
  filter.type='bandpass';filter.frequency.value=fc;filter.Q.value=.85;g.gain.value=v;
  src.buffer=b;src.connect(filter);filter.connect(g);g.connect(ctx.destination);src.start(ctx.currentTime+t);
  src.onended=()=>{src.disconnect();g.disconnect();filter.disconnect()};
 }
 function thud(){tone(151,.16,.135,0,51);tone(354,.09,.05,.014,88);paper(.12,1190,.2)}
 function ring(){[659.25,987.77,1318.51,1479.98].forEach((f,i)=>tone(f,.9,.047-i*.006,.075*i))}
 world.addEventListener('pointerdown',prime,{passive:true});
 let motes=[],flecks=[],af=0,last=0,c2=el('atmos').getContext('2d'),cw,ch,dpr;
 function setSky(){
  const c=el('atmos');if(!c2)return;cw=world.clientWidth;ch=world.clientHeight;dpr=Math.min(window.devicePixelRatio||1,1.7);
  c.width=cw*dpr;c.height=ch*dpr;c2.setTransform(dpr,0,0,dpr,0,0);
  const r=rng(2008);motes=Array.from({length:Math.min(85,Math.floor(cw/16)+10)},()=>({x:r()*cw,y:r()*ch,r:.4+r()*1.6,phase:r()*6.28,rise:.006+r()*.015}));
  paint();
 }
 function paint(t=performance.now()){
  if(!alive||!c2||reduced||document.hidden||af)return;
  af=requestAnimationFrame(now=>{af=0;paint(now)});
  if(t-last<(flecks.length?12:38))return;
  last=t;c2.clearRect(0,0,cw,ch);
  for(const o of motes){
   let x=(o.x+Math.sin(t*.00045+o.phase)*18+t*.004)%cw,y=(o.y+Math.cos(t*.0008+o.phase)*11-t*o.rise%ch+ch)%ch;
   c2.fillStyle='rgba(255,252,214,'+(.26+.22*Math.sin(o.phase+t*.002))+')';c2.beginPath();c2.arc(x,y,o.r,0,6.283);c2.fill();
  }
  flecks=flecks.filter(p=>t-p.t<p.life);
  for(const p of flecks){
   const a=(t-p.t)/p.life;if(a<0)continue;
   c2.save();c2.translate(p.x+p.dx*a,p.y+p.dy*a+p.g*a*a);c2.rotate(p.rot*a);c2.scale(Math.cos(a*p.rot*.73),1);c2.globalAlpha=Math.min(1,2.2*(1-a));c2.fillStyle=p.col;
   if(p.star){
    c2.beginPath();c2.moveTo(0,-p.r);for(let j=0;j<4;j++){c2.quadraticCurveTo(0,0,p.r*.75,0);c2.rotate(Math.PI/2)}c2.fill()
   }else c2.fillRect(-p.r/2,-p.r/4,p.r,p.r*.52);
   c2.restore();
  }
 }

 function shower(x,y,n,kind='kraft'){
  if(reduced)return;
  const palette=kind==='kraft'?['#eec489','#c88152','#fee6a2','#ffe7b3','#9a5429']:['#fff3cb','#ffdf85','#fffbeb','#ffc06e','#a4cfdf'];
  for(let i=0;i<n;i++){
   let a=Math.random()*6.283,d=(kind==='kraft'?30:75)+Math.random()*(kind==='kraft'?50:160);
   flecks.push({x,y,dx:Math.cos(a)*d,dy:(Math.sin(a)-.6)*d,g:d*(.65+Math.random()),life:360+Math.random()*512,t:performance.now(),rot:Math.random()*11+2,r:2+Math.random()*(kind==='kraft'?6:11),star:kind!=='kraft',col:palette[Math.floor(Math.random()*5)]});
  }
 }
 function at(node,n){let r=localRect(node);shower(r.x+r.width/2,r.y+r.height/2,n,'star')}
 const pickers=()=>Array.from(root.querySelectorAll('.pick'));
 function arrive(){
  go('delivery');
  // Reserve the entrance before playing it so an interrupted mount can't replay it.
  if(state.phase!=='pending'||!commit({type:'arrive'})){focusFirst(pickers()[0]);return}
  state.phase='arrived';
  if(reduced){focusFirst(pickers()[0]);return}
  setBusy(true);
  anim(el('pkg-position'),[{opacity:0,transform:'translate(-12%, -84%) rotate(-11deg) scale(1.14)'},{opacity:1,offset:.3},{transform:'translate(1%,2.5%) rotate(1.2deg) scale(.99)',offset:.73},{transform:'translateY(-1%) rotate(-.5deg)',offset:.89},{transform:'none'}],820,'cubic-bezier(.17,.59,.35,1)');
  const jobs=pickers().map((p,i)=>anim(p,[{opacity:0,translate:'0 110%',rotate:((i-1.5)*7)+'deg'},{opacity:1,translate:'0 0',rotate:'0deg'}],500,spring,390+75*i));
  anim(el('picknote'),[{opacity:0,translate:'0 20px'},{opacity:1,translate:'0 0'}],500,soft,650);
  Promise.all(jobs).then(()=>{if(alive){setBusy(false);focusFirst(pickers()[0])}});
 }
 async function trace(){
  const paths=Array.from(el('signature').querySelectorAll('path')),pen=el('pen');
  if(reduced)return;
  if(!paths.length){
   const signature=el('signature'),reveal=signature.querySelector('[data-ink-reveal]');
   if(!reveal)return;
   reveal.setAttribute('width','0');pen.classList.add('writing');
   const rest=pen.style.transform,box=localRect(signature),sc=between(world.clientWidth/920,.56,1.12);
   const position=x=>penT(box.x+box.width*x,box.y+box.height*(.63+Math.sin(x*20)*.075),40,sc);
   await anim(pen,[{transform:rest},{transform:position(0)}],290,'ease-in-out');
   paper(.7,3350,.093,0,true);
   await drive(730,t=>{reveal.setAttribute('width',String(450*t));pen.style.transform=position(t)});
   if(alive){await anim(pen,[{transform:position(1)},{transform:rest}],280,'ease-in-out');pen.style.transform=rest}
   pen.classList.remove('writing');return
  }
  const list=paths.map(path=>{
   let len=path.getTotalLength();path.style.strokeDasharray=String(len);path.style.strokeDashoffset=String(len);
   return{len,path,m:path.getScreenCTM()};
  });
  function locate(i,p){
   const d=list[i],a=d.path.getPointAtLength(d.len*p);
   if(!d.m)return {x:0,y:0};
   const point=a.matrixTransform(d.m),box=world.getBoundingClientRect();return {x:point.x-box.left,y:point.y-box.top};
  }
  pen.classList.add("writing");
  const rest=pen.style.transform,sc=between(world.clientWidth/920,.56,1.12),point=locate(0,0);
  let t0=penT(point.x,point.y,39,sc);
  await anim(pen,[{transform:rest},{transform:penT(point.x+62,point.y-73,57,sc*1.06),offset:.7},{transform:t0}],357,'ease-in-out');
  paper(1.02,3650,.105,0,true);
  await drive(paths.length*233,v=>{
    const f=v*list.length,i=Math.min(list.length-1,Math.floor(f)),a=f-i;
    for(let k=0;k<list.length;k++)list[k].path.style.strokeDashoffset=String(k===i?list[k].len*(1-a):k<i?0:list[k].len);
    const pt=locate(i,a);
    pen.style.transform=penT(pt.x,pt.y,40+Math.sin(a*8)*1.8,sc);
  });
  const p=locate(list.length-1,1),last=pen.style.transform;
  pen.style.transform=rest;
  await anim(pen,[{transform:last},{transform:penT(p.x+57,p.y-43,52,sc),offset:.3},{transform:rest}],390,'ease-in-out');
  pen.classList.remove("writing");
 }
 async function sign(id,play=true){
  if(lock||!exists(actors,id))return;
  const p=actors[id],cards=pickers(),selected=cards.find(b=>b.dataset.actor===id);
  const d=el('delivery'),from=localRect(selected),slot=el('slot');
  state.signature=id;el('saveError').hidden=true;
  let run=play&&!reduced;
  setBusy(true);
  d.classList.toggle('inking',run);d.classList.add('signed');
  slot.querySelector('.stamp')?.remove();slot.insertAdjacentHTML('beforeend',stamp(p));
  el('signature').innerHTML=autograph(p.signature,p.id==='custom'?p.accent:undefined,p.id==='custom');el('signature').setAttribute('aria-label',p.signature);
  el('picknote').hidden=true;el('tearnote').hidden=false;
  el('receipt-label').textContent='本人签收';
  const painted=slot.querySelector('.stamp');
  if(run){
   paper(.3,1270,.13);
   for(let node of [painted,el('cancel'),el('signature'),el('tearnote')])node.style.opacity=0;
   const flight=selected.cloneNode(true);flight.removeAttribute('data-actor');flight.tabIndex=-1;flight.setAttribute('aria-hidden','true');
   flight.style.cssText=`position:absolute;z-index:13;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;pointer-events:none;transform:none;transition:none;`;world.appendChild(flight);
   selected.style.opacity=0;
   for(const [i,b] of cards.entries())if(b!==selected)anim(b,[{opacity:1,translate:'0 0'},{opacity:0,translate:'0 120%'}],360,soft,30*i).then(()=>b.style.opacity=0);
   await drive(575,x=>{
     const r=localRect(slot),e=smooth(x),h=Math.sin(Math.PI*x);
     flight.style.transformOrigin='0 0';
     flight.style.transform=`translate(${(r.left-from.left)*e+h*26}px, ${(r.top-from.top)*e-h*87}px) rotate(${h*15}deg) scale(${1+(r.width/from.width-1)*e+.15*h},${1+(r.height/from.height-1)*e+.15*h})`;
   });
   painted.style.opacity=1;flight.remove();thud();
   d.classList.remove('inking');
   for(let b of cards)b.style.opacity='';
   el('signature').style.opacity=1;
   await trace();
   el('cancel').style.opacity=1;thud();at(el('cancel'),13);pop(el('cancel'),320);
   el('tearnote').style.opacity=1;anim(el('tearnote'),[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],340,soft);
  }
  el('tape').disabled=false;setBusy(false);
  announce(p.name+'已签收。向右拉开封条，或点一下拆开。');
  if(play)focusFirst(el('tape'));
 }
 function undo(){
  if(lock||state.opened)return;
  state.signature=null;el('saveError').hidden=true;paper();
  el('delivery').classList.remove('signed','inking');el('slot').querySelector('.stamp')?.remove();
  el('signature').innerHTML='';el('receipt-label').textContent='请本人签收';
  el('cancel').style.opacity='';el('tape').disabled=true;el('picknote').hidden=false;el('tearnote').hidden=true;
  for(let b of pickers())anim(b,[{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],375,spring);
  focusFirst(pickers()[0]);
 }
 let grip=null,progress=0,tape=el('tape');
 function rip(p,sparks=true){
  const old=progress;progress=between(p,0,1);
  const w=tape.offsetWidth,face=progress*.98,curl=Math.min(face*.51,.16),front=progress*.98-curl;
  tape.style.setProperty('--pct',(100*progress)+'%');
  tape.style.setProperty('--front',front*100+'%');
  tape.style.setProperty('--curl',curl*100+'%');
  tape.style.setProperty('--rise',curl*w*.086+'px');
  if(sparks&&Math.abs(old-progress)>.004){const r=localRect(tape);shower(r.left+r.width*progress,r.top+r.height*(.66-.25*progress),2)}
 }
 tape.onpointerdown=e=>{
  if(lock||!state.signature||state.opened||!e.isPrimary||e.button!==0)return;
  grip={id:e.pointerId,x:e.clientX,y:e.clientY,w:tape.getBoundingClientRect().width,travel:0,p:0};
  try{tape.setPointerCapture?.(e.pointerId)}catch{/* Pointer already canceled. */}
 };
 tape.onpointermove=e=>{
  if(!grip||grip.id!==e.pointerId||lock)return;
  const dx=e.clientX-grip.x,dy=e.clientY-grip.y;
  grip.travel=Math.max(grip.travel,Math.hypot(dx,dy));
  grip.p=between(dx/(grip.w*.85),0,1);
  if(Math.floor(grip.p*24)>Math.floor(progress*24))paper(.06,1900,.18,0,true);
  rip(grip.p);
 };
 function dropGrip(e){
  if(!grip||grip.id!==e.pointerId||lock)return;
  let g=grip;grip=null;
  if(e.type==='pointerup'&&(g.travel<10||g.p>=.63)){unbox();return}
  const prev=progress;setBusy(true);paper(.18,1050,.09);
  drive(260,v=>rip(prev*(1-ease(v)),false)).then(()=>setBusy(false));
 }
 tape.onpointerup=tape.onpointercancel=tape.onlostpointercapture=dropGrip;
 tape.onclick=e=>{if((!e.detail||!window.PointerEvent)&&!lock&&state.signature&&!state.opened)unbox()};
 async function fold(node,axis,angle,ms){
  node.classList.add('opening');
  await drive(ms,p=>{
   const a=angle*smooth(p);
   node.style.transform=`rotate${axis}(${a}deg)`;
   node.style.setProperty('--shade',Math.sin(Math.abs(a)*Math.PI/180)*.45);
   if(Math.abs(a)>90)node.classList.add('folded');
  });
 }
 async function unbox(){
  if(!state.signature||state.opened||lock)return;
  const action=state.signature==='custom'
   ? {type:'open',recipient:'custom',accent:personaChoice,expectedName:persona.name,expectedAvatar:persona.avatar,...(persona.manual?{manualCustom:true,customDescription:persona.description||''}:{})}
   : {type:'open',recipient:state.signature};
  if(!commit(action)){rip(0,false);return}
  setBusy(true);state.opened=true;state.active=state.signature;state.phase='registration';
  const base=progress;
  if(!reduced){
   paper(.12+.49*(1-base),2450,.34,0,true);
   await drive(90+455*(1-base),v=>rip(base+(1-base)*v));
   anim(el('tearnote'),[{opacity:1},{opacity:0}],205).then(()=>el('tearnote').style.opacity=0);
   await anim(tape,[{transform:'translateZ(2px)'},{transform:'translate(16%, -44%) rotate(-4deg)',opacity:0}],145);
   tape.style.visibility='hidden';paper(.68,810,.22);
   await Promise.all([fold(query('.lid.top'),'X',-154,604),fold(query('.lid.bottom'),'X',153,468),drive(297,()=>{}).then(()=>{
    paper(.44,1040,.14);
    return Promise.all([fold(query('.wing.left'),'Y',150,408),fold(query('.wing.right'),'Y',-153,457)]);
   })]);
   at(el('slip'),30);paper(.5,1460,.14);
   await anim(el('pkg-position'),[{translate:'0 0',rotate:'0deg',scale:'1'},{translate:'0 4%',scale:'.98',offset:.3},{translate:'-15% 80%',rotate:'-8deg',opacity:0,scale:'.7'}],530,'ease-in');
  }
  if(alive){form(true);setBusy(false);focusFirst(el('majs').querySelector('button'))}
 }
 function fitEnroll(w,h,hud){
  const p=el('enroll');
  p.style.setProperty('--scale',Math.min(w/(p.offsetWidth+10),h/(p.offsetHeight+16),1.34));
  p.style.top=`calc(50% + ${Math.round(hud*.43)}px)`;
 }
 function fitID(w,h,hud){
  const p=el('personal');
  p.style.setProperty('--scale',Math.min(w/(p.offsetWidth+4),h/(p.offsetHeight+12),1.4));
  p.style.top=`calc(50% + ${Math.round(hud*.32)}px)`;
 }
 function initForm(){
  el('formcrest').innerHTML=wrap(100,100,crest(50,50,96,'#1f3957'));
  el('majs').innerHTML=Object.values(majors).map(m=>`<button class="maj" data-major="${m.id}" aria-pressed="false">${wrap(24,24,ink(m.icon,'currentColor',1.6))}<b>${m.name}</b><i>${icon('check')}</i></button>`).join('');
  el('redmark').innerHTML=wrap(138,138,`<g fill="none" stroke="#b33128" stroke-width="3"><circle cx="69" cy="69" r="64"/><circle cx="69" cy="69" r="58" stroke-width="1.2"/></g>${text(69,43,15,'星见丘大学','#ad2b23','serif','middle','letter-spacing="1.1"')}${text(69,82,28,'已登记','#ad2b23','serif','middle')}${fontCaps(69,107,12,dates.deliveryDate,'#ad2b23',0)}`);
  el('sealtool').innerHTML=wrap(140,140,`<defs>${rg('seal',['#ffc38a','#e07347','#ac3927','#6b1516','#b73826','#350a12'],'cx=".4" cy=".32" r=".69"')}${metal('sealband')}</defs><circle cx="70" cy="70" r="68" fill="#7b1d18" stroke="#4b1118" stroke-width="2"/><circle cx="70" cy="70" r="61" fill="url(#seal)" stroke="url(#sealband)" stroke-width="4"/><ellipse cx="70" cy="68" rx="42" ry="46" fill="url(#seal)" stroke="#752818" stroke-width="2"/>${crest(70,67,58,'#ffe4a2')}`);
 }
 function brochure(m){
  const idle=`<div class="photo">${svg('0 0 480 240',campus(6,5,468,'#1e3a57','#ffe7ae'),'school')}${svg('0 0 100 100',crest(50,50,94,'#fff1c9'),'schoollogo')}</div><small>Hoshimigaoka University</small><h2>给新同学的信</h2><p>报到那天见。\n记得带上学生证。</p>`;
  return `<div class="preview">${m?`<div class="photo"><img src="${m.photo}" alt="${m.name}教学空间"></div><small>${m.en}</small><h2>${m.name}</h2><div class="course-list">${m.courses.map((c,i)=>`<span><i>0${i+1}</i>${c}</span>`).join('')}</div>`:idle}</div>`
 }
 function showDraft(){
  const m=majors[state.draft];
  for(let b of el('majs').children)b.setAttribute('aria-pressed',String(b.dataset.major===m?.id));
  const html=brochure(m);el('brochure').innerHTML=html;el('miniature').innerHTML=html;
  el('field').textContent=m?m.name:'待填写';el('confirm').disabled=!m;
 }
 function form(entrance=false){
  const p=actors[state.active];
  el('enrollImage').style.setProperty('--tone',p.color);
  el('enrollImage').innerHTML=actorPhoto(p,p.name);
  el('registrant').textContent=p.name;el('redmark').style.opacity=0;el('confirm').style.opacity=1;
  showDraft();go('enroll');
  if(entrance){
   anim(el('folio'),[{opacity:0,translate:'0 -18%',rotate:'-9deg',scale:'.45'},{opacity:1,translate:'0 0',rotate:'0deg',scale:'1'}],650,spring);
   anim(el('brochure'),[{rotate:'13deg',translate:'42% 0'},{rotate:'0deg',translate:'0 0'}],600,spring,140);
  }
  announce(p.name+'，请选择学部。');
 }
 function choose(id){
  if(lock||state.phase!=='registration'||!exists(majors,id)||id===state.draft)return;
  state.draft=id;el('saveError').hidden=true;showDraft();paper(.16,2540,.09,0,true);tone(679,.12,.035,0,510);
  anim(el('brochure'),[{rotate:'3.8deg',translate:'6% -3%'},{rotate:'0deg',translate:'0 0'}],460,spring);
  announce(majors[id].name+'，'+majors[id].courses.join('、'));
 }
 async function enroll(){
  const id=state.draft;
  if(lock||!id||state.phase!=='registration')return;
  if(!commit({type:'enroll',majorId:id}))return;
  setBusy(true);state.phase='collection';
  if(!reduced){
   const seal=el('sealtool');
   await anim(seal,[{translate:'70% 4%',scale:'2.4',rotate:'9deg',opacity:0},{opacity:1,offset:.6},{translate:'0 0',scale:'1',rotate:'-12deg',opacity:1}],320,'ease-in');
   thud();at(seal,18);el('redmark').style.opacity=1;el('confirm').style.opacity=0;
   anim(el('folio'),[{scale:'1'},{scale:'.986',offset:.25},{scale:'1'}],300);
   await anim(seal,[{opacity:1,scale:'1',rotate:'-12deg'},{scale:'1.3',opacity:1,offset:.4},{translate:'78% -38%',scale:'1.7',rotate:'6deg',opacity:0}],327);
   await drive(245,()=>{});paper(.45,1190,.13);
   await anim(el('folio'),[{translate:'0 0',opacity:1},{translate:'-14% 68%',rotate:'6deg',opacity:0}],430,'ease-in');
  }
  if(alive){card(true);setBusy(false);focusFirst(el('pocket'))}
 }
 const shortName=value=>Array.from(value).length>9?Array.from(value).slice(0,8).join('')+'…':value;
 function credential(p,m,saved,reverse=false){
  const k=reverse?'credentialB':'credentialF',inkc='#1a3553',wine='#ae3e32';
  let top=header(k).replace('font-size="9"','font-size="8.4"').replace('letter-spacing=".64"','letter-spacing=".26"');if(reverse)top=top.replace('星见丘大学','新生须知').replace('HOSHIMIGAOKA UNIVERSITY','FRESHMAN NOTES').replace('学生证','背面').replace('STUDENT ID','REVERSE');
  const field=(x,y,cap,val,z=19)=>text(x,y,13,cap,'#5e6d78','',undefined,'letter-spacing="2"')+text(x,y+30,z,val,inkc,'serif');
  let body=`<g clip-path="url(#${k}paper)">
   <g opacity=".13">${campus(-16,229,432,'#376492','#fff3dd')}</g>
   <rect x="17" y="101" width="122" height="151" rx="2" fill="#fffaf1" stroke="#b6a07c"/>
   <rect x="20" y="104" width="116" height="145" fill="${p.color}" opacity=".82"/>
   <path d="M20 104H136V188Q92 129 20 171Z" fill="#fff9df77"/>
   ${p.photo?`<image href="${escapeMarkup(p.photo)}" x="20" y="104" width="116" height="145" preserveAspectRatio="${p.id==='custom'?'xMidYMid slice':'xMidYMin slice'}"/>`:`<g fill="${p.accent}" opacity=".46"><circle cx="78" cy="156" r="24"/><path d="M35 229Q42 187 78 187Q114 187 121 229Z"/></g>`}
   ${foil(k)}
   ${field(154,124,'姓名',shortName(saved.holderName),saved.holderName.length>6?16:saved.holderName.length>4?25:28)}${ink('M154 170H300','#b6a07c')}
   ${field(154,198,'学号',saved.studentNo||'报到后发放',18)}
   ${field(19,282,'年级',saved.grade,20)}${field(154,282,'学部',saved.faculty,20)}
   ${ink('M17 327H300','#b6a07c')}
   <rect y="333" width="318" height="83" fill="#fff8e8b8"/>
   ${text(19,363,16,saved.cohort+'　·　秋季入学',inkc,'serif')}
   ${text(19,391,13,saved.studentNo?'学生课登记发行':'报到后启用','#725943','','start','letter-spacing="1.8"')}
   <g transform="translate(260 371) rotate(-11)" opacity=".89">
   <circle r="36" fill="none" stroke="${wine}" stroke-width="2.2"/><circle r="32" stroke="${wine}" fill="none"/>
   ${text(0,-10,10,'星见丘大学',wine,'serif','middle')}${text(0,12,17,saved.statusLabel,wine,'serif','middle')}${star(0,22,4,wine)}${star(0,-22,4,wine)}</g>
   </g>`;
  if(reverse)body=`<g clip-path="url(#${k}paper)">
   <g opacity=".15">${campus(-17,203,430,'#376492','#fff3dd')}</g>
   ${text(20,121,15,'报到日期',inkc,'serif')}
   ${text(19,157,25,saved.issueDate,inkc,'num','start','letter-spacing="1.1" font-weight="bold"')}
   ${text(217,155,15,dates.registrationWeekday,inkc,'serif')}
   ${ink('M20 174H296','#ae926b')}
   ${text(20,204,15,m.name+' · 主修课程',inkc,'serif')}
   ${m.courses.map((v,i)=>fontCaps(34,237+i*33,13,'0'+(i+1),'#927142')+text(57,237+i*33,18,v,inkc,'serif')).join('')}
   <rect y="331" width="318" height="85" fill="#fff7e6e8"/>
   ${text(20,359,15,'学生签名',inkc,'serif')}
   <g transform="translate(102 336) scale(.39)">${autograph(p.signature,p.id==='custom'?p.accent:undefined)}</g>
   ${ink('M19 381H299','#b8a077')}
   ${text(19,402,11,'星见丘大学 学生课','#66593d')+fontCaps(255,402,10,'HU / '+dates.cohort,'#775c37')}
   </g>`;
  return sleeve(k)+`<g transform="translate(17 47)">${top}${body}</g>`
 }
 function card(newly=false){
  const p=actors[state.active],saved=options.getCredential(),m=majors[saved?.majorId];
  if(!saved?.credential.faculty||!m||saved.credential.status==='none'){
   form();errorText(new Error('学生证暂时无法领取。请重新进入，或打开设置查看。'));return
  }
  const b=el('badge');b.classList.remove('back');b.style.transform='';
  el('front').innerHTML=credential(p,m,saved.credential);el('back').innerHTML=credential(p,m,saved.credential,true);
  el('front').setAttribute('aria-label',saved.credential.holderName+'，星见丘大学'+saved.credential.faculty+'，'+saved.credential.grade+'，'+saved.credential.statusLabel+'。');
  el('back').setAttribute('aria-label',saved.credential.issueDate+'报到。主修课程：'+m.courses.join('，')+'。');
  el('frontside').setAttribute('aria-hidden','false');el('backside').setAttribute('aria-hidden','true');
  clasp();charm(Object.keys(actors).indexOf(p.id),p);
  el('charm').setAttribute('aria-label','轻碰'+p.item+'挂件');
  el('inspect').setAttribute('aria-label','翻到学生证背面');
  el('cardhint').textContent=saved.credential.statusNote;
  el('flip').innerHTML=icon('flip')+'翻面';
  go('personal');
  if(newly){
   ring();anim(el('badgepos'),[{translate:'0 -111%',rotate:'-18deg',scale:'.66',opacity:0},{opacity:1,offset:.48},{translate:'0 3%',rotate:'7deg',scale:'1.04',offset:.72},{translate:'0 0',rotate:'0deg',scale:'1'}],900,'cubic-bezier(.16,.67,.22,1)');
   anim(el('charm'),[{rotate:'-37deg'},{rotate:'27deg'},{rotate:'-15deg'},{rotate:'9deg'},{rotate:'0deg'}],1280,'ease-out',450);
   anim(el('idnote'),[{opacity:0,translate:'0 28px'},{opacity:1,translate:'0 0'}],450,soft,580);
   anim(query('.glint'),[{backgroundPosition:'155% center'},{backgroundPosition:'-30% center'}],1150,soft,620);
   drive(740,()=>{}).then(()=>{if(stage==='personal')at(el('charm'),24)});
  }
  announce(saved.credential.holderName+'已领取'+saved.credential.faculty+'学生证。');
 }
 function flip(){
  if(lock||stage!=='personal')return;
  const back=el('badge').classList.toggle('back');
  el('frontside').setAttribute('aria-hidden',String(back));el('backside').setAttribute('aria-hidden',String(!back));
  el('inspect').setAttribute('aria-label',back?'翻到学生证正面':'翻到学生证背面');
  el('flip').innerHTML=icon('flip')+(back?'翻回正面':'翻面');
  el('cardhint').textContent=back?'学生证背面，留着自己的签名。':(options.getCredential()?.credential.statusNote||'');
  paper(.26,1080,.11);tone(405,.22,.045,0,300);
 }
 async function pocket(){
  if(lock||stage!=='personal')return;
  setBusy(true);paper(.47,820,.18);
  await anim(el('badgepos'),[{translate:'0 0',opacity:1},{translate:'0 125%',rotate:'11deg',scale:'.58',opacity:0}],530,'ease-in');
  if(!alive)return;
  if(!commit({type:'collect'})){setBusy(false);focusFirst(el('pocket'))}
 }
 const dialog=el('panel'),pb=el('panelBody');
 function syncPersonaColor(color,user=false){
  const normal=normalizeParcelAccent(color);
  if(!normal)return;
  personaChoice=normal;userPickedColor ||= user;
  Object.assign(actors.custom,personaInkColors(normal));
  const stampNode=query('.pick[data-actor="custom"] .stamp');
  stampNode?.style.setProperty('--tint',actors.custom.accent);
  stampNode?.style.setProperty('--wash',actors.custom.color);
  const card=pb.querySelector('.persona-note');
  card?.style.setProperty('--persona-tone',normal);
  const hex=pb.querySelector('[data-persona-hex]'), picker=pb.querySelector('[data-persona-picker]');
  if(hex&&document.activeElement!==hex&&root.activeElement!==hex)hex.value=normal;
  if(picker)picker.value=normal;
  pb.querySelectorAll('[data-color]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.color===normal)));
  if(user)announce('已选主色 '+normal.toUpperCase());
 }
 function drawSwatches(colorList){
  const swatches=pb.querySelector('.swatches');
  if(!swatches)return;
  swatches.innerHTML=colorList.map((hex,i)=>`<button type="button" data-color="${hex}" aria-label="选用色样 ${i+1}，${hex.toUpperCase()}" aria-pressed="${hex===personaChoice}" title="${hex.toUpperCase()}" style="--swatch:${hex}"></button>`).join('');
 }
 function colorModal(){
  if(lock||!actors.custom||!persona||state.signature)return;
  const p=actors.custom;
  el('panelTitle').textContent=persona.manual?'登记第五位主角并选色':'给邮票选一种颜色';
  pb.innerHTML=`<div class="persona-note" style="--persona-tone:${personaChoice}">
   <div class="persona-envelope"><div class="persona-picture">${p.photo?`<img src="${escapeMarkup(p.photo)}" alt="" referrerpolicy="same-origin">`:silhouette}<canvas width="80" height="80" aria-label="点头像取色" hidden></canvas></div><div><small>${persona.manual?'自定义主角':'酒馆 PERSONA'}</small><strong>${escapeMarkup(persona.name||p.name)}</strong><p class="persona-instruction">${p.photo?'点头像取色，也可挑色样。':'可自定姓名、简介与邮票主色。'}</p></div></div>
   ${persona.manual?`<div class="persona-custom-fields" style="display:grid;gap:8px;margin:8px 0"><input data-persona-name type="text" maxlength="40" placeholder="输入第五位主角的姓名（必填）" aria-label="自定义主角姓名" value="${escapeMarkup(persona.name||'')}" style="padding:6px 8px;border:1px solid #b6a07c;border-radius:4px;font:inherit"><textarea data-persona-desc rows="3" maxlength="12000" placeholder="输入人物外观、性格或背景设定（选填）" aria-label="自定义主角设定" style="padding:6px 8px;border:1px solid #b6a07c;border-radius:4px;font:inherit;resize:vertical">${escapeMarkup(persona.description||'')}</textarea></div>`:''}
   <div class="swatches" role="group" aria-label="色样"></div>
   <div class="persona-inputs"><label>手选主色 <input type="color" data-persona-picker value="${personaChoice}"></label><input data-persona-hex type="text" maxlength="7" spellcheck="false" aria-label="十六进制颜色" value="${personaChoice}">${window.EyeDropper?'<button type="button" data-do="eyedrop">屏幕吸管</button>':''}</div>
   <div class="idactions"><button type="button" class="secondary" data-do="close">换个收件人</button><button type="button" class="blue" data-do="sign-persona">用这个名字签收</button></div>
  </div>`;
  const note=pb.querySelector('.persona-note'), picture=pb.querySelector('.persona-picture'),img=picture.querySelector('img'),canvas=picture.querySelector('canvas');
  const safeSwatches=personaPalette?.length?personaPalette:['#9a5a3b','#ad6580','#397a77','#465779','#b98c3c'];
  drawSwatches(safeSwatches);syncPersonaColor(personaChoice);
  const colorHelp=pb.querySelector('.persona-instruction');
  async function sample(){
   if(!alive||!note.isConnected||!img.naturalWidth)return;
   try{personaPalette=personaAvatarSample(canvas,img)}catch{personaPalette=[]}
   if(!personaPalette.length){colorHelp.textContent='头像暂时不能取色，可手动选择。';return}
   if(!userPickedColor)syncPersonaColor(personaPalette[0]);
   drawSwatches(personaPalette);
   canvas.hidden=false;picture.classList.add('can-sample');
  }
  if(img){
   const noImage=()=>{
    img.hidden=true;picture.classList.add('no-avatar');colorHelp.textContent='头像暂时无法显示，可手动选择。';
    actors.custom.photo=null;
    const button=query('.pick[data-actor="custom"]');
    if(button)button.innerHTML=stamp(actors.custom);
   };
   if(img.complete){if(img.naturalWidth)void sample();else noImage()}
   else {img.addEventListener('load',sample,{once:true});img.addEventListener('error',noImage,{once:true})}
  }
  canvas.onclick=e=>{const color=colorAtCanvasPoint(canvas,e.clientX,e.clientY);if(color)syncPersonaColor(color,true)};
  note.querySelector('[data-persona-picker]').oninput=e=>syncPersonaColor(e.target.value,true);
  note.querySelector('[data-persona-hex]').onchange=e=>{
   const value=e.target.value.trim(), normalized=normalizeParcelAccent(value.startsWith('#')?value:'#'+value);
   if(normalized){syncPersonaColor(normalized,true);e.target.value=normalized}
   else{e.target.value=personaChoice;announce('请输入六位十六进制颜色')}
  };
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
 }
 async function pickScreenColor(){
  if(!window.EyeDropper)return;
  pendingEyeDropper?.abort();
  pendingEyeDropper=new window.AbortController();
  try {
   const color=await new window.EyeDropper().open({signal:pendingEyeDropper.signal});
   if(alive&&pb.querySelector('.persona-note'))syncPersonaColor(color.sRGBHex,true);
  } catch {/* Closing the native picker leaves the local selection unchanged. */}
 }
 function menu(){
  if(lock)return;
  const selected=mql.matches||settings.quietMotion;
  el('panelTitle').textContent=el('menu').getAttribute('aria-label');
  pb.innerHTML=`<button class="row" data-do="motion" aria-pressed="${!!selected}" ${mql.matches?'disabled':''}><strong>减少动效</strong><i>${mql.matches?'跟随系统':selected?'开':'关'}</i></button><button class="row" data-do="sound" aria-pressed="${settings.sound!==false}"><strong>纸张与印章音效</strong><i>${settings.sound!==false?'开':'关'}</i></button>${state.phase==='arrived'&&!state.signature?'<button class="row" data-do="open-persona"><strong>自定义主角 Persona</strong><i>配置签收</i></button>':''}<button class="row" data-do="exit"><strong>返回酒馆</strong>${icon('arrow')}</button>`;
  if(!dialog.open){if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','')}
 }
 function closeMenu(){
  pendingEyeDropper?.abort();
  const wasColor=!!pb.querySelector('.persona-note');
  if(dialog.close)dialog.close();else dialog.removeAttribute('open');
  focusFirst(wasColor?query('.pick[data-actor="custom"]'):el('menu'));
 }
 function toggleSound(){
  settings.sound=settings.sound===false;configure();if(settings.sound){prime();tone(785,.22,.055)}
 }
 function keys(e){
  if(e.key==='Escape'){
   e.preventDefault();e.stopPropagation();
   if(dialog.open)closeMenu();else options.exit();
   return
  }
  if(e.key!=='Tab'){if(e.key==='Enter'||e.key===' ')prime();return}
  const controls=Array.from((dialog.open?dialog:world).querySelectorAll('button:not(:disabled),input:not(:disabled)')).filter(node=>node.getClientRects().length&&!node.closest('[inert]'));
  if(!controls.length){e.preventDefault();return}
  const index=controls.indexOf(root.activeElement);
  if(e.shiftKey&&index<=0||!e.shiftKey&&(index<0||index===controls.length-1)){
   e.preventDefault();focusFirst(controls[e.shiftKey?controls.length-1:0]);
  }
 }
 function bind(){
  el('choices').onclick=e=>{
   let b=e.target.closest('.pick');
   if(b&&!state.signature){if(b.dataset.actor==='custom')colorModal();else sign(b.dataset.actor)}
  };
  el('majs').onclick=e=>{let b=e.target.closest('.maj');if(b)choose(b.dataset.major)};
  el('confirm').onclick=enroll;el('undo').onclick=undo;el('sound').onclick=toggleSound;el('menu').onclick=menu;el('close').onclick=closeMenu;
  el('inspect').onclick=el('flip').onclick=flip;el('pocket').onclick=pocket;
  el('inspect').onpointermove=e=>{
   if(reduced||e.pointerType!=='mouse')return;
   let r=el('badgepos').getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
   el('badge').style.transform=`rotateX(${-y*14}deg) rotateY(${x*18}deg)`;el('badge').style.setProperty('--x',((.62-x)*100)+'%');
  };
  el('inspect').onpointerleave=()=>{el('badge').style.transform='';el('badge').style.setProperty('--x','68%')};
  el('charm').onclick=()=>{
   let p=actors[state.active];tone(1396.9,.76,.064);tone(2095.3,.51,.038,.065);at(el('charm'),18);
   anim(el('charm'),[{rotate:'0deg'},{rotate:'-44deg'},{rotate:'22deg'},{rotate:'-14deg'},{rotate:'9deg'},{rotate:'-5deg'},{rotate:'0deg'}],1040,'ease-out');
   el('cardhint').textContent='卡套上挂着一枚小小的'+p.item+'。';
  };
  pb.onclick=e=>{
   const button=e.target.closest('button'),action=button?.dataset.do;
   if(button?.dataset.color)syncPersonaColor(button.dataset.color,true);
   if(action==='eyedrop')void pickScreenColor();
   if(action==='close')closeMenu();
   if(action==='open-persona'){closeMenu();colorModal()}
  if(action==='sign-persona'){
   if(persona?.manual){
    const rawName=(pb.querySelector('[data-persona-name]')?.value||'').trim();
    const rawDesc=(pb.querySelector('[data-persona-desc]')?.value||'').trim();
    if(!rawName){announce('请先填写自定义主角姓名');pb.querySelector('[data-persona-name]')?.focus();return}
    persona.name=rawName;persona.description=rawDesc;
    actors.custom.name=rawName;actors.custom.signature=rawName;
    const button=query('.pick[data-actor="custom"]');if(button)button.innerHTML=stamp(actors.custom);
   }
   closeMenu();void sign('custom');
  }
   if(action==='motion'){settings.quietMotion=!settings.quietMotion;motionChanged();menu();focusFirst(pb.firstElementChild)}
   if(action==='sound'){toggleSound();menu();focusFirst(pb.children[1])}
   if(action==='exit')options.exit();
  };
  dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMenu()}};
  dialog.oncancel=e=>{e.preventDefault();closeMenu()};
 }
 function motionChanged(){
  configure();
  if(reduced){cancelAnimationFrame(af);af=0;c2?.clearRect(0,0,cw,ch);world.getAnimations?.({subtree:true}).forEach(a=>a.cancel())}
  else setSky();
 }
 const onVisibility=()=>{if(!document.hidden)paint()};
 function onResize(){
  cancelAnimationFrame(resizeRAF);resizeRAF=requestAnimationFrame(()=>{fit();setSky()});
 }
 function start(){
  el('deliveryDate').textContent=dates.deliveryDate;el('deliveryTime').textContent=dates.deliveryTime;
  el('cohort').textContent=dates.cohort;
  el('serial').textContent='HU – '+dates.cohort+'　 /　 '+dates.deliveryDate.slice(5).replace('.', '');
  el('registrationDate').textContent=dates.registrationShort;
  el('registrationWeekday').textContent=' '+dates.registrationWeekday;
  el('menu').innerHTML=icon('dots');el('close').innerHTML=icon('close');
  materials();deskArt();
  if(!state.opened)mailArt();
  initForm();configure();bind();makeOak();setSky();
  if(state.phase==='collection'){card();focusFirst(el('pocket'))}
  else if(state.phase==='registration'){form();focusFirst(el('majs').querySelector('button'))}
  else arrive();
 }
 start();
 const observer=window.ResizeObserver?new window.ResizeObserver(onResize):null;
 observer?.observe(world);
 window.addEventListener('resize',onResize);
 document.addEventListener('visibilitychange',onVisibility);
 mql.addEventListener?.('change',motionChanged);
 root.addEventListener('keydown',keys);
 return {
  focus(){focusFirst(root.activeElement||query('.screen:not([hidden]) button:not([disabled])')||el('menu'))},
  dispose(){
   alive=false;pendingEyeDropper?.abort();observer?.disconnect();
   window.removeEventListener('resize',onResize);
   document.removeEventListener('visibilitychange',onVisibility);
   mql.removeEventListener?.('change',motionChanged);
   root.removeEventListener('keydown',keys);
   cancelAnimationFrame(resizeRAF);cancelAnimationFrame(af);
   world.getAnimations?.({subtree:true}).forEach(a=>a.cancel());
    if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
  },
 };
}
