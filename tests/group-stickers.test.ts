import {describe,expect,it} from 'vitest';
import {GROUP_STICKER_PACKS,GROUP_STICKER_TOKENS,groupMessageParts,groupMessagePreview} from '../src/runtime/group-stickers';
import {groupStickerSource} from '../src/frontend/phone/group-sticker-art';
import {createInitialState,parseState,reduceState} from '../src/runtime/model';
import {enableProtagonists} from '../src/runtime/protagonist-world';
import {applyNpcPhoneReply,npcPhoneReplyContext} from '../src/runtime/npc-phone';
import {phoneThreads,threadBubbles} from '../src/frontend/phone/inbox';

describe('群聊表情包',()=>{
  it('每个内置记号都有本地图片，兼容素材原文件里的素世名称',()=>{
    expect(GROUP_STICKER_PACKS.map(pack=>pack.sets.flatMap(set=>set.stickers).length)).toEqual([20,60,45,15]);
    expect(new Set(GROUP_STICKER_TOKENS).size).toBe(140);
    for(const token of GROUP_STICKER_TOKENS){
      const [part]=groupMessageParts(token);
      expect(part?.kind==='sticker'&&groupStickerSource(part.id)).toBeTruthy();
    }
    expect(groupMessageParts('[长崎爽世_侧目]')).toEqual(groupMessageParts('[长崎素世_侧目]'));
    expect(groupMessageParts('[长崎爽世_生气]')[0]).toMatchObject({id:'mygo-soyo-02'});
    expect(groupMessageParts('[长崎爽世_生气（动图）]')[0]).toMatchObject({id:'mygo-motion-soyo-03'});
    expect(groupMessageParts('[丰川祥子_打call]')[0]).toMatchObject({id:'mujica-sakiko-02'});
  });

  it('可以单发、配文字，兼容 npc_1:；未知记号、句中引用与外链保留为文字',()=>{
    expect(groupMessageParts('好呀！\r\nnpc_1:[千早爱音_期待]\r\n明天见。')).toEqual([
      {kind:'text',text:'好呀！'},
      {kind:'sticker',id:'mygo-anon-03',label:'千早爱音 · 期待'},
      {kind:'text',text:'明天见。'},
    ]);
    expect(groupMessagePreview('[千早爱音_期待]')).toBe('[表情包]');
    const plain='你说的是 [千早爱音_期待] 吗？\n[千早爱音_未知]\n[https://example.com/a.png]';
    expect(groupMessageParts(plain)).toEqual([{kind:'text',text:plain}]);
  });

  it('群发及 NPC 原有回复能读档；表情名或前缀不能替换真实发件人',()=>{
    const owner='soyo';
    const first=enableProtagonists(createInitialState());
    const s=reduceState(first,{type:'phone_app',requestId:'sticker-create',owner,command:{type:'group_manage',op:'create',groupId:null,name:'排练群',memberIds:['bang-tomori','bang-taki']}});
    const withSticker=reduceState(s,{type:'phone_app',requestId:'sticker-send',owner,command:{type:'send_group_message',groupId:'mine-soyo-1',text:'[千早爱音_期待]'}});
    const source=withSticker.protagonists!.npcPhone!.messages.at(-1)!;
    const context=npcPhoneReplyContext(withSticker,source.id);
    expect(context.group?.stickers).toContain('[千早爱音_期待]');
    const reply=applyNpcPhoneReply(withSticker,source.id,'好呀！\nnpc_1:[千早爱音_期待]',context.actor.id);
    const reloaded=parseState(reply);
    const thread=phoneThreads(reloaded).find(t=>t.id==='group:mine-soyo-1')!;
    const [out,incoming]=threadBubbles(reloaded,thread);
    expect(out).toMatchObject({outgoing:true,text:'[千早爱音_期待]'});
    expect(incoming).toMatchObject({outgoing:false,speaker:context.actor.name});
    expect(groupMessageParts(incoming!.text).at(-1)).toMatchObject({kind:'sticker',id:'mygo-anon-03'});
  });
});
