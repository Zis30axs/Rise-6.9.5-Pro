/* Object artwork for 福運亭. All print geometry is contained in its own SVG. */
  const serif = "font-family:'Noto Serif CJK SC','Songti SC','Yu Mincho','Hiragino Mincho ProN',SimSun,serif";
  const song = "font-family:'Noto Serif CJK JP','Yu Mincho','Songti SC','Hiragino Mincho ProN',serif";
  const sans = "font-family:'Noto Sans CJK SC','PingFang SC','Microsoft YaHei',sans-serif";
  const latin = "font-family:Georgia,'Times New Roman',serif";
  const mono = "font-family:'Courier New',monospace;font-variant-numeric:tabular-nums";
  const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
  const prefix = v => String(v ?? "paper").replace(/[^a-zA-Z0-9_\-.:]/g,"_");
  const rand = seed => () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const p = (a,b,c) => (a+(b-a)*c).toFixed(2);
  const flake = (x,y,r,fill,op=1) => `<path d="M${x-r} ${y}q${r} -1 ${r} -${r}q1 ${r} ${r} ${r}q-${r} 1 -${r} ${r}q-1 -${r} -${r} -${r}Z" fill="${fill}" opacity="${op}"/>`;
  const labels = (x,y,body,opts="") => `<text x="${x}" y="${y}" ${opts}>${esc(body)}</text>`;
  const diamond = (x,y,r,stroke,fill='none') => `<path d="M${x-r} ${y}l${r} -${r} ${r} ${r} -${r} ${r}Z" fill="${fill}" stroke="${stroke}" stroke-width=".8"/>`;
  const smallLines = (w,h,seed,qty,fill) => {
    const r = rand(seed);
    return Array.from({length:qty},()=>{
      const x=r()*w,y=r()*h;
      return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}q${p(.4,2,r())} ${p(-.5,.65,r())} ${p(1.3,6,r())} ${p(-.9,1.3,r())}" stroke="${fill}" fill="none" stroke-linecap="round" stroke-width="${p(.25,.7,r())}" opacity="${p(.045,.24,r())}"/>`;
    }).join("");
  };
  const flare = (x,y,size,colors,seed,op=1,arms=23) => {
    const r = rand(seed);
    const coords = (a,d) => `${(Math.cos(a)*d).toFixed(2)} ${(Math.sin(a)*d).toFixed(2)}`;
    let ink="";
    for(let i=0;i<arms;i++){
      const a=(i+(r()-.5)*.37)*Math.PI*2/arms, L=size*(.69+r()*.33);
      const bend=(r()-.41)*.23;
      const fill=colors[i%colors.length];
      ink+=`<path d="M${coords(a,L*.22)}Q${coords(a+ bend*.26,L*.60)} ${coords(a+bend,L)}" fill="none" stroke="${fill}" stroke-width="${p(.5,1.45,r())}" stroke-linecap="round" opacity="${p(.27,.81,r())}"/>`;
      const dst=L+4+r()*11, px=Math.cos(a+bend)*dst, py=Math.sin(a+bend)*dst;
      ink+=`<circle cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" r="${p(.55,1.95,r())}" fill="${fill}" opacity="${p(.41,.89,r())}"/>`;
      if(i%2===0) ink+=`<path d="M${coords(a+.12,L*.09)}Q${coords(a+.12,L*.28)} ${coords(a+bend+.13,L*.39)}" fill="none" stroke="${fill}" opacity=".69" stroke-width=".7"/>`;
    }
    return `<g transform="translate(${x} ${y})" opacity="${op}">${ink}${flake(0,0,5,colors[0],.79)}<circle r="9" fill="none" stroke="${colors[0]}" opacity=".42" stroke-width=".6"/></g>`;
  };
  const ume = (x,y,s,color,outline='none') => {
    let petals="";
    for(let i=0;i<5;i++) petals+=`<path d="M0 -1C-6 -8 -2 -14 2 -12C7 -13 8 -6 0 -1Z" transform="rotate(${i*72})" fill="${color}" stroke="${outline}" stroke-width=".55"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})">${petals}<circle cx="0" cy="0" r="2" fill="#e6ba67"/></g>`;
  };
  const clouds = (x,y,scale,ink,op=1) => `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${ink}" stroke-linecap="round" opacity="${op}">
    <path d="M0 11h25c-8-.25-10-6.6-3.4-9.3C26.5-.1 42.4.9 50 1h19c7 0 4 6-3 6H52c-7 0-6 5.7 0 5.7h30c7 0 8 5.6-1 5.6H40c-8 0-8 4-1.7 4.8h14M3 16h15m53-12h18"/>
  </g>`;
  const fish = id => `<g transform="translate(91 260) rotate(-24) scale(1.07)">
    <!-- Tail and fins, three ink impressions with engraved fin ribs -->
    <path d="M17 -4C34 -9 45 -31 68 -35C69 -24 59 -10 43 1C61 -3 71 1 78 12C61 16 45 16 20 5Z" fill="url(#${id}-fin)" stroke="#eda470" stroke-width="1.2"/>
    <path d="M19 -2C35 -5 49 -19 61 -30M20 1C39 -1 54 -12 64 -22M22 3Q51 2 69 9M22 4Q46 11 76 11M27 3Q61 -5 67 -15" fill="none" stroke="#fff0ba" stroke-width=".7" opacity=".64"/>
    <path d="M0 -14C-6 -23 -17 -30 -22 -28c-2 5 4 14 6 17M-8 11C-9 16-5 25 2 26C4 22 3 16 1 11M4 6c10 3 19 10 24 21 2-10-6-20-18-25" fill="url(#${id}-fin)" stroke="#f3b878" stroke-width="1"/>
    <path d="M-33 -4C-31 -22 0 -27 22 -5Q29 1 22 6C4 21-22 24-32 8Q-37 3-33 -4Z" fill="url(#${id}-fish)" stroke="#f8c680" stroke-width="1.2"/>
    <path d="M-33 -4Q-25 -1-23 10M-19 -13Q-15 -3 -19 8M-13 -17Q-6 -13 -11 -7Q-5 -4 -9 1Q-5 7 -10 12M-1 -18Q7 -13 0 -8Q7 -4 1 1Q8 7 1 12M9 -15Q16 -12 10 -5Q18 1 11 5Q14 8 10 11M18 -10Q24 -5 17 -1Q23 3 18 6" fill="none" stroke="#a44935" stroke-width=".72" opacity=".68"/>
    <path d="M-21 -11C-8 -19 5 -14 13 -8M-19 -9Q-17 -4 -20 1M-12 -6Q-6 -1 -12 5M0 -6Q5 -2 0 3" fill="none" stroke="#fff0b5" stroke-width=".8" opacity=".71"/>
    <circle cx="-25" cy="-5" r="3.4" fill="#ffe7a4" stroke="#852c26" stroke-width=".7"/><circle cx="-25.5" cy="-5" r="1.85" fill="#28192a"/><circle cx="-26.1" cy="-5.6" r=".55" fill="#fff5cb"/>
    <path d="M-34 2q3-1 4 1M-9 3q10 1 15 10-10 2-17-6" fill="#c44337" stroke="#eea167" stroke-width=".65"/>
    <ellipse cx="-40" cy="-10" rx="2" ry="1.25" fill="none" stroke="#eed59b" opacity=".62"/><circle cx="-46" cy="-15" r="1.5" fill="none" stroke="#eed59b" opacity=".45"/>
  </g>`;
  const borderCorner = (x,y,flipX,flipY) => `<g transform="translate(${x} ${y}) scale(${flipX} ${flipY})" fill="none" stroke="#e4b970" opacity=".86"><path d="M0 28V1h29M5 22V6h17M9 16v-6h7" stroke-width=".8"/><path d="M13 15c8 0 11 8 7 12-3 4-6 2-6-2 0-3 7-6 17-5M15 13c0 8 8 11 12 7 4-3 2-6-2-6-3 0-6 7-5 17" opacity=".62" stroke-width=".67"/><circle cx="1" cy="1" r="2.2" fill="#e6bc6e"/></g>`;
