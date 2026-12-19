// A side projection of the city bicycle. Distances in the street's viewBox.
// Travel nine wheel turns per shot. The chainring drives a 9:7 ratio.
const radius = 43.5;
const pi = Math.PI;
const revolutions = 9;
const strokes = 7;
export const cycleDistance = 2 * pi * radius * revolutions;
const round = n => Math.round(n * 100) / 100;
const xy = p => p.map(round).join(' ');
const downAngle = ([x,y], [u,v]) => round(Math.atan2(x-u, v-y) * 180 / pi);

// Pin the shoe to the pedal at the ball of the foot. Solve the two-link leg
// from hip and ankle, choosing the forward knee of the two possible solutions.
function pedalPose(phase, far) {
  const side = far ? -1 : 1;
  const a = 2 * pi * (phase + (far ? .5 : 0));
  const hub = [1 + side * 3, -57 + side];
  const hip = [-21 + side * 2, -124 + side];
  const pedal = [hub[0]+17.5*Math.cos(a), hub[1]+17.5*Math.sin(a)];
  const pitch = (.075 + .19 * Math.sin(a - .69));
  const ankle = [pedal[0]-6*Math.cos(pitch)+8*Math.sin(pitch),
    pedal[1]-6*Math.sin(pitch)-8*Math.cos(pitch)];
  const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1];
  const distance = Math.hypot(dx, dy);
  const along = (41**2 - 42**2 + distance**2)/(2*distance);
  const bend = Math.sqrt(Math.max(0, 41**2 - along**2));
  const knee = [hip[0]+(dx*along+dy*bend)/distance, hip[1]+(dy*along-dx*bend)/distance];
  return { hub, hip, knee, ankle, pedal, pitch: round(pitch*180/pi) };
}

const wardrobe = {
  custom01: { paint:'#33837e', trim:'#ffe0a3', top:'#33837e', shade:'#245258', skirt:'#253959', pleat:'#18274c', sock:'#253959', shoe:'#764938' },
  soyo01:   { paint:'#479688', trim:'#b7e8d8', top:'#2c4558', shade:'#1b3047', skirt:'#2e465a', pleat:'#172d44', sock:'#393942', shoe:'#79584b' },
  sakiko01: { paint:'#4678a6', trim:'#c1eafe', top:'#fff7ef', shade:'#ddd0ce', skirt:'#c1b9b7', pleat:'#948d92', sock:'#fff9f1', shoe:'#5b4140' },
  renako01: { paint:'#b04c70', trim:'#ffc0d2', top:'#f8f5f7', shade:'#c5c1d6', skirt:'#57555a', pleat:'#363941', sock:'#554b51', shoe:'#704d44' },
  emma02:   { paint:'#8872a3', trim:'#e6d2fa', top:'#fac7d1', shade:'#da94a7', skirt:'#524550', pleat:'#382e3c', sock:'#fff9f9', shoe:'#69463f' },
};

