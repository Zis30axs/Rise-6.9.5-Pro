import { residentPresence } from './npc-cast';
import type { WorldState } from '../frontend/types';
import map from '../frontend/flat-map/data.json';
import { getCampusInterior } from './campus-interiors';
import { cityOfLocation } from './city';
import type { SocialInvitation } from './natural-interactions';
import { enabledProtagonists, personState } from './protagonist-world';
import { streetOrigin } from './residential-doors';
import { agendaTargetProtagonist, agendaTargetResident, agreedMinute, socialMinute, startSmsJourney } from './social-agenda';
import { planTokyoTram, tokyoStreetWalkMinutes, tokyoWalkRestriction } from './tokyo-mobility';
import { nearbyTokyoBusStop, planTokyoBus } from './transit';
import { residentCurrentLocationId } from './world-presence';

export const DEFAULT_VISIT_MINUTES = 60;
export const MAX_VISIT_MINUTES = 1440;
export interface VisitPreference { stayMinutes: number }

export function readVisitPreference(value: unknown): VisitPreference | undefined {
  if (!value || typeof value !== 'object' || !('stayMinutes' in value)) return;
  const n = value.stayMinutes;
  if (typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= MAX_VISIT_MINUTES) {
    return { stayMinutes: n };
  }
}

/** Use the same map paths and stop access times without moving or charging the player. */
export function journeyMinutes(from: string, to: string): number | undefined {
  if (from === to) return 1; // One game minute to meet inside the venue.
  if (cityOfLocation(from).id !== 'tokyo' || cityOfLocation(to).id !== 'tokyo') return;
  const restricted = tokyoWalkRestriction(from, to);
  if (restricted) return restricted.canWalk ? restricted.minutes : undefined;
  const walk = tokyoStreetWalkMinutes(from, to);
  const rail = planTokyoTram(from, to);
  let best = Math.min(walk ?? Infinity, rail?.minutes ?? Infinity);
  const a = nearbyTokyoBusStop(from), b = nearbyTokyoBusStop(to);
  if (a && b && a.id !== b.id) {
    const legs = planTokyoBus(a, b, 'btr82a');
    const first = from === a.locationId ? 0 : tokyoStreetWalkMinutes(from, a.locationId);
    const last = to === b.locationId ? 0 : tokyoStreetWalkMinutes(b.locationId, to);
    if (legs.length && first !== undefined && last !== undefined) {
      best = Math.min(best, first + last + legs.reduce((sum, leg) => sum + leg.minutes, 0));
    }
  }
  if (Number.isFinite(best)) return Math.max(1, best);
}

export function scheduleSmsVisit(state: WorldState, invite: SocialInvitation, preference?: VisitPreference) {
  const actor = agendaTargetProtagonist(state, invite);
  const resident = agendaTargetResident(state, invite);
  if (actor && (!enabledProtagonists(state).includes(actor) || state.protagonists?.accounts.active === actor)) return;
  const from = actor ? streetOrigin(personState(state, actor))
    : resident ? residentCurrentLocationId(state, resident) : null;
  if (!from) return;
  const to = invite.locationId;
  const now=socialMinute(state), due=agreedMinute(invite);
  let minutes = journeyMinutes(from, to);
  let departure: number | undefined;
  if (resident && due>now) {
    // Re-evaluate the origin at departure. An invitation made before class
    // does not imply setting off from the classroom several hours early.
    const major=state.npcProfessions?.people[resident]?.majorId;
    const seen=new Set<string>();
    let candidate=due;
    for(let attempt=0;attempt<6;attempt++) {
      const clock={day:Math.floor(candidate/1440)+1,hour:Math.floor(candidate%1440/60),minute:candidate%60};
      const slot=residentPresence(resident,clock,major,state.weather);
      const origin=candidate===now?from:slot?.locationId;
      if(!origin || seen.has(origin))break;
      seen.add(origin);
      const duration=journeyMinutes(origin,to);
      if(duration===undefined)break;
      minutes=duration;
      departure=Math.max(now,due-duration);
      if(departure===candidate)break;
      candidate=departure;
    }
  }
  // An accepted invitation can be planned later. Never invent a cross-city trip.
  if (minutes === undefined) return;
  const destination = getCampusInterior(to)?.label
    ?? map.tokyo.pins.find(place => place.kind === 'place' && place.id === to)?.name ?? '约定地点';
  const stay = readVisitPreference(preference)?.stayMinutes ?? DEFAULT_VISIT_MINUTES;
  startSmsJourney(state, invite, minutes, stay, destination, departure);
}
