import { describe, it, expect } from 'vitest';
import { createInitialState, parseState, reduceState, commitStoryTurn } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { otherSideOpportunity } from '../src/runtime/other-side';
import { parseGeneratedStory } from '../src/runtime/story-protocol';

describe('personal growth and narrative authority', () => {
  it('ignores retired XML tags, rejects unsupported JSON, and preserves ordinary story history', () => {
    const state = enableProtagonists(createInitialState());
    const reply = parseGeneratedStory('<story>练习结束了。</story><phone_messages>[]</phone_messages>'
      + '<strategy_updates>[{"owner":"soyo","progressDelta":9999}]</strategy_updates>'
      + '<strategy_major>[{"owner":"sakiko"}]</strategy_major>', state);
    expect(reply).toEqual({text:'练习结束了。', phoneMessages:[]});
    expect(() => parseGeneratedStory(JSON.stringify({story:'练习结束了。',phone_messages:[],strategy_major:[]}),state)).toThrow();
    const next = commitStoryTurn(state, '放下贝斯。', reply, {userId:'practice-u', assistantId:'practice-a'});
    expect(next.story.at(-1)?.text).toBe('练习结束了。');
    expect(next.protagonists?.strategy?.stats).toEqual({});
    expect(otherSideOpportunity(next)).not.toHaveProperty('strategyMajor');
    expect(parseState(next).talents?.unlocked).toEqual([]);
  });

  it('cannot start a private or faction plan through the action dispatcher', () => {
    const state = enableProtagonists(createInitialState());
    expect(() => reduceState(state, { type:'faction_focus', requestId:'rejected', command:{} } as never)).toThrow();
    expect(() => reduceState(state, { type:'strategy', requestId:'rejected', command:{type:'cancel_focus',owner:'soyo'} } as never)).toThrow();
    expect(state.protagonists?.strategy?.history).toEqual([]);
  });
});
