import type { WorldState } from './types';
import type { SaveShelf } from '../runtime/save-slots.js';
export function ucShowShelf(doc: Document, root: ShadowRoot, shelf: SaveShelf, entry: string | undefined, world: WorldState, locked: () => boolean, restart: () => void): void;
