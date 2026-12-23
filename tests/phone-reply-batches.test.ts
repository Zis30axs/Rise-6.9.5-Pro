import { describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, reactive, toRaw } from 'vue';
import Messages from '../src/frontend/phone/Messages.vue';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { phoneThreads, threadBubbles, unreadLockPreview } from '../src/frontend/phone/inbox';
import { applyNpcPhoneReply, npcPhoneReplyContext } from '../src/runtime/npc-phone';
import { applyPhoneReply, enableProtagonists } from '../src/runtime/protagonist-world';
import { appendPhoneReplyScene } from '../src/runtime/phone-scene';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { phoneReplyContext, parsePhoneReplyWithScene, phoneReplyProtocol } from '../src/runtime/phone-reply';
import { parseAutonomousSmsReply } from '../src/runtime/autonomous-sms';
import { phoneMessageBubbles } from '../src/runtime/group-stickers';

const sticker = '[千早爱音_期待]';
const modelReply = ['好啊。', '我晚点过去。', sticker];
const envelope = (payload: object) => '<phone_reply>'+JSON.stringify(payload)+'</phone_reply>';
const expected = [
  {kind:'text',text:modelReply[0]}, {kind:'text',text:modelReply[1]}, {kind:'sticker',id:'mygo-anon-03',label:'千早爱音 · 期待'},
];
const own = () => enableProtagonists(createInitialState());

