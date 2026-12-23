import { PHONE_BUBBLE_BREAK, PHONE_REPLY_MAX_PARTS, readPhoneReplyBody } from './phone-message-body';
import { EXTRA_GROUP_STICKER_PACKS } from './group-sticker-packs';

interface GroupStickerSet {
  id: string;
  name: string;
  stickers: readonly { id: string; label: string }[];
}
interface GroupStickerPack {
  id: string;
  name: string;
  sets: readonly GroupStickerSet[];
}

/** Stable built-in group sticker IDs. No URLs or image bytes are stored in chat saves. */
const classic = [
  { id: 'anon', name: '千早爱音', stickers: [
    { id: 'mygo-anon-01', label: '得意' },
    { id: 'mygo-anon-02', label: '慌张' },
    { id: 'mygo-anon-03', label: '期待' },
    { id: 'mygo-anon-04', label: '戴眼镜' },
  ] },
  { id: 'taki', name: '椎名立希', stickers: [
    { id: 'mygo-taki-01', label: '生气看手机' },
    { id: 'mygo-taki-02', label: '凝视' },
    { id: 'mygo-taki-03', label: '汗颜吐槽' },
    { id: 'mygo-taki-04', label: '打工不爽' },
  ] },
  { id: 'rana', name: '要乐奈', stickers: [
    { id: 'mygo-rana-01', label: '趴桌' },
    { id: 'mygo-rana-02', label: '钻被窝疑惑' },
    { id: 'mygo-rana-03', label: '拎琴盒' },
    { id: 'mygo-rana-04', label: '抹茶芭菲' },
  ] },
  { id: 'soyo', name: '长崎素世', stickers: [
    { id: 'mygo-soyo-01', label: '大哭' },
    { id: 'mygo-soyo-02', label: '生气' },
    { id: 'mygo-soyo-03', label: '侧目' },
    { id: 'mygo-soyo-04', label: '躺平看手机' },
  ] },
  { id: 'tomori', name: '高松灯', stickers: [
    { id: 'mygo-tomori-01', label: '抱膝' },
    { id: 'mygo-tomori-02', label: '慌张' },
    { id: 'mygo-tomori-03', label: '写笔记' },
    { id: 'mygo-tomori-04', label: '脸红创可贴' },
  ] },
] as const;


export const GROUP_STICKER_PACKS: readonly GroupStickerPack[] = [
  { id: 'classic', name: 'MyGO 经典', sets: classic },
  ...EXTRA_GROUP_STICKER_PACKS,
];

const GROUP_STICKER_SETS = GROUP_STICKER_PACKS.flatMap(pack => pack.sets);
export const groupStickerToken = (name: string, label: string) => `[${name}_${label}]`;
export const GROUP_STICKER_TOKENS = GROUP_STICKER_SETS.flatMap(set =>
  set.stickers.map(sticker => groupStickerToken(set.name, sticker.label)));
const sharedSuggestions = ['[千早爱音_期待]', '[丰川祥子_打call]', '[长崎素世_侧目]'];
/** Private prompts get a small selection; the UI still recognizes the whole library. */
export function phoneStickerSuggestions(actorName?: string): readonly string[] {
  const own = actorName ? GROUP_STICKER_TOKENS.filter(token => token.startsWith('[' + actorName + '_')).slice(0, 8) : [];
  return [...new Set([...own, ...sharedSuggestions.filter(token => GROUP_STICKER_TOKENS.includes(token))])];
}
type StickerPart = { kind: 'sticker'; id: string; label: string };
type MessagePart = StickerPart | { kind: 'text'; text: string };
const byToken = new Map<string, StickerPart>();
for (const set of GROUP_STICKER_SETS) for (const sticker of set.stickers) {
  const part = { kind: 'sticker' as const, id: sticker.id, label: `${set.name} · ${sticker.label}` };
  byToken.set(`${set.name}_${sticker.label}`, part);
  if (set.id === 'soyo') byToken.set(`长崎爽世_${sticker.label}`, part);
}

/** Only known markers on their own lines render as images. A label never supplies the sender. */
export function groupMessageParts(text: string): MessagePart[] {
  const parts: MessagePart[] = [];
  let prose: string[] = [];
  function flush() {
    if (prose.some(line => line.trim())) parts.push({ kind: 'text', text: prose.join('\n') });
    prose = [];
  }
  for (const line of text.split(/\r?\n/)) {
    const match = /^(?:npc_\d+[:：][ \t]*)?\[([^\[\]\r\n]+)\]$/i.exec(line.trim());
    const sticker = match && byToken.get(match[1]!);
    if (sticker) { flush(); parts.push(sticker); } else prose.push(line);
  }
  flush();
  return parts.length ? parts : [{ kind: 'text', text }];
}

export function phoneMessageBubbles(text: string): MessagePart[] {
  return text.split(PHONE_BUBBLE_BREAK).filter(part => part.trim()).flatMap(groupMessageParts);
}

/** Some senders return a separate stickers array. Keep one receipt and the existing bubble limit. */
export function readReplyWithStickers(fields: Record<string, unknown>, max: number, allowSilence: boolean): string | null {
  if (!Object.hasOwn(fields, 'stickers')) return readPhoneReplyBody(fields, max, allowSilence);
  const stickers = fields.stickers;
  if (!Array.isArray(stickers) || stickers.length > PHONE_REPLY_MAX_PARTS ||
      stickers.some(s => typeof s !== 'string' || !GROUP_STICKER_TOKENS.includes(s))) {
    throw new Error('短信表情包无效。');
  }
  if (!stickers.length) return readPhoneReplyBody(fields, max, allowSilence);
  const imageOnly = !Object.hasOwn(fields, 'text') && (!Object.hasOwn(fields, 'messages') ||
    (Array.isArray(fields.messages) && fields.messages.length === 0));
  const text = imageOnly ? '' : readPhoneReplyBody(fields, max, false)!;
  const parts = text ? text.split(PHONE_BUBBLE_BREAK) : [];
  const lines = new Set(text.split(/\r?\n/).map(line => line.trim()));
  parts.push(...stickers.filter(token => !lines.has(token)));
  // Three text messages plus a sticker: join adjacent prose, never hide an image in prose.
  const prose = (part: string) => groupMessageParts(part).every(p => p.kind === 'text');
  for (let i = parts.length - 1; i > 0 && parts.length > PHONE_REPLY_MAX_PARTS; --i) {
    if (prose(parts[i]!) && prose(parts[i-1]!)) parts.splice(i-1, 2, parts[i-1]! + '\n' + parts[i]!);
  }
  const body = readPhoneReplyBody({ messages: parts }, max, false)!;
  if (phoneMessageBubbles(body).length > PHONE_REPLY_MAX_PARTS) throw new Error('短信气泡过多。');
  return body;
}

export function groupMessagePreview(text: string): string {
  return phoneMessageBubbles(text).map(part => part.kind === 'sticker' ? '[表情包]' : part.text).join(' ');
}
