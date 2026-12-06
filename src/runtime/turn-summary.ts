/** One fixed-format recap per story turn. The player may edit it; later prompts read it instead of old prose. */
export const TURN_SUMMARY_LIMIT = 200;
/** The newest story turns are always sent as full prose; older ones fall back to their summary. */
export const TURN_SUMMARY_RAW_TURNS = 4;

export const TURN_SUMMARY_INSTRUCTION =
  '【本轮总结】每个剧情回合都必须在 phone_messages 之后输出一次 <turn_summary>本轮总结</turn_summary>。内容是简体中文纯文本，60–150字，最多'
  + TURN_SUMMARY_LIMIT + '字，固定按五段写成一行，用全角竖线“｜”分隔：时间与地点｜当前主角做了什么｜在场人物与关键对话的结果｜金钱、物品、关系或状态的变化（没有就写“无变化”）｜留待之后的事（没有就写“无”）。'
  + '只写本轮 <story> 与 <story_continue> 中真实发生、且已由程序结算的内容；不写旁线秘密、不补写剧情、不写推测，不用 JSON、列表、换行或对白竖线标签。'
  + 'recentStory 与 worldContinuity 里只给出 summary 的回合，是该回合的总结（玩家可能改过）；承接时以 summary 为准，不要据此重复执行或补写当时的行动。';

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
