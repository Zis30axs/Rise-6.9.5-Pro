import { vectorFigure } from './vector-figure.ts';

// One atlas, drawn once in the scene's defs. All cuts use source pixel coordinates.
// A role has a unique silhouette. Selecting a role removes it from this street.
const cells = {
  reader:    [0,    0, 384, 512, 209, 497, 464],
  musician:  [384,  0, 384, 512, 558, 497, 466],
  florist:   [768,  0, 384, 512, 934, 497, 490],
  listener:  [1152, 0, 384, 512,1328, 497, 481],
  tourist:   [768,512, 384, 512, 937,1010, 484],
  traveler:  [1152,512,384, 512,1303,1010, 474],
};

const preferences = [
  [/乐器|琴行|音乐|演出|剧场|RiNG|Livehouse/i, ['musician','listener']],
  [/书店|图书|学院|大学|校园|学园|高中/, ['reader','musician']],
  [/机场|航站楼|车站|交通站|酒店|旅馆/, ['traveler','listener']],
  [/公园|花园|河畔|花店/, ['florist','tourist']],
  [/水族|展望|博物|美术|广场|风景|观景|教堂|塔|桥/, ['tourist','reader']],
  [/咖啡|餐厅|面包|市集|商业|店/, ['listener','florist']],
];
const interests = place => preferences.find(([pattern]) => pattern.test(place.name))?.[1] ?? [];
const round = n => Math.round(n * 100) / 100;
const point = p => p.map(round).join(' ');
const angle = (a,b) => round(Math.atan2(a[0]-b[0],b[1]-a[1])*180/Math.PI);

// One independent cadence per passer-by. During the stance the foot moves
// backwards at exactly the pedestrian's speed relative to the pavement.
function stride(runner, t) {
  const lift = t < .5 ? 0 : Math.sin(2*Math.PI*(t-.5))**2;
  const x = t < .5 ? 42 - 168*t : -42*Math.cos(2*Math.PI*(t-.5));
  const hip = [0, (runner ? -122 : -135) + 2.2*Math.cos(4*Math.PI*t)];
  const ankle = [x, -17 - (runner ? 29 : 22)*lift];
  const dy = ankle[1] - hip[1], length = Math.hypot(x,dy);
  const fold = Math.sqrt(Math.max(0, (runner ? 58 : 65)**2 - length**2/4));
  const knee = [x/2 + dy*fold/length, hip[1]+dy/2-x*fold/length];
  return { hip, knee, ankle, tilt: lift*23 };
}

