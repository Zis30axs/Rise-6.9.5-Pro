export interface Hotel {
  readonly id: string;
  readonly name: string;
  /** Existing travel stop; the hotel lobby is reached from here on foot. */
  readonly locationId: string;
  readonly lobbyId: string;
  readonly roomId: string;
  readonly bathroomId: string;
  readonly price: number;
}

function hotel(id: string, name: string, locationId: string, price: number): Hotel {
  return {
    id, name, locationId, lobbyId: `${id}-lobby`, roomId: `${id}-room`,
    bathroomId: `${id}-bath`, price,
  };
}

/** In-game inns and their per-night tariffs in the existing yen ledger. */
export const HOTELS: readonly Hotel[] = [
  hotel('hotel-heathrow', '希思罗机场旅馆', 'london-heathrow', 16800),
  hotel('hotel-beijing', '北京站前旅馆', 'beijing-beijing-station', 6200),
  hotel('hotel-cdg', '戴高乐机场旅馆', 'cdg-airport', 14200),
  hotel('hotel-moscow', '白俄罗斯站前旅馆', 'moscow-belorussky', 7800),
  hotel('hotel-lune', '月隐 · Hotel Lune', 'commercial', 7800),
  hotel('hotel-sfo', '旧金山机场旅馆', 'sfo-airport', 15600),
];

export function hotelForRoom(roomId: string | null | undefined): Hotel | undefined {
  return HOTELS.find(h => roomId === h.lobbyId || roomId === h.roomId || roomId === h.bathroomId);
}

export function hotelAtLocation(locationId: string | null | undefined): Hotel | undefined {
  return HOTELS.find(h => locationId === h.locationId);
}
