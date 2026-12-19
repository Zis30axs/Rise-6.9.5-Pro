// Feet at (0, 0), crown at y=-242, profile faces right. No external images,
// IDs or user-provided markup. Shared between the street, bicycle and interiors.
const palettes: Record<string, string[]> = {
  // Hair, shade, light, iris, jacket, skirt, ribbon
  soyo:   ['#bc8763','#85513e','#f1bf86','#659fa3','#344c66','#24354e','#a4cfcd'],
  sakiko: ['#97bce2','#5677ae','#d6edff','#c18a42','#fff5ed','#ae9fa7','#3d3543'],
  emma:   ['#f4d486','#cb924e','#fff3b5','#80a8c7','#f4b6c6','#554557','#ce466f'],
  custom: ['#414659','#282d42','#858eaa','#6aaca9','#33837e','#253959','#fcbe74'],
};
const street = [
  ['#8b8290','#514754','#c5bdca','#98afb9'], ['#ed9eb4','#a65777','#ffd6e0','#9ca5c5'],
  ['#473e48','#302332','#806170','#b986ab'], ['#e5dee0','#93889b','#ffffff','#78b4ab'],
  ['#a5be99','#57745d','#d7e5b7','#d39b54'], ['#e9c37d','#a97448','#ffedaf','#a58a9e'],
  ['#656e81','#3b445e','#a0acc6','#7ac3c1'], ['#b285ae','#734c79','#efc6e3','#89bfc8'],
  ['#4e4857','#332f41','#93859b','#6caad4'],
];
const guests = ['bang-tomori','bang-anon','bang-taki','bang-rana','bang-mutsumi','bang-uika','bang-umiri','bang-nyamu','poppin-tae'];
const coats = ['#547698','#d46679','#637969','#ba8849','#71607d','#568d92'];
const ink = '#352d40', ivory = '#fffbf0', skin = '#ffe7d6';
const path = (d:string, fill:string, w=1.8, edge=ink) =>
  '<path d="'+d+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
const line = (d:string, color:string, w=2) => path(d,'none',w,color);
const oval = (x:number,y:number,rx:number,ry:number,c:string) =>
  '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"/>';
const group = (content:string,t:string) => '<g transform="'+t+'">'+content+'</g>';
const mirror = (content:string) => group(content,'scale(-1 1)');
const pair = (content:string) => content + mirror(content);
const at = (content:string,x:number,y:number) => group(content,'translate('+x+' '+y+')');

