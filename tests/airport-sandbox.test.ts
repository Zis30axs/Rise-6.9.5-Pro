import { describe, expect, it } from 'vitest';
import { districtMapPlaces, locationDistrict, mapDistricts } from '../src/frontend/map-districts';
import { positionOfMapPresence } from '../src/frontend/flat-map/presence';
import { positionOfMapAddress } from '../src/frontend/flat-map/presence';
import { switchEndpoint } from '../src/frontend/protagonist-switch';
import { createInitialState, getNovelTravelQuote, parseState, reduceState } from '../src/runtime/model';
import { isCaliforniaLocalLocation } from '../src/runtime/california';
import { enableProtagonists } from '../src/runtime/protagonist-world';

describe('airport map and existing travel', () => {
  it('owns the existing terminal and keeps overseas locations off the Tokyo districts', () => {
    expect(locationDistrict('haneda-airport')).toBe('haneda-airport');
    expect(districtMapPlaces('haneda-airport').map(place => place.id)).toEqual(['haneda-airport']);
    expect(districtMapPlaces('campus').some(place => place.id === 'haneda-airport')).toBe(false);
    for (const district of mapDistricts) {
      expect(districtMapPlaces(district.id).some(place => isCaliforniaLocalLocation(place.id))).toBe(false);
    }
  });

  it('maps loaded arrivals and the protagonist switch to the same terminal without changing the save', () => {
    const start = enableProtagonists(createInitialState());
    const stop = reduceState(start, { type: 'novel_travel', locationId: 'bus-stop' });
    const airport = reduceState(stop, { type: 'novel_travel', locationId: 'haneda-airport' });
    const loaded = parseState(JSON.parse(JSON.stringify(airport)));
    const before = JSON.stringify(loaded);
    const pin = positionOfMapPresence(loaded);
    expect(pin?.region).toBe('tokyo');
    expect(pin?.pin.id).toBe('haneda-airport');
    expect(pin).toEqual(positionOfMapAddress('haneda-airport'));
    expect(positionOfMapPresence(switchEndpoint(loaded, 'soyo'))).toEqual(pin);
    expect(JSON.stringify(loaded)).toBe(before);
    expect(loaded.scene).toBeNull();
    expect(loaded.player.balance).toBe(stop.player.balance - 1200);
    expect(getNovelTravelQuote(loaded, 'bus-stop')).toMatchObject({ minutes: 50, fare: 1200, blockedReason: null });
    expect(getNovelTravelQuote(loaded, 'sfo-airport')).toMatchObject({ minutes: 600, fare: 48000 });
    expect(getNovelTravelQuote(start, 'haneda-airport').blockedReason).toBeTruthy();
  });
});
