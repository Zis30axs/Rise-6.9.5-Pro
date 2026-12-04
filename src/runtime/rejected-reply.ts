/**
 * A model reply the program refused, kept so the player can correct it.
 *
 * `reparse` re-runs exactly the checks the original reply failed. It never
 * relaxes them: an edited reply is accepted only when it would have been
 * accepted had the model written it that way.
 */
export class RejectedReplyError<T = unknown> extends Error {
  constructor(
    message: string,
    /** The model's original text; empty when nothing usable came back. */
    readonly raw: string,
    readonly reparse: (text: string) => T,
  ) {
    super(message);
    this.name = 'RejectedReplyError';
  }
}

/** A later check (after parsing) can still refuse an accepted reply; keep its source for editing. */
export interface ReplySource<T = unknown> {
  raw: string;
  reparse(text: string): T;
}

const sources = new WeakMap<object, ReplySource>();

export function rememberReplySource<T extends object>(reply: T, source: ReplySource<T>): T {
  sources.set(reply, source as ReplySource);
  return reply;
}

export function replySource<T>(reply: T): ReplySource<T> | undefined {
  return reply && typeof reply === 'object' ? sources.get(reply) as ReplySource<T> | undefined : undefined;
}

/** Plain text of a provider response, for showing in the editor. */
export function replyText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === undefined || value === null) return '';
  try { return JSON.stringify(value, null, 2) ?? ''; } catch { return ''; }
}

export const PHONE_TEXT_LIMIT = 16000;

/** The same bound the bridge applies to isolated phone generations. */
export function checkPhoneText(value: unknown): string {
  if (typeof value !== 'string' || value.length > PHONE_TEXT_LIMIT) throw new Error('返回内容无效。');
  return value;
}
