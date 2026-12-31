import type { NovelSegment } from './novel-dialogue';

export interface NovelPortraitFocus {
  /** Keep the last identifiable character, never the crowd's made-up identity. */
  speaker: string;
  emotion: string;
  dimmed: boolean;
}

const narrationSpeakers = new Set(['', '旁白', '叙述', 'narrator', '你的行动']);

/** Group/anonymous labels are dialogue speakers, but never portrait identities. */
export function isUnidentifiedNovelSpeaker(speaker: string): boolean {
  const name = speaker.trim();
  return /^(?:群众|人群|众人|大家|人们|路人们|观众|观众们|围观者|旁观者|学生们|客人们|路人|陌生人|某人|有人|不明声音|未知声音|匿名声音|未知说话人|不明说话人|人群中有人|人群中的声音|人群里的声音|远处的声音|台下观众|围观群众|路人[甲乙丙丁]|[?？]{2,})$/.test(name);
}

function visiblePortrait(
  segment: NovelSegment,
  protagonist: string,
  recognizes: (speaker: string) => boolean,
): Omit<NovelPortraitFocus, 'dimmed'> | null {
  const speaker = segment.speaker.trim();
  if (narrationSpeakers.has(speaker)) return { speaker: protagonist, emotion: '平静' };
  if (isUnidentifiedNovelSpeaker(speaker) || !recognizes(speaker)) return null;
  return { speaker, emotion: segment.emotion };
}

/**
 * Select from the actual reading position, not a sticky last-emitted portrait:
 * stepping backward through anonymous lines must not pick a future speaker.
 */
export function novelPortraitFocus(
  rows: readonly NovelSegment[],
  cursor: number,
  protagonist: string,
  recognizes: (speaker: string) => boolean,
): NovelPortraitFocus {
  const current = rows[cursor];
  if (!current) return { speaker: protagonist, emotion: '平静', dimmed: false };
  const direct = visiblePortrait(current, protagonist, recognizes);
  if (direct) return { ...direct, dimmed: false };
  for (let index = cursor - 1; index >= 0; index--) {
    const previous = visiblePortrait(rows[index]!, protagonist, recognizes);
    if (previous) return { ...previous, dimmed: true };
  }
  return { speaker: protagonist, emotion: '平静', dimmed: true };
}

export interface NovelStageSlot {
  speaker: string;
  emotion: string;
  speaking: boolean;
}

/**
 * Silent Stable-Side LRU multi-character stage resolver.
 * Keeps up to `maxSlots` (2 on standard viewports, 3 on wide desktop) identifiable
 * speakers pinned to stable horizontal slots without exposing rotation chrome.
 */
export function resolveNovelStageSlots(
  rows: readonly NovelSegment[],
  cursor: number,
  protagonist: string,
  recognizes: (speaker: string) => boolean,
  maxSlots: 1 | 2 | 3 = 2,
): NovelStageSlot[] {
  const focus = novelPortraitFocus(rows, cursor, protagonist, recognizes);
  if (maxSlots <= 1) {
    return [{ speaker: focus.speaker, emotion: focus.emotion, speaking: !focus.dimmed }];
  }

  const slots: (NovelStageSlot | null)[] = Array.from({ length: maxSlots }, () => null);
  const lastSeen = new Map<string, number>();

  const end = Math.min(cursor, rows.length - 1);
  for (let i = 0; i <= end; i++) {
    const hit = visiblePortrait(rows[i]!, protagonist, recognizes);
    if (!hit) continue;
    lastSeen.set(hit.speaker, i);
    const existingIdx = slots.findIndex(slot => slot?.speaker === hit.speaker);
    if (existingIdx !== -1) {
      slots[existingIdx] = { speaker: hit.speaker, emotion: hit.emotion, speaking: false };
      continue;
    }
    const emptyIdx = slots.findIndex(slot => slot === null);
    if (emptyIdx !== -1) {
      slots[emptyIdx] = { speaker: hit.speaker, emotion: hit.emotion, speaking: false };
      continue;
    }
    // Evict least-recently-spoken slot (never evicting protagonist if possible)
    let evictIdx = 0;
    let oldest = Infinity;
    for (let sIdx = 0; sIdx < slots.length; sIdx++) {
      const sp = slots[sIdx]!.speaker;
      const seenAt = lastSeen.get(sp) ?? -1;
      const penalty = sp === protagonist ? 1e9 : 0;
      if (seenAt + penalty < oldest) {
        oldest = seenAt + penalty;
        evictIdx = sIdx;
      }
    }
    slots[evictIdx] = { speaker: hit.speaker, emotion: hit.emotion, speaking: false };
  }

  const active = slots.filter((slot): slot is NovelStageSlot => slot !== null);
  if (!active.length) {
    return [{ speaker: focus.speaker, emotion: focus.emotion, speaking: !focus.dimmed }];
  }
  return active.map(slot => ({
    ...slot,
    speaking: !focus.dimmed && slot.speaker === focus.speaker,
  }));
}


export interface NovelReadingStage {
  entryId: string;
  viewpoint: string;
  slots: NovelStageSlot[];
}

/** A stage belongs to a contiguous portion of one entry and viewpoint, never
 * the rest of the save. Normalize aliases before assigning physical slots. */
export function resolveNovelReadingStage(
  rows: readonly (NovelSegment & { entryId: string; viewpoint: string })[],
  cursor: number,
  recognizes: (speaker: string) => boolean,
  canonicalize: (speaker: string, viewpoint: string) => string,
  maxSlots: 1 | 2 | 3 = 2,
): NovelReadingStage | null {
  const current = rows[cursor];
  if (!current) return null;
  const { entryId, viewpoint } = current;
  let start = cursor;
  while (start > 0 && rows[start - 1]?.entryId === entryId && rows[start - 1]?.viewpoint === viewpoint) start--;
  const protagonist = canonicalize(viewpoint, viewpoint) || viewpoint;
  const normalized = rows.slice(start, cursor + 1).map(row => {
    const name = row.speaker.trim();
    if (narrationSpeakers.has(name) || isUnidentifiedNovelSpeaker(name)) return row;
    const canonical = canonicalize(name, viewpoint);
    return { ...row, speaker: canonical && (recognizes(name) || recognizes(canonical) || canonical === protagonist) ? canonical : name };
  });
  const slots = resolveNovelStageSlots(normalized, normalized.length - 1, protagonist,
    name => name === protagonist || recognizes(name), maxSlots);
  // Narration does not make either actor speak, and anonymous voices stay dim.
  if (slots.length > 1 && narrationSpeakers.has(current.speaker.trim())) {
    return { entryId, viewpoint, slots: slots.map(slot => ({ ...slot, speaking: false })) };
  }
  return { entryId, viewpoint, slots };
}

/** Size the actual game shell, not the outer browser or Tavern viewport. */
export function novelStageCapacity(width: number, height: number): 1 | 2 | 3 {
  if (height > 0 && height <= 490 && width >= 516) return 1;
  return width >= 1080 ? 3 : 2;
}
