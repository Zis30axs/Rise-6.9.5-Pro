import { describe, expect, it } from 'vitest';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { applyPhoneReply, enableProtagonists, personState } from '../src/runtime/protagonist-world';
import { applyNpcPhoneReply } from '../src/runtime/npc-phone';
import { parsePhoneReply, parseNpcPhoneReply, parsePhoneReplyWithScene, phoneReplyProtocol } from '../src/runtime/phone-reply';
import { appendPhoneReplyScene, mainStoryEntries, phoneSceneId, withOptionalPhoneReplyScene, phoneStageForEntry } from '../src/runtime/phone-scene';
import { phoneThreads, threadBubbles } from '../src/frontend/phone/inbox';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { selectPromptStory } from '../src/runtime/prompt-pruning';
import { capturePhoneStage, phoneStageCategory, choosePhoneStageOutfit } from '../src/runtime/phone-stage';

const id = 'npc:42bbbc3d-eac6-4e5c-91a4-1b9dd455abb7';
const narrated = '目白台的房间里安静下来。\n“周六吗。”<tts>王冢真唯|confident|周六吗。</tts>';
const combined = '<phone_reply>{"messageId":"' + id + '","text":"十点见！"}</phone_reply>\n' + narrated;

describe('optional manual SMS off-screen narrative', () => {
  it('includes group and invitation rules only when applicable',()=>{
    const plain=phoneReplyProtocol({npc:true});
    expect(plain).not.toContain('group.stickers');expect(plain).not.toContain('inviteAgenda');
    expect(plain).toContain('</phone_reply> 后另起一行写 <story>');
    expect(phoneReplyProtocol({npc:true,group:true})).toContain('group.stickers');
    expect(phoneReplyProtocol({npc:false,invitation:true})).toContain('inviteAgenda');
  });
  it('keeps the phone reply JSON separate from the trailing novel, accepting original output', () => {
    expect(parseNpcPhoneReply(combined,id)).toBe('十点见！');
    expect(parsePhoneReply(combined,id)).toBe('十点见！');
    expect(parsePhoneReplyWithScene(combined,id,true)).toEqual({text:'十点见！',sceneText:narrated});
    expect(parsePhoneReplyWithScene('<phone_reply>{"messageId":"' + id + '","text":"好的"}</phone_reply>',id))
      .toEqual({text:'好的'});
  });

  it('accepts a phone tag after unstructured model reasoning', () => {
    const raw = '[assistant]\n[reasoning]\n思考内容\n[content]\n' + combined;
    expect(parsePhoneReplyWithScene(raw, id, true)).toEqual({ text: '十点见！', sceneText: narrated });
  });

  it('chooses the final complete phone tag instead of an example inside planning', () => {
    const raw = [
      '[assistant]',
      '[reasoning]',
      '准备回复。',
      '[content]',
      '<konatan_planning~>',
      '格式示例：`<phone_reply>{"messageId":"' + id + '","text":"示例内容"}</phone_reply>`',
      '</konatan_planning~>',
      '<tucao>只保存正式短信。</tucao>',
      '<phone_reply>{"messageId":"' + id + '","text":"正式回复"}</phone_reply>',
      narrated,
    ].join('\n');
    expect(parsePhoneReplyWithScene(raw, id, true)).toEqual({ text: '正式回复', sceneText: narrated });
  });

  it('preserves group text and sticker after an unmatched opening tag in preset planning', () => {
    const raw = [
      '<konatan_planning~>群聊格式用 <escape><phone_reply></escape> 开头。</konatan_planning~>',
      '<tucao>下一段才是短信。</tucao>',
      '<phone_reply>{"messages":["明天记得练漏掉的两拍。","[椎名立希_汗颜吐槽]"]}</phone_reply>',
    ].join('\n');
    const text = '明天记得练漏掉的两拍。\n\n[椎名立希_汗颜吐槽]';
    expect(parsePhoneReplyWithScene(raw, id, true)).toEqual({ text });
    expect(parsePhoneReplyWithScene(raw + '\n' + narrated, id, true)).toEqual({ text, sceneText: narrated });
  });

  it('keeps literal opening tags inside valid SMS and rejects a malformed final reply', () => {
    expect(parsePhoneReply('<phone_reply>{"text":"字面写作 <phone_reply>"}</phone_reply>', id))
      .toBe('字面写作 <phone_reply>');
    const raw = '<phone_reply>{"text":"示例"}</phone_reply>\n格式：<phone_reply>\n<phone_reply>{bad}</phone_reply>';
    expect(() => parsePhoneReply(raw, id)).toThrow('不是有效 JSON');
  });

  it('accepts a complete JSON fence with a sticker, retaining the closed scene before unrelated tags', () => {
    const body = JSON.stringify({messages:['六点。','三点见。','别迟到。'], stickers:['[椎名立希_啧]']});
    const story = '<story>立希抬头看了一眼挂钟。</story>';
    const trailing = '<turn_summary>不属于侧写</turn_summary><world_actions>[{"type":"go_home"}]</world_actions>';
    const fence = '\x60\x60\x60';
    const wrapped = '<phone_reply>\r\n' + fence + 'json\r\n' + body + '\r\n' + fence + '\r\n</phone_reply>';
    const plain = '<phone_reply>' + body + '</phone_reply>';
    for (const raw of [wrapped + story + trailing, fence + 'xml\n' + plain + '\n' + story + '\n' + fence]) {
      expect(parsePhoneReplyWithScene(raw, id, true)).toEqual({
        text:'六点。\n\n三点见。\n别迟到。\n\n[椎名立希_啧]', sceneText:'立希抬头看了一眼挂钟。',
      });
    }
    expect(() => parsePhoneReplyWithScene(wrapped.replace(fence + '\r\n</phone_reply>', '</phone_reply>'), id)).toThrow('JSON');
  });

  it('reads optional inline prose once, preferring a separate story and dropping malformed scenes', () => {
    const raw = (fields: Record<string, unknown>) => '<phone_reply>' + JSON.stringify({messages:['好。'], ...fields}) + '</phone_reply>';
    for (const key of ['sceneText','phoneSceneText','story','scene']) {
      expect(parsePhoneReplyWithScene(raw({[key]:'她放下手机。'}),id)).toEqual({text:'好。',sceneText:'她放下手机。'});
    }
    expect(parsePhoneReplyWithScene(raw({sceneText:'重复侧写'}) + '<story>她抬起头。</story>',id))
      .toEqual({text:'好。',sceneText:'她抬起头。'});
    for (const sceneText of [null, {text:'备注'}, '<story>截断', '<world_actions>[]</world_actions>', '[analysis] 备注', '字'.repeat(6001)]) {
      expect(parsePhoneReplyWithScene(raw({sceneText}),id)).toEqual({text:'好。'});
    }
    expect(() => parsePhoneReplyWithScene(raw({sceneText:'她抬起头。',locationId:'home'}),id)).toThrow('字段「locationId」');
    expect(() => parsePhoneReplyWithScene(raw({world_actions:[]}),id)).toThrow('字段「world_actions」');
    expect(() => parsePhoneReplyWithScene(raw({'<story>':[]}),id)).toThrow('不支持的字段。');
  });

  it('rejects missing SMS tags, but discards invalid side scenes and obsolete echoed IDs', () => {
    expect(() => parsePhoneReplyWithScene('只有普通正文。', id)).toThrow('phone_reply');
    expect(parsePhoneReplyWithScene('前言\n<phone_reply>{"messageId":"wrong","text":"好的"}</phone_reply>', id)).toEqual({text:'好的'});
    expect(parsePhoneReplyWithScene('前言\n' + combined + '<world_actions>[]</world_actions>', id))
      .toEqual({ text: '十点见！' });
  });

  it('rejects invalid SMS fields and ignores extra action tags outside the SMS', () => {
    expect(parsePhoneReplyWithScene(combined,'npc:other',true)).toEqual({text:'十点见！',sceneText:narrated});
    expect(parsePhoneReplyWithScene(combined+'<world_actions>[]</world_actions>',id,true)).toEqual({text:'十点见！'});
    expect(() => parsePhoneReplyWithScene('<phone_reply>{"messageId":"' + id + '","text":null}</phone_reply>',id)).toThrow('字段');
    expect(() => parsePhoneReplyWithScene('<phone_reply>{"messageId":"' + id + '","text":"A","extra":true}</phone_reply>',id,true)).toThrow('字段');
  });

  it('accepts ID-free replies and the original silent SMS followed by Soyo’s scene', () => {
    const originalId = 'npc:phone-6e75baf28905a392f25551eeb2237c7c';
    const scene = '素世把手机翻了个面。客厅里只剩下冰箱的低鸣。';
    for (const payload of [{ text: null }, { messageId: originalId, text: null }]) {
      const raw = '小此的创作思考开始啦！\n<phone_reply>' + JSON.stringify(payload) + '</phone_reply>\n' + scene;
      expect(parsePhoneReplyWithScene(raw, originalId, true)).toEqual({ text: null, sceneText: scene });
    }
    expect(parsePhoneReply('<phone_reply>{"text":"明天见。"}</phone_reply>', originalId)).toBe('明天见。');
    expect(parseNpcPhoneReply('<phone_reply>{"text":null}</phone_reply>', originalId)).toBeNull();
    expect(() => parsePhoneReplyWithScene('<phone_reply>{"text":null,"inviteDecision":"accepted"}</phone_reply>', originalId, true)).toThrow('邀约');
    expect(parsePhoneReplyWithScene('<phone_reply>{"text":null}</phone_reply><world_actions>[]</world_actions>', originalId, true)).toEqual({text:null});
  });

  it('keeps a valid SMS when optional side prose is wrapped in planning tags, cut off, or too long', () => {
    const sms = '<phone_reply>{"messages":["好。","回头见。"]}</phone_reply>';
    for (const tail of ['<konatan_planning~>不要展示</konatan_planning~>', '[reasoning] 不要展示', '<story>未完', '字'.repeat(22_000)]) {
      expect(parsePhoneReplyWithScene(sms + '\n' + tail, id)).toEqual({text:'好。\n\n回头见。'});
    }
    expect(parsePhoneReplyWithScene(sms + '<story>她把手机放到桌上。</story>', id).sceneText).toBe('她把手机放到桌上。');
  });

  it('keeps an applied reply even if the optional scene cannot be linked or validated', () => {
    const answered = createInitialState();
    expect(withOptionalPhoneReplyScene(answered, undefined, narrated)).toBe(answered);
    expect(withOptionalPhoneReplyScene(answered, 'npc:missing:reply', narrated)).toBe(answered);
  });

  it('reopens a silent perspective from the outgoing SMS after reload without creating incoming mail', () => {
    let state = reduceState(enableProtagonists(createInitialState()), { type: 'switch_protagonist', target: 'emma' });
    state = reduceState(state, { type: 'phone_app', requestId: 'silent-dm', owner: 'emma',
      command: { type: 'send_npc_message', npcId: 'majo-yuki', text: '晚点见。' } });
    const source = 'npc:silent-dm', actor = 'majo-yuki';
    const before = state;
    expect(() => appendPhoneReplyScene(before, source, narrated, actor)).toThrow();
    state = applyNpcPhoneReply(state, source, null, actor);
    state = parseState(appendPhoneReplyScene(state, source, narrated, actor));
    expect(state.phone).toEqual(before.phone);
    expect(state.clock).toEqual(before.clock);
    expect(state.protagonists!.npcPhone!.messages).toHaveLength(before.protagonists!.npcPhone!.messages.length);
    expect(mainStoryEntries(state.story)).toEqual(mainStoryEntries(before.story));
    expect(appendPhoneReplyScene(state, source, narrated, actor)).toEqual(state);
    expect(() => appendPhoneReplyScene(state, source, narrated, 'wrong')).toThrow();
    const thread = phoneThreads(state).find(t => t.id === 'npc:' + actor)!;
    const bubble = threadBubbles(state, thread).find(r => r.id === source)!;
    const [scene] = bubble.scenes!;
    let opened = '';
    const api = createWorldPhoneApi({ session: 'silent-dm', current: () => true, busy: () => false,
      state: () => state, commit: () => state, openStory: (_, name) => { opened = name; } });
    const view = api.read();
    expect(view.phoneScenes).toContainEqual(scene);
    api.returnToStory({ binding: view.binding, storyId: scene!.storyId });
    expect(opened).toBe(thread.name);
    state = reduceState(state, { type: 'switch_protagonist', target: 'soyo' });
    expect(() => api.returnToStory({ binding: api.read().binding, storyId: scene!.storyId })).toThrow();
  });

  it('atomically records an NPC reply scene as one assistant story entry without changing game time', () => {
    let state=reduceState(enableProtagonists(createInitialState()),{type:'switch_protagonist',target:'emma'});
    state=reduceState(state,{type:'phone_app',requestId:'scene-npc',owner:'emma',command:{type:'send_npc_message',npcId:'majo-yuki',text:'今晚见？'}});
    const before=state.clock, storyLength=state.story.length;
    const reply=applyNpcPhoneReply(state,'npc:scene-npc','当然。');
    const added=appendPhoneReplyScene(reply,'npc:scene-npc:reply',narrated);
    expect(added.clock).toEqual(before);
    expect(added.protagonists!.npcPhone!.messages.at(-1)?.text).toBe('当然。');
    expect(added.story).toHaveLength(storyLength+1);
    expect(mainStoryEntries(added.story)).toHaveLength(storyLength);
    expect(added.story.at(-1)).toMatchObject({id:phoneSceneId('npc:scene-npc:reply'),role:'assistant',phoneStage:{actorId:'majo-yuki'}});
    expect(added.story.at(-1)!.phoneStage).toEqual(capturePhoneStage(reply,'majo-yuki'));
    expect(added.story.at(-1)!.text).toContain('|王冢真唯|开心|周六吗。|');
    expect(added.story.at(-1)!.text).not.toContain('<tts>');
    expect(added.story.at(-1)!.text).not.toContain('“周六吗。”');
    expect(parseState(added)).toEqual(added);
    expect(appendPhoneReplyScene(added,'npc:scene-npc:reply',narrated)).toEqual(added);
    expect(() => appendPhoneReplyScene(reply,'npc:unknown:reply',narrated)).toThrow('真实收到');
  });

  it('exposes only the current protagonist continuation and validates the return link', () => {
    let state=enableProtagonists(createInitialState());
    state=reduceState(state,{type:'phone_app',requestId:'scene-pro',owner:'soyo',command:{type:'send_message',to:'sakiko',text:'你在吗？'}});
    state=appendPhoneReplyScene(applyPhoneReply(state,'dual:scene-pro','我在。'),'dual:scene-pro:reply','祥子放下了书。');
    const staged=state.story.at(-1)!;
    expect(staged.phoneStage?.actorId).toBe('sakiko');
    expect(staged.phoneStage?.locationId).toBe(personState(state,'sakiko').interior?.roomId??personState(state,'sakiko').locationId);
    expect(phoneStageForEntry(state,staged)).toEqual(staged.phoneStage);
    expect(phoneStageForEntry({...state,clock:{...state.clock,day:state.clock.day+1}},staged)).toEqual(staged.phoneStage);
    const withoutStage={...staged,phoneStage:undefined};
    expect(selectPromptStory([staged])).toEqual(selectPromptStory([withoutStage]));
    expect(phoneStageForEntry(state,{...staged,phoneStage:undefined})?.locationId).toBeNull();
    const opened:{id:string;viewpoint:string}[]=[];
    const api=createWorldPhoneApi({
      session:'scene-session',current:()=>true,busy:()=>false,state:()=>state,
      commit:action=>{state=reduceState(state,action);return state;},openStory:(id,viewpoint)=>opened.push({id,viewpoint}),
    });
    const view=api.read();
    expect(view.phoneScenes).toEqual([{messageId:'dual:scene-pro:reply',storyId:phoneSceneId('dual:scene-pro:reply'),viewpoint:'丰川祥子'}]);
    api.returnToStory({binding:view.binding,storyId:view.phoneScenes[0].storyId});
    expect(opened).toEqual([{id:phoneSceneId('dual:scene-pro:reply'),viewpoint:'丰川祥子'}]);
    expect(() => api.returnToStory({binding:'wrong',storyId:view.phoneScenes[0].storyId})).toThrow('切换');
    state=reduceState(state,{type:'switch_protagonist',target:'emma'});
    expect(api.read().phoneScenes).toEqual([]);
    expect(() => api.returnToStory({binding:api.read().binding,storyId:view.phoneScenes[0].storyId})).toThrow('已不可查看');
  });
});


describe('read-only SMS stage outfits',()=>{
  it('picks school clothing instead of the sender or saved casual outfit without mutating state',()=>{
    const state=enableProtagonists(createInitialState());
    const stage={...capturePhoneStage(state,'sakiko'), locationId:'haneoka-gate',kind:'outdoor' as const,outfitId:'casual'};
    const models=[{id:'casual',person:'sakiko' as const,label:'便服',description:'',tags:['casual'],definitionSha:'x',bundledSoyo:false},{id:'school',person:'sakiko' as const,label:'制服',description:'',tags:['school'],definitionSha:'y',bundledSoyo:false}];
    const before=JSON.stringify(state);expect(phoneStageCategory(stage)).toBe('school');expect(choosePhoneStageOutfit(state,stage,'sakiko',models,'phone')?.id).toBe('school');expect(JSON.stringify(state)).toBe(before);
  });
});