export function drawBicycle({rig, vector, reverse, duration, start, end, g, at, flip, op, el, circ, rr,
  path, stroke, ln, move, turn, animate, fade, clip, use, atRest, expressArrival, night}) {
  const style = wardrobe[rig];
  const {paint, trim, top, shade, skirt, pleat} = style;
  const soyo = rig === 'soyo01', sakiko = rig === 'sakiko01', emma = rig === 'emma02', renako = rig === 'renako01';
  const edge = '#283345', seam = '#392e38', steel = '#9caeb9', bright = '#fffbe9';
  const period = duration * (end-start) / strokes;
  const steps = 40;
  const sample = f => Array.from({length:steps+1}, (_,i) => f(i % steps / steps));
  const filled = (d, color, outline = seam, width = 1.45) =>
    path(d, color, 'stroke="'+outline+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"');
  const line = (d, color, width, highlight) => stroke(d, edge, width+2.8)+stroke(d,color,width)+
    (highlight ? at(-.6,-.9,stroke(d,highlight,1.2)) : '');
  const angle = (body, values) => turn(body, values, 0, 0, period);
  const axis = (body, points) => move(body, points.map(xy), null, period);
  const tag = (role, body) => g(body, 'data-cycle-part="'+role+'"');
  const facing = body => reverse ? flip(body) : body;

  function wheel(x,y, rolling) {
    const spokes = Array.from({length:16}, (_,i) =>
      at(0,0,ln(i%2 ? 3 : -3,0,0,-35.5, i%2 ? '#677582' : '#9aa5a8',1.05), 1, i*22.5)).join('');
    const reflector = rr(-2,-33,4,12,'#f6ae46',1,'stroke="#6a4e39" stroke-width="1"')+
      rr(-1,-32,1.5,10,bright,.5);
    const run = spokes+reflector+at(0,0,reflector,1,180)+ln(20,26,23,29,edge,2);
    const rim = circ(0,0,40.5,'none','stroke="#1a2330" stroke-width="6"')+
      circ(0,0,38,'none','stroke="#f5e5c4" stroke-width="3.5"')+
      circ(0,0,36,'none','stroke="#50596b" stroke-width="1.8"')+
      stroke('M-33 19 A38 38 0 0 1 20 -32',bright,1.7);
    return at(x,y,at(-2,-1,circ(0,0,39,'none','stroke="#364555" stroke-width="8"'))+
      (rolling ? turn(run,[0,360],0,0,period*strokes/revolutions) : run)+rim+
      circ(0,0,6,edge)+circ(0,0,4.5,steel)+circ(-1,-1,1.7,bright));
  }

  function runningGear(rolling) {
    const mudguards = line('M-108 -60 A49 49 0 0 1 -29 -80 M34 -64 A49 49 0 0 1 108 -81',paint,3,trim);
    const rack = stroke('M-99 -97L-62 -44L-42 -97 M-43 -96L-25 -103',edge,2.1)+
      line('M-103 -97H-40',steel,2.5,bright)+rr(-104,-96,8,6,'#d45249',2,'stroke="#502d35"');
    const fork = line('M76 -44 Q66 -52 59 -91 L48 -124',paint,5,trim)+
      line('M48 -125L43 -142 Q40 -149 55 -152',steel,3.5,bright);
    const frame = line('M-62 -44L-17 -93M-62 -44L1 -57',paint,3.6,trim)+
      line('M-18 -98L-22 -113',steel,4,bright)+line('M-18 -97L1 -57 Q42 -66 56 -100',paint,6,trim)+
      line('M-11 -84 Q33 -84 51 -112',paint,3.4,trim)+fork+
      ln(46,-122,53,-124,edge,3)+ln(54,-95,61,-97,edge,3)+
      filled('M-42 -113Q-45 -120 -30 -119L-7 -116Q6 -116 -3 -110L-31 -108Z','#74493d',edge,1.6)+
      stroke('M-39 -116Q-32 -119 -18 -115L-6 -114','#ce9468',1.9);
    const chain = filled('M-64 -51L-1 -71 A14 14 0 1 1 3 -43L-63 -37Q-74 -43 -64 -51Z',trim,edge,1.8)+
      stroke('M-62 -48L-8 -64',bright,1.8)+stroke('M-58 -41L-10 -46',paint,2)+
      circ(-62,-44,4,edge)+circ(-62,-44,2.1,steel)+circ(1,-57,13,edge)+circ(1,-57,10.8,steel)+
      circ(1,-57,8,paint)+circ(1,-57,4,edge);
    const grips = line('M54 -152L60 -155','#775042',5)+
      stroke('M56 -150Q84 -130 62 -110',edge,1.6);
    const lamp = el(61,-111,8.6,6.5,edge)+el(65,-111,4.2,5.7,night ? '#ffe990' : '#fceac7')+
      el(66,-113,1.4,2.4,bright)+(night ? op(.18,path('M68 -116L171 -109L175 -62L68 -105Z','#fff3bd')) : '');
    const basket = stroke('M62 -142L77 -105L76 -44 M97 -107L76 -44',edge,1.9)+
      filled('M62 -138L99 -141L110 -136L104 -111L73 -110Z','#9b6542',edge)+
      filled('M66 -134L103 -134L99 -110L72 -110Z','#daa15d','#734a30',1.1)+
      stroke('M68 -128H102M70 -122H101M71 -116H100','#ad703f',1.5)+
      stroke('M73 -134L77 -111M80 -134L83 -111M88 -134L89 -111M96 -134L94 -111','#f2c584',1.8)+
      line('M64 -136L108 -137','#e9b875',2.5,bright)+
      filled('M79 -135H94V-126Q87 -120 79 -126Z','#764638','#69412c',1)+circ(86.5,-128,1.5,'#ffebaa');
    return wheel(-62,-44,rolling)+wheel(76,-44,rolling)+mudguards+rack+frame+chain+grips+lamp+basket;
  }

  function leg(far) {
    const pose = sample(t => pedalPose(t, far));
    const {hub, hip} = pose[0];
    const tone = far ? '#e3afa2' : '#ffede3';
    const dark = far ? '#47353b' : style.shoe;
    const sock = far ? (emma || sakiko ? '#d5cdd1' : '#37313d') : style.sock;
    const sockTop = soyo ? 4 : renako ? 12 : emma ? 26 : 23;
    const crank = at(...hub,turn(line('M0 0H17.5',steel,3,bright),far ? [180,540] : [0,360],0,0,period));
    const pedal = axis(rr(-9,0,18,4.1,edge,1)+rr(-6,1,10,1.6,'#f3a83c',.6),pose.map(t=>t.pedal));
    const thigh = filled('M-10 0Q-10 -7 0 -7T11 0L8 41Q0 51 -8 41Z',tone);
    const shin = filled('M-8 0Q-7 -9 2 -8Q9 -8 8 3 L6 41Q0 46 -5.5 41Z',tone)+
      at(0,sockTop,filled('M-8 0 Q0 2 8 0L6 '+(42-sockTop)+'H-6Z',sock,seam,1.1)+
        (emma||sakiko ? filled('M-8 -1Q-4 1 1 0L8 -1Q12 4 7 4Q3 8 0 4Q-6 8 -8 4Q-11 3 -8 -1Z',sock,seam,1.1) : ''));
    const shoe = filled('M-8 -3Q-3 0 4 -4Q9 -4 12 -1Q21 0 17 7Q9 9 -7 7Q-10 3 -8 -3Z',dark)+
      stroke('M-7 6Q4 8 17 5','#302838',1.7)+stroke('M3 -3L6 1L10 -2',emma?'#f4d489':'#cd9e85',1.55)+
      (emma ? rr(4,-2,4,3,'#efbd79',1) : '');
    return tag(far?'far-leg':'near-leg',crank+pedal+
      at(...hip,angle(thigh,pose.map(p=>downAngle(hip,p.knee))))+
      axis(angle(shin,pose.map(p=>downAngle(p.knee,p.ankle))),pose.map(p=>p.knee))+
      axis(angle(shoe,pose.map(p=>p.pitch)),pose.map(p=>p.ankle)));
  }

  function skirtLayer(far) {
    // The pleats follow the near thigh and fall across the saddle at the back.
    const shapes = sample(t => {
      const {knee:[x,y]} = pedalPose(t,far);
      const tip = [x+(sakiko?9:6),y+(sakiko?7:3)];
      const hem = (p,dy=0) => xy([-42+p*(tip[0]+42),-110+p*(tip[1]+110)+dy+4*Math.sin(pi*p)]);
      const outline = 'M-32 -144L1 -138 Q'+xy([x+9,y-13])+' '+hem(1)+
        ' Q'+hem(.68,5)+' '+hem(.54)+' Q'+hem(.32,4)+' '+hem(0)+' Q-47 -131 -32 -144Z';
      const stripe = delta => 'M'+hem(.02,delta)+' Q'+hem(.32,delta+4)+' '+hem(.54,delta)+
        ' Q'+hem(.68,delta+5)+' '+hem(.98,delta);
      const folds = [.18,.38,.6,.8].map((p,i) =>
        'M'+(-33+8*i)+' -138L'+hem(p,-1)+'L'+hem(p+.072,-1)+'Z').join('');
      return [outline, folds, stripe(-4), stripe(-8), stripe(-15)];
    });
    const fabric = (i,color,outline,width) => '<path d="'+shapes[0][i]+'" fill="'+color+'" stroke="'+outline+
      '" stroke-width="'+width+'" stroke-linejoin="round">'+animate('d',shapes.map(frame=>frame[i]),null,period)+'</path>';
    if (far) return fabric(0,pleat,seam,1.4);
    return fabric(0,skirt,seam,1.6)+fabric(1,pleat,'none',0)+
      (emma ? '' : fabric(2, 'none',renako?'#a89063':'#f9f8f4',1.45))+
      (soyo ? fabric(3,'none','#f9f8f4',1.15) : '')+
      (sakiko||renako ? fabric(4,'none',sakiko?'#fff3ec':'#a95460',1.2)+
        stroke('M-32 -137L-21 -114M-20 -138L-6 -114M-8 -138L5 -114',sakiko?'#fff9ee':'#a4936e',1) : '');
  }

  function head() {
    if (vector) return at(1,-182,turn(use('profile-head',0,134),[4,5.3,4,3.3,4],0,0,period/2));
    // Retain the original face, locks and ornaments. End the clip at the
    // neckline, before the standing outfit and its hanging sleeves.
    let portrait, x, y, size;
    if (renako) {
      portrait = use(reverse?'rn-side-head':'rn-right-head');
      x=199; y=453; size=.245;
    } else if (emma) {
      portrait = clip(path('M670 0H1254V609H969L947 588L933 578L879 599L825 705H670Z',bright),use('em-profile'));
      x=905; y=565; size=.216;
    } else if (soyo) {
      portrait = clip(path('M0 0H202V265H120L117 220L108 201L86 182L77 196L78 221L69 238L38 238L45 188H0Z',bright),use('soyo-body'));
      x=71; y=182; size=.64;
    } else {
      portrait = clip(path('M0 0H218V303H128L122 239L96 198L91 167L67 184L56 204L60 227L45 237H32L34 190H0Z',bright),use('sakiko-body'));
      x=67; y=177; size=.64;
    }
    const art = at(0,0,flip(at(-x,-y,portrait)),size);
    return at(1,-182,turn(art,[4,5.3,4,3.3,4],0,0,period/2));
  }

  function jacket() {
    const bow = renako ? '#b42a54' : sakiko ? '#423235' : '#cdd3da';
    const neck = filled('M-6 -191L10 -190L5 -171L-12 -173Z','#ffddce');
    const coat = filled('M-34 -140Q-28 -155 -20 -170Q-12 -183 3 -182Q17 -176 14 -157L2 -136Q-9 -133 -34 -140Z',top)+
      path('M-33 -141L-22 -162Q-25 -142 10 -153L2 -137Q-9 -135 -33 -141Z',shade)+
      stroke('M-32 -143Q-17 -136 3 -138',seam,1.3);
    const detail = emma ? filled('M4 -177L13 -166L8 -141L-1 -140Z','#fff8f2')+
      circ(1,-152,1.9,'#fff7c3')+circ(-1,-144,1.9,'#fff7c3') :
      filled('M-7 -179L9 -169L12 -178L15 -170L7 -163Z',bright,seam,1)+
      at(12,-169,filled('M-3 0Q-10 -11 -9 -2L-8 6L-1 2L-3 15L4 10L2 3Q13 10 9 -3Q8 -10 0 -3Z',bow,seam,1.2)+circ(0,0,3,bow));
    const sweater = renako ? filled('M-35 -150Q-16 -145 6 -146L2 -138Q-10 -136 -21 -140L-29 -124L-39 -126L-33 -142Z','#ac978c') : '';
    return neck+coat+detail+sweater;
  }
  function arm(far) {
    const cloth = far ? shade : top;
    const cuff = renako ? '#ac2954' : soyo ? '#fffdf3' : emma ? '#da859b':'#b7968a';
    const sleeve = filled('M-11 -176C1 -184 8 -172 10 -162L18 -156L38 -153L36 -140Q14 -138 6 -142Q-8 -147 -14 -164Q-16 -171 -11 -176Z',cloth)+
      path('M-13 -169Q-4 -151 13 -148L36 -145L35 -141Q12 -140 6 -143Q-11 -150 -13 -169Z',shade)+
      stroke('M12 -153L8 -148M12 -149L16 -151',shade,1.7)+
      filled('M31 -154L40 -153L39 -139L30 -140Z',cloth,seam,1.2)+
      stroke('M34 -152L33 -141',cuff,2.2)+(sakiko?circ(36,-145,1.6,seam):'');
    const grip = line('M43 -142L54 -152',steel,3,bright)+line('M40 -144L48 -146','#704839',5.5);
    const hand = filled('M39 -151Q43 -155 49 -152Q54 -151 54 -145Q54 -141 51 -142Q50 -139 47 -141Q44 -138 39 -143Z',
      far?'#e6b5a8':'#ffede2',seam,1.3)+stroke('M51 -142L51 -145M47 -141L47 -144','#91695e',.9);
    return tag(far?'far-grip':'near-grip',far ? at(10,-9,sleeve+hand) : grip+sleeve+hand);
  }
  const crank = filled('M-1 -58L4 -73L7 -73L5 -56Z',steel,edge,1)+rr(-3,-74,17,3,edge,1);
  const still = facing(runningGear(false)+crank+line('M-14 -50L-28 0',steel,2.5));
  const rest = at(reverse?689:511,558,el(reverse?-86:86,0,216,13,'url(#shadow)')+
    at(reverse?-110:110,0,still,.97)+atRest(241)+expressArrival());
  const upper = turn(jacket()+head(),[-.6,.5,-.6],-20,-126,period/2);
  const ride = tag('rider',facing(leg(true)+skirtLayer(true)+arm(true)+runningGear(true)+leg(false)+
    skirtLayer(false)+upper+arm(false)));
  const moving = at(595,558,el(5,0,156,12,'url(#shadow)')+
    el(reverse?62:-62,0,30,4,'url(#shadow)')+el(reverse?-76:76,0,30,4,'url(#shadow)')+ride);
  const cuts = [0,start-.02,start,end,end+.02,1];
  return g(fade(rest,[1,1,0,0,1,1],cuts)+fade(moving,[0,0,1,1,0,0],cuts),
    'data-rig="'+rig.slice(0,-2)+'-bike" data-facing="'+(reverse?'left':'right')+'"');
}
