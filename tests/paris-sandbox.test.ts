import { createApp, nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import city from '../assets/paris-sandbox/places.json';
import airport from '../assets/paris-sandbox/airport.json';
import MapView from '../src/frontend/MapView.vue';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';
import { createInitialState } from '../src/runtime/model';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { positionOf } from '../src/frontend/flat-map/maps';

describe('Paris city and airport flat map', () => {
  it.each([{file:'city',places:city},{file:'airport',places:airport}])('keeps $file places mapped with narrative backgrounds',({file,places})=>{
    for (const p of places) {
      const id = file==='airport'?p.id:'paris-'+p.id;
      expect(positionOf(id)?.region).toBe('paris');
      expect(getNovelBackground(id,2)).toMatchObject({phase:'night',source:'city-art'});
    }
  });

  it('starts an arrival at its terminal, previews the city for free and emits only explicit departures',async()=>{
    const state = createInitialState();
    state.locationId='cdg-airport'; state.scene=null; state.player.balance=10;
    const model={state,busy:false,notice:''} as ShellModel;
    const host=document.createElement('div'); document.body.appendChild(host);
    const interact=vi.fn(async()=>true),app=createApp(MapView,{model,actions:{interact} as unknown as ShellActions});
    const choose=async(id:string)=>{
      const input=host.querySelector<HTMLInputElement>('input[type=search]')!;
      input.value=id;input.dispatchEvent(new Event('input'));await nextTick();
      host.querySelector<HTMLButtonElement>('[data-place="'+id+'"]')!.click();await nextTick();
    };
    try {
      const original=JSON.stringify(state);
      app.mount(host);await nextTick();
      expect(host.querySelector('[data-flat-region]')?.getAttribute('data-flat-region')).toBe('paris');
      expect(host.querySelector('.fm-mark.is-chosen')?.getAttribute('data-pin')).toBe('cdg-airport');
      host.querySelector<HTMLButtonElement>('[data-departure="haneda-airport"]')!.click(); await nextTick();
      expect(host.querySelector<HTMLButtonElement>('[data-mode=direct] .fm-go')?.disabled).toBe(true);
      // Return to airport through the location control, then browse Notre-Dame without departing.
      const region=host.querySelector<HTMLSelectElement>('.fm-region select')!; region.value='paris';region.dispatchEvent(new Event('change'));await nextTick();
      await choose('paris-notre-dame');
      expect(host.querySelector('.fm-detail')?.textContent).toContain('西岱岛');
      expect(interact).not.toHaveBeenCalled();
      expect(JSON.stringify(state)).toBe(original);
      await choose('paris-roissypole');
      host.querySelector<HTMLButtonElement>('[data-mode=direct] .fm-go')!.click();await nextTick();
      expect(interact).toHaveBeenCalledExactlyOnceWith({type:'novel_travel',locationId:'paris-roissypole'});
    } finally {app.unmount();host.remove();}
  });
});
