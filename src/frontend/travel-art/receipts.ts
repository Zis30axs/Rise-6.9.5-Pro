import { commitStoryTurn } from '../../runtime/model';
import { activeProtagonist } from '../../runtime/protagonist-world';
import { interactionJourney, newTransitJourneys } from '../interaction-controller';
import type { GeneratedStory, JourneyReceipt, WorldState } from '../types';
import { illustratedJourney, type TravelAction } from './route';

export interface TripViews {
  receipts: JourneyReceipt[];
  covered: string[];
}

export function movement(before: WorldState, after: WorldState, action: TravelAction, owner = activeProtagonist(before)) {
  const rides = newTransitJourneys(before, after);
  return {
    journey: illustratedJourney(owner, before, after, action, interactionJourney(rides)),
    covered: rides.map(ride => ride.id),
  };
}

// The legacy story reducer sees a personal snapshot, so pin the actor before
// entering it. Do not enqueue anything until the caller successfully saves.
export function storyWithTravel(
  state: WorldState, input: string, reply: GeneratedStory, ids: { userId: string; assistantId: string },
) {
  const trips: TripViews = { receipts: [], covered: [] };
  const actor = activeProtagonist(state);
  const next = commitStoryTurn(state, input, reply, ids, Date.now(), (before, after, action) => {
    const { journey, covered } = movement(before, after, action, actor);
    if (!journey?.scene && !journey?.indoor) return;
    trips.receipts.push({ id: ids.assistantId + ':trip:' + trips.receipts.length, journey });
    trips.covered.push(...covered);
  });
  return { next, trips };
}

export function arrivalsAfterSave(
  before: WorldState, after: WorldState, alreadyShown: readonly string[], trips?: TripViews,
): JourneyReceipt[] {
  const covered = new Set([...alreadyShown, ...(trips?.covered ?? [])]);
  return [...(trips?.receipts ?? []), ...newTransitJourneys(before, after).filter(ride => !covered.has(ride.id))];
}
