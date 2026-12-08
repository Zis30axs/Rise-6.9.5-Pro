import {expect, it, vi} from 'vitest';
import {createApp, h, nextTick, reactive} from 'vue';
import TikTok from '../src/frontend/phone/TikTok.vue';
import {createInitialState,reduceState} from '../src/runtime/model';
import {readShortVideos} from '../src/runtime/short-video-feed';
import AppStore from '../src/frontend/phone/AppStore.vue';

it('shows the Today feature, updates the install button and opens the installed app', async () => {
  const target = document.createElement('div');
  const device = reactive({});
  const opened = [];
  const app = createApp({ render: () => h(AppStore, {
    device, date:'8月28日 星期四', ownerName:'长崎素世', busy:false, tab:'today', notice:'',
    onManage(id) { device[id] = {liked:[]}; }, onOpen(id) { opened.push(id); },
  }) });
  app.mount(target);
  try {
    expect(target.querySelector('h1').textContent).toBe('Today');
    expect(target.textContent).toContain('收集下课后的东京');
    target.querySelector('[aria-label="TikTok，获取"]').click();
    await nextTick();
    target.querySelector('[aria-label="TikTok，打开"]').click();
    expect(opened).toEqual(['tiktok']);
  } finally { app.unmount(); }
});

it('offers refresh at the end and asks for recommendations only on a click', async () => {
  const state = reduceState(createInitialState(),{type:'handset_store',owner:'soyo',operation:'install'});
  const model = reactive({state,notice:'',busy:false});
  const actions = {
    requestTikTokFeed: vi.fn(async ()=>readShortVideos('窗边｜一阵风｜窗帘鼓了起来。')),
    dispatch(action) { model.state=reduceState(model.state,action); },
  };
  const target = document.createElement('div');
  const app = createApp({ render:()=>h(TikTok,{model,actions}) });
  app.mount(target);
  try {
    for (let i=1;i<10;i++) {
      expect(target.textContent).not.toContain('刷新推荐');
      target.querySelector('[aria-label="下一条"]').click();
      await nextTick();
    }
    expect(actions.requestTikTokFeed).toHaveBeenCalledTimes(0);
    target.querySelector('.uc-film-refresh').click();
    await Promise.resolve(); await nextTick();
    expect(actions.requestTikTokFeed).toHaveBeenCalledTimes(1);
    expect(target.querySelector('h2').textContent).toBe('一阵风');
  } finally {app.unmount();}
});