export function streetCast({from, to, mode, mood, day, seed, length, duration, reverse, start, end,
  hasAtlas, campus, residents, esc, g, at, el, circ, path, stroke, rr, flip, clip, use, fade, move, turn}) {
  const wet = mood === 'rain' || mood === 'snow';
  const night = mood === 'night';
  const bike = mode === 'bike';
  const street = mode === 'walk' || bike;
  const air = mode === 'plane';
  const side = reverse ? -1 : 1;
  const choice = (seed + day*17) >>> 0;
  const pool = night || wet ? ['listener','musician','reader','traveler'] :
    ['reader','musician','florist','listener','tourist','traveler'];
  const seen = new Set();
  function pick(preferred = [], avoid = []) {
    if (campus) return;
    const options = [...preferred, ...pool.slice(choice%pool.length), ...pool.slice(0,choice%pool.length)];
    const role = options.find(id => !seen.has(id) && !avoid.includes(id) &&
      !(id === 'tourist' && (night || wet)));
    if (role) seen.add(role);
    return role;
  }

  const sheet = use('pedestrian-atlas');
  const ground = (w,h) => el(0,0,w,h,'url(#shadow)');
  const outline = (d,color,width=3.8) => path(d,color,'stroke="#392c32" stroke-width="'+width+'" stroke-linejoin="round"');
  function umbrella() {
    const cloth = mood === 'snow' ? '#6f96af' : '#597698';
    return stroke('M31 -103L-14 -222','#283c51',3.5)+
      at(-9,-196,outline('M-87 8Q-76 -34 -4 -40L0 -46L4 -40Q79 -34 87 8Q66 -2 43 9Q25 -1 0 9Q-21 -1 -43 9Q-66 -2 -87 8Z',cloth,1.8)+
        stroke('M-43 8Q-40 -26 0 -40Q33 -28 43 8M-4 -39L0 7','#a5c8dd',1.6),1,-16);
  }

  function neighbor(role, x, y, height, lookLeft = false, sheltered = false) {
    if (!role) return '';
    const [sx,sy,w,h,cx,sole,extent] = cells[role];
    const person = hasAtlas ? at(-cx,-sole,clip(rr(sx,sy,w,h,'white'),sheet))
      : at(0,0,vectorFigure(role).front,extent/242);
    const mirror = role === 'reader' || role === 'tourist' ? lookLeft : !lookLeft;
    const flash = role === 'tourist' ? fade(at(-29,-219,
      path('M0 -41L7 -8L35 0L7 7L0 36L-7 8L-39 0L-7 -8Z','#fffdec')+circ(0,0,10,'white')),
      [0,0,1,0,0],[0,.44,.457,.494,1],3.6) : '';
    const sprite = at(0,0,person+flash,166/extent);
    const body = (wet && !sheltered ? umbrella() : '') + sprite;
    return g(at(x,y,ground(role==='traveler'?68:51,7)+(mirror?flip(body):body),height/166),
      'data-passerby="'+role+'"');
  }

  // Replace a background spot rather than adding a second figure on top.
  // Profile sheets face left. Front poses retain asymmetric hair and clothing.
  function standing(slot, role, x, y, height, lookLeft, sheltered = false) {
    const person = residents[slot];
    if (!person) return neighbor(role, x, y, height, lookLeft, sheltered);
    const sprite = '<image x="-83" y="-166" width="166" height="166" preserveAspectRatio="xMidYMax meet" xlink:href="'+esc(person.src)+'"/>';
    const body = (wet && !sheltered ? umbrella() : '') + (person.side && !lookLeft ? flip(sprite) : sprite);
    return g(at(x,y,ground(50,7)+body,(person.calling ? 216 : height+16)/166),
      'data-resident="'+esc(person.id)+'" data-spot="'+slot+'" data-view="'+(person.side?'side':'front')+'"');
  }

  // Draw the two profile characters in right-facing coordinates. Separate the
  // swinging sleeve and keep the original backpack, ponytail and jacket hem.
  function walker(runner, x, y, direction, height, midpoint) {
    const durationStep = runner ? .73 : .93;
    const scale = height / (runner ? 472 : 485);
    const speed = 168 * scale / durationStep;
    const phases = Array.from({length:33},(_,i)=>(i%32)/32);
    if (!hasAtlas) {
      const role = runner ? 'jogger' : 'backpacker';
      const travel = direction * speed * duration;
      const body = at(0,0,vectorFigure(role).side,height/242);
      const sprite = ground(49,7)+move(direction<0?flip(body):body,['0 0','0 -4','0 0'],null,durationStep/2);
      return g(move(sprite,[round(x-travel*midpoint)+' '+y,round(x+travel*(1-midpoint))+' '+y],null,duration),
        'data-passerby="'+role+'" data-walking="true"');
    }
    const baseX = runner ? 176 : 562;
    const cut = d => at(-baseX,-1009,clip(path(d,'white'),sheet));
    const torso = runner ?
      cut('M0 512H384V790H210L216 848L225 886L212 893L186 895L172 891L161 898L127 894L115 875H0Z') :
      cut('M384 512H768V879H587L565 875L537 879L510 876H384Z');
    const patch = runner ?
      path('M-13 -215L33 -218L35 -147H-15Z','#3778aa')+
      path('M-10 -146H35L37 -119L0 -120L-14 -129Z','#3a3847')+stroke('M-8 -124L29 -122','#fff6ed',4) :
      path('M-21 -217H18L28 -140L-19 -135Z','#999d78')+stroke('M-17 -148L25 -151','#55574b',3);
    const sleeve = runner ?
      cut('M167 762Q186 740 207 756L214 806Q228 834 213 846L214 864L209 883Q194 904 174 886L171 863L170 848Q153 834 166 810Z') :
      cut('M532 767Q546 738 572 751L585 811L589 836L583 850L586 866Q591 899 556 893Q543 888 547 867L542 854Q528 844 534 818Z');
    const arm = turn(sleeve,[-17,0,17,0,-17],runner?13:-4,-246,durationStep);
    const torsoWithArm = torso+patch+arm;
    const torsoMotion = move(runner?flip(torsoWithArm):torsoWithArm,['0 2.2','0 -2.2','0 2.2'],null,durationStep/2);
    function leg(far) {
      const steps = phases.map(t=>stride(runner,(t+(far ? .5 : 0))%1));
      const fabric = runner ? (far?'#d79e8c':'#ffe9df') : (far?'#37323b':'#514b55');
      const thigh = outline('M-20 0Q-22 -14 0 -14Q21 -14 20 0L16 57Q0 76 -16 57Z',fabric);
      const shin = outline('M-17 0Q-16 -15 1 -16Q17 -15 17 1L15 61H-15Z',fabric)+
        (runner ? outline('M-17 20Q-2 23 17 20L15 58H-15Z',far?'#b7b9c4':'#fff9ef') :
          outline('M-17 45L18 43L20 52L17 65L-17 65L-21 56Z',fabric));
      const shoe = outline('M-20 -4Q-16 -14 -6 -10L4 -13Q14 -14 22 -5L36 1Q43 4 40 15Q6 20 -20 15Z',
        far?'#a39590':runner?'#fff9f0':'#c99f76')+
        stroke('M-17 10Q9 14 38 10','#544044',3)+
        stroke('M-10 -4L10 5L19 -3',runner?'#ea745d':'#fffbe8',5);
      const joint = (part,pivot,rotation) => move(turn(part,steps.map(rotation),0,0,durationStep),
        steps.map(s=>point(s[pivot])),null,durationStep);
      return joint(thigh,'hip',s=>angle(s.hip,s.knee))+
        joint(shin,'knee',s=>angle(s.knee,s.ankle))+joint(shoe,'ankle',s=>s.tilt);
    }
    const body = at(0,0,leg(true)+leg(false)+torsoMotion,scale);
    const travel = direction * speed * duration;
    const sprite = ground(49,7)+(direction<0?flip(body):body);
    return g(move(sprite,[round(x-travel*midpoint)+' '+y,round(x+travel*(1-midpoint))+' '+y],null,duration),
      'data-passerby="'+(runner?'jogger':'backpacker')+'" data-walking="true"');
  }

  if (street) {
    const open = place => place.kind !== 'home' && !/住宅|公寓|家门/.test(place.name);
    const destination = open(to) ? pick(interests(to)) : undefined;
    const departure = open(from) ? pick(interests(from)) : undefined;
    const mid = bike ? .53 : .5;
    const progress = (mid-start)/(end-start);
    const center = 600 + length * (reverse ? 1-progress : progress);
    const midRole = pick([],['traveler']);
    const startX = reverse ? length+926 : 271;
    const endX = reverse ? 279 : length+925;
    let road = (open(from) ? standing('departure',departure,startX,512,164,reverse) : '')+
      (open(to) ? standing('destination',destination,endX,514,167,!reverse) : '');
    if (residents.road?.calling) {
      road += standing('road',midRole,center+side*(bike?315:248),549,200,!reverse);
    } else {
      if (!night || residents.road)
        road += standing('road',midRole,center-side*(bike?260:304),508,153,reverse);
      if (wet) road += neighbor(pick(),center+side*302,519,174,!reverse);
      else if (!campus) road += walker(choice%2===0,center+side*(bike?343:284),533,-side,187,mid);
    }
    return { road, platform:'' };
  }

  // Passengers remain on the boarding side of the rail, outside the vehicle.
  // Switch platforms under the cabin cut so nobody stands on a runway.
  const first = pick(air ? ['traveler'] : interests(from));
  const last = pick(air ? ['tourist','listener'] : interests(to));
  const board = standing('departure',first,856,583,172,true,true);
  const arrive = standing('destination',last,878,583,174,true,true);
  const platform = fade(board,[1,1,0,0],[0,.45,.5,1])+fade(arrive,[0,0,1,1],[0,.5,.55,1]);
  // Leave the space above a waiting resident free for their name and speech.
  const train = mode === 'train';
  const edge = train || residents.departure || residents.destination ? 118 : 221;
  const curb = train ? 452 : 449;
  const road = air || mode==='boat' ? '' :
    neighbor(pick(),edge,curb,148,false,true)+
    neighbor(pick(),length+1200-edge,curb,148,true,true);
  return { road, platform };
}
