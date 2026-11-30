import { describe, expect, it } from 'vitest';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { enableProtagonists, personState } from '../src/runtime/protagonist-world';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { peekHistory } from '../src/frontend/phone/phone-history';

function fixture() {
  let state=enableProtagonists(createInitialState());
  const commit=(action:any)=>state=reduceState(state,action);
  commit({type:'novel_travel',locationId:'sports'});
  commit({type:'phone_app',owner:'soyo',requestId:'soyo-sms',command:{type:'send_message',to:'sakiko',text:'今天一起去排练吗？'}});
  commit({type:'switch_protagonist',target:'sakiko'});
  commit({type:'novel_travel',locationId:'sports'});
  commit({type:'phone_app',owner:'sakiko',requestId:'sakiko-sms',command:{type:'send_message',to:'soyo',text:'好的，带上乐谱。'}});
  commit({type:'phone_app',owner:'sakiko',requestId:'sakiko-share',command:{type:'device',locked:true,share:'read'}});
  commit({type:'switch_protagonist',target:'soyo'});
  let current=true;
  const api=createWorldPhoneApi({session:'peek-sync',current:()=>current,busy:()=>false,state:()=>state,commit});
  return {api,commit,state:()=>state,reload:()=>{state=parseState(JSON.parse(JSON.stringify(state)));},end:()=>{current=false;}};
}

describe('ordinary phone peek for playable characters', () => {
  it('never displays a separately generated Sakiko phone from Soyo’s viewpoint', () => {
    let state = enableProtagonists(createInitialState());
    const api = createWorldPhoneApi({ session:'peek-sync', current:()=>true, busy:()=>false,
      state:()=>state, commit:action => (state=reduceState(state,action)) });
    expect(()=>api.readInspected({binding:api.read().binding,owner:'sakiko'})).toThrow('重新拿起');
    expect(api.read().owner).toBe('soyo');
    expect(state.protagonists!.accounts.phoneAccess).toHaveLength(0);
    expect(state.protagonists!.conversations).toHaveLength(0);
  });
  it('reads the same paired messages from ordinary inspection, save reload and Sakiko’s own phone', async () => {
    const f=fixture(),first=f.api.read();
    const request={binding:first.binding,revision:first.revision,owner:'sakiko' as const,requestId:'ordinary-peek',command:{type:'inspect' as const,section:'messages' as const}};
    const before=structuredClone(f.state().protagonists!.conversations);
    const shown=peekHistory(await f.api.act(request));
    const pair=shown.filter(m=>m.id==='dual:soyo-sms'||m.id==='dual:sakiko-sms');
    expect(pair.map(m=>[m.speaker,m.text])).toEqual([['长崎素世','今天一起去排练吗？'],['丰川祥子','好的，带上乐谱。']]);
    expect(f.state().protagonists!.conversations).toEqual(before);
    const revision=f.api.read().revision;
    expect(peekHistory(f.api.readInspected(request))).toEqual(shown);
    expect(f.api.read().revision).toBe(revision);
    expect(f.state().protagonists!.accounts.phoneAccess).toHaveLength(1);
    f.reload();
    expect(peekHistory(f.api.readInspected(request))).toEqual(shown);
    f.commit({type:'phone_app',owner:'soyo',requestId:'soyo-new',command:{type:'send_message',to:'sakiko',text:'我已经出门了。'}});
    const refreshed=peekHistory(f.api.readInspected(request));
    expect(refreshed.find(m=>m.id==='dual:soyo-new')?.text).toBe('我已经出门了。');
    f.commit({type:'switch_protagonist',target:'sakiko'});
    expect(peekHistory(f.api.read())).toEqual(refreshed);
    expect(()=>f.api.readInspected(request)).toThrow('重新拿起');
  });
  it('requires a newly recorded inspection after closing the app, even for the same viewer and device',async()=>{
    const f=fixture(),v=f.api.read(),request={binding:v.binding,revision:v.revision,owner:'sakiko' as const,requestId:'first-open',command:{type:'inspect' as const,section:'messages' as const}};
    await f.api.act(request);f.api.endInspection();expect(()=>f.api.readInspected(request)).toThrow('重新拿起');
    await expect(f.api.act(request)).rejects.toThrow('重新拿起');
    await f.api.act({...request,requestId:'second-open',revision:f.api.read().revision});expect(f.api.readInspected(request).owner).toBe('sakiko');expect(f.state().protagonists!.accounts.phoneAccess).toHaveLength(2);
  });
  it('checks permissions for initial inspection, refresh and replay without exposing a locked or distant phone', async () => {
    const f=fixture(),first=f.api.read();
    const request={binding:first.binding,revision:first.revision,owner:'sakiko' as const,requestId:'permission-peek',command:{type:'inspect' as const,section:'messages' as const}};
    expect(()=>f.api.readInspected(request)).toThrow('重新拿起');
    await f.api.act(request);
    f.state().protagonists!.devices.sakiko.share='none';
    expect(()=>f.api.readInspected(request)).toThrow('锁定');
    await expect(f.api.act(request)).rejects.toThrow('锁定');
    f.state().protagonists!.devices.sakiko.share='read';
    const remote=personState(f.state(),'sakiko');
    remote.locationId='library';
    remote.scene={x:-2,z:-12,yaw:0,areaId:'library',seed:'peek',encounterId:null};
    expect(()=>f.api.readInspected(request)).toThrow('同一地点');
    f.end();
    expect(()=>f.api.readInspected(request)).toThrow('连接已结束');
  });
});
