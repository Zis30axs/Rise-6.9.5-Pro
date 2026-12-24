import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive, type App } from 'vue';
import MapView from '../src/frontend/MapView.vue';
import { californiaPlaces, internationalLeg } from '../src/runtime/california';
import { createInitialState } from '../src/runtime/model';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import sandbox from '../assets/california-sandbox/sandbox.json';

const apps: App[] = [];
afterEach(() => {
  apps.splice(0).forEach(app => app.unmount());
  document.body.replaceChildren();
});

function mountMap(locationId = 'sfo-airport') {
  const state = createInitialState();
  state.locationId = locationId;
  state.scene = null;
  state.player.balance = 100_000;
  const model = reactive({ state, busy: false, notice: '' } as ShellModel);
  const interact = vi.fn(async () => true);
  const root = document.createElement('div');
  document.body.append(root);
  const app = createApp({ render: () => h(MapView, { model, actions: { interact } as unknown as ShellActions }) });
  apps.push(app); app.mount(root);
  const choose = async (id: string) => {
    const input = root.querySelector<HTMLInputElement>('input[type=search]')!;
    input.value = id; input.dispatchEvent(new Event('input')); await nextTick();
    root.querySelector<HTMLButtonElement>('[data-place="'+id+'"]')!.click();
    await nextTick();
  };
  const go = () => root.querySelector<HTMLButtonElement>('[data-mode=direct] .fm-go');
  return { root, model, interact, choose, go };
}

describe('California authored map data', () => {
  it('uses known runtime destinations and routes without copying demo economy or model base64', () => {
    const ids = new Set<string>(californiaPlaces.map(place => place.id));
    expect(sandbox.landmarks.map(place => place.id).sort()).toEqual([...ids].filter(id => id !== 'haneda-airport').sort());
    for (const sight of sandbox.sights) expect(sight.desc).not.toMatch(/单独建模|比例夸张|沙盘以|共用.*近景/);
    for (const place of sandbox.landmarks) {
      expect(ids.has(place.id)).toBe(true);
      for (const number of [place.x, place.y, place.z]) expect(Number.isFinite(number)).toBe(true);
    }
    expect(new Set(sandbox.landmarks.map(place => place.id)).size).toBe(sandbox.landmarks.length);
    for (const route of sandbox.routes) {
      expect(internationalLeg(route.from, route.to)).not.toBeNull();
      expect(route.points.length).toBeGreaterThan(1);
      for (const point of route.points) for (const number of [point.x, point.y, point.z]) expect(Number.isFinite(number)).toBe(true);
    }
    for (const field of ['glb', 'venues', 'rarity', 'cooldown', 'resale', 'gifts', 'flight']) expect(sandbox).not.toHaveProperty(field);
  });
});

describe('California map runtime integration', () => {
  it('previews a destination and emits the existing direct travel action without moving locally', async () => {
    const { root, model, interact, choose, go } = mountMap();
    await choose('california-openai');
    expect(root.querySelector('.fm-detail h3')?.textContent).toContain('OpenAI 办公地点');
    expect(root.querySelector('[data-mode=direct]')?.textContent).toContain('65');
    expect(interact).not.toHaveBeenCalled();
    expect(model.state.locationId).toBe('sfo-airport');
    go()!.click(); await nextTick();
    expect(interact).toHaveBeenCalledExactlyOnceWith({type:'novel_travel',locationId:'california-openai'});
    expect(model.state.locationId).toBe('sfo-airport');
  });

  it('blocks current-place, unavailable-route and busy travel', async () => {
    const { go, model, choose, interact } = mountMap();
    expect(go()).toBeNull();
    await choose('california-yosemite');
    expect(go()?.disabled ?? true).toBe(true);
    await choose('california-openai');
    model.busy = true; await nextTick();
    expect(go()?.disabled).toBe(true);
    go()!.click();
    expect(interact).not.toHaveBeenCalled();
  });

  it('follows authoritative arrival and keeps destination-list selection as a preview', async () => {
    const { root, model, choose, interact, go } = mountMap();
    await choose('california-openai');
    expect(root.querySelector('.fm-detail h3')?.textContent).toContain('OpenAI 办公地点');
    model.state.locationId = 'california-sacramento';
    await nextTick();
    expect(root.querySelector('.fm-detail h3')?.textContent).toContain('萨克拉门托');
    expect(go()).toBeNull();
    expect(interact).not.toHaveBeenCalled();
  });

  it('keeps sightseeing separate from travel and previews the Google visitor entrance', async () => {
    const { root, choose, interact, go } = mountMap();
    await choose('california-openai');
    expect(go()?.disabled).toBe(false);
    await choose('googleplex');
    expect(go()).toBeNull();
    expect(root.querySelector('.fm-detail')?.textContent).toContain('仅供浏览');
    root.querySelector<HTMLButtonElement>('[data-visit-entrance]')!.click(); await nextTick();
    expect(root.querySelector('.fm-detail h3')?.textContent).toContain('Google 访客体验中心');
    expect(interact).not.toHaveBeenCalled();
    go()!.click(); await nextTick();
    expect(interact).toHaveBeenCalledExactlyOnceWith({type:'novel_travel',locationId:'google-canopy'});
  });

  it('keeps demo instructions out of the player panel and never starts a canvas', () => {
    const { root } = mountMap();
    expect(root.textContent).not.toMatch(/离线演示|工程|平行存档|不调用模型|world_actions|MVU/);
    expect(root.querySelector('canvas')).toBeNull();
  });
});