export function vectorFigure(id:string) {
  const index = guests.indexOf(id);
  const n = index >= 0 ? index : Array.from(id).reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,0);
  const [hair,shadow,shine,eye,top,skirt,bow] = palettes[id] ??
    [...street[n%street.length],coats[n%coats.length],'#303550',ivory];
  const twins = id==='sakiko', flower = id==='emma', jacket = id==='custom';
  const long = id==='soyo' || flower || (!palettes[id] && n%3!==0);
  const socks = twins || flower ? ivory : '#413c51';
  const iris = oval(0,0,10,15,ivory)+oval(0,-1,8.7,14,ink)+oval(0,2,7.5,10,eye)+
    oval(0,-3,4.6,9,ink)+oval(-3,-8,3.7,4,ivory)+oval(3,5,1.6,2,ivory)+
    line('M-9 -10Q-1 -19 10 -11L13 -14',ink,3.2)+line('M-7 -22Q0 -26 8 -23',shadow,1.6);
  const tails = path('M42 -25Q72 -53 72 -10Q65 44 77 79Q50 65 48 30L41 17Z',hair)+
    path('M49 -15Q72 4 61 40L62 55Q42 32 49 -15',shadow,0)+line('M43 -25L57 -14',bow,7);
  const back = long ? path('M-52 -4Q-46 46 -61 82Q-37 98 -6 83Q32 96 56 79L49 -11Z',shadow) : '';
  const clip = flower ? Array.from({length:5},(_,i)=>group(oval(0,-6,4.1,6.8,'#ffe2e6'),'rotate('+72*i+')')).join('')+
    oval(0,0,3,3,'#ff9b39') : jacket ? line('M-7 -4L6 1M-8 1L4 6',bow,3) : '';
  const fringe = path('M-51 25C-74 -20 -43 -62 -4 -59C41 -64 63 -21 48 24L38 -11L42 -3Q20 -6 5 -31L13 -11Q-2 -12 -13 -26Q-15 -12 -33 -7L-35 12L-40 33Z',hair)+
    line('M-39 -30Q-19 -51 10 -48M23 -43L31 -37',shine,5)+line('M-24 -23Q-17 -38 -2 -43',shadow,1.3);
  function head(side:boolean) {
    const face = side
      ? path('M-39 -26Q32 -56 46 -9L47 7L52 14L47 18Q46 39 15 44Q-43 46 -39 -26Z',skin)+
        at(iris,29,6)+oval(15,23,8,3,'#f3b2a5')+line('M36 29Q41 32 44 29','#9a4d4b',1.6)
      : path('M-48 -11Q-50 -52 0 -52Q55 -55 48 1Q51 41 0 46Q-53 41 -48 -11Z',skin)+
        pair(at(iris,22,7)+oval(33,25,8,3,'#f5baae'))+line('M-6 30Q0 35 6 30','#944b4c',1.8);
    const lock = long ? path('M-52 -14Q-29 5 -42 37Q-55 66 -33 81Q-70 82 -57 37Q-53 21 -52 -14',hair) : '';
    const profile = path('M-41 -29Q-5 -18 7 -37Q16 -18 4 1Q-8 25 3 40Q-23 47 -39 35L-33 41Q-57 37 -53 -5',hair,1.6)+
      line('M-29 -11Q-50 17 -23 36M-7 -6Q-20 12 -9 26',shadow,1.9)+
      line('M-39 -10L-28 -14M-21 -15L-16 -16',shine,4);
    return face+fringe+(side ? profile : '')+(side ? lock : pair(lock))+at(clip,side?-19:-43,-12);
  }
  const arm = (far:boolean) => oval(0,48,7.8,8.4,ink)+oval(0,48,6,6.8,skin)+
    path('M-9 1Q-2 -13 9 0L11 40Q0 45 -10 40Z',far?skirt:top)+line('M-9 35L9 35',bow,3);
  const uniform = path('M-19 -122L18 -122L29 -72H-29Z',top)+
    path('M-22 -88L22 -88L34 -58Q0 -51 -34 -58Z',skirt)+
    line('M-29 -63Q0 -58 29 -63',ivory,1.8)+line('M-14 -80L-19 -66M0 -78V-65M14 -80L19 -66','#ffffff44')+
    path('M-22 -122H22L0 -96Z',ivory)+path('M0 -109L14 -115L12 -101L0 -106L-12 -101L-15 -115Z',bow,1.2)+
    oval(0,-108,3,3,'#eab458')+oval(0,-92,1.9,2,'#eab458');
  const jacketBody = path('M-26 -115Q0 -136 26 -115L30 -60L2 -61L0 -67L-2 -61H-30Z',top)+
    line('M-18 -124L0 -110L18 -124M0 -110V-69M-22 -77L-10 -83M22 -77L10 -83',ivory,2.5);
  const shoe = path('M-8 -12Q-4 -17 4 -12L14 -9Q18 -7 15 -2Q6 0 -8 -2Z','#764938')+
    line('M-6 -4L13 -4','#f7cb8e',1.8);
  const leg = path('M-8 -68H8L6 -8H-6Z',jacket?skirt:skin)+
    (jacket?'':path('M-7 -41Q0 -38 7 -41L6 -11H-6Z',socks,1.3))+shoe;
  // The head turns about the nape. Extend the neck behind the chin and
  // layer the raised collar over it for both front and moving profiles.
  const neck = path('M-10 -151L11 -151L10 -124L15 -119H-15L-10 -124Z',skin)+
    path('M-9 -146H10V-131Q0 -127 -9 -130Z','#e5af9f',0);
  const collar = path('M-21 -124L-12 -130L0 -122L12 -130L21 -124L12 -115L0 -120L-12 -115Z',ivory,1.5);
  const body = neck+(jacket ? jacketBody : uniform)+collar;
  const front = at(back+(twins?pair(tails):''),0,-182)+pair(at(leg,13,0))+
    pair(at(group(arm(false),'rotate(-12)'),25,-114))+body+at(head(false),0,-178);
  const profileHead = at((twins?mirror(tails):'')+head(true),0,-178);
  const coat = body+path('M-27 -111Q-46 -110 -41 -70L-24 -66L-23 -108Z',skirt)+line('M-38 -93H-27',bow);
  const side = at(leg,-6,0)+at(leg,6,0)+coat+at(arm(false),0,-111)+profileHead;
  return { front, side, profileHead, coat, sleeve:arm(false), farSleeve:arm(true), shoe, socks:jacket?skirt:socks };
}

// The image viewport is also the hit target measured by TravelScene. Keep
// both poses on the same baseline as the optional sheets.
export function vectorPortrait(id:string, side:boolean) {
  const art = vectorFigure(id);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-96 -246 192 248">'+
    (side ? mirror(art.side) : art.front)+'</svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
