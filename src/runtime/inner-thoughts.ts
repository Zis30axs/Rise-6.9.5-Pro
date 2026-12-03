import { parseNovelDialogue } from '../frontend/novel-dialogue';
import { storyDisplayText } from '../frontend/story-text';

/** A speaker's private thought for one story entry; shown on the reader's person card only. */
export interface InnerThought { speaker: string; text: string }

export const INNER_THOUGHT_LIMITS = { count: 6, speaker: 40, text: 120 } as const;

const nonSpeakers = /^(旁白|叙述|narrator|你的行动)$/i;

export const INNER_THOUGHT_INSTRUCTION =
  '【内心戏】本轮 <story>（以及 <story_continue>、<otherside>）里用 |说话人|情绪|台词| 说过话的人物，可在 phone_messages 后追加一次 <inner_thoughts>[{"speaker":"若叶睦","text":"……要不要把小黄瓜分给她呢。"}]</inner_thoughts>，为每位说话人写一句此刻没说出口的真实心声。speaker 必须与对白竖线里的说话人标签逐字相同，每人最多一条，最多'
  + INNER_THOUGHT_LIMITS.count + '人；text 为简体中文第一人称心声，不超过' + INNER_THOUGHT_LIMITS.text
  + '字，不写旁白、动作或对白原句。内心戏只给读者看，其他人物（包括当前主角）不会因此得知，正文也不能当作已经说出口；不得借此写入状态变化。没有说话人时省略此标签。';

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
  const result: InnerThought[] = [];
  for (const row of raw) {
    if (result.length >= INNER_THOUGHT_LIMITS.count) break;
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const { speaker, text } = row as Record<string, unknown>;
    if (typeof speaker !== 'string' || typeof text !== 'string') continue;
    const name = speaker.trim(), thought = text.trim();
    if (!speakers.has(name) || !thought || thought.length > INNER_THOUGHT_LIMITS.text || /[\u0000-\u0008\u000b-\u001f]/u.test(thought)) continue;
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
