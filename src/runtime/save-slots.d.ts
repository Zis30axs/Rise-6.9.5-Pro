import type { WorldState, GeneratedStory } from '../frontend/types';
import type { StoryTurnCheckpoint } from './story-reroll';
type Line = {
  id: string;
  name: string;
  scope: string;
  parent?: string;
};
type Saved = Record<string, unknown> & {
  unread_city: WorldState;
};
export interface Snapshot {
  id: string;
  root: string;
  line: Line;
  kind: string;
  name: string;
  data: {
    vars: Saved;
    aux: unknown;
  };
}
export interface SaveShelf {
  line: Line;
  root: string;
  remember(v: Saved, turn: StoryTurnCheckpoint): void;
  turn(id: string): Promise<Snapshot | null>;
  switchTo(target: Snapshot | null, mode: 'fork' | 'resume' | 'load', name: string, expected?: WorldState): Promise<void>;
  save(name: string, slot: number): Promise<string>;
  get(id: string): Promise<Snapshot>;
  list(): Promise<Array<Omit<Snapshot, 'data'>>>;
  remove(id: string): Promise<void>;
}
export function ucShelf(root: string, scope: string, line: Line, host: unknown, check: () => void, get: () => WorldState, wait: () => Promise<unknown>, commit: (v: Record<string, unknown>) => void): SaveShelf;
export function ucLine(v: unknown): Line;
export function ucScope(root: string, line: Line): string;
export function ucFreeze(c: StoryTurnCheckpoint, from: WorldState, to: WorldState): StoryTurnCheckpoint | null;
export function ucCheckpoint(v: unknown, live: WorldState): StoryTurnCheckpoint | null;
export function ucPair(s: WorldState, id: string): {
  user: {
    text: string;
  } | null;
  i: number;
  list: unknown[];
} | null;
export function ucReplay(previous: WorldState, rolled: WorldState, live: WorldState, cp: StoryTurnCheckpoint, id: string): WorldState;
export function ucTextReply(live: WorldState, id: string, reply: GeneratedStory): WorldState;
export function ucLegacyContext(state: WorldState, id: string): {
  input: string;
  before: WorldState;
};
export function ucSame(a: unknown, b: unknown): boolean;
export function ucLabel(world: WorldState): string;
