import { createApp, nextTick, reactive } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import FlatMap from '../src/frontend/flat-map/FlatMap.vue';
import { universityMapRoofs } from '../src/frontend/flat-map/tokyo-areas';
import { universityBuildings } from '../src/runtime/university-campus';
import { createNewGameState, getNovelTravelQuote, reduceState } from '../src/runtime/model';
import type { ShellActions, ShellModel, WorldAction } from '../src/frontend/types';

describe('Tokyo map university roofs', () => {
  it('uses real addressed rooms for all 17 university buildings', () => {
    const state = createNewGameState();
    expect(universityMapRoofs).toHaveLength(17);
    expect(universityMapRoofs.map(roof => roof.id)).toEqual(universityBuildings.map(building => building.address));
    for (const { id } of universityMapRoofs) {
      expect(getNovelTravelQuote(state, id).blockedReason).toBeNull();
    }
  });

  it('selects and actually travels to different buildings from the drawn roofs', async () => {
    const model = reactive({ state: createNewGameState(), busy: false, notice: '' }) as ShellModel;
    const interact = vi.fn(async (action: WorldAction) => { model.state = reduceState(model.state, action); return true; });
    const host = document.body.appendChild(document.createElement('div'));
    const app = createApp(FlatMap, { model, actions: { interact } as unknown as ShellActions });
    try {
      app.mount(host);
      await nextTick();
      const ctrl = (id: string) => host.querySelector<SVGGElement>(`g[data-campus-building="${id}"]`)!;
      for (const target of ['faculty-law', 'study-room', 'dorm-room']) {
        const before = JSON.stringify(model.state);
        const roof = ctrl(target);
        expect(roof.dataset.pin).toBe(target);
        expect(roof.querySelector('[data-campus-hit]')?.getAttribute('pointer-events')).toBe('all');
        roof.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
        await nextTick();
        expect(host.querySelector('.fm-detail h3')?.textContent).toBeTruthy();
        expect(roof.querySelector('path')?.getAttribute('fill')).toBeTruthy();
        expect(JSON.stringify(model.state)).toBe(before);
        const button = host.querySelector<HTMLButtonElement>('.fm-detail .fm-go')!;
        await vi.waitFor(() => expect(button.disabled, target).toBe(false));
        button.click();
        await vi.waitFor(() => expect(model.state.interior?.roomId).toBe(target));
        expect(interact).toHaveBeenLastCalledWith({ type: 'novel_travel', locationId: target });
      }
      expect(interact).toHaveBeenCalledTimes(3);
    } finally { app.unmount(); host.remove(); }
  });
});
