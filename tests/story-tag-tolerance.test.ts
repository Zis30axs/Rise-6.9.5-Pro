import { describe, expect, it } from 'vitest';
import { createInitialState } from '../src/runtime/model';
import { parseGeneratedStory } from '../src/runtime/story-protocol';

describe('forgiving story tag extraction', () => {
  it('ignores analysis tags, planning examples and duplicate story labels', () => {
    const response = [
      '[assistant]',
      '[reasoning]',
      'Drafting the scene.',
      '[content]',
      '<konatan_planning~>',
      '最初的标签是 <story>，随后是 </story><phone_messages>[]</phone_messages>。',
      '</konatan_planning~>',
      '<tucao>不应该保存这段规划。</tucao>',
      '<story>玲奈子走进玄关，注意到信箱里的一张卡片。</story>',
      '<phone_messages>[]</phone_messages>',
      '<world_actions>[{"type":"activity","label":"调查信箱","minutes":15,"effects":{"energy":-5,"morale":-3,"stress":6,"health":0,"balance":0,"satiety":-2,"foodEnergy":-30}}]</world_actions>',
    ].join('\n');
    const reply = parseGeneratedStory(response, createInitialState());
    expect(reply.text).toBe('玲奈子走进玄关，注意到信箱里的一张卡片。');
    expect(reply.phoneMessages).toEqual([]);
    expect(reply.worldActions).toEqual([{
      type: 'activity', label: '调查信箱', minutes: 15,
      effects: { energy: -5, morale: -3, stress: 6, health: 0, balance: 0, satiety: -2, foodEnergy: -30 },
    }]);
  });

  it('uses the last well-formed optional payload instead of blocking the scene', () => {
    const reply = parseGeneratedStory([
      '<story>剧情正常继续。</story>',
      '<phone_messages>bad json</phone_messages>',
      '<phone_messages>[]</phone_messages>',
      '<inner_thoughts>{invalid}</inner_thoughts>',
      '<story_continue>错误的多余旁线后文。</story_continue>',
    ].join(''), createInitialState());
    expect(reply.text).toBe('剧情正常继续。');
    expect(reply.phoneMessages).toEqual([]);
    expect(reply.worldActions).toBeUndefined();
    expect(reply.innerThoughts).toBeUndefined();
    expect(reply.returnStory).toBeUndefined();
  });

  it('recovers an intact action array but never silently drops a broken transaction', () => {
    const parse = (tail: string) => parseGeneratedStory('<story>回家了。</story><world_actions>'+tail,createInitialState());
    for (const end of ['', '<turn_summary>回家。</turn_summary>', '</world_actions>']) {
      expect(parse('[{"type":"go_home"}]'+end).worldActions).toEqual([{type:'go_home'}]);
    }
    for (const broken of ['{invalid}</world_actions>', '[{"type":"buy"', '[]</world_actions><world_actions>[]</world_actions>']) {
      expect(()=>parse(broken)).toThrow(/world_actions/);
    }
  });

  it('accepts missing phone tags and recovers a missing story closer', () => {
    expect(parseGeneratedStory('<story>没有手机消息。</story>', createInitialState()).phoneMessages).toEqual([]);
    const reply = parseGeneratedStory('<story>故事尚未闭合。<phone_messages>[]</phone_messages>', createInitialState());
    expect(reply.text).toBe('故事尚未闭合。');
    expect(reply.phoneMessages).toEqual([]);
  });

  it('requires a nonempty story opener, even in forgiving mode', () => {
    for (const response of [
      '普通的中文剧情。',
      '<think>不要写入这段。</think>普通的中文剧情。',
      '<phone_messages>[]</phone_messages>',
      '<konatan_planning~>示例：<story>示例正文</story></konatan_planning~>普通正文。',
      '<story></story><phone_messages>[]</phone_messages>',
    ]) {
      expect(() => parseGeneratedStory(response, createInitialState())).toThrow('包含 <story> 的标签块');
    }
  });

  it('does not relax world action validation', () => {
    const input = '<story>无效的属性变更。</story><world_actions>[{"type":"activity","label":"调查","minutes":15,"effects":{"health":999}}]</world_actions>';
    expect(() => parseGeneratedStory(input, createInitialState())).toThrow('剧情行动无效');
  });
});
