import { describe,expect,it } from 'vitest';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';
import { tokyoAtlasPin } from '../src/frontend/flat-map/tokyo-atlas';
import { getLocationServices,getLocationServiceQuote } from '../src/runtime/location-services';
import { createInitialState,getNovelTravelQuote,novelDestinations,parseState,reduceState } from '../src/runtime/model';
import { shiomi,beachActivities } from '../src/runtime/shiomi-beach';
import { getBoardingStop } from '../src/runtime/transit';

function start() {
  const s=createInitialState();
  s.clock={day:4,hour:9,minute:0}; Object.assign(s.player,{energy:75,balance:5000,morale:30,stress:60});
  return s;
}
const arrive=()=>reduceState(start(),{type:'novel_travel',locationId:shiomi.id});
const minute=(s:ReturnType<typeof start>)=>s.clock.day*1440+s.clock.hour*60+s.clock.minute;
describe('潮见湾沙滩',()=>{
  it('uses one beach address for the atlas, bus, scene and loaded save; offers a bus back',()=>{
    const s=start(),q=getNovelTravelQuote(s,shiomi.id); expect(q.blockedReason).toBeNull(); expect(q.fare).toBe(390);
    expect(novelDestinations.filter(d=>d.id===shiomi.id)).toHaveLength(1);
    expect(tokyoAtlasPin(shiomi.id)?.name).toBe(shiomi.name);
    const a=arrive(); expect(a.scene?.areaId).toBe(shiomi.id);expect(a.locationId).toBe(shiomi.id);
    expect(a.player.balance).toBe(s.player.balance-q.fare);expect(minute(a)-minute(s)).toBe(q.minutes);
    const loaded=parseState(JSON.parse(JSON.stringify(a))); expect(getBoardingStop(loaded)?.id).toBe(shiomi.id);
    expect(reduceState(loaded,{type:'novel_travel',locationId:'bus-stop'}).locationId).toBe('bus-stop');
  });
  it.each(beachActivities)('commits $label with the quoted price and duration at the beach',a=>{
    const s=arrive(); expect(getLocationServices(s).map(s=>s.id)).toContain(a.id);
    const q=getLocationServiceQuote(s,a.id);expect(q.blockedReason).toBeNull();
    const end=reduceState(s,{type:'location_service',serviceId:a.id});
    expect(minute(end)-minute(s)).toBe(a.minutes);expect(end.player.balance).toBe(s.player.balance-a.price);
    expect(end.player.stress).toBeLessThan(s.player.stress);expect(parseState(end).locationId).toBe(shiomi.id);
  });
  it('rejects remote, unaffordable and after-hours action requests without a settlement',()=>{
    const s=arrive(); s.player.balance=299;
    expect(getLocationServiceQuote(start(),'shiomi-shells').blockedReason).toMatch(/地点/);
    expect(getLocationServiceQuote(s,'shiomi-volley').blockedReason).toMatch(/余额/);
    s.clock.hour=19;s.clock.minute=50;
    expect(getLocationServiceQuote(s,'shiomi-chair').blockedReason).toMatch(/打烊/);
    s.clock.hour=21;expect(getLocationServiceQuote(s,'shiomi-chair').blockedReason).toBeTruthy();
  });
  it('has distinct daylight, sunset and night artwork',()=>{
    const scenes=[9,18,22].map(h=>getNovelBackground(shiomi.id,h));
    expect(scenes.map(s=>s.imagePhase)).toEqual(['day','dusk','night']);expect(new Set(scenes.map(s=>s.src)).size).toBe(3);
    expect(scenes.every(s=>s.src.startsWith('data:image/webp;base64,'))).toBe(true);
  });
});
