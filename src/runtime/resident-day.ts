import { gameCalendar } from './game-calendar';
import { weatherForDay, type WeatherState } from './weather';
import { planTokyoTram, tokyoStreetWalkMinutes, tokyoWalkRestriction } from './tokyo-mobility';

type Stop = { locationId: string; activity: string; start: number; end: number; cost: number; outdoor: boolean };
const visit = (locationId: string, activity: string, start = 0, end = 1440, cost = 0, outdoor = false): Stop =>
  ({ locationId, activity, start, end, cost, outdoor });
const book = visit('book-cafe','靠窗翻书，在书签背面记下喜欢的句子',480,1320,450);
const bridge = visit('chitose-bridge','沿千登世桥散步，停下来看来往的电车',0,1440,0,true);
const games = visit('star-net','在漫画架前挑下一卷，准备上机',0,1440,400);
const movie = visit('star-cinema','在大厅看场次表，和影迷聊刚上映的片子',570,1320);
const stars = visit('manten-planetarium','在天文馆找今晚能看到的星座',630,1260,1200);
const shopping = visit('sunshine-shopping','在商场逛新开的店，拍下喜欢的搭配',600,1200);
const tea = visit('matcha-shop','点了抹茶，坐在吧台边等甜点',600,1200,600);
const kiosk = visit('fortune-kiosk','在福运亭看今日签纸和橱窗里的奖品',540,1200,0,true);
const park = visit('minami-ikebukuro-park','沿公园小径慢慢走，在长椅边休息',480,1260,0,true);
const books = visit('jinbocho-books','在旧书架间找绝版的书',600,1140,0,true);
const music = visit('ochanomizu-music','在乐器店试音，比较不同的弦',630,1170,0,true);
const dinner = visit('otsuka-diner','在食堂等一份刚点的定食',660,1260,750);
const sessions = [book,bridge,tea,movie,kiosk,games,stars,park,shopping,books,music,dinner];
export const outingRooms = new Set(sessions.map(stop=>stop.locationId));
const favorites: Record<string, Stop[]> = {
  'bang-tomori':[stars,books,bridge,book], 'bang-anon':[shopping,movie,tea],
  'bang-taki':[music,book,games], 'bang-rana':[tea,music,park],
  'bang-mutsumi':[park,bridge,tea], 'bang-nyamu':[shopping,movie,tea],
  'poppin-tae':[music,park,bridge], 'bang-umiri':[music,dinner],
};
const preferences: Record<string, Stop[]> = {
  '重装机械部':[games,bridge,dinner], '航空创新协会':[stars,bridge,book],
  '摄影社':[park,bridge,shopping], '文学社':[books,book,tea], '合奏社':[music,movie,book],
};
function seed(key: string) {
  let n = 7;
  for (const c of key) n = (Math.imul(n,31)+c.charCodeAt(0)) >>> 0;
  return n;
}
type Leg = { minutes: number; mode: string };
const routes = new Map<string,Leg | null>();
function leg(from:string,to:string) {
  const key = from+'>'+to;
  if (routes.has(key)) return routes.get(key);
  const limit = tokyoWalkRestriction(from,to);
  const walk = limit ? (limit.canWalk ? limit.minutes : undefined) : tokyoStreetWalkMinutes(from,to);
  const train = !limit && planTokyoTram(from,to);
  const trip = train && train.minutes < (walk ?? Infinity)
    ? {minutes:train.minutes,mode:train.transfers ? '乘轻轨换乘' : '乘轻轨'}
    : walk === undefined ? null : {minutes:walk,mode:'步行'};
  if (routes.size >= 2048) routes.clear();
  routes.set(key,trip);
  return trip;
}
type Visit = { stop: Stop; depart:number; arrive:number; leave:number; back:number; out:Leg; home:Leg };
type Person = { id:string; campusClub:string };
type Clock = { day?:number; hour:number; minute:number };
const plans = new Map<string,Visit|null>();

