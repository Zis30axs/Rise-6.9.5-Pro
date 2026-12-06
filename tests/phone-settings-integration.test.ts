import { describe, it, expect } from 'vitest';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists, defaultPhoneAppearance } from '../src/runtime/protagonist-world';
import { createWorldPhoneApi } from '../src/frontend/world-phone';

describe('handset appearance is not device access',()=>{
  it('round-trips night theme and lock screen preference without changing permission, expenses or another device',async()=>{
    let state=enableProtagonists(createInitialState());
    const api=createWorldPhoneApi({session:'settings',state:()=>state,current:()=>true,busy:()=>false,commit:action=>state=reduceState(state,action)});
    const before=api.read(), previous=structuredClone(state.protagonists!.devices.sakiko);
    await api.act({binding:before.binding,revision:before.revision,requestId:'appearance',owner:'soyo',command:{type:'appearance',appearance:{...defaultPhoneAppearance('soyo'),theme:'dark',lockOnOpen:false}}});
    state=parseState(state);expect(api.read()).toMatchObject({appearance:{theme:'dark',lockOnOpen:false},locked:before.locked,share:before.share,cards:before.cards});
    expect(state.protagonists!.devices.sakiko).toEqual(previous);
    expect(()=>api.readInspected({binding:before.binding,owner:'sakiko'})).toThrow();
  });
});