export const ticketArt = ({id:raw,num,mult,payout,price,label}) => {
    const id=prefix(raw), won=Number(mult)>0;
    const prize=won?Math.round(Number(payout)).toLocaleString("en-US"):"0";
    return `
      <defs>
        <linearGradient id="${id}-edge" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#ebc675"/><stop offset=".23" stop-color="#72503d"/><stop offset=".69" stop-color="#543a38"/><stop offset="1" stop-color="#f0ba68"/></linearGradient>
        <linearGradient id="${id}-night" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2e3148"/><stop offset=".31" stop-color="#182637"/><stop offset=".66" stop-color="#122636"/><stop offset="1" stop-color="#432a44"/></linearGradient>
        <linearGradient id="${id}-metal" x1="0" y1="0" x2=".95" y2="1"><stop stop-color="#fff3b0"/><stop offset=".26" stop-color="#dca556"/><stop offset=".39" stop-color="#f9d88b"/><stop offset=".67" stop-color="#fff2be"/><stop offset=".82" stop-color="#dfaa66"/><stop offset="1" stop-color="#fae5ab"/></linearGradient>
        <linearGradient id="${id}-fin" x2=".8" y2=".75"><stop stop-color="#b63335"/><stop offset=".42" stop-color="#e8704c" stop-opacity=".91"/><stop offset=".8" stop-color="#f1b77c" stop-opacity=".74"/><stop offset="1" stop-color="#e5bcc2" stop-opacity=".51"/></linearGradient>
        <linearGradient id="${id}-fish" x2=".25" y2="1"><stop stop-color="#ffe09c"/><stop offset=".29" stop-color="#ef9f50"/><stop offset=".66" stop-color="#db4e3e"/><stop offset="1" stop-color="#ab3333"/></linearGradient>
        <linearGradient id="${id}-prize" x1=".25" y1="0" x2=".7" y2="1"><stop stop-color="#f5dcaa"/><stop offset=".33" stop-color="#fff2cc"/><stop offset=".73" stop-color="#f8e6bb"/><stop offset="1" stop-color="#ddae79"/></linearGradient>
        <linearGradient id="${id}-shine" x2=".85" y2="1"><stop stop-color="#e9ae8e" stop-opacity=".12"/><stop offset=".24" stop-color="#fff1d9" stop-opacity="0"/><stop offset=".47" stop-color="#f1cbfa" stop-opacity=".115"/><stop offset=".56" stop-color="#97f0f5" stop-opacity=".065"/><stop offset=".61" stop-color="#fef8e4" stop-opacity="0"/><stop offset="1" stop-color="#f7ccb8" stop-opacity=".1"/></linearGradient>
        <clipPath id="${id}-card"><rect x="4" y="4" width="652" height="378" rx="10"/></clipPath>
        <clipPath id="${id}-prize-clip"><rect x="204" y="146" width="396" height="156" rx="9"/></clipPath>
        <pattern id="${id}-cardgrain" width="41" height="31" patternUnits="userSpaceOnUse">${smallLines(41,31,96,39,"#edc38a")}</pattern>
        <pattern id="${id}-prizegrain" width="43" height="32" patternUnits="userSpaceOnUse">${smallLines(43,32,57,41,"#a14e2c")}</pattern>
        <pattern id="${id}-waves" width="54" height="30" patternUnits="userSpaceOnUse"><path d="M-27 30a27 27 0 0 1 54 0m-49 0a22 22 0 0 1 44 0m-39 0a17 17 0 0 1 34 0m-29 0a12 12 0 0 1 24 0m-19 0a7 7 0 0 1 14 0M27 30a27 27 0 0 1 54 0m-49 0a22 22 0 0 1 44 0m-39 0a17 17 0 0 1 34 0m-29 0a12 12 0 0 1 24 0m-19 0a7 7 0 0 1 14 0M0 15a27 27 0 0 1 54 0m-49 0a22 22 0 0 1 44 0m-39 0a17 17 0 0 1 34 0m-29 0a12 12 0 0 1 24 0" stroke="#deb16f" stroke-width=".52" fill="none" opacity=".7"/></pattern>
      </defs>
      <rect x="3" y="7" width="654" height="379" rx="10" fill="#080e18" opacity=".56"/>
      <rect x="3.3" y="3" width="653.4" height="380.9" rx="10" fill="url(#${id}-edge)"/>
      <rect x="4" y="4" width="652" height="378" rx="10" fill="url(#${id}-night)"/>
      <g clip-path="url(#${id}-card)">
        <rect x="4" y="4" width="652" height="378" fill="url(#${id}-cardgrain)" opacity=".35"/>
        <path d="M-40 343Q20 282 85 319t98-6c36-29 120-16 145 25 28 41 86 23 136-9 81-55 149-24 231 1l18 65H-42Z" fill="url(#${id}-waves)" opacity=".38"/>
        ${flare(106,135,93,['#fddc9f','#fa8678','#d09ec0','#d2c7ae','#ef9f69'],13,.94,29)}
        ${flare(557,50,75,['#f8d79b','#c8c8b0','#ee8871','#b6c8d5'],120,.56,27)}
        ${flare(606,319,44,['#f2d3a1','#f2a478','#c5abaa'],23,.53,19)}
        ${clouds(22,45,.69,'#e2c285',.57)}
        ${clouds(541,117,.8,'#e2c285',.37)}
        ${clouds(44,297,.59,'#e2c285',.65)}
        ${clouds(519,324,.55,'#e2c285',.43)}
        ${flake(169,185,4.5,'#ffe4b3',.86)}${flake(43,218,4,'#ffe4b3',.78)}${flake(628,102,3,'#ffe4b3',.77)}${flake(167,273,4,'#ffe4b3',.81)}
        ${fish(id)}
        <path d="M-15 24L637 24 413 394H-15Z" fill="url(#${id}-shine)" opacity=".75"/>
        <rect x="13" y="13" width="634" height="360" rx="6" stroke="url(#${id}-metal)" fill="none" stroke-width="1.05" opacity=".9"/>
        <rect x="18" y="18" width="624" height="350" rx="3" stroke="#dfa761" fill="none" stroke-width=".55" stroke-dasharray="1.1 1.3" opacity=".72"/>
        ${borderCorner(15,15,1,1)}${borderCorner(645,15,-1,1)}${borderCorner(15,371,1,-1)}${borderCorner(645,371,-1,-1)}
        <g transform="translate(106 135) rotate(-7)">
          <circle r="38" fill="#2c2531" fill-opacity=".42" stroke="#f0c47b" stroke-width=".65"/>
          <circle r="33" fill="#8c302f" fill-opacity=".94" stroke="#f4d091" stroke-width=".9"/>
          <circle r="29.1" fill="none" stroke="#e2a75e" stroke-width=".58" stroke-dasharray=".9 1.55"/>
          ${labels(0,14,'福',`text-anchor="middle" fill="#ffe4af" font-size="38" font-weight="700" style="${song}"`)}
        </g>
        <g fill="#f1ce8d">
          ${labels(211,53,'夜 市 御 福 引',`font-size="12" letter-spacing="3" style="${serif}"`)}
          ${labels(211,103,'夏夜花火',`fill="url(#${id}-metal)" font-size="55" font-weight="700" letter-spacing="4.5" style="${serif}"`)}
          ${labels(214,125,'NATSU YORU  /  HANABI',`fill="#ecc68d" font-size="9" letter-spacing="3.2" style="${latin}"`)}
        </g>
        <g transform="translate(526 69)">
          <path d="M0 0h76l7 7v27l-7 7H0l-7-7V7Z" fill="#853c36" fill-opacity=".85" stroke="#ecc488"/>
          <path d="M2 4h72l5 5v23l-5 5H2l-5-5V9Z" fill="none" stroke="#fac486" stroke-width=".5"/>
          ${labels(37,28,'¥'+price,`text-anchor="middle" fill="#ffedbf" font-size="21" style="${latin}"`)}
        </g>
        <rect x="199.5" y="141.5" width="405" height="165" rx="12" fill="#b27f4f" fill-opacity=".18" stroke="url(#${id}-metal)" stroke-width="1.1"/>
        <rect x="201.6" y="143.6" width="400.8" height="160.8" rx="10" fill="none" stroke="#edbd7e" stroke-width=".5" opacity=".68"/>
        <g clip-path="url(#${id}-prize-clip)">
          <rect x="204" y="146" width="396" height="156" rx="9" fill="url(#${id}-prize)"/>
          <rect x="204" y="146" width="396" height="156" fill="url(#${id}-prizegrain)" opacity=".52"/>
          <rect x="210" y="152" width="384" height="144" rx="7" fill="none" stroke="#a36339" opacity=".61" stroke-width=".62"/>
          <path d="M211 179l25-25h35m321 25-25-25h-35M211 269l25 25h35m321-25-25 25h-35" stroke="#a36339" stroke-width=".7" fill="none" opacity=".78"/>
          ${flare(228,225,63,['#a47746','#ac6b55','#d0a051'],83,.35,21)}
          ${flare(576,225,61,['#a47746','#ac6b55','#d0a051'],28,.35,21)}
          ${ume(245,223,.61,'#b66550')}${ume(559,223,.61,'#b66550')}
          ${diamond(265,223,3,'#ba8553','#eed6a0')}${diamond(539,223,3,'#ba8553','#eed6a0')}
          <path d="M283 179h50m138 0h50M278 259h49m150 0h49" stroke="#b2804d" stroke-width=".75"/>
          ${labels(402,183,won?'花 火 · 刮 奖':'夏 夜 花 火',`text-anchor="middle" fill="#895033" font-size="12" letter-spacing="2.2" style="${serif}"`)}
          ${labels(402,246,won?`×${Number(mult)}` : (label ?? '刮 启 银 箔'),`text-anchor="middle" fill="#9a302d" font-size="${won?67:36}" font-weight="700" letter-spacing="${won?0:5}" style="${won?latin:serif}"`)}
          ${labels(402,278,label ? (won ? label + ' · ¥'+prize : '返还 ¥0') : (won ? '¥'+prize : '愿你今夜看见好花火'),`text-anchor="middle" fill="#794931" font-size="${won?22:13}" letter-spacing="${won?1.5:2}" font-weight="${won?700:400}" style="${won?latin:serif}"`)}
        </g>
        <path d="M36 330h588" stroke="#e0b36e" stroke-width=".55" opacity=".62"/>
        ${diamond(36,330,2.4,'#e7bc75','#e7bc75')}${diamond(624,330,2.4,'#e7bc75','#e7bc75')}
        ${labels(40,354,'福运亭 印制',`fill="#efc987" font-size="11" letter-spacing="2.2" style="${serif}"`)}
        ${labels(330,354,'夏 祭 限 定',`text-anchor="middle" fill="#edcb92" font-size="11" letter-spacing="3.2" style="${serif}"`)}
        ${labels(620,353,`№ ${num ?? ''}`,`text-anchor="end" fill="#e8ba74" font-size="12" letter-spacing="1.2" style="${mono}"`)}
      </g>`;
  };
  const vert = (txt,x,y,step,opts) => Array.from(String(txt ?? "").trim()).map((char,i)=>labels(x,y+i*step,char,opts)).join("");
