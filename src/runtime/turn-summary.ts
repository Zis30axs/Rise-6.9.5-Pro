/** One fixed-format recap per story turn. The player may edit it; later prompts read it instead of old prose. */
export const TURN_SUMMARY_LIMIT = 200;
/** The newest story turns are always sent as full prose; older ones fall back to their summary. */
export const TURN_SUMMARY_RAW_TURNS = 4;

export const TURN_SUMMARY_INSTRUCTION =
  '【本轮总结】剧情回合追加 <turn_summary>本轮总结</turn_summary>，简体中文纯文本，60–150字，最多' + TURN_SUMMARY_LIMIT + '字符，单行五段，以全角｜分隔：时间地点｜主角行动｜人物及交流结果｜状态变化（无则写无变化）｜待办（无则写无）。只总结本轮主角实际经历，不写旁线秘密或推测。历史 summary 用于承接。';

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/gu;

/** Model output: a bad or missing summary never costs the player the turn. Overlong text is cut. */
export function normalizeTurnSummary(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const text = raw.replace(CONTROL, '').replace(/\s+/gu, ' ').trim();
  if (!text) return undefined;
  return text.length > TURN_SUMMARY_LIMIT ? text.slice(0, TURN_SUMMARY_LIMIT).trimEnd() : text;
}

/** Saved entries are strict: whatever is here was normalized when committed or edited. */
export function parseSavedTurnSummary(raw: unknown, path: string): string {
  if (typeof raw !== 'string' || !raw.trim() || raw !== raw.trim() || raw.length > TURN_SUMMARY_LIMIT || /[\u0000-\u001f]/u.test(raw)) {
    throw new Error(`存档字段无效：${path}`);
  }
  return raw;
}

/** Repeated in the user turn of story requests only; other tasks have no turn to summarize. */
export const TURN_SUMMARY_REMINDER = '本轮是剧情回合：在 </phone_messages> 之后还必须输出一次 <turn_summary>五段式本轮总结</turn_summary>，不超过' + TURN_SUMMARY_LIMIT + '字。';
