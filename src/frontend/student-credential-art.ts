// Geometric artwork ported verbatim from the student ID prototype (56a3403).
// These image resources contain decoration only, never names, credentials, or interactions.
const rep=(n: number, fn: (i: number) => string)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const star=(x: number, y: number, s: number, fill: string)=>'<path transform="translate('+x+' '+y+') scale('+s+')" d="M0 -1 Q.11 -.12 .85 0 Q.11 .12 0 1 Q-.11 .12 -.85 0 Q-.11 -.12 0 -1Z" fill="'+fill+'"/>';

function image(viewBox: string, content: string, stretch = false) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '"' + (stretch ? ' preserveAspectRatio="none"' : '') + '>' + content + '</svg>';
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
function crest(x: number, y: number, size: number, tint: string) {
 return `<g transform="translate(${x} ${y}) scale(${size/100})" fill="none" stroke="${tint}" stroke-width="2.6" stroke-linejoin="round">
 <circle r="48"/><circle r="43" stroke-width="1.3"/>
 <path d="M0 -33 4 -18 14 -23 9 -12 27 -8 9 -4 14 7 4 2 0 15 -4 2 -14 7 -9 -4 -27 -8 -9 -12 -14 -23 -4 -18Z" fill="${tint}" stroke="none"/>
 <path d="M-29 5 Q-8 4 0 19 Q8 4 29 5 L29 18 Q10 19 0 30 Q-10 19 -29 18Z M-33 23 Q-13 23 0 34 Q13 23 33 23 M0 19V30"/>
 <circle cy="-8" r="3.5" fill="#1d3654" stroke="none"/>
 ${rep(2,i=>`<g transform="scale(${i===0?1:-1} 1)" fill="${tint}" stroke="none"><path d="M-34 2q-6-9 1-15q3 8-1 15m2-15q-3-10 5-13q1 9-5 13m6-14q3-9 13-8q-3 7-13 8"/></g>`)}
 </g>`
}
function campus(x: number, y: number, width: number, ink: string, windowColor: string){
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
function scenery(){
 let v=3058;const rnd=()=>((v=16807*v%2147483647)/2147483647);
 const lights = rep(270,i=>`<circle cx="${rnd()*100}%" cy="${rnd()*80}%" r="${.35+rnd()*1.25}" fill="#fff7e6" opacity="${.35+.52*rnd()}"/>`)+rep(18,i=>`<svg x="${rnd()*100}%" y="${rnd()*70}%" width="20" height="20" viewBox="-10 -10 20 20">${star(0,0,rnd()*6+2,'#ffe7b5')}</svg>`)+`<svg x="78%" y="14%" width="100" height="100" viewBox="0 0 100 100"><path d="M59 17a33 33 0 1 0 21 47A36 36 0 0 1 59 17" fill="#fff4d6" opacity=".8"/></svg>`;
 const city=rep(107,i=>{const x=i*14,y=305+Math.floor(rnd()*150);return `<g fill="#494e76"><rect x="${x}" y="${y}" width="24" height="205"/><path d="M${x+18} ${y}v-18" stroke="#494e76"/>${rep(5,j=>`<rect x="${x+j%2*6+4}" y="${y+7+Math.floor(j/2)*11}" width="3" height="5" fill="#efccb2" opacity="${rnd()*.85}"/>` )}</g>`});
 const skyline = `<g opacity=".56"><path d="M-30 302Q250 414 550 292T970 321Q1092 259 1161 275Q1380 233 1500 311V700H-30Z" fill="#686793"/>${city}</g>
 <g fill="none" stroke="#273861" stroke-width="2"><path d="M0 232Q236 328 710 250T1480 227M0 250Q236 363 710 258T1480 257"/>${rep(4,i=>`<path d="M${1018+i*45} ${174-i*16}q-10 -10-24 -8q14 3 24 15 q8-15 19-20q-14 1-19 13z" fill="#273861"/>`)}</g>
 ${campus(-38,126,770,'#29395f','#f3d4aa')}${campus(922,225,582,'#303e62','#f3d0ac')}
 <g fill="#142846"><path d="M0 456H1480V700H0z"/>${rep(100,i=>`<circle cx="${i*15}" cy="${372+rnd()*82}" r="${20+rnd()*56}"/>`)}</g>
 <g fill="#10203d">${rep(24,i=>`<circle cx="${i%2?rnd()*159:1480-rnd()*159}" cy="${258+rnd()*125}" r="${20+rnd()*72}"/>`)}</g>`;
 return { lights, skyline };
}
function metal(id: string){
 return `<linearGradient id="${id}" x1="0" y1="0" x2=".9" y2=".55">
 ${['#8f5a32','#d4a061','#f9d38e','#fff7ce','#bb823e','#f6c982','#fff2bd','#c58b46'].map((c,i)=>`<stop offset="${i/7}" stop-color="${c}"/>`).join('')}</linearGradient>`
}
function clasp() {
 return `<defs>${metal('brass')}</defs>
 <path d="M151 -32h50v21q0 8-9 8h-32q-9 0-9-8z" stroke="#08122b" fill="#24334f"/>
 <path d="M159 -11h34v20q0 19-17 19T159 9Z" fill="none" stroke="#694722" stroke-width="9"/>
 <path d="M159 -11h34v20q0 19-17 19T159 9Z" fill="none" stroke="url(#brass)" stroke-width="6.7"/>
 <rect x="150" y="-33" width="52" height="24" rx="5" fill="url(#brass)" stroke="#815c33"/>
 <path d="M155 -28H197M155 -14H197" fill="none" stroke="#8a582c"/>
 <path d="M156 -26H197M155 -15H197" fill="none" stroke="#fff2c8"/>
 <circle cx="176" cy="-21" r="4" fill="url(#brass)" stroke="#8a582c"/>`;
}
function charm(i: number, accent: string){
 const item=[
  '<path d="M-13-6H11Q12 8 0 9Q-12 9-13-6M11-4Q20-5 15 2Q12 5 9 4M-13 11H13M-4-10Q-8-14-4-17M3-10Q-1-14 3-17" stroke-linecap="round" stroke-width="2.5" fill="none"/>',
  '<path d="M6-17A16 16 0 1 0 14 8A18 18 0 0 1 6-17" stroke="none"/>'+star(7,-4,6,'#ffedba'),
  rep(5,j=>`<path d="M0 0Q-14-14-3-17L0-14 3-17Q14-14 0 0" transform="rotate(${72*j})" stroke="none"/>`),
  '<rect x="-16" y="-10" width="32" height="20" fill="none" stroke-width="2.5" rx="3"/><path d="M-16-8L0 3L16-8" fill="none" stroke-width="2.4"/>'
 ][i];
 return image('0 0 80 125',`<defs>${metal('chain')}</defs><path d="M17 3Q56 0 48 54" stroke="#92633d" fill="none" stroke-width="6"/><path d="M17 3Q56 0 48 54" stroke="url(#chain)" fill="none" stroke-width="5.5" stroke-dasharray=".2 5" stroke-linecap="round"/><circle cx="48" cy="53" r="6" fill="none" stroke="url(#chain)" stroke-width="4"/><g transform="translate(47 84) rotate(9)"><path d="M0-27Q24-22 24 0Q24 22 0 27Q-24 22-24 0Q-24-22 0-27Z" fill="${accent}" stroke="url(#chain)" stroke-width="5"/><g fill="#ffebbd" stroke="#ffebbd">${item}</g><path d="M-17 4Q-21-15 1-20" stroke="#fff9da8c" stroke-width="1.5" stroke-linecap="round" fill="none"/></g>`)
}
function portrait(i: number, p: { fur: string; dark: string; light: string; bg: string; eye: string; ribbon: string; accent: string }){
 const {fur:f,dark:d,light:l,bg:b,eye:e,ribbon:r}=p;
 return `<rect width="114" height="142" fill="${b}"/><circle cx="57" cy="73" r="48" fill="#fff6ec55"/>
 <path d="M0 121 28 114H114V142H0Z" fill="#fffaf128"/>
 <path d="M8 142Q12 103 37 100L77 100Q105 108 106 142Z" fill="${r}"/>
 <path d="M31 103L57 146L83 103Z" fill="${l}"/>
 <path d="M29 103L19 120L31 121L29 127L49 142M85 103L95 120L83 121L85 127L65 142" fill="none" stroke="#e1d19f" stroke-width="1.3"/>
 <g transform="rotate(${[-3,0,4,-6][i]} 57 70)" stroke-linejoin="round">
 <path d="M19 52 Q15 31 20 16Q26 14 42 33Q57 29 71 33 Q88 15 95 16Q98 37 94 52 C104 65 104 86 95 96Q83 111 57 111Q32 111 20 97Q3 79 19 52Z" fill="${f}" stroke="${d}" stroke-width="1.7"/>
 <path d="M23 46Q20 31 23 23 Q31 26 37 36ZM91 46Q94 31 91 23Q83 26 77 36Z" fill="#f0a79a"/>
 <path d="M17 81Q38 83 50 61Q56 50 59 58 Q69 82 98 82Q94 106 57 109Q22 108 17 81" fill="${l}"/>
 ${i===3?'<path d="M57 33Q63 68 80 70Q94 69 97 59L91 46 73 35Z" fill="#d6976d"/>':''}
 ${i===1?'<path d="M28 50L45 46 M86 50L69 46" stroke="'+d+'" stroke-width="2"/>':'<path d="M40 35Q45 46 50 45L48 33L53 33L57 49L61 33L65 33L64 45Q70 42 73 34Q57 29 40 35" fill="'+d+'" opacity=".75"/>'}
 ${rep(2,n=>`<g transform="translate(${n?114:0} 0) scale(${n?-1:1} 1)">
 <path d="M16 57L29 61L14 65M13 69L25 73L14 76Z" fill="${d}" opacity=".65"/>
 <ellipse cx="38" cy="66" rx="${i===3?8.5:7.8}" ry="${i===1?7:9}" fill="${e}" stroke="#493c3b" stroke-width="1.8"/>
 <ellipse cx="38.5" cy="64.5" rx="4.7" ry="6.3" fill="#322f34"/><circle cx="${n?42:35}" cy="62" r="2.4" fill="#fffddf"/><circle cx="39" cy="70" r="1" fill="#fffddf"/>
 <ellipse cx="31" cy="79" rx="8" ry="3.6" fill="#ef8778" opacity=".45"/>
 <path d="M34 83 9 78M31 86 6 87M32 89 12 95" stroke="#614841" stroke-width="1.15" fill="none" stroke-linecap="round"/>
 </g>`)}
 <path d="M52 77Q57 74 62 77Q57 85 52 77" fill="#a55d57"/>
 <path d="M57 80V85Q52 91 47 86M57 85Q62 91 67 86" stroke="#61433a" stroke-width="1.8" fill="none" stroke-linecap="round"/>
 </g>
 <path d="M57 116Q36 100 36 113L38 125Q40 132 57 120Q75 131 76 125L78 113Q78 101 57 116" fill="${p.accent}" stroke="#563636" stroke-width="1.4"/><circle cx="57" cy="118" r="5.5" fill="#f3d197" stroke="#996741"/>
 ${i===2?rep(5,j=>`<ellipse cx="87" cy="38" rx="4" ry="6" transform="rotate(${72*j} 87 44)" fill="#ffe2e3" stroke="#ac4a5c"/>`)+'<circle cx="87" cy="44" r="3" fill="#ebaf60"/>':''}
 ${i===3?'<path d="M19 63H26Q26 85 42 82Q53 82 52 63H62Q61 82 72 82Q88 85 88 63H95M24 63H89" fill="none" stroke="#392f47" stroke-width="2"/>':''}`
}
function sleeve(id: string){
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
function guilloche(id: string){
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
function foil(id: string){
 return `<defs><linearGradient id="${id}foil" x1="0" y1="1" x2=".9" y2=".18"><stop stop-color="#739cbc"/><stop offset=".25" stop-color="#80ced8"/><stop offset=".45" stop-color="#f1e9ae"/><stop offset=".62" stop-color="#afc4e9"/><stop offset=".8" stop-color="#e8b6ce"/><stop offset="1" stop-color="#d3b676"/></linearGradient></defs>
 <g transform="translate(117 237) rotate(-12)"><circle r="24" fill="url(#${id}foil)" stroke="#87979d"/>
 ${rep(18,i=>`<path d="M-24 0 0 0 -21 -5Z" transform="rotate(${i*20})" fill="#fff" opacity=".21"/>`)}
 ${crest(0,0,45,'#fcf5e1')}</g>`
}

const night = scenery();
const charms = ['#b76a45', '#445f99', '#c04d65', '#8e5489'].map((accent, i) => charm(i, accent));
const profiles = ['soyo', 'sakiko', 'emma', 'renako'];
export function studentBadgeCharm(holderId: string): string {
  return charms[profiles.indexOf(holderId)] ?? charms[3]!;
}

const paperHeader = (id: string) => guilloche(id) + crest(40, 40, 54, '#ffe3a4') +
  '<path d="M228 20V60" stroke="#caac79"/>';
export const studentBadgeArt = {
  crest: image('-51 -51 102 102', crest(0, 0, 100, '#f4d395')),
  lights: image('0 0 920 690', night.lights, true),
  skyline: image('0 0 1480 700', night.skyline),
  sleeve: image('0 0 352 480', sleeve('sleeve')),
  clasp: image('145 -37 62 69', clasp()),
  front: image('0 0 318 416', paperHeader('fr') +
    '<g clip-path="url(#frpaper)"><g opacity=".15">' + campus(-16, 226, 440, '#416288', '#fff3d9') + '</g>' +
    '<path d="M154 170H300" stroke="#bba982"/><path d="M16 329H302" stroke="#b7a789"/>' +
    '<rect x="0" y="347" width="318" height="69" fill="#fff7e4" fill-opacity=".77"/></g>'),
  foil: image('90 209 54 56', foil('seal')),
  back: image('0 0 318 416', paperHeader('bk') +
    '<g clip-path="url(#bkpaper)"><g opacity=".09" transform="translate(-20 32)">' + campus(-16, 226, 440, '#416288', '#fff3d9') +
    '</g><path d="M18 378H300" stroke="#bfa980" stroke-dasharray="4 3"/></g>'),
  cat: image('0 0 114 125', portrait(0, { fur: '#ca8860', dark: '#855339', light: '#ffebc8', bg: '#c2d8ea', eye: '#76835d', ribbon: '#485b81', accent: '#b76a45' })),
} as const;