export const slipArt = ({id:raw,rank,verseLines,perkLines,num}) => {
    const id=prefix(raw);
    const body="M14 7Q51 8 80 6L108 8 139 6 174 7 203 5 232 7 262 5 303 8 327 7 330 41 327 82 331 120 329 197 332 217 329 247 332 303 328 342 331 379 329 454 331 536 326 581 329 607 302 630 280 633 242 631 210 634 188 632 160 634 132 632 105 634 71 632 38 634 14 632 9 606 11 566 9 532 11 502 8 427 10 404 9 344 11 306 9 272 12 202 8 185 10 139 8 105 11 63 9 44Z";
    const r=rand(414);
    const fibers=Array.from({length:61},(_,i)=>{
      const x=i%2 ? 9+r()*4 : 326+r()*4; const y=10+r()*619;
      return `<path d="M${x.toFixed(2)} ${y.toFixed(2)}q${p(-1.4,1.1,r())} ${p(-.7,1.7,r())} ${p(-2.7,2.1,r())} ${p(-2.1,3.2,r())}" fill="none" stroke="#dcb786" stroke-linecap="round" stroke-width="${p(.28,.84,r())}" opacity="${p(.19,.66,r())}"/>`;
    }).join("");
    const poemStyle=`text-anchor="middle" fill="#493027" font-size="24" font-weight="600" style="${serif}"`;
    return `
      <defs>
        <clipPath id="${id}-paper"><path d="${body}"/></clipPath>
        <linearGradient id="${id}-washi" x1="0" y1=".05" x2="1" y2=".92"><stop stop-color="#ebcd9e"/><stop offset=".13" stop-color="#fff0cc"/><stop offset=".44" stop-color="#fff2d7"/><stop offset=".66" stop-color="#f5e0ba"/><stop offset=".85" stop-color="#f9e8c5"/><stop offset="1" stop-color="#d5a878"/></linearGradient>
        <linearGradient id="${id}-fold" x2="0" y2="1"><stop stop-color="#84593c" stop-opacity="0"/><stop offset=".39" stop-color="#8c5531" stop-opacity=".16"/><stop offset=".49" stop-color="#7f472b" stop-opacity=".22"/><stop offset=".53" stop-color="#fff8df" stop-opacity=".67"/><stop offset="1" stop-color="#fff8df" stop-opacity="0"/></linearGradient>
        <linearGradient id="${id}-leaffold" x1="0" y1="0" x2=".7" y2=".95"><stop stop-color="#a4603d"/><stop offset=".47" stop-color="#dbad77"/><stop offset=".66" stop-color="#fff0c9"/><stop offset="1" stop-color="#bc8052"/></linearGradient>
        <linearGradient id="${id}-lucky" x2=".68" y2="1"><stop stop-color="#a8312e"/><stop offset=".62" stop-color="#962a27"/><stop offset="1" stop-color="#7e2727"/></linearGradient>
        <radialGradient id="${id}-foxing"><stop stop-color="#b17547" stop-opacity=".28"/><stop offset=".5" stop-color="#b77d4d" stop-opacity=".18"/><stop offset="1" stop-color="#b37647" stop-opacity="0"/></radialGradient>
        <pattern id="${id}-fiber" width="63" height="38" patternUnits="userSpaceOnUse">${smallLines(63,38,112,93,"#9b6038")}${smallLines(63,38,62,33,"#fffdf0")}</pattern>
        <pattern id="${id}-liner" width="16" height="16" patternUnits="userSpaceOnUse"><path d="m8 0 8 8-8 8-8-8Z M8 4l4 4-4 4-4-4Z" stroke="#934428" stroke-width=".46" fill="none" opacity=".5"/></pattern>
      </defs>
      <path d="${body}" transform="translate(1.7 3)" fill="#150d14" opacity=".44"/>
      <path d="${body}" fill="url(#${id}-washi)" stroke="#e5c18b" stroke-width="1.1"/>
      <g clip-path="url(#${id}-paper)">
        <rect x="5" y="1" width="330" height="638" fill="url(#${id}-fiber)" opacity=".7"/>
        <ellipse cx="18" cy="25" rx="88" ry="31" fill="url(#${id}-foxing)"/><ellipse cx="315" cy="480" rx="32" ry="83" fill="url(#${id}-foxing)"/><ellipse cx="24" cy="614" rx="48" ry="41" fill="url(#${id}-foxing)"/><ellipse cx="316" cy="105" rx="13" ry="64" fill="url(#${id}-foxing)"/>
        <path d="M9 3 330 3 327 20 307 27 269 23 219 27 180 21 133 27 83 23 34 27 11 20Z" fill="#ca9660" opacity=".29"/>
        <path d="M8 13q80 1 161-1t161 1l-2 3q-77-1-159 1T8 16Z" fill="#ffffed" opacity=".53"/>
        <path d="M10 302q83 2 159 1 93-2 162 .7l-1 15q-73-3-161-1-74 1-158-1Z" fill="url(#${id}-fold)"/>
        <path d="M10 480q101 3 160 .8 94-2.2 161 1.7l-.5 7q-98-2.5-161-1.3-81 2-160-1.5Z" fill="url(#${id}-fold)" opacity=".42"/>
        <path d="M24 30H316V612H24Z" stroke="#a84435" fill="none" stroke-width="1.4" opacity=".81"/>
        <path d="M28 34h284v574H28Z" stroke="#ac503b" fill="none" stroke-width=".55" opacity=".87"/>
        <path d="M33 37v568m274-568v568" stroke="#b67b50" stroke-width=".52" fill="none" stroke-dasharray="1.5 2.6" opacity=".66"/>
        <path d="M24 50h12V30m268 0v20h12M24 592h12v20m268 0v-20h12" stroke="#a54031" stroke-width="1.3" fill="none" opacity=".73"/>
        <g opacity=".72">
          ${clouds(43,87,.55,'#a45a3b',1)}${clouds(242,87,.55,'#a45a3b',1)}
          ${ume(99,76,.42,'#b15947')}${ume(241,76,.42,'#b15947')}
        </g>
        <g transform="translate(170 77)">
          <circle r="28.5" fill="#a74738" opacity=".95"/>
          <circle r="25.1" fill="none" stroke="#f6d5a2" stroke-width=".9"/>
          <circle r="21.5" fill="none" stroke="#f6d5a2" stroke-width=".46" stroke-dasharray=".7 1.35"/>
          ${labels(0,12,'福',`text-anchor="middle" fill="#ffe8ba" font-size="32" font-weight="700" style="${song}"`)}
          <path d="M17 -15l-.5 2.7-4 .8-1 2.6 3-.6 2.7-2.9 2.5 .2M-23 4l2 .8-.9 3" fill="none" stroke="#fff0c8" opacity=".42" stroke-width=".7"/>
        </g>
        ${labels(170,127,'福 运 一 日 签',`text-anchor="middle" fill="#793b30" font-size="19" font-weight="700" letter-spacing="4" style="${song}"`)}
        <path d="M54 144h86m60 0h86" stroke="#a6533b" stroke-width=".75" opacity=".86"/>
        ${diamond(153,144,2.1,'#9d4f3d')}${diamond(170,144,3.4,'#9d4f3d','#a84a37')}${diamond(187,144,2.1,'#9d4f3d')}
        ${labels(170,224,rank,`text-anchor="middle" fill="url(#${id}-lucky)" font-size="66" font-weight="900" letter-spacing="8" style="${serif};paint-order:stroke;stroke:#8c2e27;stroke-width:.22px"`)}
        <g transform="translate(49 171) rotate(-7)">
          <path d="M1 0h36l2 3v42l-3 2H1L-1 43V2Z" fill="none" stroke="#9c3832" stroke-width="1.4" opacity=".82"/>
          <path d="M3 3h33v41H2Z" fill="none" stroke="#9c3832" stroke-width=".6"/>
          ${vert("夜祭",19,21,17,`text-anchor="middle" fill="#9c3932" opacity=".9" font-size="15" font-weight="900" style="${song}"`)}
        </g>
        <g transform="translate(269 174)" opacity=".67">${ume(9,11,.83,'#a74336')}${ume(20,31,.38,'#ab5840')}<path d="M2 39Q21 27 17 12m-5 19q4 0 9 2" fill="none" stroke="#a3513a" stroke-width=".7"/></g>
        <path d="M50 244h240m-238 4h236M50 483h240" fill="none" stroke="#a1533b" stroke-width=".55" opacity=".57"/>
        <path d="M170 268v187" fill="none" stroke="#a87045" stroke-width=".56" stroke-dasharray="1.4 3.5" opacity=".73"/>
        ${verseLines.map((verse,i)=>vert(verse, 170 + ((verseLines.length-1)/2-i)*60, 282, 26, poemStyle)).join('')}
        ${vert('夜色入签',77,342,18,`text-anchor="middle" fill="#9a5c44" font-size="11" style="${serif}"`)}
        ${vert('风物成诗',263,303,18,`text-anchor="middle" fill="#9a5c44" font-size="11" style="${serif}"`)}
        ${ume(78,431,.39,'#b2674c')}${ume(264,278,.39,'#b2674c')}
        <g>
          <rect x="50" y="501" width="240" height="63" rx="2" fill="#a54835" opacity=".065"/>
          <rect x="50" y="501" width="240" height="63" rx="2" fill="none" stroke="#a34936" stroke-width=".8"/>
          <rect x="53" y="504" width="234" height="57" rx=".8" fill="none" stroke="#b96d49" stroke-dasharray="1 1.4" stroke-width=".65"/>
          <path d="M133 515h-12m86 0h12" stroke="#ab6b49" stroke-width=".55"/>
          ${labels(170,520,'当 日',`text-anchor="middle" fill="#9c503b" font-size="10" letter-spacing="2.2" style="${serif}"`)}
          ${perkLines.map((line,i)=>labels(170,perkLines.length>1?537+i*17:548,line,`text-anchor="middle" fill="#7e3429" font-size="${perkLines.length>1?15:19}" font-weight="700" style="${serif}"`)).join('')}
        </g>
        ${diamond(77,586,3,'#ae694b')}${diamond(263,586,3,'#ae694b')}
        ${labels(170,590,`第 ${num} 日`,`text-anchor="middle" fill="#88523b" font-size="11" letter-spacing="1.7" style="${serif}"`)}
        <path d="M268 632q27-5 59-53l1.2 26.7q-10 24.7-34 27Z" fill="#6a3e2c" opacity=".25"/>
        <path d="M281 632q15-6 18-20 4-14 29-33l1 26q-14 24-27 25Z" fill="url(#${id}-leaffold)" stroke="#b77d4d" stroke-width=".55"/>
        <path d="M282 632q16-9 18-22 3-10 28-30l1 25q-16 25-28 25Z" fill="url(#${id}-liner)" opacity=".86"/>
        <path d="M280 632q14-9 18-21 4-17 30-31" fill="none" stroke="#fff0c8" stroke-width=".85" opacity=".85"/>
      </g>
      ${fibers}`;
  };
