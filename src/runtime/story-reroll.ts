import type { WorldState } from '../frontend/types';
import { parseState } from './model';
import type { NotebookPage } from './notebook';

export const STORY_STEP_KEY = 'unread_city_latest_story_turn_v1';
export const STORY_NOTEBOOK_QUEUE_KEY = 'unread_city_story_notebook_queue_v1';

export interface StoryTurnCheckpoint {
  version: 1;
  before: WorldState;
  after: string;
  /** Frozen on the first independent change, so later actions stay outside the rewrite. */
  settled?: WorldState;
  userId: string;
  assistantId: string;
  input: string;
  pages: NotebookPage[];
}

/** A compact change detector, not an authentication token. The live bridge also
 * compares the complete current save against its last committed snapshot. */
export function storyStateStamp(state: WorldState): string {
  const raw = JSON.stringify(state);
  let a = 2166136261, b = 5381;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b, 33) ^ c;
  }
  return [raw.length, a >>> 0, b >>> 0].join(':');
}

function isTurnTail(state: WorldState, userId: string, assistantId: string, input: string): boolean {
  const player = state.story.at(-2), answer = state.story.at(-1);
  return player?.role === 'user' && player.id === userId && player.text === input
    && answer?.role === 'assistant' && answer.id === assistantId && userId !== assistantId;
}

/** Read only a checkpoint belonging to this exact save, never infer prior
 * world state from rendered logs or try to reverse individual actions. */
export function storyCheckpoint(raw: unknown, current: WorldState): StoryTurnCheckpoint | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const value = raw as Partial<StoryTurnCheckpoint>;
  if (value.version !== 1 || typeof value.userId !== 'string' || typeof value.assistantId !== 'string'
    || typeof value.input !== 'string' || !value.input.trim() || value.input.length > 2000
    || !Array.isArray(value.pages) || value.pages.length > 12
    || !isTurnTail(current, value.userId, value.assistantId, value.input)
    || value.after !== storyStateStamp(current)) return null;
  try {
    const before = parseState(value.before);
    if (before.story.some(row => row.id === value.userId || row.id === value.assistantId)) return null;
    return { version: 1, before, after: value.after, userId: value.userId,
      assistantId: value.assistantId, input: value.input, pages: value.pages };
  } catch { return null; }
}

export function makeStoryCheckpoint(before: WorldState, after: WorldState, input: string,
  ids: { userId: string; assistantId: string }, pages: NotebookPage[]): StoryTurnCheckpoint | null {
  if (!isTurnTail(after, ids.userId, ids.assistantId, input)) return null;
  return { version: 1, before, after: storyStateStamp(after), ...ids, input, pages };
}
