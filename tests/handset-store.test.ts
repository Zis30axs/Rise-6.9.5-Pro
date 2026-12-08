import {describe,expect,it} from 'vitest';
import {readShortVideos} from '../src/runtime/short-video-feed';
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

it('keeps a refreshed feed on the installing phone and bounds likes when replacing it', () => {
  const base = {type:'handset_store', owner:'soyo'} as const;
  const feed = readShortVideos('雨停了｜电车进站｜水面映出站台灯。｜雨后 电车');
  let state = reduceState(createInitialState(),{...base, operation:'install'});
  state = reduceState(state,{...base,operation:'refresh_feed',feed});
  state = reduceState(state,{...base,operation:'like',clipId:feed[0]!.id});
  const saved = parseState(JSON.parse(JSON.stringify(state)));
  expect(saved.protagonists?.devices.soyo.tiktok).toEqual({liked:[feed[0]!.id],feed});
  expect(saved.protagonists?.devices.sakiko.tiktok).toBeUndefined();
  expect(feed[0]).toMatchObject({footage:'last-tram',imageSearch:'雨后 电车'});
  const next = reduceState(saved,{...base,operation:'refresh_feed',feed:readShortVideos('窗边|下课了|风吹进教室。')});
  expect(next.protagonists?.devices.soyo.tiktok?.liked).toEqual([]);
  expect(gameMinute(next)).toBe(gameMinute(saved));
});
