import type { WorldState } from '../frontend/types';
import { STATE_LIMITS, parseState } from './model';
import type { ProtagonistId } from './dual-protagonists';
import { npcPhoneView, type NpcTextMessage } from './npc-phone';
import { residentById } from './npc-cast';
import { capturePhoneStage, type PhoneStageSnapshot } from './phone-stage';
import { activeProtagonist, enableProtagonists, personState, protagonistNames } from './protagonist-world';

export const PHONE_SCENE_PREFIX = 'phone-scene:';

/** Stable, bounded save IDs even for long group-message responder IDs. */
export function phoneSceneId(messageId: string): string {
  const clean = messageId.replace(/[^A-Za-z0-9._:-]/g, '_');
  if ((PHONE_SCENE_PREFIX + clean).length <= 100) return PHONE_SCENE_PREFIX + clean;
  let hash = 2166136261;
  for (let i = 0; i < messageId.length; i++) hash = Math.imul(hash ^ messageId.charCodeAt(i), 16777619) >>> 0;
  return PHONE_SCENE_PREFIX + clean.slice(0, 70) + ':' + hash.toString(16).padStart(8, '0');
}

const emotions = new Set(['平静', '开心', '难过', '生气', '惊讶', '害羞', '思考', '严肃', '安心']);
function phoneSceneEmotion(tone: string): string {
  if (emotions.has(tone)) return tone;
  if (/sad|cry|tear|sorrow/i.test(tone)) return '难过';
  if (/angry|rage|furious/i.test(tone)) return '生气';
  if (/surpris|shock|startl/i.test(tone)) return '惊讶';
  if (/whisper|sweet|blush|shy|embarrass/i.test(tone)) return '害羞';
  if (/confiden|cheer|happy|laugh|joy|smil/i.test(tone)) return '开心';
  if (/think|ponder|hesitat/i.test(tone)) return '思考';
  if (/possess|serious|stern|firm|cold/i.test(tone)) return '严肃';
  if (/relief|reassur|calm/i.test(tone)) return '安心';
  return '平静';
}

/** Retain the authored prose, but translate old inline TTS cues into portrait
 * dialogue rows. Remove a preceding duplicate quotation rather than showing it
 * twice. This conversion does not produce world actions or NPC knowledge.
 */
export function phoneSceneToNovel(raw: string): string {
  let written = '', cursor = 0;
  for (const match of raw.matchAll(/<tts>([^<>]*)<\/tts>/gi)) {
    written += raw.slice(cursor, match.index);
    cursor = match.index! + match[0].length;
    const parts = match[1]!.split('|');
    if (parts.length !== 3) { written += match[1]; continue; }
    const [speakerRaw, toneRaw, speechRaw] = parts;
    const speaker = speakerRaw!.trim(), speech = speechRaw!.trim();
    if (!speaker || !speech || speaker.length > 40 || speech.includes('|') || /[\r\n|]/.test(speaker)) {
      written += speech; continue;
    }
    const previousRow = /\|([^|\r\n]{1,40})\|([^|\r\n]{1,30})\|([^|\r\n]+)\|\s*$/.exec(written);
    if (previousRow && previousRow[1]!.trim() === speaker && previousRow[3]!.trim() === speech) continue;
    const quoted = /[“「『"']([^“”「」『』"'\r\n]{1,1000})[”」』"']\s*$/.exec(written);
    if (quoted && quoted[1]!.trim() === speech) written = written.slice(0, quoted.index);
    written += '\n|' + speaker + '|' + phoneSceneEmotion(toneRaw!.trim()) + '|' + speech + '|\n';
  }
  return (written + raw.slice(cursor)).trim();
}

/** Exclude on-demand SMS perspectives from the normal protagonist story feed. */
export function mainStoryEntries(entries: WorldState['story']): WorldState['story'] {
  return entries.filter(entry => !(entry.role === 'assistant' && entry.id.startsWith(PHONE_SCENE_PREFIX)));
}

function silentResponders(row: Pick<NpcTextMessage, 'responsePlan' | 'responderId' | 'status'>): string[] {
  if (row.responsePlan) return row.responsePlan.filter(member => member.status === 'silent').map(member => member.id);
  return row.status === 'silent' && row.responderId ? [row.responderId] : [];
}

function silentSceneId(sourceId: string, actorId: string): string {
  return phoneSceneId('silent:' + sourceId + ':' + actorId);
}

