/** RiNG is CiRCLE's second house: same posted hours and prices, its own bill. */
export const RING_ENTRANCE_ID = 'ring-entrance';
export const RING_DESK_ID = 'ring-desk';
export const RING_STUDIO_ID = 'ring-studio';
export const RING_TICKET_LOCATION_IDS = [RING_ENTRANCE_ID, RING_DESK_ID] as const;
export const RING_PRACTICE_LOCATION_IDS = [RING_DESK_ID, RING_STUDIO_ID] as const;

export function isRingRoom(roomId: string | null | undefined): boolean {
  return roomId === RING_ENTRANCE_ID || roomId === RING_DESK_ID || roomId === RING_STUDIO_ID;
}

export function ringVisitServiceId(serviceId: string): string | null {
  return serviceId.startsWith('livehouse-watch-') || serviceId.startsWith('livehouse-practice-')
    ? serviceId.replace('livehouse-', 'ring-') : null;
}

export function ringServiceLocationIds(serviceId: string): readonly string[] {
  return serviceId.startsWith('ring-watch-') ? RING_TICKET_LOCATION_IDS : RING_PRACTICE_LOCATION_IDS;
}
