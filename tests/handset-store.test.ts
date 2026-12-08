import {describe,expect,it} from 'vitest';
import {createInitialState,parseState,reduceState} from '../src/runtime/model';
import {gameMinute} from '../src/runtime/protagonist-world';

describe('handset App Store',()=>{
  it('persists installs and likes per protagonist, and removes the app and its likes',()=>{
    let state=createInitialState();
    state=reduceState(state,{type:'handset_store',owner:'soyo',operation:'install'});
    state=reduceState(state,{type:'handset_store',owner:'soyo',operation:'like',clipId:'box-cat'});
    state=parseState(JSON.parse(JSON.stringify(state)));
    expect(state.protagonists?.devices.soyo.tiktok?.liked).toEqual(['box-cat']);
    expect(state.protagonists?.devices.sakiko.tiktok).toBeUndefined();
    state=reduceState(state,{type:'switch_protagonist',target:'sakiko'});
    expect(()=>reduceState(state,{type:'handset_store',owner:'soyo',operation:'uninstall'})).toThrow('自己的手机');
    state=reduceState(state,{type:'switch_protagonist',target:'soyo'});
    state=reduceState(state,{type:'handset_store',owner:'soyo',operation:'uninstall'});
    expect(state.protagonists?.devices.soyo.tiktok).toBeUndefined();
    expect(()=>reduceState(state,{type:'handset_store',owner:'soyo',operation:'watch'})).toThrow('还没安装');
    state=reduceState(state,{type:'handset_store',owner:'soyo',operation:'install'});
    expect(state.protagonists?.devices.soyo.tiktok?.liked).toEqual([]);
  });
  it('settles watch time and relief through the normal world clock without charging money',()=>{
    let state=createInitialState();
    state.player.stress=2;
    state=reduceState(state,{type:'handset_store',owner:'soyo',operation:'install'});
    const watched=reduceState(state,{type:'handset_store',owner:'soyo',operation:'watch'});
    expect(gameMinute(watched)-gameMinute(state)).toBe(5);
    expect(watched.player.stress).toBe(0);
    expect(watched.player.balance).toBe(state.player.balance);
    expect(watched.journal).toEqual(expect.arrayContaining([expect.objectContaining({text:expect.stringContaining('TikTok')})]));
  });
});

it('restores a private album and leaves the other installs intact when it is removed', () => {
  let state = createInitialState();
  const base = {type:'handset_store', owner:'soyo'} as const;
  for (const app of ['tiktok','radio','snapbook'] as const)
    state = reduceState(state, {...base, operation:'install', app});
  state = reduceState(state, {...base, operation:'save_photo', scene:'aquarium', note:'蓝色的鱼'});
  state = reduceState(state, {...base, operation:'install', app:'snapbook'});
  const restored = parseState(JSON.parse(JSON.stringify(state)));
  expect(restored.protagonists?.devices.soyo.snapbook?.photos).toEqual([
    {at:gameMinute(state), scene:'aquarium', note:'蓝色的鱼'},
  ]);
  expect(restored.protagonists?.devices.sakiko.snapbook).toBeUndefined();
  const removed = reduceState(restored,{...base,operation:'uninstall',app:'snapbook'});
  expect(removed.protagonists?.devices.soyo).toMatchObject({radio:true,tiktok:{liked:[]}});
  expect(removed.protagonists?.devices.soyo.snapbook).toBeUndefined();
  expect(() => reduceState(removed,{...base,operation:'save_photo',scene:'park',note:''})).toThrow('还没安装');
});
