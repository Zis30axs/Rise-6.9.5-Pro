import { createApp, nextTick, shallowReactive } from 'vue';
import { describe, expect, it } from 'vitest';
import PocketStocks from '../src/frontend/phone/PocketStocks.vue';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { createWorldPhoneApi } from '../src/frontend/world-phone';
import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

describe('东都证券手机页面', () => {
  it('从日历打开公司，通过 Appie Pay 转入资金，再用本人的证券账户成交', async () => {
    const model = shallowReactive({
      state:enableProtagonists({...createInitialState(), clock:{day:2,hour:10,minute:0}}),
      memoryScope:'stock-ui', busy:false,
    }) as ShellModel;
    const api = createWorldPhoneApi({session:'stock-ui',current:()=>true,busy:()=>model.busy,
      state:()=>model.state,commit:action=>model.state=reduceState(model.state,action)});
    const root = document.createElement('div');
    const app = createApp(PocketStocks, {model,actions:{phoneApi:api} as ShellActions,initialCode:'2874'});
    const button = (selector:string) => root.querySelector<HTMLButtonElement>(selector)!;
    async function settle() { await nextTick(); await Promise.resolve(); await nextTick(); }
    try {
      app.mount(root);
      await settle();
      expect(root.querySelector('.tp-detail-identity')?.textContent).toContain('青叶食品');
      expect(root.textContent).not.toMatch(/试玩|模拟盘|下一时段/);
      const walletBefore = api.stock().cards.gpt;
      button('[data-do="trade"][data-side="buy"]').click();
      expect(button('.tp-confirm').disabled).toBe(true);
      button('[data-do="funds"]').click();
      await settle();
      const amount = root.querySelector<HTMLInputElement>('.hs-stock-funds input')!;
      amount.value='3000';
      amount.dispatchEvent(new Event('input',{bubbles:true}));
      await settle();
      root.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
      await settle();
      expect(api.stock().cards.gpt).toBe(walletBefore-300000);
      expect(api.stock().state.cash).toBe(3000);
      button('[data-do="trade"][data-side="buy"]').click();
      const ticket = root.querySelector('.tp-sheet')!;
      ticket.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
      ticket.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
      await settle();
      expect(api.stock().state.positions['2874'].quantity).toBe(1);
      expect(api.stock().state.orders).toHaveLength(1);
      expect(root.querySelector('.tp-done')?.textContent).toContain('已买入 1 股');
      button('[data-do="to-account"]').click();
      expect(root.querySelector('.tp-position')?.textContent).toContain('青叶食品');
      expect(root.querySelector('[data-do="desk"]')).not.toBeNull();
    } finally { app.unmount(); }
  });
});
