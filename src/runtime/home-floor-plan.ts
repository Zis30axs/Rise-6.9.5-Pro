/** The street address remains the original room ID for existing saves and invitations. */
export const SOYO_HOME = 'soyo-house';
export const SOYO_FOYER = 'soyo-house-foyer';
export const SOYO_BEDROOM = 'soyo-house-bedroom';
export const soyoFloorRooms: readonly string[] = [SOYO_FOYER, SOYO_HOME, SOYO_BEDROOM];
export function isSoyoFloorRoom(id: string | null | undefined): boolean {
  return !!id && soyoFloorRooms.includes(id);
}
export function isHiddenHomeRoom(id: string): boolean {
  return id === SOYO_FOYER || id === SOYO_BEDROOM;
}
export function homeFloorNeighbors(id: string): readonly string[] {
  switch (id) {
    case SOYO_FOYER: return [SOYO_HOME];
    case SOYO_HOME: return [SOYO_FOYER, SOYO_BEDROOM];
    case SOYO_BEDROOM: return [SOYO_HOME];
    default: return [];
  }
}
