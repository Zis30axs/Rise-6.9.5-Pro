import type { WorldState } from '../frontend/types';
import { tokyoTaxiRoad } from './tokyo-mobility';
import { resolveWeather } from './weather';

// The atlas uses authored map units. This scale/expenditure is for Tokyo in-game only.
export const TAXI_PICKUP_FARE = 180;
export const TAXI_BASE_FARE = 500;
const METRES_PER_UNIT = 15;
const BASE_METRES = 1_000;
const FARE_STEP_METRES = 320;
const FARE_STEP_YEN = 100;

export function quoteTokyoTaxi(state: Pick<WorldState, 'clock' | 'weather'>, from: string, to: string) {
  const road = tokyoTaxiRoad(from, to);
  if (!road) return null;
  const { hour, minute } = state.clock;
  const weather = resolveWeather(state).id;
  const wet = weather === 'rain' || weather === 'storm' || weather === 'snow';
  const rush = (hour >= 7 && hour < 10) || (hour >= 17 && hour < 20);
  const night = hour >= 22 || hour < 5;
  const traffic = (rush ? 1.35 : 1) * (wet ? 1.2 : 1);
  const metres = Math.round(road.distance * METRES_PER_UNIT);
  const pickupMinutes = 3 + ((from.length + minute) % 3) + (rush ? 2 : 0) + (wet ? 2 : 0);
  const rideMinutes = Math.max(1, Math.ceil(road.distance / 22 * traffic));
  const fareBeforeSurcharge = TAXI_BASE_FARE + FARE_STEP_YEN * Math.ceil(Math.max(0, metres - BASE_METRES) / FARE_STEP_METRES);
  const fare = TAXI_PICKUP_FARE + (night ? Math.ceil(fareBeforeSurcharge * 1.2 / 10) * 10 : fareBeforeSurcharge);
  return { points: road.points, metres, pickupMinutes, rideMinutes, minutes: pickupMinutes + rideMinutes, night, fare };
}
