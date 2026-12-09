import { describe, expect, it } from 'vitest';
import { MANDATORY_CHARACTER_SPEECH_RULE, STORY_PROTOCOL } from '../src/runtime/bridge';

describe('compact visual novel dialogue rules', () => {
  it('includes one complete dialogue protocol with fixed emotion values', () => {
    expect(STORY_PROTOCOL.split(MANDATORY_CHARACTER_SPEECH_RULE)).toHaveLength(2);
    for (const phrase of ['|说话人|情绪|台词|','电话、回忆、梦境、想象','平静、开心、难过、生气、惊讶、害羞、思考、严肃、安心','已登记姓名或可识别称呼','字段内不含竖线或换行','短信使用 phone_messages','不替玩家编造未表达的新台词']) {
      expect(MANDATORY_CHARACTER_SPEECH_RULE).toContain(phrase);
    }
    expect(STORY_PROTOCOL).not.toContain('输出前必须自检');
    expect(STORY_PROTOCOL).not.toContain('强制简体中文');
  });
});
