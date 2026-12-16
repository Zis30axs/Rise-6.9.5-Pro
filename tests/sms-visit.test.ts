import { describe, expect, it } from 'vitest';
import { createInitialState, parseState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { applySocialInvitationReply, type SocialInvitation } from '../src/runtime/natural-interactions';
import { parsePhoneReplyWithScene, phoneReplyProtocol } from '../src/runtime/phone-reply';
import { residentSocialAgendaPresence, settleSocialAgendas, socialMinute } from '../src/runtime/social-agenda';
import { worldScenePeople, worldScenePresence } from '../src/runtime/world-presence';

function pending() {
  const seed = createInitialState();
  seed.clock = { day: 1, hour: 17, minute: 20 };
  const state = parseState(enableProtagonists(seed));
  const invite: SocialInvitation = {
    id: 'sms-visit', owner: 'soyo', targetId: 'bang-mutsumi', targetName: '若叶睦',
    source: 'sms', locationId: 'cafe', day: 1, time: '17:30', message: '来聊聊天吧。',
    createdAt: socialMinute(state), status: 'pending', messageId: 'npc:sms-visit', response: null,
  };
  state.protagonists!.socialInvitations = [invite];
  return state;
}
const row = (s: ReturnType<typeof pending>) => s.protagonists!.socialInvitations![0]!;
function accept(s: ReturnType<typeof pending>, inviteAgenda?: unknown) {
  const id = row(s).messageId!;
  const raw = JSON.stringify({ messages: ['……嗯。', '我在河边，现在过去。'], inviteDecision: 'accepted', inviteAgenda });
  const reply = parsePhoneReplyWithScene('<phone_reply>' + raw + '</phone_reply>', id, true);
  expect(reply.text).toBe('……嗯。\n\n我在河边，现在过去。');
  return applySocialInvitationReply(s, id, reply.inviteDecision, reply.text, reply.inviteAgenda);
}
function advance(s: ReturnType<typeof pending>, at: number) {
  const next = structuredClone(s);
  next.clock = { day: Math.floor(at / 1440) + 1, hour: Math.floor(at % 1440 / 60), minute: at % 60 };
  settleSocialAgendas(s, next);
  return next;
}

describe('短信赴约由游戏计时', () => {
  it('两种私聊都给出仅需同意的示例，普通短信不注入邀约规则', () => {
    for (const npc of [true, false]) {
      const prompt = phoneReplyProtocol({ npc, invitation: true });
      expect(prompt).toContain('"inviteDecision":"accepted"');
      expect(prompt).toContain('stayMinutes');
      expect(prompt).not.toMatch(/depart|arrive|rationale|steps/);
      expect(phoneReplyProtocol({ npc })).not.toContain('inviteDecision');
    }
  });

  it('只有明确同意也能在当前分钟出发，途中不提前到场，读档和推进不重复出发', () => {
    const before = pending(), now = socialMinute(before);
    const state = parseState(accept(before));
    expect(row(before).status).toBe('pending');
    expect(state.clock).toEqual(before.clock);
    expect(row(state).response).toBe('……嗯。 我在河边，现在过去。');
    const plan = row(state).agenda!;
    expect(plan.steps.map(x => x.kind)).toEqual(['depart', 'arrive', 'leave']);
    expect(plan.steps[0]).toMatchObject({ at: now, done: true, detail: '正在前往街角咖啡店' });
    const arrival = plan.steps[1]!.at, leave = plan.steps[2]!.at;
    expect(arrival).toBeGreaterThan(now);
    expect(leave).toBe(Math.max(arrival, 17 * 60 + 30) + 60);
    expect(residentSocialAgendaPresence(state, 'bang-mutsumi')?.phase).toBe('travel');
    const arrived = advance(state, arrival);
    expect(residentSocialAgendaPresence(arrived, 'bang-mutsumi')?.phase).toBe('present');
    const after = advance(arrived, leave);
    expect(row(after).agenda!.events.filter(e => e.kind === 'depart')).toHaveLength(1);
    expect(row(after).agenda!.steps.every(step => step.done)).toBe(true);
    expect(residentSocialAgendaPresence(after, 'bang-mutsumi')?.phase).not.toBe('present');
  });

  it('赴约结束时解除当面交谈，临时搭话不能把离开的人拉回现场', () => {
    const s = accept(pending());
    const [, arrival, leave] = row(s).agenda!.steps;
    const cafe = advance(s, arrival!.at);
    cafe.locationId = 'cafe';
    cafe.interior = null;
    cafe.scene = { ...worldScenePresence({ locationId: 'cafe', scene: null })!, encounterId: 'bang-mutsumi' };
    const here = (state: typeof cafe) => worldScenePeople(state).some(person => person.id === 'bang-mutsumi');
    expect(here(cafe)).toBe(true);
    expect(advance(cafe, leave!.at - 1).scene?.encounterId).toBe('bang-mutsumi');
    const left = advance(cafe, leave!.at);
    expect(left.scene?.encounterId).toBeNull();
    expect(here(left)).toBe(false);
    expect(here({ ...left, scene: cafe.scene })).toBe(false);
    expect(advance(cafe, leave!.at + 45).scene?.encounterId).toBeNull();
  });

  it('截图中的旧两步行程不会把动身推迟到 17:22，也不再要求补离开步骤', () => {
    const state = accept(pending(), { rationale: '想早点到。', steps: [
      { kind: 'depart', day: 1, time: '17:22', detail: '从神田川沿岸出发前往咖啡店' },
      { kind: 'arrive', day: 1, time: '17:30', detail: '到达咖啡店与素世见面' },
    ] });
    expect(row(state).agenda).toEqual(row(accept(pending())).agenda);
    expect(row(state).agenda!.steps[0]!.at).toBe(17 * 60 + 20);
  });

  it('神田川到月之森正门使用七分钟步道，忽略模型指定的时间和起点', () => {
    const s = pending();
    row(s).locationId = 'tsukinomori-gate';
    row(s).time = '17:25';
    const saved = parseState(accept(s, { depart: '22:10', from: 'home', stayMinutes: 35 }));
    const now = socialMinute(s);
    expect(row(saved).agenda!.steps.map(step => step.at)).toEqual([now, now + 7, now + 42]);
  });

  it('明日邀约不会今天提前出发，无效的停留时间回退到默认时长', () => {
    const s = pending();
    row(s).day = 2;
    const plan = row(accept(s, { stayMinutes: -9 })).agenda!;
    expect(plan.steps[0]!.at).toBeGreaterThan(socialMinute(s));
    expect(plan.steps[0]!.done).toBe(false);
    expect(plan.steps[1]!.at).toBe(1440 + 17 * 60 + 30);
    expect(plan.steps[2]!.at - plan.steps[1]!.at).toBe(60);
  });

  it('同一人物行程冲突时保留回复和提醒，不能安排第二次出发', () => {
    const first = accept(pending());
    first.protagonists!.socialInvitations!.push({ ...row(pending()), id: 'visit-2',
      messageId: 'npc:visit-2', time: '17:35', locationId: 'gate' });
    const second = applySocialInvitationReply(first, 'npc:visit-2', 'accepted', '好。');
    const invite = second.protagonists!.socialInvitations![1]!;
    expect(invite.status).toBe('accepted');
    expect(invite.agenda).toBeUndefined();
    const later = advance(second, 17 * 60 + 36);
    expect(later.protagonists!.devices.soyo.notifications.filter(n => n.text.includes('17:35'))).toHaveLength(1);
  });

  it('拒绝、暂缓、沉默都不出发，不能冒认其他消息', () => {
    for (const d of ['declined', 'deferred', undefined] as const) {
      const result = applySocialInvitationReply(pending(), 'npc:sms-visit', d, d ? '改天吧。' : null);
      expect(row(result).agenda).toBeUndefined();
    }
    expect(() => applySocialInvitationReply(pending(), 'npc:wrong', 'accepted', '好。')).toThrow();
  });
});
