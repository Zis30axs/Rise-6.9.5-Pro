import {expect, it} from 'vitest';
import {createApp, h, nextTick, reactive} from 'vue';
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
