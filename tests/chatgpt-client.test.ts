import { expect, it } from 'vitest';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import type { ChatGptCommand } from '../src/runtime/chatgpt-client';
import type { WorldState } from '../src/frontend/types';
import { continueNpcPeekPages, parseNpcPeekPages } from '../src/runtime/npc-peek-pages';

const act = (s: WorldState, requestId: string, command: ChatGptCommand) => reduceState(s, {type:'phone_app', owner:'soyo', requestId, command});
const ask = (requestId: string, question: string) => ({
  type: 'phone_app' as const, requestId, owner: 'soyo' as const, command: { type: 'chatgpt_ask' as const, question },
});

it('keeps replies on the owner’s device across retries, reloads and switches', () => {
  const before = enableProtagonists(createInitialState());
  const action = ask('ask-interest', '卡里一周能有多少利息？');
  const after = reduceState(before, action);
  const exchange = after.protagonists!.devices.soyo.chatGpt?.threads[0].turns[0];
  expect(exchange?.answer).toContain('每周一 08:00');
  expect(reduceState(after, action).protagonists!.devices.soyo.chatGpt?.threads[0].turns).toEqual([exchange]);
  expect(parseState(JSON.parse(JSON.stringify(after))).protagonists!.devices.soyo.chatGpt?.threads[0].turns).toEqual([exchange]);
  expect(after.clock).toEqual(before.clock);
  expect(after.protagonists!.accounts).toEqual(before.protagonists!.accounts);
  const switched = reduceState(after, {type:'switch_protagonist', target:'sakiko'});
  expect(switched.protagonists!.devices.sakiko.chatGpt).toBeUndefined();
  expect(() => reduceState(switched, ask('wrong-owner', '余额'))).toThrow();
});

it('links to the wallet for payments and offers a concrete follow-up on unknown questions', () => {
  const before = enableProtagonists(createInitialState());
  const after = reduceState(before, ask('ask-pay', '帮我转账给爱音'));
  expect(after.protagonists!.devices.soyo.chatGpt?.threads[0].turns[0].link).toBe('appie');
  expect(after.protagonists!.accounts).toEqual(before.protagonists!.accounts);
  const fallback = reduceState(after, ask('ask-unknown', '月亮上有几间排练室？'));
  expect(fallback.protagonists!.devices.soyo.chatGpt?.threads[0].turns.at(-1)?.answer).toContain('算笔账');
  const followup = reduceState(fallback, ask('yes', '好呀'));
  expect(followup.protagonists!.devices.soyo.chatGpt?.threads[0].turns.at(-1)?.link).toBe('worldcalendar');
});

it('answers greetings without an app suggestion and still handles a question after the greeting', () => {
  let state = enableProtagonists(createInitialState());
  function send(id: string, question: string) {
    state = reduceState(state, ask(id, question));
    return state.protagonists!.devices.soyo.chatGpt!.threads[0].turns.at(-1)!;
  }
  send('unknown-first', '月亮上有几间排练室？');
  expect(send('cn', '你好')).toMatchObject({answer:'你好呀！', link:null, topic:'other'});
  expect(send('ack', '好的')).toMatchObject({answer:'嗯嗯。', link:null});
  expect(send('en', 'ＨＩ！👋')).toMatchObject({question:'ＨＩ！👋', answer:'Hi!', link:null});
  expect(send('hello', 'hello')).toMatchObject({answer:'Hello!', link:null});
  expect(send('balance', '你好，我还有多少钱？').topic).toBe('balance');
  expect(send('math', 'hi, 12×8').answer).toBe('12×8 = 96');
  expect(send('boundary', 'history').topic).toBe('offerAgenda');
});

it('opens old NPC phone records and retains existing AI conversations only when continuing', () => {
  const old = {chats:[], notes:[], searches:[], cart:[], photos:[]};
  const previous = {...old, chatgpt:[{question:'12×8', answer:'96'}]};
  expect(parseNpcPeekPages(old)).toEqual(old);
  expect(continueNpcPeekPages(old, previous)).toEqual(previous);
  expect(continueNpcPeekPages(old)).toEqual(old);
});

