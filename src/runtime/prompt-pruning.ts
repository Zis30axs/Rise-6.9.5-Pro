import { TURN_SUMMARY_RAW_TURNS } from './turn-summary';

/** 
 * Regex pruning is deliberately limited to known generated-variable wrappers.
 * Do not regex-strip natural-language story or user input, and do not mutate
 * the authoritative unread_city save. Every generation receives a self-contained
 * bounded projection because Tavern mode uses max_chat_history: 0.
 */
export const PROMPT_CONTEXT_LIMITS = {
  journalEntries: 100,
  journalText: 1000,
  phoneMessages: 8,
  phoneText: 280,
  calendarEntries: 12,
  notifications: 6,
  mainCharacters: 16,
  mainCharacterSummary: 350,
} as const;

// Both patterns require a recognisable, balanced wrapper. Ordinary quotes,
// JSON embedded in prose, dialogue tags and the player's request are untouched.
const MACHINE_TAG = /<unread_city_(state|variables)>[\s\S]*?<\/unread_city_\1>/gi;
const MACHINE_FENCE = /```(?:unread_city_state|unread_city_variables)[ \t]*\r?\n[\s\S]*?\r?\n```/gi;

export function pruneVariableEcho(savedText: string): string {
  return savedText.replace(MACHINE_TAG, '').replace(MACHINE_FENCE, '')
    .replace(/\n{3,}/g, '\n\n').trim();
}

export interface PromptJournal { id: string; at: string; text: string }
export interface PromptStory { role: 'user' | 'assistant'; text: string; returnStory?: string; summary?: string }
/** A recent turn keeps its prose; an older turn with a saved summary is sent as that summary alone. */
export type PromptStoryRow = { role: 'user' | 'assistant'; text: string; summary?: undefined } | { role: 'assistant'; summary: string; text?: undefined };
export interface PromptPhone { npcId: string; text: string; read: boolean; at: string }

export function selectPromptJournal(rows: readonly PromptJournal[], excludedIds: ReadonlySet<string> = new Set()): PromptJournal[] {
  const seen = new Set<string>(excludedIds);
  const newest: PromptJournal[] = [];
  for (const row of [...rows].reverse()) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    const text = pruneVariableEcho(row.text).slice(0, PROMPT_CONTEXT_LIMITS.journalText);
    if (!text) continue;
    newest.push({ id: row.id, at: row.at, text });
    if (newest.length === PROMPT_CONTEXT_LIMITS.journalEntries) break;
  }
  return newest.reverse();
}

/** Send every saved foreground turn of the current protagonist, in order.
 * The newest `rawTurns` turns keep the original prose and any later foreground
 * continuation intact. Older replies that carry a summary are sent as that
 * summary only, and the player input they answered is folded into it.
 * Replies without a summary keep their prose, so nothing is silently lost.
 * otherSideBeats remain separate private evidence, never appended here.
 * Save retention is governed independently by the WorldState schema.
 */
export function selectPromptStory(rows: readonly PromptStory[], rawTurns = TURN_SUMMARY_RAW_TURNS): PromptStoryRow[] {
  // Index of the first row that must stay verbatim: the user input opening the Nth newest turn.
  let cut = rows.length;
  for (let index = rows.length - 1, turns = 0; index >= 0 && turns < rawTurns; index--) {
    if (rows[index]!.role === 'user') { cut = index; turns++; }
    else if (index === 0 || rows[index - 1]!.role !== 'user') cut = index;
  }
  const result: PromptStoryRow[] = [];
  rows.forEach((row, index) => {
    if (index < cut) {
      const next = rows[index + 1];
      if (row.role === 'user' && next?.role === 'assistant' && next.summary && index + 1 < cut) return;
      if (row.role === 'assistant' && row.summary) { result.push({ role: 'assistant', summary: row.summary }); return; }
    }
    const beginning = pruneVariableEcho(row.text);
    const resumed = row.role === 'assistant' && row.returnStory
      ? pruneVariableEcho(row.returnStory) : '';
    const tail = resumed ? '\n【回到当前视角后已经发生的正文】\n' + resumed : '';
    const text = beginning + tail;
    if (text) result.push({ role: row.role, text });
  });
  return result;
}

export function selectPromptPhone(rows: readonly PromptPhone[]): PromptPhone[] {
  // Keep the latest records as well as the unread ones, but never infer that
  // a received message has been read by the current protagonist.
  const latest = rows.slice(-PROMPT_CONTEXT_LIMITS.phoneMessages);
  return latest.map(row => ({
    npcId: row.npcId, text: pruneVariableEcho(row.text).slice(0, PROMPT_CONTEXT_LIMITS.phoneText),
    read: row.read, at: row.at,
  })).filter(row => row.text);
}

/** Only retrieval switches, never executable action decisions. */
export function promptTopicHints(input: string) {
  return {
    study: /学习|上课|课程|学部|学分|课堂|作业|研讨|实验|下课|食堂|社团|读书|专业|考试|复习|图书馆|教室|书店|课表|学科|study|class|school/i.test(input),
    shopping: /买|购物|超市|商店|便利店|外卖|点餐|食物|饮料|用餐|打包|食堂|咖啡|购买|饿|渴|吃|喝|点一|来一|拿一|想要一|饮品|零食|药品|价格|价钱|多少钱|售价|shop|food|delivery/i.test(input),
    room: /进入|房间|宿舍|教室|办公室|室内|物品|书架|床|课桌|门|互动|interact|room/i.test(input),
  };
}
