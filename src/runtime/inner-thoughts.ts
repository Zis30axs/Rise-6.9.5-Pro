import { parseNovelDialogue } from '../frontend/novel-dialogue';
import { storyDisplayText } from '../frontend/story-text';

/** A speaker's private thought for one story entry; shown on the reader's person card only. */
export interface InnerThought { speaker: string; text: string }

export const INNER_THOUGHT_LIMITS = { count: 6, speaker: 40, text: 120 } as const;

const nonSpeakers = /^(旁白|叙述|narrator|你的行动)$/i;

export const INNER_THOUGHT_INSTRUCTION =
  '【内心戏】可为本轮正文、旁线中实际在场（包括开口说话或保持沉默）的人物追加 <inner_thoughts>[{"speaker":"人物名","text":"未说出口的第一人称心声"}]</inner_thoughts>。speaker 与对白标签或正文中出场的人物名一致，每人一条，最多' + INNER_THOUGHT_LIMITS.count + '人，text 为简体中文第一人称简短心声，不超过' + INNER_THOUGHT_LIMITS.text + '字符。仅供读者知晓，不作为已说出口的话或状态变化。';

function speakersOf(texts: readonly string[]): Set<string> {
  const speakers = new Set<string>();
  for (const text of texts) {
    for (const segment of parseNovelDialogue(storyDisplayText(text))) {
      const speaker = segment.speaker.trim();
      if (speaker && !nonSpeakers.test(speaker)) speakers.add(speaker);
    }
  }
  return speakers;
}

/**
 * Model output is checked against the speakers who actually spoke this turn.
 * A thought is decoration, so a bad row is dropped instead of rejecting the story.
 */
export function validateInnerThoughts(raw: unknown, storyTexts: readonly string[]): InnerThought[] {
  if (!Array.isArray(raw)) return [];
  const speakers = speakersOf(storyTexts);
  const visibleProse = storyTexts.map(storyDisplayText).join('\n');
  const result: InnerThought[] = [];
  for (const row of raw) {
    if (result.length >= INNER_THOUGHT_LIMITS.count) break;
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const { speaker, text } = row as Record<string, unknown>;
    if (typeof speaker !== 'string' || typeof text !== 'string') continue;
    const name = speaker.trim(), thought = text.trim();
    const presentInStory = speakers.has(name) || (name.length >= 2 && visibleProse.includes(name));
    if (!name || nonSpeakers.test(name) || !presentInStory || !thought || thought.length > INNER_THOUGHT_LIMITS.text || /[\u0000-\u0008\u000b-\u001f]/u.test(thought)) continue;
    if (result.some(saved => saved.speaker === name)) continue;
    result.push({ speaker: name, text: thought });
  }
  return result;
}

/** Saved entries are strict: anything here was already validated when the turn was committed. */
export function parseSavedInnerThoughts(raw: unknown, path: string): InnerThought[] {
  const fail = (): never => { throw new Error(`存档字段无效：${path}`); };
  if (!Array.isArray(raw) || !raw.length || raw.length > INNER_THOUGHT_LIMITS.count) return fail();
  const seen = new Set<string>();
  return raw.map(row => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return fail();
    const keys = Object.keys(row);
    if (keys.length !== 2 || !keys.includes('speaker') || !keys.includes('text')) return fail();
    const { speaker, text } = row as Record<string, unknown>;
    if (typeof speaker !== 'string' || !speaker.trim() || speaker.length > INNER_THOUGHT_LIMITS.speaker || seen.has(speaker)) return fail();
    if (typeof text !== 'string' || !text.trim() || text.length > INNER_THOUGHT_LIMITS.text) return fail();
    seen.add(speaker);
    return { speaker, text };
  });
}

/** The thought written for this speaker label, falling back to the resolved full name. */
export function innerThoughtFor(thoughts: readonly InnerThought[] | undefined, label: string, name?: string): string | undefined {
  if (!thoughts?.length) return undefined;
  return thoughts.find(row => row.speaker === label.trim())?.text
    ?? (name ? thoughts.find(row => row.speaker === name.trim())?.text : undefined);
}
