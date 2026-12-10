import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STORY_PROTOCOL } from '../src/runtime/bridge';
import { MANDATORY_STORY_TAG_CONTRACT, applyMandatoryStoryTagContract } from '../src/runtime/story-tag-contract';

describe('compact language-neutral story envelope', () => {
  it('adds one envelope without duplicating the user prompt or overriding language', () => {
    const user = '玩家本次行动：用日语聊天。';
    const prompts = applyMandatoryStoryTagContract('请使用日语对白', user);
    expect(prompts.systemPrompt.split(MANDATORY_STORY_TAG_CONTRACT)).toHaveLength(2);
    expect(prompts.systemPrompt).toContain('请使用日语对白');
    expect(prompts.systemPrompt).toContain('<story>...</story>');
    expect(prompts.systemPrompt).toContain('标签名、JSON 字段、ID 和枚举值保持原样');
    expect(prompts.systemPrompt + STORY_PROTOCOL).not.toMatch(/强制简体中文|必须使用简体中文|旧版 JSON|输出前必须自检/);
    expect(prompts.userPrompt).toBe(user);
  });
  it('mounts the other-side schema only for an available opportunity', () => {
    expect(applyMandatoryStoryTagContract('SYSTEM', 'USER').systemPrompt).not.toContain('<otherside>');
    expect(applyMandatoryStoryTagContract('SYSTEM', 'USER', undefined, { otherSide: true }).systemPrompt).toContain('<otherside>');
  });
  it.each(['phone_reply','npc_phone_reply','band_invitation_reply','autonomous_sms'])('preserves %s format', kind => {
    expect(applyMandatoryStoryTagContract('SYSTEM','USER',kind)).toEqual({ systemPrompt:'SYSTEM', userPrompt:'USER' });
  });
  it.each(['contact_introduction','notebook_compose'])('uses dedicated %s format', kind => {
    const prompts = applyMandatoryStoryTagContract('TASK','USER',kind);
    expect(prompts.systemPrompt).toContain('TASK');
    expect(prompts.systemPrompt).not.toContain('<otherside>');
    expect(prompts.userPrompt).toBe('USER');
  });
  it('retains action and recap protocols and existing parsers', () => {
    expect(STORY_PROTOCOL).toContain('world_actions');
    expect(STORY_PROTOCOL).toContain('<turn_summary>');
    const parser = readFileSync('src/runtime/story-protocol.ts','utf8');
    expect(parser).toContain('JSON.parse(source)');
    expect(parser).toContain('parseTaggedStory(source)');
    const bridge = readFileSync('src/runtime/bridge.ts','utf8');
    expect(bridge).toContain('applyMandatoryStoryTagContract(');
    expect(bridge).toContain('const prompt = taggedPrompts.userPrompt;');
    expect(bridge).toContain('const combinedSystemPrompt = taggedPrompts.systemPrompt;');
  });
});


describe('Chinese language for compact auxiliary records only', () => {
  it('keeps diary and summary and inner thoughts concise without restricting story language', () => {
    expect(MANDATORY_STORY_TAG_CONTRACT).toContain('按玩家要求、叙事预设及人物语境选择语言');
    expect(MANDATORY_STORY_TAG_CONTRACT).toContain('标题和正文使用简体中文，标题2–24字、正文80–360字');
    expect(STORY_PROTOCOL).toContain('简体中文纯文本，60–150字');
    expect(STORY_PROTOCOL).toContain('简体中文第一人称简短心声');
  });
});
