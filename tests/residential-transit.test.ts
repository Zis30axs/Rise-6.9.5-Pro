import { createApp, h, nextTick, reactive } from 'vue';
import { describe, expect, it } from 'vitest';
import TransitPanel from '../src/frontend/TransitPanel.vue';
import type { ShellModel } from '../src/frontend/types';
import { campusInteriors } from '../src/runtime/campus-interiors';
import { createNewGameState, getNovelWalkQuote, parseState, reduceState } from '../src/runtime/model';
import { gameMinute } from '../src/runtime/protagonist-world';
import { hereResidentialDoor } from '../src/runtime/residential-doors';
import { getBoardingStop, getTransitRoutes, nearbyTokyoBusStop, residentialTransitStop, transitStops } from '../src/runtime/transit';

const homes = campusInteriors.filter(room => room.privateHome);
const initialState = () => reduceState(createNewGameState(), { type: 'novel_travel', locationId: 'gate' });

describe('boarding at the stop, not at a residential door', () => {
  it.each(homes.map(room => [room.id, room.parentLocationId] as const))('%s must walk to the same stop the map uses', (roomId, parentId) => {
    const door = reduceState(initialState(), { type: 'novel_travel', locationId: roomId });
    const reloaded = parseState(JSON.parse(JSON.stringify(door)));
    expect(hereResidentialDoor(reloaded)?.id).toBe(roomId);
    expect(getBoardingStop(reloaded)).toBeNull();
    const stop = residentialTransitStop(reloaded);
    expect(stop).toBeDefined();
    expect(stop).toEqual(nearbyTokyoBusStop(roomId) ?? nearbyTokyoBusStop(parentId));
    const route = getTransitRoutes(stop!.id, 'btr82a')[0]!;
    const ride = { type: 'ride_transit', vehicleId: 'btr82a', stopId: route.stop.id } as const;
    expect(() => reduceState(reloaded, ride)).toThrow('请先前往有交通站的地点');
    const quote = getNovelWalkQuote(reloaded, stop!.locationId);
    expect(quote.blockedReason).toBeNull();
    expect(quote.minutes).toBeGreaterThan(0);
    expect(quote.fare).toBe(0);
    const atStop = reduceState(reloaded, { type: 'novel_travel', locationId: stop!.locationId, mode: 'walk' });
    expect(getBoardingStop(atStop)).toEqual(stop);
    expect(hereResidentialDoor(atStop)).toBeUndefined();
    expect(gameMinute(atStop) - gameMinute(reloaded)).toBe(quote.minutes);
    expect(atStop.player.balance).toBe(reloaded.player.balance);
    expect(atStop.transit.sequence).toBe(reloaded.transit.sequence);
    const arrived = reduceState(atStop, ride);
    expect(arrived.transit.lastRide).toMatchObject({ fromStopId: stop!.id, toStopId: route.stop.id, fare: route.fare });
    expect(gameMinute(arrived) - gameMinute(atStop)).toBe(route.minutes);
    expect(atStop.player.balance - arrived.player.balance).toBe(route.fare);
  });

  it.each(transitStops.map(stop => [stop.id, stop.locationId] as const))('preserves %s boarding for a location-only save and an actual station', (id, locationId) => {
    const state = initialState();
    expect(getBoardingStop({ locationId, scene: null })?.id).toBe(id);
    const atStop = reduceState(state, { type: 'novel_travel', locationId });
    expect(hereResidentialDoor(atStop)).toBeUndefined();
    expect(getBoardingStop(atStop)?.id).toBe(id);
    expect(residentialTransitStop(atStop)).toBeNull();
  });

  it('the real transit panel shows a free walk first, then direct ride choices', async () => {
    const state = reduceState(initialState(), { type: 'novel_travel', locationId: 'kiyoaki-house' });
    const stop = residentialTransitStop(state)!;
    const host = document.createElement('div');
    const model = reactive({ state, busy: false }) as ShellModel;
    const props = reactive({ model, stop: getBoardingStop(model.state), approachStop: stop,
      onApproach: () => {
        model.state = reduceState(model.state, { type: 'novel_travel', locationId: stop.locationId, mode: 'walk' });
        props.stop = getBoardingStop(model.state);
      },
      onRide: (vehicleId: 'btr82a'|'zbd04a', stopId: string) => {
        model.state = reduceState(model.state, { type: 'ride_transit', vehicleId, stopId });
      },
    });
    const app = createApp({ render: () => h(TransitPanel, props) });
    try {
      app.mount(host);
      expect(host.querySelectorAll('[data-transit-target]')).toHaveLength(0);
      const approach = host.querySelector<HTMLButtonElement>('[data-transit-approach]')!;
      expect(approach.textContent).toContain(stop.label);
      const quote = getNovelWalkQuote(model.state, stop.locationId);
      expect(approach.textContent).toContain(quote.minutes + ' 分钟');
      const balance = model.state.player.balance;
      approach.click();
      await nextTick();
      expect(host.querySelector('[data-transit-approach]')).toBeNull();
      expect(gameMinute(model.state) - gameMinute(state)).toBe(quote.minutes);
      expect(model.state.player.balance).toBe(balance);
      host.querySelector<HTMLButtonElement>('[data-transit-vehicle="btr82a"]')!.click();
      await nextTick();
      const route = getTransitRoutes(stop.id, 'btr82a')[0]!;
      host.querySelector<HTMLButtonElement>('[data-transit-target="' + route.stop.id + '"]')!.click();
      expect(model.state.transit.lastRide?.toStopId).toBe(route.stop.id);
      expect(balance - model.state.player.balance).toBe(route.fare);
    } finally { app.unmount(); }
  });
});
