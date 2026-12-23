import { describe, expect, it } from 'vitest';
import type { GeneratedStory } from '../src/frontend/types';
import { commitStoryTurn, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { otherSideOpportunity } from '../src/runtime/other-side';
import { worldSceneRoster } from '../src/runtime/world-presence';

const ids = { userId: 'talk-user', assistantId: 'talk-reply' };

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

  it('allows only one talk per turn', () => {
    const { state: arrived, npc } = arrive();
    const reply: GeneratedStory = {
      text: `|${npc.name}|happy|你好呀。|`, phoneMessages: [],
      worldActions: [{ type: 'talk', personId: npc.id }, { type: 'talk', personId: npc.id }],
    };
    expect(() => commitStoryTurn(arrived, '我和那位同学打招呼。', reply, ids)).toThrow();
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
