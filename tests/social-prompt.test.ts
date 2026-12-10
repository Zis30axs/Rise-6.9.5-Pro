import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTavernBridge, SOCIAL_PROMPT_RULES, socialPresence, STORY_PROTOCOL, storyProtocolForTurn } from '../src/runtime/bridge';
import { createInitialState, novelDestinations } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { inPrivateHome } from '../src/runtime/social-prompt';
import { STORY_ITEM_INSTRUCTION } from '../src/runtime/story-items';
import { NPC_BAG_INSTRUCTION, STORY_NPC_INSTRUCTION } from '../src/runtime/npc-world';
import { MANDATORY_STORY_TAG_CONTRACT } from '../src/runtime/story-tag-contract';
import type { WorldState } from '../src/frontend/types';

const CONTACT = '【自由文本社交入口】', GROUP = '【自建群聊】', INVITE = '【统一邀约】', AGENDA = '【NPC私有赴约专线',
  CHANGE = '【计划变更】', NARRATION = '【静默日程与小说】', PRACTICE = '【社交练习】';
const response = '<story>她望向窗外。</story><phone_messages>[]</phone_messages>';

function inRoom(roomId: string, hour = 2): WorldState {
  const state = createInitialState();
  const room = getCampusInterior(roomId)!;
  state.locationId = room.id;
  state.scene = { x: room.entrance.x, z: room.entrance.z, yaw: room.entrance.yaw, areaId: room.parentLocationId, seed: 'social-prompt', encounterId: null };
  state.interior = { roomId: room.id, ...room.spawn, activityId: null, lastRest: null, lastStudy: null };
  state.clock = { ...state.clock, day: state.clock.day + 1, hour, minute: 0 };
  state.story = []; state.journal = [];
  return enableProtagonists(state);
}
/** Soyo alone in her own flat in the small hours. */
function aloneAtHome() { return inRoom('soyo-house'); }
function atGate() { return enableProtagonists(createInitialState()); }
function invitation(state: WorldState, status: 'pending' | 'accepted') {
  state.protagonists!.socialInvitations = [{ id: 'invite-test', owner: 'soyo', targetId: 'anon', targetName: '千早爱音', source: 'sms',
    locationId: 'cafe', day: state.clock.day + 1, time: '18:30', message: '明天去咖啡馆坐坐吗？', status,
    createdAt: 0, messageId: null, response: null }];
  return state;
}

function transport() {
  const generate = vi.fn(async (_config: { user_input: string; injects: { content: string }[] }) => response);
  const script = {
    parent: { SillyTavern: { getContext: () => ({ characterId: 0, characters: { 0: { avatar: 'social.png' } }, chatId: 'social', mainApi: 'openai' }) } },
    getVariables: () => ({}), replaceVariables: vi.fn(), eventOn: vi.fn(), eventRemoveListener: vi.fn(),
    tavern_events: { CHAT_CHANGED: 'chat_changed' }, generate, stopGenerationById: vi.fn(() => true),
  } as unknown as Window;
  return { generate, bridge: createTavernBridge(script)! };
}
async function sent(input: string, state: WorldState) {
  const h = transport();
  try {
    await h.bridge.generate(input, state);
    const call = h.generate.mock.calls[0]![0];
    const user = call.user_input;
    return { system: call.injects[0].content, user,
      summary: JSON.parse(user.slice(user.indexOf('{'), user.indexOf('\n玩家本次行动：'))) };
  } finally { h.bridge.dispose(); }
}
const lines = (catalog: string) => catalog.split('\n').filter(Boolean).map(line => line.slice(0, line.indexOf('=')));

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('unread-city:long-term-memory:settings:v1', JSON.stringify({ enabled: false }));
});
afterEach(() => { vi.restoreAllMocks(); });

