import type { LocationServiceEffects } from './location-services';

export interface RegionalVenueHours {
  locationId: string;
  label: string;
  hoursLabel: string;
  opens: number | null;
  closes: number | null;
  outdoor: boolean;
  /** ISO weekday, Monday = 1. Uses the local date, not Tokyo's. */
  closedWeekdays?: readonly number[];
  description: string;
}

export function regionalEffects(changes: Partial<LocationServiceEffects>): Readonly<LocationServiceEffects> {
  return Object.freeze({ energy: 0, morale: 0, health: 0, stress: 0, satiety: 0, foodEnergy: 0, ...changes });
}