it('keeps separate contexts and removes only confirmed history from the device and its receipts', () => {
  let state = enableProtagonists(createInitialState());
  const first = {type:'chatgpt_ask' as const, question:'我的秘密预算', threadId:null};
  state = act(state, 'first', first);
  state = act(state, 'fresh', {type:'chatgpt_select', id:null});
  state = act(state, 'second', {type:'chatgpt_ask', question:'明天呢？', threadId:null});
  expect(state.protagonists!.devices.soyo.chatGpt?.threads[0].turns[0].topic).toBe('offerAgenda');
  state = act(state, 'switch-back', {type:'chatgpt_select', id:'first'});
  state = act(state, 'continue', {type:'chatgpt_ask', question:'好呀', threadId:'first'});
  expect(state.protagonists!.devices.soyo.chatGpt?.threads[0].turns.at(-1)?.topic).toBe('balance');
  state = act(state, 'drop', {type:'chatgpt_delete', id:'first'});
  expect(state.protagonists!.devices.soyo.chatGpt?.threads.map(t => t.id)).toEqual(['second']);
  expect(JSON.stringify(state.protagonists)).not.toContain('我的秘密预算');
  expect(() => act(state, 'first', first)).toThrow();
  state = act(state, 'clear', {type:'chatgpt_clear'});
  expect(parseState(JSON.parse(JSON.stringify(state))).protagonists!.devices.soyo.chatGpt).toEqual({threads:[],activeId:null});
});

it('migrates flat records, including their original replies, and accepts old request receipts', () => {
  const before = enableProtagonists(createInitialState());
  const turns = [{question:'旧版问题',answer:'旧版回答',link:null}];
  const raw = JSON.parse(JSON.stringify(before));
  raw.protagonists.devices.soyo.chatGpt = turns;
  raw.protagonists.operations.push({id:'old',actor:'soyo',owner:'soyo',command:JSON.stringify(ask('old','旧版问题').command)});
  const parsed = parseState(raw);
  expect(parsed.protagonists!.devices.soyo.chatGpt?.threads[0].turns).toEqual(turns);
  const replay = reduceState(parsed, ask('old','旧版问题'));
  expect(replay.protagonists!.devices.soyo.chatGpt?.threads).toHaveLength(1);
  const removed = act(replay, 'erase-old', {type:'chatgpt_delete', id:'legacy'});
  expect(JSON.stringify(removed.protagonists)).not.toContain('旧版问题');
});

it('handles declined actions, unrelated honorifics and contextual follow-ups', () => {
  let s = enableProtagonists(createInitialState());
  function say(id: string, question: string) {
    s = reduceState(s, ask(id, question));
    return s.protagonists!.devices.soyo.chatGpt!.threads[0].turns.at(-1)!;
  }
  expect(say('sum', '帮我算一下（12＋8）×3').answer).toContain('= 60');
  expect(say('zero', '12÷(3-3)').answer).toContain('除数是 0');
  expect(say('skip', '我不想转账').link).toBeNull();
  expect(say('change', '不要转账，只想查余额').topic).toBe('balance');
  expect(say('school', '贵校在哪里？').topic).toBe('offerAgenda');
  expect(say('weather', '出门要带伞吗？').topic).toBe('weather');
  expect(say('tomorrow', '明天呢？').answer).toContain('明天的天气预报');
  expect(say('agenda', '今天的安排').topic).toBe('agenda');
  expect(say('tomorrow-agenda', '明天呢？').topic).toBe('agenda');
});

it('bounds guarded phone receipts and rejects a delayed send even after the receipt is discarded', () => {
  let state = enableProtagonists(createInitialState());
  const initialRevision = state.protagonists!.revision;
  const req = {
    type:'phone_app' as const, owner:'soyo' as const, requestId:'first-guarded',
    command:{type:'chatgpt_ask' as const, question:'这一段会被删除', threadId:null, baseRevision:initialRevision},
  };
  state = reduceState(state, req);
  expect(reduceState(state, req).protagonists!.devices.soyo.chatGpt?.threads[0].turns).toHaveLength(1);
  state = reduceState(state, {type:'phone_app', owner:'soyo', requestId:'erase-guarded',
    command:{type:'chatgpt_clear', baseRevision:state.protagonists!.revision}});
  expect(JSON.stringify(state.protagonists!.operations)).not.toContain('这一段会被删除');
  expect(() => reduceState(state, req)).toThrow();
  expect(state.protagonists!.operations.filter(r => r.command.includes('chatgpt_'))).toHaveLength(1);
});
