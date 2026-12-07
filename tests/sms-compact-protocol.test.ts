import {describe,it,expect} from 'vitest';
import {parsePeekDraft} from '../src/frontend/phone/peek-draft';
import {parseGeneratedStory} from '../src/runtime/story-protocol';
import {createInitialState} from '../src/runtime/model';

describe('compact SMS protocols',()=>{
  it('assigns alternating speakers without requiring model speaker fields',()=>{
    const expected=[{speaker:'protagonist',text:'你好'},{speaker:'npc',text:'晚上好'}];
    expect(parsePeekDraft(JSON.stringify(['你好','晚上好']))).toEqual(expected);
    expect(parsePeekDraft(JSON.stringify(expected))).toEqual(expected);
    expect(()=>parsePeekDraft(JSON.stringify(['一条']))).toThrow();
    expect(()=>parsePeekDraft(JSON.stringify(['你好','']))).toThrow();
    expect(()=>parsePeekDraft(JSON.stringify(['你好','晚上好']),[{outgoing:true,text:'你好'},{outgoing:false,text:'晚上好'}])).toThrow();
  });
  it('treats an omitted phone tag as no new SMS and accepts the previous empty form',()=>{
    const state=createInitialState();
    expect(parseGeneratedStory('<story>窗外很安静。</story>',state).phoneMessages).toEqual([]);
    expect(parseGeneratedStory('<story>窗外很安静。</story><phone_messages>[]</phone_messages>',state).phoneMessages).toEqual([]);
  });
});
