import { describe, expect, it } from 'vitest';
import type { GeneratedStory } from '../src/frontend/types';
import { applyStoryActions, commitStoryTurn, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { parseGeneratedStory } from '../src/runtime/story-protocol';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { otherSideOpportunity } from '../src/runtime/other-side';
import { worldSceneRoster } from '../src/runtime/world-presence';

const ids = { userId: 'talk-user', assistantId: 'talk-reply' };
const kasumi = { type: 'talk', personId: 'poppin-kasumi' } as const;
const arisa = { type: 'talk', personId: 'poppin-arisa' } as const;

function arrive(locationId = 'sports') {
  const state = reduceState(enableProtagonists(createInitialState()), { type: 'novel_travel', locationId });
  const npc = worldSceneRoster(state).find(row => row.kind === 'passerby' && row.canTalk)?.person;
  expect(npc).toBeDefined();
  return { state, npc: npc! };
}

describe('typed talk settles like the talk button', () => {
  it('faces the person, records the meeting and keeps this turn as spoken evidence', () => {
    const { state: arrived, npc } = arrive();
    const reply: GeneratedStory = {
      text: `|${npc.name}|happy|你好呀。|`, phoneMessages: [],
      worldActions: [{ type: 'talk', personId: npc.id }],
    };
    const typed = commitStoryTurn(arrived, '我走过去和那位同学打招呼。', reply, ids);
    const pressed = reduceState(arrived, { type: 'encounter', personId: npc.id });

    expect(typed.scene?.encounterId).toBe(npc.id);
    expect(typed.protagonists?.npcPhone?.meetings).toEqual(pressed.protagonists?.npcPhone?.meetings);
    expect(typed.protagonists?.npcPhone?.evidence.some(row =>
      row.npcId === npc.id && row.turnId === ids.assistantId && row.speaker === 'npc' && row.text === '你好呀。')).toBe(true);
    expect(parseState(typed)).toEqual(typed);
    expect(commitStoryTurn(typed, '我走过去和那位同学打招呼。', reply, ids)).toEqual(typed);
  });

  it('keeps the side story offered before a leading talk changes the save revision', () => {
    // Start with idle companions. A world trip can put all of them in transit.
    const state = enableProtagonists(reduceState(createInitialState(), { type:'novel_travel',locationId:'sports' }));
    const npc = worldSceneRoster(state).find(row => row.kind === 'passerby' && row.canTalk)!.person;
    const greeted = reduceState(state, { type: 'encounter', personId: npc.id });
    // Select a deterministic turn where using the post-encounter revision would reject the offer.
    for (let turn = 0; turn < 500; turn++) {
      state.protagonists!.narrativeTurn = greeted.protagonists!.narrativeTurn = turn;
      const group = otherSideOpportunity(state).groups[0];
      if (!group || otherSideOpportunity(greeted).allowed) continue;
      const side = { protagonists: group, text: '另一边，窗外的树影晃了晃。' };
      const reply: GeneratedStory = {
        text: `|${npc.name}|平静|你好。|`, phoneMessages: [],
        worldActions: [{ type: 'talk', personId: npc.id }],
        otherSide: [side], returnStory: '素世点点头。',
      };
      const input = '和那位同学打招呼。';
      const saved = parseState(JSON.parse(JSON.stringify(commitStoryTurn(state, input, reply, ids))));
      const entry = saved.story.find(row => row.id === ids.assistantId);
      expect(saved.scene?.encounterId).toBe(npc.id);
      expect(entry?.otherSideBeats).toEqual([side]);
      expect(entry?.returnStory).toBe(reply.returnStory);
      expect(saved.protagonists!.narrativeTurn).toBe(turn + 1);
      expect(commitStoryTurn(saved, input, reply, ids)).toEqual(saved);
      return;
    }
    throw new Error('No turn with a changed side-story opportunity found');
  });

  it('rejects talking to someone who is not here and saves nothing', () => {
    const { state: arrived } = arrive();
    const original = structuredClone(arrived);
    const reply: GeneratedStory = {
      text: '|旁白|平静|四下没有这个人。|', phoneMessages: [],
      worldActions: [{ type: 'talk', personId: 'nobody-here' }],
    };
    expect(() => commitStoryTurn(arrived, '我去找不在这里的人聊天。', reply, ids)).toThrow();
    expect(arrived).toEqual(original);
  });

  it('does not duplicate a meeting or its dialogue when a talk is repeated', () => {
    const { state: arrived, npc } = arrive();
    const reply: GeneratedStory = {
      text: `|${npc.name}|happy|你好呀。|`, phoneMessages: [],
      worldActions: [{ type: 'talk', personId: npc.id }, { type: 'talk', personId: npc.id }],
    };
    const saved = commitStoryTurn(arrived, '我和那位同学打招呼。', reply, ids);
    expect(saved.protagonists!.npcPhone!.meetings.filter(m => m.npcId === npc.id)).toHaveLength(1);
    expect(saved.protagonists!.npcPhone!.evidence.filter(e => e.turnId === ids.assistantId)).toHaveLength(1);
    expect(commitStoryTurn(saved, '我和那位同学打招呼。', reply, ids)).toEqual(saved);
  });

  it('saves both speakers, one incoming message and a single dialogue receipt on replay', () => {
    const { state } = arrive();
    const contact = state.contacts.find(c => !c.id.startsWith('protagonist-'))!;
    const actions = [kasumi, arisa, kasumi];
    const input = '|长崎素世|平静|学姐好。|';
    const draft = parseGeneratedStory('<story>|户山香澄|开心|一起去吃刨冰吧！|\n|市谷有咲|平静|先把东西送到。|</story>' +
      '<phone_messages>' + JSON.stringify([{ npcId: contact.id, text: '排练时间没变。' }]) + '</phone_messages>' +
      '<world_actions>' + JSON.stringify(actions) + '</world_actions>', state);
    const saved = parseState(JSON.parse(JSON.stringify(commitStoryTurn(state, input, draft, ids))));
    const social = saved.protagonists!.npcPhone!;
    expect(saved.scene?.encounterId).toBe(kasumi.personId);
    expect(saved.story.find(row => row.id === ids.assistantId)?.text).toBe(draft.text);
    expect(saved.phone.filter(m => m.id === ids.assistantId + ':phone:0')).toHaveLength(1);
    expect(social.meetings.map(m => m.npcId)).toEqual([kasumi.personId, arisa.personId]);
    expect(social.turns.filter(r => r.id === ids.assistantId)).toHaveLength(1);
    expect(social.evidence.filter(e => e.turnId === ids.assistantId).map(e => [e.npcId, e.speaker, e.text])).toEqual([
      [kasumi.personId, 'player', '学姐好。'],
      [kasumi.personId, 'npc', '一起去吃刨冰吧！'],
      [arisa.personId, 'npc', '先把东西送到。'],
    ]);
    expect(commitStoryTurn(saved, input, draft, ids)).toEqual(saved);
  });

  it('keeps an ongoing speaker when another joins, and rejects borrowed contact quotes', () => {
    const { state } = arrive();
    const met = reduceState(state, { type: 'encounter', personId: kasumi.personId });
    const quote = '交换手机号码吧。';
    const reply: GeneratedStory = {
      text: '|户山香澄|开心|交换手机号码吧。|\n|市谷有咲|平静|你们先聊。|', phoneMessages: [],
      worldActions: [arisa], contactRequests: [{ kind: 'contact', npcId: kasumi.personId, evidenceId: 'current', quote }],
    };
    const saved = commitStoryTurn(met, '和两人打招呼。', reply, ids);
    expect(saved.scene?.encounterId).toBe(arisa.personId);
    expect(saved.protagonists!.npcPhone!.evidence.map(e => e.npcId)).toEqual([kasumi.personId, arisa.personId]);
    expect(() => commitStoryTurn(met, '和两人打招呼。', { ...reply,
      contactRequests: [{ kind: 'contact', npcId: arisa.personId, evidenceId: 'current', quote }],
    }, ids)).toThrow(/对白不存在/);
  });

  it('checks consent against the requested speaker even after the focus changes', () => {
    const { state } = arrive();
    const quote = '可以，加我吧。';
    const reply: GeneratedStory = {
      text: '|户山香澄|开心|可以，加我吧。|\n|市谷有咲|平静|等一下。|', phoneMessages: [],
      worldActions: [kasumi, arisa, { type: 'exchange_contact', npcId: kasumi.personId, consentQuote: quote }],
    };
    const saved = commitStoryTurn(state, '和香澄交换号码。', reply, ids);
    expect(saved.contacts.some(c => c.sourcePersonId === kasumi.personId)).toBe(true);
    expect(saved.scene?.encounterId).toBe(arisa.personId);
    expect(commitStoryTurn(saved, '和香澄交换号码。', reply, ids)).toEqual(saved);
    expect(() => commitStoryTurn(state, '和香澄交换号码。', { ...reply,
      text: '|市谷有咲|开心|可以，加我吧。|',
    }, ids)).toThrow(/缺少/);
  });

  it('records each meeting at its actual stop and validates later people before saving', () => {
    const { state } = arrive();
    const original = structuredClone(state);
    const move = { type: 'travel', locationId: 'convenience' } as const;
    const preview = applyStoryActions(state, [kasumi, move, arisa]);
    const reply: GeneratedStory = {
      text: '|户山香澄|开心|回头见！|\n|市谷有咲|平静|来买东西吗？|', phoneMessages: [],
      worldActions: [kasumi, move, arisa],
    };
    const saved = commitStoryTurn(state, '打过招呼再去便利店。', reply, ids);
    const meetings = saved.protagonists!.npcPhone!.meetings;
    expect(meetings).toEqual(preview.protagonists!.npcPhone!.meetings);
    expect(meetings.map(m => [m.npcId, m.locationId])).toEqual([
      [kasumi.personId, 'sports'], [arisa.personId, 'convenience'],
    ]);
    expect(meetings[1].at).toBeGreaterThan(meetings[0].at);
    expect(saved.scene?.encounterId).toBe(arisa.personId);
    expect(() => commitStoryTurn(state, '打过招呼再去便利店。', { ...reply,
      worldActions: [kasumi, move, { type: 'talk', personId: 'nobody-here' }],
    }, ids)).toThrow();
    expect(state).toEqual(original);
  });

  it('ends the conversation without moving anyone or forgetting the meeting', () => {
    const { state: arrived, npc } = arrive();
    const met = reduceState(arrived, { type: 'encounter', personId: npc.id });
    const ended = reduceState(met, { type: 'end_encounter' });

    expect(ended.scene?.encounterId).toBeNull();
    expect(ended.locationId).toBe(met.locationId);
    expect(ended.protagonists?.npcPhone?.meetings).toEqual(met.protagonists?.npcPhone?.meetings);
    expect(parseState(ended)).toEqual(ended);
  });
});
