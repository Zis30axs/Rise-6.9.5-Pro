import { describe, expect, it } from 'vitest';
import { commitStoryTurn, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { parseGeneratedStory } from '../src/runtime/story-protocol';
import { editStorySummary } from '../src/runtime/story-editor';
import { selectPromptStory } from '../src/runtime/prompt-pruning';
import { omniscientContinuityContext } from '../src/runtime/protagonist-narrative';
import { enableProtagonists, personState } from '../src/runtime/protagonist-world';
import { STORY_PROTOCOL } from '../src/runtime/bridge';
import { applyMandatoryStoryTagContract } from '../src/runtime/story-tag-contract';
import { TURN_SUMMARY_INSTRUCTION, TURN_SUMMARY_LIMIT, TURN_SUMMARY_RAW_TURNS, TURN_SUMMARY_REMINDER } from '../src/runtime/turn-summary';
import type { WorldState } from '../src/frontend/types';

const story = '<story>睦把便当盒推过来。\n|若叶睦|平静|……小黄瓜，要吗？|</story><phone_messages>[]</phone_messages>';
const recap = '第1天午间·学生食堂｜素世和睦一起吃午饭｜睦递来小黄瓜，素世道谢｜无变化｜无';
const ids = { userId: 'u-sum', assistantId: 'a-sum' };
const restore = (s: WorldState) => parseState(JSON.parse(JSON.stringify(s)));

describe('本轮总结', () => {
  it('读取 turn_summary；缺失、为空不影响正文，超长截断，换行压成一行', () => {
    const state = createInitialState();
    expect(parseGeneratedStory(story + `<turn_summary>${recap}</turn_summary>`, state).turnSummary).toBe(recap);
    const missing = parseGeneratedStory(story, state);
    expect(missing.turnSummary).toBeUndefined();
    expect(missing.text).toContain('小黄瓜');
    expect(parseGeneratedStory(story + '<turn_summary>   </turn_summary>', state).turnSummary).toBeUndefined();
    expect(parseGeneratedStory(story + `<turn_summary>${'长'.repeat(TURN_SUMMARY_LIMIT + 50)}</turn_summary>`, state).turnSummary)
      .toHaveLength(TURN_SUMMARY_LIMIT);
    expect(parseGeneratedStory(story + '<turn_summary>上午\n｜散步</turn_summary>', state).turnSummary).toBe('上午 ｜散步');
    // An unclosed story still stops at the summary tag.
    const unclosed = parseGeneratedStory('<story>只有正文。<phone_messages>[]</phone_messages><turn_summary>短</turn_summary>', state);
    expect(unclosed.text).toBe('只有正文。');
    expect(unclosed.turnSummary).toBe('短');
  });

  it('存在本轮剧情回复上，读档后仍在；重放不改写；用户行动行不能带总结', () => {
    const state = createInitialState();
    const committed = restore(commitStoryTurn(state, '和睦吃午饭。', parseGeneratedStory(story + `<turn_summary>${recap}</turn_summary>`, state), ids));
    expect(committed.story.find(row => row.id === ids.assistantId)?.summary).toBe(recap);
    expect(committed.story.find(row => row.id === ids.userId)?.summary).toBeUndefined();
    const replay = commitStoryTurn(committed, '和睦吃午饭。', parseGeneratedStory(story + '<turn_summary>换一句</turn_summary>', committed), ids);
    expect(replay.story.find(row => row.id === ids.assistantId)?.summary).toBe(recap);
    const without = commitStoryTurn(state, '和睦吃午饭。', parseGeneratedStory(story, state), ids);
    expect(Object.hasOwn(without.story.find(row => row.id === ids.assistantId)!, 'summary')).toBe(false);

    const raw = JSON.parse(JSON.stringify(committed)) as WorldState;
    raw.story.find(row => row.id === ids.userId)!.summary = '不该有';
    expect(() => parseState(raw)).toThrow();
    const long = JSON.parse(JSON.stringify(committed)) as WorldState;
    long.story.find(row => row.id === ids.assistantId)!.summary = 'x'.repeat(TURN_SUMMARY_LIMIT + 1);
    expect(() => parseState(long)).toThrow();
  });

  it('玩家可以修改、补写和清空总结，正文不变', () => {
    const state = createInitialState();
    const committed = commitStoryTurn(state, '和睦吃午饭。', parseGeneratedStory(story + `<turn_summary>${recap}</turn_summary>`, state), ids);
    const edited = parseState(editStorySummary(committed, ids.assistantId, recap, '  改过的总结  '));
    const entry = edited.story.find(row => row.id === ids.assistantId)!;
    expect(entry.summary).toBe('改过的总结');
    expect(entry.text).toBe(committed.story.find(row => row.id === ids.assistantId)!.text);
    expect(() => editStorySummary(edited, ids.assistantId, recap, '又一次')).toThrow('其他操作');
    expect(() => editStorySummary(edited, ids.userId, '', '行动没有总结')).toThrow();
    expect(() => editStorySummary(edited, ids.assistantId, '改过的总结', 'x'.repeat(TURN_SUMMARY_LIMIT + 1))).toThrow();
    const cleared = parseState(editStorySummary(edited, ids.assistantId, '改过的总结', '  '));
    expect(Object.hasOwn(cleared.story.find(row => row.id === ids.assistantId)!, 'summary')).toBe(false);
    expect(editStorySummary(cleared, ids.assistantId, '', '')).toBe(cleared);
  });

  it('较早的回合只发总结并省掉对应行动，最近几轮和没有总结的回合保留原文', () => {
    const rows = [{ role: 'assistant' as const, text: '开场原文。' }];
    for (let i = 1; i <= 8; i++) {
      rows.push({ role: 'user' as const, text: `行动${i}` } as never);
      rows.push({ role: 'assistant' as const, text: `第${i}轮原文。`, ...(i !== 2 ? { summary: `第${i}轮总结` } : {}) } as never);
    }
    const result = selectPromptStory(rows);
    const raw = 8 - TURN_SUMMARY_RAW_TURNS;
    expect(result[0]).toEqual({ role: 'assistant', text: '开场原文。' });
    expect(result).toContainEqual({ role: 'assistant', summary: '第1轮总结' });
    expect(result).not.toContainEqual({ role: 'user', text: '行动1' });
    // Turn 2 has no summary: its input and prose stay as they were.
    expect(result).toContainEqual({ role: 'user', text: '行动2' });
    expect(result).toContainEqual({ role: 'assistant', text: '第2轮原文。' });
    for (let i = raw + 1; i <= 8; i++) {
      expect(result).toContainEqual({ role: 'user', text: `行动${i}` });
      expect(result).toContainEqual({ role: 'assistant', text: `第${i}轮原文。` });
      expect(result).not.toContainEqual({ role: 'assistant', summary: `第${i}轮总结` });
    }
    expect(result.filter(row => row.summary)).toHaveLength(raw - 1);
  });

  it('切换主角后，前一位主角的近况以总结给出', () => {
    const base = enableProtagonists(createInitialState());
    base.story = [{ id: 'opening', role: 'assistant', text: '开场。' }];
    for (let i = 1; i <= 8; i++) {
      base.story.push({ id: `u${i}`, role: 'user', text: `行动${i}` });
      base.story.push({ id: `a${i}`, role: 'assistant', text: `素世第${i}轮的长篇原文。`.repeat(40), summary: `素世第${i}轮总结` });
    }
    const switched = reduceState(parseState(base), { type: 'switch_protagonist', target: 'sakiko' });
    expect(personState(switched, 'soyo').story.at(-1)?.summary).toBe('素世第8轮总结');
    const soyo = omniscientContinuityContext(switched, new Set(['soyo']))!.find(person => person.id === 'soyo')!;
    expect(soyo.recentStory).toEqual([3, 4, 5, 6, 7, 8].map(i => ({ role: 'assistant', summary: `素世第${i}轮总结` })));
    const brief = omniscientContinuityContext(switched, new Set())!.find(person => person.id === 'soyo')!;
    expect(brief.recentStory).toEqual([{ role: 'assistant', summary: '素世第8轮总结' }]);
  });

  it('剧情协议要求输出总结，提醒只加在剧情回合', () => {
    expect(STORY_PROTOCOL).toContain(TURN_SUMMARY_INSTRUCTION);
    expect(applyMandatoryStoryTagContract('s', 'u').userPrompt).toContain(TURN_SUMMARY_REMINDER);
    expect(applyMandatoryStoryTagContract('s', 'u', 'interaction_event').userPrompt).toContain(TURN_SUMMARY_REMINDER);
    expect(applyMandatoryStoryTagContract('s', 'u', 'contact_introduction').userPrompt).not.toContain(TURN_SUMMARY_REMINDER);
    expect(applyMandatoryStoryTagContract('s', 'u', 'phone_reply').userPrompt).toBe('u');
  });
});
