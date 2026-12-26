import type { InjectionKey } from 'vue';
import type { WorldState } from './types';
import type { Live2dOutfit, Live2dPerson, Live2dPackStatus } from '../runtime/live2d-pack';
export const live2dContext: InjectionKey<() => {
  session: string | undefined;
  state: WorldState;
  enabled: boolean;
  dialogueEntryId?: string;
  /** Side-scene reader must never confirm or persist a main-story wardrobe. */
  readOnlyOutfit?: (person: Live2dPerson, status: Live2dPackStatus) => Live2dOutfit | null;
}> = Symbol('live2d-context');
