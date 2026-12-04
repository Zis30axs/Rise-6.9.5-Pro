import type { WorldState } from '../frontend/types';
import { CIRCLE_BILL_SHIFT } from './circle-visit';
import { CIRCLE_STAFF_ID, CIRCLE_STAFF_NAME, circleBorrowedPrice } from './circle-venue';
import { residentPresence } from './npc-cast';
import { liveBill, liveBillWithout, prepareLivehouseService } from './livehouse-visit';
import { RING_DESK_ID, ringServiceLocationIds } from './ring-venue';

export function isRingVisitService(serviceId: string): boolean {
  return serviceId.startsWith('ring-watch-') || serviceId.startsWith('ring-practice-');
}

/** Acts already playing in Shinjuku that day cannot also be on stage in Ikebukuro. */
export function ringBill(day: number): ReturnType<typeof liveBill> {
  return liveBillWithout(day, 'ring-bill', [...liveBill(day), ...liveBill(day + CIRCLE_BILL_SHIFT)].map(row => row.act.id));
}

/** Same ticket and rental settlement as the other houses, with CiRCLE's prices and RiNG's bill. */
export function prepareRingVisitService(state: WorldState, serviceId: string, authority?: WorldState): ReturnType<typeof prepareLivehouseService> {
  if (!isRingVisitService(serviceId)) return null;
  const locationIds = ringServiceLocationIds(serviceId);
  const prepared = prepareLivehouseService(state, serviceId.replace('ring-', 'livehouse-'), authority, {
    here: current => locationIds.includes(current.locationId),
    bill: ringBill(state.clock.day),
    showIdFor: (day, key) => `ring-d${day}-${key}`,
    priceFor: circleBorrowedPrice,
    locationIds,
    serviceId,
  });
  if (!prepared) return null;
  const marina = residentPresence(CIRCLE_STAFF_ID, state.clock);
  const marinaHere = !!marina?.available && marina.locationId === RING_DESK_ID;
  return {
    ...prepared,
    facts: {
      ...prepared.facts,
      marinaOnDuty: marinaHere,
      summary: `${prepared.facts.summary}${marinaHere ? `${CIRCLE_STAFF_NAME}今天在店里帮忙。` : ''}`,
    },
  };
}
