import { describe, expect, it } from 'vitest';
import type { GeneratedStory } from '../src/frontend/types';
import { commitStoryTurn, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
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
