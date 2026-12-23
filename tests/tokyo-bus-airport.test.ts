import { expect, it } from 'vitest';
import { mapDepartures, mapTrip } from '../src/frontend/map-travel';
import type { ShellModel } from '../src/frontend/types';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { createInitialState, getNovelTravelQuote, getNovelWalkQuote, parseState, reduceState } from '../src/runtime/model';
import { getTransitRoutes, nearbyTokyoBusStop, transitStops } from '../src/runtime/transit';

const move = (locationId: string) => ({type:'novel_travel' as const, locationId});

it('offers regional bus stops, through services and walking access without turning shops or trails into stops', () => {
  expect(getTransitRoutes('campus').map(route => route.stop.locationId)).toEqual(expect.arrayContaining([
    'home','commercial','downtown','city-park','grand-commercial','asukayama-park','highland','takao-mountain',
  ]));
  expect(getTransitRoutes('home').some(route => route.stop.id === 'downtown')).toBe(true);
  expect(getTransitRoutes('home','zbd04a').some(route => route.stop.id === 'downtown')).toBe(false);
  expect(transitStops.some(stop => stop.locationId === 'street-cafe')).toBe(false);
  expect(nearbyTokyoBusStop('street-cafe')?.id).toBe('campus');
  expect(nearbyTokyoBusStop('takao-summit')).toBeUndefined();

  const station = reduceState(createInitialState(),move('bus-stop'));
  const home = reduceState(station,move('home'));
  const choice = getNovelTravelQuote(home,'downtown');
  expect(choice).toMatchObject({blockedReason:null,minutes:10,fare:180,
    rides:[{vehicleId:'btr82a',fromStopId:'home',toStopId:'downtown'}]});
  const arrived = reduceState(home,move('downtown'));
  expect(arrived.player.balance).toBe(home.player.balance-180);
  expect(parseState(JSON.parse(JSON.stringify(arrived))).transit.lastRide?.toStopId).toBe('downtown');
  expect(getNovelTravelQuote(station,'takao-summit').blockedReason).toMatch(/先前往/);
});

it.each([['koko-old-house',12],['haga-residence',13]] as const)('lets %s walk to Haneda without a ticket', (id,minutes) => {
  const start = createInitialState();
  const nearby = reduceState(start,move(id));
  const q = getNovelTravelQuote(nearby,'haneda-airport');
  expect(q).toMatchObject({blockedReason:null,minutes,fare:0,airportWalk:true,rides:[]});
  expect(getNovelWalkQuote(nearby,'haneda-airport')).toEqual(q);
  expect(getAdjacentLocations(nearby)).toContainEqual(expect.objectContaining({id:'haneda-airport',kind:'nearby'}));
  expect(mapDepartures(id)).toContainEqual(expect.objectContaining({to:'haneda-airport',fare:0,method:'步行'}));
  const m = {state:nearby} as ShellModel;
  expect(mapTrip(m,'haneda-airport')).toMatchObject({airportWalk:true,fare:0,minutes});
  const arrived = reduceState(nearby,move('haneda-airport'));
  expect(arrived.locationId).toBe('haneda-airport');
  expect(arrived.interior).toBeNull();
  expect(arrived.player.balance).toBe(nearby.player.balance);
  expect(arrived.transit).toEqual(nearby.transit);
  const inside = reduceState(nearby,{type:'enter_interior',roomId:id});
  const outside = reduceState(inside,{type:'leave_interior'});
  expect(getAdjacentLocations(outside)).toContainEqual(expect.objectContaining({id:'haneda-airport',kind:'nearby'}));
  expect(getNovelTravelQuote(outside,'haneda-airport')).toMatchObject({blockedReason:null,airportWalk:true,minutes});
});

it('keeps the airport shuttle available from the hub and does not grant a free route from afar', () => {
  const start = createInitialState();
  expect(getNovelTravelQuote(start,'haneda-airport').blockedReason).toBeTruthy();
  const station = reduceState(start,move('bus-stop'));
  expect(getNovelTravelQuote(station,'haneda-airport')).toMatchObject({blockedReason:null,minutes:50,fare:1200});
  expect(getNovelWalkQuote(station,'haneda-airport').blockedReason).toBeTruthy();
});
