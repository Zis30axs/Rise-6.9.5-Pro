import { describe, expect, it } from 'vitest';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists, protagonistNames } from '../src/runtime/protagonist-world';
import { PROTAGONISTS } from '../src/runtime/dual-protagonists';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { phoneThreads, threadBubbles } from '../src/frontend/phone/inbox';

describe('phone identity and private inbox follow the active viewpoint', () => {
  it('reads each owner from the world, never from the host user profile', () => {
    let state = enableProtagonists(createInitialState());
    const api = createWorldPhoneApi({ session:'chat-a', state:()=>state, current:()=>true, busy:()=>false,
      commit:action=>state=reduceState(state,action) });
    for (const target of PROTAGONISTS) {
      if (state.protagonists!.accounts.active !== target) state=reduceState(state,{type:'switch_protagonist',target});
      expect(api.read()).toMatchObject({owner:target,name:protagonistNames[target],binding:JSON.stringify(['chat-a',target])});
      expect(phoneThreads(state).some(t=>t.id==='pro:'+target)).toBe(false);
    }
  });
  it('preserves the sender identity when the recipient reads the same message',()=>{
    let s = enableProtagonists(createInitialState());
    s=reduceState(s,{type:'phone_app',requestId:'greeting',owner:'soyo',command:{type:'send_message',to:'sakiko',text:'待会儿见。'}});
    s=reduceState(s,{type:'switch_protagonist',target:'sakiko'});
    const rows=threadBubbles(s,phoneThreads(s).find(t=>t.id==='pro:soyo')!).filter(r=>r.text==='待会儿见。');
    expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({speaker:protagonistNames.soyo,outgoing:false});
  });
});
