import { describe, expect, it } from 'vitest';
import { commitStoryTurn, createInitialState, parseState } from '../src/runtime/model';
import { INNER_THOUGHT_INSTRUCTION, INNER_THOUGHT_LIMITS, innerThoughtFor } from '../src/runtime/inner-thoughts';
import { parseGeneratedStory } from '../src/runtime/story-protocol';
import { MANDATORY_STORY_TAG_CONTRACT } from '../src/runtime/story-tag-contract';
import type { WorldState } from '../src/frontend/types';

const story = '<story>睦把便当盒推过来。\n|若叶睦|平静|……小黄瓜，要吗？|\n|素世|开心|谢谢。|</story><phone_messages>[]</phone_messages>';
const withThoughts = (rows: unknown) => story + '<inner_thoughts>' + JSON.stringify(rows) + '</inner_thoughts>';
const ids = { userId: 'u-thought', assistantId: 'a-thought' };
const restore = (s: WorldState) => parseState(JSON.parse(JSON.stringify(s)));

describe('内心戏', () => {
  it('收入本轮开口或在场被提及的人物心声，超长、重复、旁白、未出场人物和空白都不收', () => {
    const state = createInitialState();
    const silentScene = '<story>丰川祥子坐在角落一言不发，睦把便当盒推过来。\n|若叶睦|平静|……小黄瓜，要吗？|\n|素世|开心|谢谢。|</story><phone_messages>[]</phone_messages>';
    const parsed = parseGeneratedStory(silentScene + '<inner_thoughts>' + JSON.stringify([
      { speaker: '若叶睦', text: '……要不要把小黄瓜分给她呢。' },
      { speaker: '若叶睦', text: '第二条不算。' },
      { speaker: '丰川祥子', text: '她们现在相处得还不错。' },
      { speaker: '千早爱音', text: '她本轮既没说话也没在场。' },
      { speaker: '素世', text: 'x'.repeat(INNER_THOUGHT_LIMITS.text + 1) },
      { speaker: '旁白', text: '旁白没有心声。' },
      { speaker: '素世', text: '   ' },
      'not an object',
    ]) + '</inner_thoughts>', state);
    expect(parsed.text).toContain('小黄瓜');
    expect(parsed.innerThoughts).toEqual([
      { speaker: '若叶睦', text: '……要不要把小黄瓜分给她呢。' },
      { speaker: '丰川祥子', text: '她们现在相处得还不错。' },
    ]);
  });

  it('全部不合格或标签损坏时没有内心戏，正文照常', () => {
    const state = createInitialState();
    expect(parseGeneratedStory(withThoughts([{ speaker: '路人', text: '我没出场。' }]), state).innerThoughts).toBeUndefined();
    const broken = parseGeneratedStory(story + '<inner_thoughts>[{"speaker":</inner_thoughts>', state);
    expect(broken.innerThoughts).toBeUndefined();
    expect(broken.text).toContain('谢谢');
  });

  it('提交后存在本轮剧情条目上，读档后仍在；重放同一轮不补写', () => {
    const state = createInitialState();
    const thoughts = [{ speaker: '若叶睦', text: '……要不要把小黄瓜分给她呢。' }, { speaker: '素世', text: '睦还是老样子。' }];
    const committed = restore(commitStoryTurn(state, '我坐到睦旁边。', parseGeneratedStory(withThoughts(thoughts), state), ids));
    const entry = committed.story.find(row => row.id === ids.assistantId)!;
    expect(entry.innerThoughts).toEqual(thoughts);
    expect(committed.story.find(row => row.id === ids.userId)?.innerThoughts).toBeUndefined();

    const replay = commitStoryTurn(committed, '我坐到睦旁边。',
      parseGeneratedStory(withThoughts([{ speaker: '若叶睦', text: '换一句。' }]), committed), ids);
    expect(replay.story.find(row => row.id === ids.assistantId)?.innerThoughts).toEqual(thoughts);
  });

  it('没有写内心戏的剧情条目不带这个字段', () => {
    const state = createInitialState();
    const committed = commitStoryTurn(state, '我坐到睦旁边。', parseGeneratedStory(story, state), ids);
    expect(Object.hasOwn(committed.story.find(row => row.id === ids.assistantId)!, 'innerThoughts')).toBe(false);
  });

  it('存档里的内心戏严格校验：只能挂在剧情回复上，长度受限', () => {
    const state = createInitialState();
    const committed = commitStoryTurn(state, '我坐到睦旁边。',
      parseGeneratedStory(withThoughts([{ speaker: '若叶睦', text: '嗯。' }]), state), ids);
    const raw = JSON.parse(JSON.stringify(committed)) as WorldState;
    const user = raw.story.find(row => row.id === ids.userId)!;
    expect(() => parseState({ ...raw, story: raw.story.map(row => row === user ? { ...row, innerThoughts: [{ speaker: '我', text: '嗯' }] } : row) })).toThrow();
    const reply = raw.story.find(row => row.id === ids.assistantId)!;
    expect(() => parseState({ ...raw, story: raw.story.map(row => row === reply
      ? { ...row, innerThoughts: [{ speaker: '若叶睦', text: 'x'.repeat(INNER_THOUGHT_LIMITS.text + 1) }] } : row) })).toThrow();
  });

  it('人物卡按对白标签找，标签不同时再按全名找', () => {
    const thoughts = [{ speaker: '素世', text: '睦还是老样子。' }, { speaker: '若叶睦', text: '……' }];
    expect(innerThoughtFor(thoughts, '素世', '长崎素世')).toBe('睦还是老样子。');
    expect(innerThoughtFor(thoughts, '睦', '若叶睦')).toBe('……');
    expect(innerThoughtFor(thoughts, '祥子', '丰川祥子')).toBeUndefined();
    expect(innerThoughtFor(undefined, '素世')).toBeUndefined();
  });

  it('提示词说明了标签格式和限制', () => {
    expect(MANDATORY_STORY_TAG_CONTRACT).toContain('<inner_thoughts>');
    expect(INNER_THOUGHT_INSTRUCTION).toContain('<inner_thoughts>');
    expect(INNER_THOUGHT_INSTRUCTION).toContain(String(INNER_THOUGHT_LIMITS.text));
  });
});