describe('短信连发与私聊表情包', () => {
  it('合并立希的独立表情字段，保留三句话和图片，禁止伪造与超额', () => {
    const messages = ['……六点。你还真是不睡觉。','下午两点前不行，我要把谱子过一遍。三点，RiNG那边能腾出练习室。','迟到一分钟就多加二十遍。'];
    const stickers = ['[椎名立希_啧]'];
    const parse = (data: object) => parsePhoneReplyWithScene(envelope(data), 'six', true).text;
    const text = parse({messages, stickers})!;
    expect(phoneMessageBubbles(text)).toMatchObject([{text:messages[0]}, {text:messages.slice(1).join('\n')}, {kind:'sticker', label:'椎名立希 · 啧'}]);
    expect(parse({messages:[], stickers})).toBe(stickers[0]);
    expect(parse({messages:stickers, stickers})).toBe(stickers[0]);
    expect(parseAutonomousSmsReply('<autonomous_sms>'+JSON.stringify({messages, stickers})+'</autonomous_sms>')).toBe(text);
    for (const bad of [{text:null,stickers}, {messages,stickers:['[未知]']}, {messages,stickers:'x'},
      {messages:['a'.repeat(999)],stickers}, {messages,stickers:[sticker,sticker,sticker]}]) expect(()=>parse(bad)).toThrow();
  });
  it('接收 1–3 项并保留邀约、离屏剧情、旧文本和 NPC 静默', () => {
    const parsed = parsePhoneReplyWithScene(envelope({messages:modelReply,inviteDecision:'accepted'})+'<story>灯亮了。</story>', 'test', true);
    expect(phoneMessageBubbles(parsed.text!)).toEqual(expected);
    expect(parsed).toMatchObject({inviteDecision:'accepted',sceneText:'灯亮了。'});
    expect(parsePhoneReplyWithScene(envelope({text:'旧版本'}),'test').text).toBe('旧版本');
    expect(parsePhoneReplyWithScene(envelope({text:null}),'test',true).text).toBeNull();
    for(const payload of [{messages:[]},{messages:[null]},{text:'旧',messages:['新']},{messages:['a','b','c','d']},{messages:['好'.repeat(1001)]}]) {
      expect(()=>parsePhoneReplyWithScene(envelope(payload),'test',true)).toThrow();
    }
    expect(phoneReplyProtocol({npc:true})).toContain('私聊可把 stickers');
  });

  it('主动短信接受同一格式，仍支持静默和旧字段', () => {
    const parse = (model:object) => parseAutonomousSmsReply('<autonomous_sms>'+JSON.stringify(model)+'</autonomous_sms>');
    expect(phoneMessageBubbles(parse({messages:modelReply})!)).toEqual(expected);
    expect(parse({text:null})).toBeNull();
    expect(()=>parse({messages:['a'.repeat(501)]})).toThrow();
    expect(()=>parse({messages:['你好'],locationId:'home'})).toThrow();
  });

  it('NPC 私聊重读后仍有三条气泡，已收和视角只记一次', () => {
    let state = reduceState(own(), {type:'switch_protagonist',target:'emma'});
    state = reduceState(state, {type:'phone_app',owner:'emma',requestId:'batch-dm',command:{type:'send_npc_message',npcId:'majo-yuki',text:'来吗？'}});
    const source = 'npc:batch-dm';
    expect(npcPhoneReplyContext(state,source).stickers).toContain(sticker);
    const payload = parsePhoneReplyWithScene(envelope({messages:modelReply}),source,true);
    state = applyNpcPhoneReply(state,source,payload.text,'majo-yuki');
    expect(applyNpcPhoneReply(state,source,payload.text,'majo-yuki')).toEqual(state);
    state = parseState(appendPhoneReplyScene(state,source+':reply','她拿起手机。'));
    const thread = phoneThreads(state).find(t=>t.id==='npc:majo-yuki')!;
    const inbox = threadBubbles(state,thread).filter(m=>!m.outgoing);
    expect(inbox).toHaveLength(1);
    expect(inbox[0]!.scenes).toHaveLength(1);
    expect(phoneMessageBubbles(inbox[0]!.text)).toEqual(expected);
    const unread = unreadLockPreview(state).find(m=>m.id===source+':reply');
    expect(unread?.text).toBe('好啊。 我晚点过去。 [表情包]');
  });

  it('主角私聊也有表情提示，同一批气泡跨视角不串身份', () => {
    let state = reduceState(own(), {type:'phone_app',owner:'soyo',requestId:'batch-pro',command:{type:'send_message',to:'sakiko',text:'一起吃饭？'}});
    const source = state.protagonists!.conversations!.at(-1)!.id;
    expect(phoneReplyContext(state,source).stickers).toContain('[丰川祥子_打call]');
    const {text} = parsePhoneReplyWithScene(envelope({messages:modelReply}),source);
    state = parseState(applyPhoneReply(state,source,text!));
    const forSoyo = phoneThreads(state).find(t=>t.id==='pro:sakiko')!;
    expect(phoneMessageBubbles(threadBubbles(state,forSoyo).at(-1)!.text)).toEqual(expected);
    const switched = reduceState(state,{type:'switch_protagonist',target:'sakiko'});
    const forSakiko = phoneThreads(switched).find(t=>t.id==='pro:soyo')!;
    const last = threadBubbles(switched,forSakiko).at(-1)!;
    expect(last).toMatchObject({speaker:'丰川祥子',outgoing:true});
    expect(phoneMessageBubbles(last.text)).toEqual(expected);
  });

  it('私聊实际短信页显示三个气泡，贴纸按钮能把另一张表情发送到该会话', async () => {
    let state = reduceState(own(), {type:'switch_protagonist',target:'emma'});
    state = reduceState(state, {type:'phone_app',owner:'emma',requestId:'batch-ui',command:{type:'send_npc_message',npcId:'majo-yuki',text:'来吗？'}});
    state = parseState(applyNpcPhoneReply(state,'npc:batch-ui',modelReply.join('\n\n'),'majo-yuki'));
    const model = reactive({state,phoneContactUnread:[],busy:false,memoryScope:'batch'} as unknown as ShellModel);
    const phoneApi = createWorldPhoneApi({session:'batch',current:()=>true,busy:()=>false,state:()=>toRaw(model.state),
      commit:action=>{model.state=reduceState(toRaw(model.state),action);return toRaw(model.state);}});
    const actions = {phoneApi} as unknown as ShellActions;
    const root = document.body.appendChild(document.createElement('div'));
    const app = createApp(Messages,{model,actions,target:phoneThreads(state).find(t=>t.id==='npc:majo-yuki')!.contactId,editor:false});
    try {
      app.mount(root);
      expect(root.querySelectorAll('.hs-bubble[data-out=false]')).toHaveLength(3);
      expect(root.querySelector('.hs-bubble[data-out=false] img')?.getAttribute('alt')).toBe('千早爱音 · 期待');
      root.querySelector<HTMLButtonElement>('.ms-sticker-toggle')!.click();
      await nextTick();
      root.querySelector<HTMLButtonElement>('.ms-sticker-grid button')!.click();
      await nextTick();
      await vi.waitFor(()=>expect(root.querySelector('.hs-bubble[data-out=true] img'),root.querySelector('[role=alert]')?.textContent??'').not.toBeNull());
    } finally { app.unmount();root.remove(); }
  });
});
