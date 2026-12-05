import { describe, expect, it } from 'vitest';
import { commitStoryTurn, createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { parseGeneratedStory } from '../src/runtime/story-protocol';
import { phoneThreads, threadBubbles } from '../src/frontend/phone/inbox';
import type { WorldState } from '../src/frontend/types';

const ids = { userId: 'u-story-text', assistantId: 'a-story-text' };
const restore = (s: WorldState) => parseState(JSON.parse(JSON.stringify(s)));

describe('剧情短信进入会话记录', () => {
  it('同一分钟里回的短信排在对方来信之后，重放不重复记录', () => {
    let s = enableProtagonists(createInitialState());
    const contact = s.contacts.find(c => !c.id.startsWith('protagonist-'))!;
    const envelope = '<story>手机震了一下。</story><phone_messages>' +
      JSON.stringify([{ npcId: contact.id, text: '今晚排练别迟到。' }]) + '</phone_messages><world_actions>[]</world_actions>';
    const reply = parseGeneratedStory(envelope, s);
    s = restore(commitStoryTurn(s, '看看手机。', reply, ids));
    expect(restore(commitStoryTurn(s, '看看手机。', reply, ids)).protagonists!.npcPhone!.messages).toEqual(s.protagonists!.npcPhone!.messages);

    const thread = () => phoneThreads(s).find(t => t.contactId === contact.id)!;
    s = restore(reduceState(s, { type: 'phone_app', requestId: 'reply-after-story', owner: s.protagonists!.accounts.active, command: thread().send!('知道了。') }));
    const rows = threadBubbles(s, thread());
    expect(rows.map(r => [r.text, r.outgoing])).toEqual([['今晚排练别迟到。', false], ['知道了。', true]]);
    expect(rows[0]!.at).toBe(rows[1]!.at);
  });
});