export interface PhonePerspective { messageId: string; storyId: string; viewpoint: string }
/** Old stories were saved without a location. Reuse the sender identity, but never invent a past room. */
export function phoneStageForEntry(state:WorldState,entry:WorldState['story'][number]):PhoneStageSnapshot|null {
  const owner=activeProtagonist(state);
  if(!entry.id.startsWith(PHONE_SCENE_PREFIX)||entry.role!=='assistant')return null;
  const unknown=(actorId:string,at:number):PhoneStageSnapshot=>entry.phoneStage?.actorId===actorId?entry.phoneStage:{actorId,at,locationId:null,kind:'unknown',coords:null,outfitId:null,category:null};
  const dual=state.protagonists?.conversations?.find(row=>row.to===owner&&row.replyTo&&phoneSceneId(row.id)===entry.id);
  if(dual)return unknown(dual.from,dual.at);
  for(const row of state.protagonists?.npcPhone?.messages??[]){
    if(row.owner!==owner)continue;
    if(row.direction==='incoming'&&row.replyTo&&phoneSceneId(row.id)===entry.id)return unknown(row.speakerId,row.at);
    if(row.direction==='outgoing')for(const actor of silentResponders(row))if(silentSceneId(row.id,actor)===entry.id)return unknown(actor,row.at);
  }
  return null;
}

export function savedPhonePerspectives(state: WorldState, owner: ProtagonistId, social = npcPhoneView(state, owner)): PhonePerspective[] {
  const saved = new Set(personState(state, owner).story
    .filter(row => row.role === 'assistant' && row.id.startsWith(PHONE_SCENE_PREFIX)).map(row => row.id));
  const links: PhonePerspective[] = [];
  if (!saved.size) return links;
  for (const row of state.protagonists?.conversations ?? []) {
    if (row.to !== owner || !row.replyTo) continue;
    const storyId = phoneSceneId(row.id);
    if (saved.has(storyId)) links.push({ messageId: row.id, storyId, viewpoint: protagonistNames[row.from] });
  }
  for (const row of social.messages) {
    if (row.owner !== owner) continue;
    if (row.direction === 'incoming' && row.replyTo) {
      const storyId = phoneSceneId(row.id);
      if (saved.has(storyId)) links.push({ messageId: row.id, storyId, viewpoint: row.speakerName });
    } else if (row.direction === 'outgoing') {
      for (const actorId of silentResponders(row)) {
        const storyId = silentSceneId(row.id, actorId);
        if (!saved.has(storyId)) continue;
        const viewpoint = residentById(actorId)?.name ?? social.contacts.find(c => c.id === actorId)?.name ?? '对方';
        links.push({ messageId: row.id, storyId, viewpoint });
      }
    }
  }
  return links;
}

/** A spoken scene belongs to an incoming reply. A silent scene belongs to
 * the outgoing SMS and one recipient's committed decision to stay silent.
 */
export function appendPhoneReplyScene(state: WorldState, messageId: string, rawScene: string, silentActor?: string): WorldState {
  if (!rawScene.trim()) return state;
  const next = enableProtagonists(state), owner = activeProtagonist(next);
  const npcMessage = next.protagonists?.npcPhone?.messages.find(row => row.id === messageId && row.owner === owner);
  let sceneId = phoneSceneId(messageId);
  let actorId: string|undefined;
  if (silentActor !== undefined) {
    if (npcMessage?.direction !== 'outgoing' || !silentResponders(npcMessage).includes(silentActor))
      throw new Error('这段视角没有对应的人物或短信。');
    sceneId = silentSceneId(messageId, silentActor); actorId=silentActor;
  } else {
    const fromProtagonist = next.protagonists?.conversations?.find(row =>
      row.id === messageId && row.to === owner && row.replyTo !== null);
    if (!fromProtagonist && !(npcMessage?.direction === 'incoming' && npcMessage.replyTo))
      throw new Error('离屏剧情未对应当前主角真实收到的短信。');
    actorId=fromProtagonist?.from??npcMessage?.speakerId;
  }
  const text = phoneSceneToNovel(rawScene);
  if (!text || text.length > STATE_LIMITS.storyText || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))
    throw new Error('短信后的小说正文无效或过长。');
  const previous = next.story.find(row => row.id === sceneId);
  if (previous) {
    if (previous.role !== 'assistant' || previous.text !== text) throw new Error('离屏剧情记录 ID 冲突。');
    return next;
  }
  // Captured at the moment of the reply, independently of the model text.
  const phoneStage=actorId?capturePhoneStage(next,actorId):undefined;
  next.story.push({ id: sceneId, role: 'assistant', text, ...(phoneStage?{phoneStage}:{}) });
  next.story = next.story.slice(-STATE_LIMITS.story);
  return parseState(next);
}

/** Attach this extra only when it can be linked and saved. The committed
 * reply or decision is authoritative even when an optional scene is unusable. */
export function withOptionalPhoneReplyScene(
  answered: WorldState, messageId: string | undefined, sceneText: string | undefined, silentActor?: string,
): WorldState {
  if (!messageId || !sceneText) return answered;
  try { return appendPhoneReplyScene(answered, messageId, sceneText, silentActor); }
  catch { return answered; }
}