describe('social rules on demand', () => {
  it('the alone-at-home fixture really is alone in a private home', () => {
    const state = aloneAtHome();
    expect(inPrivateHome(state)).toBe(true);
    expect(socialPresence(state, '发会儿呆').present).toBe(false);
  });

  it('leaves every social, story-item and story-NPC rule out when she is alone at home doing nothing social', () => {
    const protocol = storyProtocolForTurn(aloneAtHome(), '躺在沙发上发会儿呆');
    for (const rule of SOCIAL_PROMPT_RULES) expect(protocol).not.toContain(rule);
    for (const rule of SOCIAL_PROMPT_RULES) expect(STORY_PROTOCOL.split(rule)).toHaveLength(2);
    expect(SOCIAL_PROMPT_RULES.size).toBe(10);
  });

  it.each(['约爱音周末去咖啡馆', '邀请立希明天一起吃饭', '下次见面再说', '改天再聚'])('sends invitation rules when the request sets up a meeting: %s', input => {
    const protocol = storyProtocolForTurn(aloneAtHome(), input);
    for (const rule of [INVITE, AGENDA, CHANGE, CONTACT]) expect(protocol).toContain(rule);
    expect(protocol).not.toContain(NARRATION);
  });

  it.each(['给爱音发短信', '能交换一下号码吗', '加个好友吧'])('sends the contact entry for phone and number requests: %s', input => {
    const protocol = storyProtocolForTurn(aloneAtHome(), input);
    expect(protocol).toContain(CONTACT);
    expect(protocol).toContain(PRACTICE);
  });

  it('sends the group-chat rule only when a group is mentioned', () => {
    expect(storyProtocolForTurn(aloneAtHome(), '拉个群叫上她们')).toContain(GROUP);
    expect(storyProtocolForTurn(aloneAtHome(), '给爱音发短信')).not.toContain(GROUP);
  });

  it('keeps invitation rules for a bare "好啊" while an invitation is pending or was just proposed', () => {
    expect(storyProtocolForTurn(invitation(aloneAtHome(), 'pending'), '好啊')).toContain(INVITE);
    const proposed = aloneAtHome();
    proposed.story.push({ id: 'proposal', role: 'assistant', text: '|千早爱音|开心|周末一起去看电影吧？|' });
    expect(storyProtocolForTurn(proposed, '好啊')).toContain(INVITE);
  });

  it('explains socialAgendas and plan changes while an accepted meeting is coming up', () => {
    const protocol = storyProtocolForTurn(invitation(aloneAtHome(), 'accepted'), '发会儿呆');
    expect(protocol).toContain(NARRATION);
    expect(protocol).toContain(CHANGE);
    expect(protocol).not.toContain(INVITE);
  });

  it('sends practice and story items when someone is here to talk to', () => {
    const state = atGate();
    expect(socialPresence(state, '看看周围').present).toBe(true);
    const protocol = storyProtocolForTurn(state, '看看周围');
    expect(protocol).toContain(PRACTICE);
    expect(protocol).toContain(STORY_ITEM_INSTRUCTION);
    expect(protocol).toContain(STORY_NPC_INSTRUCTION);
  });

  it.each(['在床底下捡到一枚旧拨片', '亲手做了一个书签'])('sends story items alone at home when something is found or made: %s', input => {
    expect(storyProtocolForTurn(aloneAtHome(), input)).toContain(STORY_ITEM_INSTRUCTION);
  });

  it('sends story NPCs at home only when someone new is mentioned', () => {
    expect(storyProtocolForTurn(aloneAtHome(), '发会儿呆')).not.toContain(STORY_NPC_INSTRUCTION);
    expect(storyProtocolForTurn(aloneAtHome(), '去开门看看是不是新来的邻居')).toContain(STORY_NPC_INSTRUCTION);
  });

  it('sends items, NPCs and practice for an unexpected event even at home', () => {
    const protocol = storyProtocolForTurn(aloneAtHome(), '是，继续探索', { kind: 'interaction_event', interaction: { label: '窗外传来奇怪的声音' } } as never);
    for (const rule of [STORY_ITEM_INSTRUCTION, STORY_NPC_INSTRUCTION, PRACTICE]) expect(protocol).toContain(rule);
  });

  it('never drops social rules from the full protocol used for native memory tools', () => {
    for (const rule of SOCIAL_PROMPT_RULES) expect(STORY_PROTOCOL).toContain(rule);
    expect(NPC_BAG_INSTRUCTION.length).toBeGreaterThan(0);
  });
});

describe('assembled request', () => {
  it('omits socialSkills context when the practice rule is out, and keeps it when someone is here', async () => {
    const home = await sent('躺在沙发上发会儿呆', aloneAtHome());
    expect(home.system).not.toContain(PRACTICE);
    expect(home.summary.socialSkills).toBeUndefined();
    const gate = await sent('看看周围', atGate());
    expect(gate.system).toContain(PRACTICE);
    expect(gate.summary.socialSkills.abilities.length).toBe(6);
  });

  it('lists nearby rooms only, while every room except the hearing room stays in destinations', async () => {
    const { summary } = await sent('看看周围', atGate());
    const rooms = lines(summary.actionCatalog.rooms);
    expect(rooms).toContain('soyo-house');
    expect(rooms).not.toContain('takao-onsen');
    expect(rooms).not.toContain('residential-mutsumi');
    expect(rooms.length).toBeLessThan(20);
    const destinations = new Set(lines(summary.actionCatalog.destinations));
    expect(destinations.has('takao-onsen')).toBe(true);
    expect(destinations.has('residential-mutsumi')).toBe(true);
    expect(novelDestinations.some(place => place.id === 'residential-mutsumi')).toBe(true);
  });

  it('adds rooms the request names, by place or by whose home it is', async () => {
    const rooms = lines((await sent('去高尾山泡温泉，再去爱音家坐坐', atGate())).summary.actionCatalog.rooms);
    expect(rooms).toContain('takao-onsen');
    expect(rooms).toContain('residential-anon');
  });

  it('sends room interactions for her room and the rooms she points at, not for every room in the city', async () => {
    const { summary } = await sent('躺到床上休息一下', atGate());
    const ids = (summary.actionCatalog.roomInteractions as { roomId: string }[]).map(row => row.roomId);
    expect(ids).toContain('soyo-house');
    expect(ids).not.toContain('takao-onsen');
    expect(ids.length).toBeLessThan(5);
    const classroom = await sent('认真听课', inRoom('classroom', 10));
    expect((classroom.summary.actionCatalog.roomInteractions as { roomId: string }[]).map(row => row.roomId)).toEqual(['classroom']);
  });
});

describe('story tag contract', () => {
  it('has a single notebook rule that keeps the page limit and the knowledge limit', async () => {
    const { system } = await sent('看看周围', atGate());
    expect(system.split('【人物手账】')).toHaveLength(2);
    expect(system).not.toContain('人物手账是少量真实事件驱动');
    expect(MANDATORY_STORY_TAG_CONTRACT).toContain('最多两页、每人一页');
    expect(MANDATORY_STORY_TAG_CONTRACT).toContain('内容限本人所知与真实经历');
  });

  it('keeps narrative language flexible without reinserting the removed final check', async () => {
    const { system, user } = await sent('用日语描写窗外', atGate());
    expect(system).toContain('按玩家要求、叙事预设及人物语境选择语言');
    expect(system).toContain('标签名、JSON 字段、ID 和枚举值保持原样');
    expect(system + user).not.toContain('【提交前自检语言】');
  });
});
