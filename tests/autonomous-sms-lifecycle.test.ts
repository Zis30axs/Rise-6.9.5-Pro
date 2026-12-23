import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/frontend/App.vue', () => ({ default: { template: '<div>受控界面</div>' } }));
import { mountShell } from '../src/frontend/lifecycle';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { stageAutonomousSms } from '../src/runtime/autonomous-sms';
import type { Bridge, GeneratedStory, WorldState } from '../src/frontend/types';

function reserved() {
  const emma = reduceState(enableProtagonists(createInitialState()), { type: 'switch_protagonist', target: 'emma' });
  const before = reduceState(emma,{type:'choose_academics',majorId:'music'});
  return stageAutonomousSms(before, reduceState(before, { type: 'wait', minutes: 120 }), () => 0);
}
const handles: { dispose(reason?: string): void }[] = [];
afterEach(() => {
  for (const handle of handles.splice(0)) handle.dispose();
  vi.restoreAllMocks(); vi.useRealTimers(); document.body.innerHTML = '';
});
function shell(initial: WorldState = reserved()) {
  vi.useFakeTimers();
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  let saved = parseState(initial), session = 'one', failSave = false;
  const generate = vi.fn<Bridge['generate']>(async () => ({ text: '', phoneMessages: [], autonomousSmsText: '晚一点一起喝茶吗？' }));
  const save = vi.fn<Bridge['save']>(state => {
    if (failSave) throw new Error('受控保存失败');
    saved = parseState(state);
  });
  const cancel = vi.fn();
  const phoneText=vi.fn<NonNullable<Bridge['generatePhoneText']>>(async()=>'[]');
  const bridge: Bridge = {
    kind: 'tavern', label: '受控本地测试', session: () => session, load: () => parseState(saved), save,
    generate, generatePhoneText:phoneText, cancel, onSessionChange: () => () => {}, dispose: () => {},
  };
  const handle = mountShell(window, window, bridge, () => {}); handles.push(handle);
  return { handle, generate, phoneText, save, cancel, state: () => saved, failSave: (value: boolean) => { failSave = value; },
    changeSession: () => { session = 'two'; } };
}
const tick = () => vi.advanceTimersByTimeAsync(1200);
function setHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}
function deferred() {
  let resolve!: (value: GeneratedStory) => void;
  const promise = new Promise<GeneratedStory>(done => { resolve = done; });
  return { promise, resolve };
}