// Only spend unassigned stretches of the civil day. Never roll on render or
// mutate a save while searching the map. The actor's own timetable wins.
export function freeTime(person:Person, clock:Clock, origin:string, campus:boolean, major:string|null|undefined,
  free:(minute:number)=>boolean, weather?:WeatherState) {
  const day=clock.day??1, minute=clock.hour*60+clock.minute;
  if (minute<480 || minute>=1350) return;
  const block=minute<720 ? 0 : minute<1020 ? 1 : 2;
  const sky=weather?.day===day ? weather.id : weatherForDay(day).id;
  const key=[person.id,day,block,origin,major,sky].join(':');
  if (!plans.has(key)) {
    if (plans.size>=2048) plans.clear();
    plans.set(key,plan());
  }
  const p=plans.get(key);
  if (!p || minute<p.depart || minute>=p.back) return;
  if (minute<p.arrive || minute>=p.leave) {
    const returning=minute>=p.leave;
    return {phase:'travel' as const, locationId:returning?p.stop.locationId:origin,
      destinationId:returning?origin:p.stop.locationId, until:returning?p.back:p.arrive,
      activity:returning?p.home.mode+'返回住处':p.out.mode+'前往活动地点'};
  }
  return {phase:'outing' as const,locationId:p.stop.locationId,until:p.leave,activity:p.stop.activity};

  function plan():Visit|null {
    const weekend=gameCalendar(day).weekday>=6;
    const roll=seed(day+'|'+block+'|'+person.id) ^ seed(person.id+'|'+day+'|'+block);
    const choice=Math.imul(roll ^ (roll >>> 16), 0x45d9f3b) >>> 0;
    const heavy=person.campusClub==='重装机械部' && block===2 && (weekend || gameCalendar(day).weekday===5);
    if (!campus && !heavy && (block===0 || (!weekend && choice%4!==0))) return null;
    const start=[480,720,1020][block], end=[720,1020,1350][block];
    const preference=favorites[person.id]??preferences[person.campusClub]??[];
    // An estimate for discretionary spending, never a withdrawal from a player's wallet.
    const budget=[0,600,1000,1800][seed(person.id+'|'+day)%4];
    const first=preference.length && choice%3!==0 ? preference[choice%preference.length] : sessions[choice%sessions.length];
    const group=visit('star-net','在组队区等重装机械部的伙伴开一局战争雷霆');
    const together=person.campusClub==='航空创新协会' && weekend && block===1;
    const club=visit('book-cafe','和航空创新协会的同伴对照手绘飞行图纸',480,1320);
    const options=[heavy ? group : together ? club : first,sessions[(choice+5)%sessions.length],...sessions.slice(choice%sessions.length),...sessions.slice(0,choice%sessions.length)];
    for(const stop of options) {
      if(stop.outdoor && !['sunny','cloudy'].includes(sky) || stop.cost>budget) continue;
      if (stop.end-start<35 || stop.start>end-35) continue;
      const out=leg(origin,stop.locationId), home=leg(stop.locationId,origin);
      if(!out||!home)continue;
      const early=Math.max(start+out.minutes,stop.start), late=Math.min(end-home.minutes,stop.end);
      if(late-early<35)continue;
      const preferred=heavy?1140:together?855:[595,850,1140][block]+((choice>>>5)%13-6)*12;
      const arrive=Math.min(late-35,Math.max(early,preferred));
      const depart=arrive-out.minutes;
      // A class, work shift or club meeting also reserves the minutes needed to get back.
      let until=late+home.minutes;
      for(let m=depart;m<until;m+=5-m%5) if(!free(m)) {until=m;break;}
      const leave=Math.min(until-home.minutes,arrive+(heavy?120:55+choice%65));
      if(leave-arrive>=35)return {stop,depart,arrive,leave,back:leave+home.minutes,out,home};
    }
    return null;
  }
}
