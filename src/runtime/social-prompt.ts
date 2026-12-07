import type { WorldState } from '../frontend/types';
import { activeProtagonist } from './protagonist-world';
import { socialAgendaContext } from './social-agenda';
import { protagonistHomeRooms } from './natural-interactions';
import { allHousings } from './majo-housing';

/**
 * Which social, story-item and story-NPC rules a story turn needs. Like
 * courtPromptPlan, this only decides what the model is told; every action is
 * still validated by the same backend rules whether or not its rule was sent.
 */
export interface SocialPromptPlan {
  /** Free-text contact entry: send_sms and exchange_contact. */
  contact: boolean;
  /** Player-built group chats. */
  groupChat: boolean;
  /** social_invite and the NPC agenda attached to it. */
  invite: boolean;
  /** social_agenda plan/revise/cancel. */
  agendaChange: boolean;
  /** Explains socialAgendas: only when there is an accepted plan to follow. */
  agendaNarration: boolean;
  /** social_skill practice and the socialSkills context. */
  practice: boolean;
  /** create_item. */
  storyItem: boolean;
  /** create_npc. */
  storyNpc: boolean;
  /** npc_give and npcBags. */
  npcBag: boolean;
}

export interface SocialPromptSignals {
  /** Someone the protagonist can talk to face to face right now. */
  present: boolean;
  /** npcBags would carry at least one person this turn. */
  npcBags: boolean;
  /** Text that reached the prompt from elsewhere this turn (prepared event, retrieved memory). */
  context?: string;
  kind?: string;
}

// Requests that set up, accept, move or cancel a meeting.
export const INVITE_REQUEST = /约|邀|一起去|一起来|一起吃|一起玩|一起逛|一起回|见面|碰头|碰面|聚会|聚餐|赴约|改天|改期|下次|周末|有空|有时间|放学后|明天见|到时候见|不见不散|invite|date/iu;
// Phone contact, SMS and exchanging numbers.
export const CONTACT_REQUEST = /联系方式|联系|号码|电话|好友|短信|消息|发信|回信|手机|微信|LINE|line|sms/u;
export const GROUP_REQUEST = /群/u;
// Something changing hands, being found or being made.
export const ITEM_REQUEST = /捡|拾|找到|找出|翻出|翻到|摸到|掏出|掉落|遗落|发现|收到|收下|礼物|送我|送给|递给|交给|拿到|得到|做了|做成|做好|制作|亲手|手工|烤|编织|折|画了|写了|纪念|带回|带走|物品|东西/u;
// A new person turning up.
export const NPC_REQUEST = /陌生|新同学|转学生|店员|服务员|路人|搭话|认识|结识|邻居|新来|新人|自我介绍|那个人|那位|有人/u;

const PRIVATE_HOMES: ReadonlySet<string> = new Set([
  ...Object.values(protagonistHomeRooms),
  ...allHousings.map(row => row.interiorId),
]);

/** Inside a private home: nobody new walks in unannounced. */
export function inPrivateHome(state: WorldState): boolean {
  const room = state.interior?.roomId ?? state.locationId;
  return PRIVATE_HOMES.has(room);
}

function recentStoryText(state: WorldState, rows: number): string {
  return state.story.slice(-rows).map(row => row.text).join('\n');
}

export function socialPromptPlan(state: WorldState, input: string, signals: SocialPromptSignals): SocialPromptPlan {
  const request = [input, signals.context ?? ''].join('\n');
  const owner = activeProtagonist(state);
  const recent = recentStoryText(state, 4);
  const pendingInvite = (state.protagonists?.socialInvitations ?? [])
    .some(row => row.owner === owner && row.status === 'pending');
  const agendas = socialAgendaContext(state).length > 0;
  const event = signals.kind === 'interaction_event';
  // An NPC may have proposed a meeting last turn; "好啊" then carries no keyword.
  const invite = INVITE_REQUEST.test(request) || pendingInvite || INVITE_REQUEST.test(recent);
  const contact = CONTACT_REQUEST.test(request) || invite;
  return {
    contact,
    groupChat: GROUP_REQUEST.test(request),
    invite,
    agendaChange: invite || agendas,
    agendaNarration: agendas,
    practice: signals.present || contact || event,
    storyItem: signals.present || event || ITEM_REQUEST.test(request),
    storyNpc: event || !inPrivateHome(state) || NPC_REQUEST.test(request),
    npcBag: signals.npcBags,
  };
}

export const FULL_SOCIAL_PLAN: SocialPromptPlan = Object.freeze({
  contact: true, groupChat: true, invite: true, agendaChange: true, agendaNarration: true,
  practice: true, storyItem: true, storyNpc: true, npcBag: true,
});