describe('automatic SMS lifecycle transactions', () => {
  it('automatically resumes a saved reservation without requiring a click or marking the UI busy', async () => {
    const x = shell(), id = x.state().autonomousSms!.pending!.id;
    await tick();
    expect(x.generate).toHaveBeenCalledTimes(1);
    expect(x.generate.mock.calls[0]![2]).toEqual({ kind: 'autonomous_sms', ticketId: id });
    expect(x.state().phone.at(-1)).toMatchObject({ id, read: false, text: '晚一点一起喝茶吗？' });
    expect(x.state().protagonists!.npcPhone!.messages.at(-1)).toMatchObject({ id, replyTo: null });
    expect(x.handle.model.busy).toBe(false);
    await tick(); expect(x.generate).toHaveBeenCalledTimes(1);
    x.handle.dispose();
    const reloaded = shell(x.state());
    await tick(); expect(reloaded.generate).not.toHaveBeenCalled();
  });

  it('preserves unread until a visible bound conversation can actually save, including reopen and retry',async()=>{
    const x=shell();await tick();const {handle}=x, message=x.state().phone.at(-1)!, binding=handle.actions.phoneApi!.read().binding;
    const read=(b=binding,c=message.npcId)=>handle.actions.readHandsetThread!(b,c,[message.id]);
    expect(handle.model.externalPhoneOpen).toBe(false);read();expect(handle.model.phoneUnread).toBe(1);
    const anchor=document.createElement('div');document.querySelector('[data-unread-city-root]')!.shadowRoot!.append(anchor);
    handle.actions.openPhone(anchor);read('old-chat');read(binding,'other-contact');expect(x.state().phone.at(-1)?.read).toBe(false);
    x.failSave(true);expect(()=>read()).toThrow('受控保存失败');expect(handle.model.phoneUnread).toBe(1);
    x.failSave(false);read();expect(handle.model.phoneUnread).toBe(0);expect(x.state().phone.at(-1)?.read).toBe(true);
    const writes=x.save.mock.calls.length;handle.actions.closePhone();handle.actions.openPhone(anchor);read();expect(x.save).toHaveBeenCalledTimes(writes);expect(x.generate).toHaveBeenCalledTimes(1);
  });

  it('retains one complete result through failed writes and retries persistence without another model call', async () => {
    const x = shell(), original = parseState(x.state()); x.failSave(true);
    await tick(); await tick();
    expect(x.generate).toHaveBeenCalledTimes(1);
    expect(x.handle.model.state).toEqual(original);
    expect(x.state()).toEqual(original);
    x.failSave(false); await tick();
    expect(x.generate).toHaveBeenCalledTimes(1);
    const id = original.autonomousSms!.pending!.id;
    expect(x.state().phone.filter(row => row.id === id)).toHaveLength(1);
    expect(x.state().protagonists!.npcPhone!.messages.filter(row => row.id === id)).toHaveLength(1);
    expect(x.state().protagonists!.devices.emma.notifications.filter(row => row.id === `message:${id}`)).toHaveLength(1);
    expect(x.state().autonomousSms!.pending).toBeNull();
  });

  it('sends only public input on an explicit Xitter refresh; silence and late results never write',async()=>{
    const initial=enableProtagonists(createInitialState());initial.story.push({id:'secret-story',role:'user',text:'PRIVATE-STORY-41'});
    initial.phone.push({id:'private-msg',npcId:initial.contacts[0].id,text:'PRIVATE-SMS-41',read:false,at:'第 1 天 17:20'});
    const x=shell(initial),anchor=document.createElement('div');document.querySelector('[data-unread-city-root]')!.shadowRoot!.append(anchor);
    x.handle.actions.openPhone(anchor);expect(x.phoneText).not.toHaveBeenCalled();const writes=x.save.mock.calls.length;
    await x.handle.actions.refreshNetwork!();expect(x.phoneText).toHaveBeenCalledTimes(1);
    expect(x.phoneText.mock.calls[0].join(' ')).not.toMatch(/PRIVATE-(?:STORY|SMS)-41/);expect(x.save).toHaveBeenCalledTimes(writes);
    let finish!:(v:string)=>void;x.phoneText.mockImplementationOnce(()=>new Promise(done=>{finish=done;}));
    const pending=x.handle.actions.refreshNetwork!();x.handle.actions.closePhone();x.handle.actions.openPhone(anchor);
    finish(JSON.stringify([{author:'纸飞机',text:'不应存入重新打开的手机。',fact:null}]));await pending;
    expect(x.state().protagonists?.internet?.posts??[]).toEqual([]);expect(x.save).toHaveBeenCalledTimes(writes);expect(x.generate).not.toHaveBeenCalled();
  });

  it('settles failed or malformed background generation silently without repeated calls', async () => {
    const x = shell(); x.generate.mockRejectedValueOnce(new Error('受控模型失败'));
    await tick(); await tick();
    expect(x.generate).toHaveBeenCalledTimes(1);
    expect(x.state().autonomousSms!.pending).toBeNull();
    expect(x.handle.model.notice).toBe('');
    const invalid = shell(); invalid.generate.mockResolvedValueOnce({ text: '伪造主线正文', phoneMessages: [], autonomousSmsText: '不应送达' });
    await tick();
    expect(invalid.state().phone.some(row => row.text === '不应送达')).toBe(false);
    expect(invalid.state().story.some(row => row.text === '伪造主线正文')).toBe(false);
    expect(invalid.state().autonomousSms!.pending).toBeNull();
  });

  it('drops late responses after a chat switch or shell disposal', async () => {
    const x = shell(), job = deferred(); x.generate.mockReturnValueOnce(job.promise);
    await tick(); x.changeSession();
    job.resolve({ text: '', phoneMessages: [], autonomousSmsText: '旧聊天迟到消息' });
    await Promise.resolve(); await Promise.resolve();
    expect(x.save).not.toHaveBeenCalled();
    const y = shell(), other = deferred(); y.generate.mockReturnValueOnce(other.promise);
    await tick(); y.handle.dispose();
    other.resolve({ text: '', phoneMessages: [], autonomousSmsText: '退出后迟到消息' });
    await Promise.resolve(); await Promise.resolve();
    expect(y.save).not.toHaveBeenCalled();
  });

  it('drops an in-flight result after game time advances, preserving the newer action', async () => {
    const x = shell(), job = deferred(), id = x.state().autonomousSms!.pending!.id;
    x.generate.mockReturnValueOnce(job.promise); await tick();
    x.handle.actions.dispatch({ type: 'wait', minutes: 5 });
    const advanced = parseState(x.state());
    job.resolve({ text: '', phoneMessages: [], autonomousSmsText: '过时消息' });
    await Promise.resolve(); await Promise.resolve();
    expect(x.state()).toEqual(advanced);
    expect(x.state().phone.some(row => row.id === id)).toBe(false);
  });

  it('allows a foreground story to preempt the background result without overwriting the story', async () => {
    const x = shell(), job = deferred(); x.generate.mockReturnValueOnce(job.promise);
    await tick(); x.generate.mockResolvedValueOnce({ text: '这一轮主线已经保存。', phoneMessages: [] });
    await x.handle.actions.send('继续观察');
    job.resolve({ text: '', phoneMessages: [], autonomousSmsText: '被抢占的背景消息' });
    await Promise.resolve(); await Promise.resolve();
    expect(x.state().story.at(-1)?.text).toBe('这一轮主线已经保存。');
    expect(x.state().phone.some(row => row.text === '被抢占的背景消息')).toBe(false);
  });

  it('retires an expired reservation restored from disk without calling the model', async () => {
    const stale = reduceState(reserved(), { type: 'wait', minutes: 5 });
    const x = shell(stale);
    await tick();
    expect(x.generate).not.toHaveBeenCalled();
    expect(x.state().autonomousSms!.pending).toBeNull();
    expect(x.state().clock).toEqual(stale.clock);
    await tick(); expect(x.generate).not.toHaveBeenCalled();
  });

  it('saves an in-flight autonomous SMS while hidden without generating it again on return', async () => {
    const x = shell(), job = deferred(), id = x.state().autonomousSms!.pending!.id;
    x.generate.mockReturnValueOnce(job.promise);
    setHidden(true);
    await tick();
    expect(x.generate).not.toHaveBeenCalled();
    setHidden(false);
    await tick();
    setHidden(true);
    job.resolve({ text: '', phoneMessages: [], autonomousSmsText: '晚点一起喝茶吗？' });
    await tick();
    expect(x.state().phone.filter(row => row.id === id)).toMatchObject([{ text: '晚点一起喝茶吗？', read: false }]);
    expect(x.state().autonomousSms!.pending).toBeNull();
    setHidden(false);
    await tick();
    expect(x.generate).toHaveBeenCalledTimes(1);
    expect(x.cancel).not.toHaveBeenCalled();
  });

  it('waits for a manual NPC reply request and delivers its result while the page is hidden', async () => {
    const initial = reserved(); initial.autonomousSms!.pending = null;
    const x = shell(initial), api = x.handle.actions.phoneApi!;
    const view = api.read();
    await api.act({ binding: view.binding, revision: view.revision, requestId: 'manual-only', owner: 'emma',
      command: { type: 'send_npc_message', npcId: 'majo-yuki', text: '晚点聊吗？' } });
    await tick(); await tick();
    expect(x.generate).not.toHaveBeenCalled();
    expect(x.state().protagonists!.npcPhone!.messages.at(-1)).toMatchObject({ direction: 'outgoing', status: 'pending' });
    const job = deferred();
    x.generate.mockReturnValueOnce(job.promise);
    const reply = api.retryReply('npc:manual-only');
    setHidden(true);
    job.resolve({ text: '晚点有空。', phoneMessages: [] });
    await reply;
    expect(x.state().protagonists!.npcPhone!.messages.filter(row => row.replyTo === 'npc:manual-only'))
      .toMatchObject([{ direction: 'incoming', text: '晚点有空。' }]);
    setHidden(false);
    await api.retryReply('npc:manual-only');
    expect(x.generate).toHaveBeenCalledTimes(1);
    expect(x.generate.mock.calls[0]![2]).toEqual({ kind: 'npc_phone_reply', messageId: 'npc:manual-only' });
  });


  it('commits each silent group perspective against the same outgoing bubble without sending mail', async () => {
    let initial = enableProtagonists(createInitialState());
    const members = ['reader-a', 'reader-b'];
    for (const [index, id] of members.entries()) initial.contacts.push({
      id, name: ['小夏', '小秋'][index]!, tag: '同学', summary: '排练同伴', affinity: 0, status: '好友',
      portraitId: 'deepseek', sourcePersonId: null, isMain: false,
    });
    initial = reduceState(initial, { type: 'phone_app', requestId: 'make-group', owner: 'soyo',
      command: { type: 'group_manage', op: 'create', groupId: null, name: '排练群', memberIds: members } });
    initial = reduceState(initial, { type: 'phone_app', requestId: 'silent-group', owner: 'soyo',
      command: { type: 'send_group_message', groupId: 'mine-soyo-1', text: '明天见！' } });
    const x = shell(initial), api = x.handle.actions.phoneApi!;
    x.generate.mockResolvedValueOnce({ text: '', phoneMessages: [], phoneDecision: 'silence', phoneSceneText: '她把手机收进口袋。' })
      .mockResolvedValueOnce({ text: '', phoneMessages: [], phoneDecision: 'silence', phoneSceneText: '她低头收好琴谱。' });
    const id = 'npc:silent-group';
    await api.retryReply(id);
    const view = api.read();
    const scenes = view.phoneScenes.filter(link => link.messageId === id);
    expect(new Set(scenes.map(link => link.storyId)).size).toBe(2);
    expect(scenes.map(link => link.viewpoint).sort()).toEqual(['小夏', '小秋']);
    expect(x.state().phone).toEqual(initial.phone);
    expect(x.state().protagonists!.npcPhone!.messages.filter(row => row.replyTo === id)).toHaveLength(0);
    await api.retryReply(id);
    expect(x.generate).toHaveBeenCalledTimes(2);
  });

  it('retires an unsent reservation when the player manually contacts the same NPC', async () => {
    const x = shell(), task = x.state().autonomousSms!.pending!, api = x.handle.actions.phoneApi!;
    expect(task.kind).toBe('npc');
    const view = api.read();
    await api.act({ binding: view.binding, revision: view.revision, requestId: 'preempt-reservation', owner: 'emma',
      command: { type: 'send_npc_message', npcId: task.peerId, text: '这次由我先联系你。' } });
    await tick();
    expect(x.generate).not.toHaveBeenCalled();
    expect(x.state().autonomousSms!.pending).toBeNull();
    expect(x.state().protagonists!.npcPhone!.messages.at(-1)).toMatchObject({ direction: 'outgoing', status: 'pending', text: '这次由我先联系你。' });
  });

});

it('pauses a map trip while hidden and settles exactly once after returning', async () => {
  const x = shell(createInitialState());
  vi.spyOn(Math, 'random').mockReturnValue(0.99);
  const trip = x.handle.actions.interact!({ type: 'novel_travel', locationId: 'commercial' });
  expect(x.handle.model.interaction?.phase).toBe('progress');
  const before = x.state();
  setHidden(true);
  await tick();
  expect(x.state()).toEqual(before);
  expect(x.handle.model.interaction?.phase).toBe('progress');
  setHidden(false);
  x.handle.actions.skipTravel!();
  await tick();
  expect(x.handle.model.interaction).toBeNull();
  expect(await trip).toBe(true);
  expect(x.state().locationId).toBe('commercial');
  expect(x.handle.model.busy).toBe(false);
  setHidden(false);
});
