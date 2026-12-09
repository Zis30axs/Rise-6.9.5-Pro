export const PHONE_REPLY_MAX_PARTS = 3;
export const PHONE_BUBBLE_BREAK = /\r?\n[\t ]*\r?\n(?:[\t ]*\r?\n)*/;
const forbiddenControls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/;

/** Keep one save/receipt and one reply transaction, using blank lines as the
 * durable boundary between bubbles. No extra IDs, timestamps, or unread effects. */
export function readPhoneReplyBody(fields: Record<string, unknown>, max: number, allowSilence: boolean): string | null {
  const hasText = Object.hasOwn(fields, 'text');
  const hasParts = Object.hasOwn(fields, 'messages');
  if (hasText === hasParts) throw new Error('短信回复字段不正确。');
  if (hasText && fields.text === null && allowSilence) return null;
  const parts: unknown = hasParts ? fields.messages : [fields.text];
  if (!Array.isArray(parts) || parts.length < 1 || parts.length > PHONE_REPLY_MAX_PARTS ||
      parts.some(part => typeof part !== 'string' || !part.trim() || forbiddenControls.test(part))) {
    throw new Error('短信回复字段不正确。');
  }
  const text = (parts as string[]).map(part => hasParts
    ? part.trim().replace(new RegExp(PHONE_BUBBLE_BREAK, 'g'), '\n')
    : part.trim()).join('\n\n');
  if (text.length > max) throw new Error('短信内容无效。');
  return text;
}
