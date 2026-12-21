import { hasTokyoTaxiCurb } from '../src/runtime/tokyo-mobility';
import { districtMapPlaces, MAP_DISTRICT_IDS } from '../src/frontend/map-districts';
import { estateBackdrop } from '../src/frontend/tsurumaki-art';
import { describe, expect, it } from 'vitest';
import { reduceState, parseState, createNewGameState, getNovelTravelQuote, getNovelTramQuote, isWalkableTrip, isBikeableTrip } from '../src/runtime/model';
import { estate, estatePins, estateRooms } from '../src/runtime/tsurumaki-estate';
import { islandStops, takeshiba, nobushi, tomari, lookout } from '../src/runtime/shikine';
import { mapTransfer } from '../src/frontend/map-transfer';
import { positionOf, solveRoutePath, sheets } from '../src/frontend/flat-map/maps';
import { cityOfLocation } from '../src/runtime/city';
import { isCalendarLocation } from '../src/runtime/protagonist-world';
import { transitStops } from '../src/runtime/transit';
import { positionOfMapPresence } from '../src/frontend/flat-map/presence';
import { movement } from '../src/frontend/travel-art/receipts';
import { renderScenery } from '../src/frontend/travel-art/scene.js';
import { travelSprite } from '../src/frontend/travel-art/cast';
import { agendaRoute } from '../src/frontend/agenda-route';
import type { ShellModel, WorldState } from '../src/frontend/types';
const start = () => reduceState(createNewGameState(),{type:'choose_academics',majorId:'music'});
const go = (s:WorldState,locationId:string) => parseState(reduceState(s,{type:'novel_travel',locationId}));
const change = (s:WorldState,id:string) => {
  const t = mapTransfer({state:s} as ShellModel,id);
  expect(t?.blocked,id).toBe('');
  const before = s.clock.day*1440+s.clock.hour*60+s.clock.minute;
  const end = t!.ids.reduce(go,s);
  expect(end.clock.day*1440+end.clock.hour*60+end.clock.minute-before).toBe(t!.minutes);
  expect(s.player.balance-end.player.balance).toBe(t!.fare);
  return end;
};
describe('式根岛',()=>{
 it('has independent pins, calendar and door-to-door map paths',()=>{
  expect(sheets.shikine.pins.length).toBe(33);
  for(const p of [...islandStops,...estatePins]){
   expect(positionOf(p.id)?.region).toBe('shikine');
   expect(cityOfLocation(p.id).id).toBe('shikine');
   expect(isCalendarLocation(p.id)).toBe(true);
   expect(sheets.tokyo.pins.some(x=>x.id===p.id)).toBe(false);
   expect(transitStops.some(x=>x.locationId===p.id)).toBe(false);
   for (const q of sheets.shikine.pins) if (p.id!==q.id) {
    const path=solveRoutePath('shikine',p.id,q.id);
    const pin=positionOf(p.id)!.pin;
    expect(path[0]).toEqual([pin.x,pin.y]);
    expect(path.at(-1)).toEqual([q.x,q.y]);
   }
  }
 });
 it('keeps the visitor stops off Tokyo streets and pairs each with its own illustration',()=>{
  const mainland = new Set(MAP_DISTRICT_IDS.flatMap(d => districtMapPlaces(d).map(place => place.id)));
  for (const pin of [...islandStops, ...estatePins]) {
    expect(mainland.has(pin.id),pin.id).toBe(false);
    expect(hasTokyoTaxiCurb(pin.id),pin.id).toBe(false);
  }
  const images=estatePins.map(pin=>estateBackdrop(pin.id));
  expect(images.every(Boolean)).toBe(true);
  expect(new Set(images).size).toBe(30);
  expect(estateRooms).toHaveLength(29);
  expect(estateRooms.every(room=>room.interactions.length>0)).toBe(true);
 });
 it('uses the sea passage in both directions, then local walks',()=>{
  const s=go(start(),'bus-stop');
  expect(getNovelTravelQuote(s,estate.id).blockedReason).toBeTruthy();
  expect(isWalkableTrip('bus-stop',estate.id)).toBe(false);
  expect(isBikeableTrip('bus-stop',estate.id)).toBe(false);
  expect(getNovelTramQuote(s,estate.id).blockedReason).toBeTruthy();
  const agenda=agendaRoute(s,{id:'boat',key:'boat',title:'出发',start:1400,end:1420,kind:'calendar',place:'游艇码头',locationId:'tsurumaki-pier'},[]);
  expect(agenda?.options[0]?.minutes).toBe(242);
  const landing=go(s,takeshiba.id);
  expect(getNovelTravelQuote(landing,nobushi.id).minutes).toBe(180);
  const n=go(landing,nobushi.id);
  expect(go(go(n,tomari.id),lookout.id).locationId).toBe(lookout.id);
  const g=go(n,estate.id);
  for(const [a,b] of [[landing,n],[n,landing],[n,g],[g,n],[g,go(g,'tsurumaki-pier')]]) {
    const {journey}=movement(a,b,{type:'novel_travel',locationId:b.locationId},'soyo');
    const svg=renderScenery(journey!.scene!,travelSprite('soyo')!,'island');
    if([a,b].includes(landing)){
      expect(journey?.kind).toBe('boat');
      expect(svg).toContain('IZU');
      expect(svg).not.toContain('RIVER');
    }
    expect(svg).not.toMatch(/NaN|undefined/);
  }
  for (const p of estatePins.slice(1)) {
   const next=go(g,p.id);
   expect(positionOfMapPresence(next)?.pin.id,p.id).toBe(p.id);
   expect(go(next,estate.id).locationId).toBe(estate.id);
  }
  const dock=change(s,'tsurumaki-pier');
  expect(change(dock,'bus-stop').locationId).toBe('bus-stop');
  const wheel=change(start(),'tsurumaki-wheel');
  expect(change(wheel,'gate').locationId).toBe('gate');
 });
});
