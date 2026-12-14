import { afterEach, describe, expect, it } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import LiveHousePassStage from '../src/frontend/LiveHousePassStage.vue';
import type { LivehousePass, LivehousePassView } from '../src/frontend/credentials';

const apps: App[] = [];
afterEach(() => {
  apps.splice(0).forEach(app => app.unmount());
  document.body.replaceChildren();
});

function mount(view: LivehousePassView) {
  const root = document.createElement('div');
  document.body.append(root);
  const app = createApp(LiveHousePassStage, { view, avatar: { name: '丰川祥子', protagonistId: 'sakiko' } });
  apps.push(app);
  app.mount(root);
  return root;
}

function recordedBand(bandId: string, bandName: string, isLeader: boolean): LivehousePass {
  return {
    bandId, bandName, isLeader, role: '键盘手', joinedOn: '2025年9月1日',
    leaderName: '丰川祥子', memberNames: ['丰川祥子', '若叶睦'],
    passNo: 'LH-123456', nextShow: null,
  };
}

describe('Live House pass view', () => {
  it('keeps band registration and leader access tied to the selected pass', async () => {
    const root = mount({ passes: [recordedBand('a', 'Ave Mujica', true), recordedBand('b', '另一支乐队', false)], former: [] });
    const front = root.querySelector('[data-livehouse-pass]')!;
    expect(front.textContent).toContain('Ave Mujica');
    expect(front.textContent).toContain('丰川祥子');
    expect(front.textContent).toContain('LH-123456');
    expect(root.querySelector('[data-livehouse-pass-back]')!.hasAttribute('inert')).toBe(true);
    root.querySelector<HTMLButtonElement>('[data-livehouse-flip]')!.click();
    await nextTick();
    expect(root.querySelector('[data-livehouse-pass-back]')!.textContent).toContain('演出档期预约');
    const other = [...root.querySelectorAll<HTMLButtonElement>('.lh-band-picker button')].find(button => button.textContent === '另一支乐队')!;
    other.click();
    await nextTick();
    expect(root.querySelector('[data-livehouse-pass]')!.textContent).toContain('另一支乐队');
    expect(root.querySelector('[data-livehouse-pass-back]')!.hasAttribute('inert')).toBe(true);
    expect(root.querySelector('[data-livehouse-pass-back]')!.textContent).not.toContain('演出档期预约');
  });

  it('does not turn former memberships into usable passes', () => {
    const root = mount({ passes: [], former: [{bandName: '旧团', role: '键盘手', leftOn: '2025年9月1日'}] });
    expect(root.textContent).toContain('没有出演通行证');
    expect(root.textContent).toContain('退团后证件已失效');
    expect(root.querySelector('[data-livehouse-flip]')).toBeNull();
    expect(root.querySelector('[data-livehouse-pass-back]')).toBeNull();
  });
});
