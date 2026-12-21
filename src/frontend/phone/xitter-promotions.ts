import type { CampaignId } from '../../runtime/network-identities';

import type { offerRows } from '../../runtime/phone-offers';

/** The authoritative offer comes from the current device, never a generated post. */
export type XitterOffer = ReturnType<typeof offerRows>[number];

/** Prefer a currently useful card. Supper takes the evening slot when it is still available. */
export function pickCampusOffer(offers: readonly XitterOffer[], day: number, hour: number) {
  const candidates = offers.filter(offer => offer.status === 'available');
  const preferred:CampaignId = (hour >= 16 && hour < 22) || (hour >= 11 && hour < 14 && day % 2 === 0) ? 'supper' : 'market';
  return candidates.find(offer => offer.id === preferred) ?? candidates[0];
}
