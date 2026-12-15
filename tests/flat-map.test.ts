import {expect,it,vi} from 'vitest';
import {createApp,h,nextTick} from 'vue';
import {createInitialState,novelDestinations} from '../src/runtime/model';
import type {ShellActions,ShellModel} from '../src/frontend/types';
import {regions,sheets,positionOf} from '../src/frontend/flat-map/maps';
import {mapTrip,submitMapTrip} from '../src/frontend/map-travel';
import MapView from '../src/frontend/MapView.vue';
import {setMapMode} from '../src/frontend/flat-map/preference';
import {sandboxPack} from '../src/runtime/sandbox-pack';
import {sandboxCacheKey} from '../src/frontend/sandbox-cache';
const legacy=vi.hoisted(()=>({mounts:0,releases:0}));
vi.mock('../src/frontend/WorldMap.vue',async()=>{const {defineComponent,h,onBeforeUnmount}=await import('vue');return {default:defineComponent({setup(){legacy.mounts++;onBeforeUnmount(()=>legacy.releases++);return ()=>h('canvas')}})}});
vi.mock('../src/frontend/sandbox-dev-assets',()=>({readSandboxSource:async()=>({})}));
const model=()=>({state:createInitialState(),busy:false,notice:''} as ShellModel);
it('covers the authoritative destinations once, including overseas airports, with no travel IDs for exhibits',()=>{
 const pins=regions.flatMap(k=>sheets[k].pins.filter(p=>p.kind==='place').map(p=>p.id));
 const destinations = new Map(novelDestinations.map(place => [place.id, place]));
 expect(new Set(pins).size).toBe(pins.length);
 expect(pins.filter(id => !destinations.has(id))).toEqual([]);
 const unmapped = novelDestinations.filter(place => !positionOf(place.id)
   && (!place.parentLocationId || !positionOf(place.parentLocationId))).map(place => place.id);
 expect(unmapped).toEqual([]);
 for(const k of regions){const s=sheets[k];expect(Object.values(s.layers).every(p=>p.startsWith('M')&&!p.includes('NaN'))).toBe(true);
 for(const p of s.pins){expect(p.x).toBeGreaterThanOrEqual(s.bounds[0]);expect(p.x).toBeLessThanOrEqual(s.bounds[2]);expect(p.y).toBeGreaterThanOrEqual(s.bounds[1]);expect(p.y).toBeLessThanOrEqual(s.bounds[3])}}
 expect(positionOf('haneda-airport')?.region).toBe('tokyo');
 // The airport sits on the Paris sheet, north-east of the city frame the sheet opens on.
 expect(regions).not.toContain('cdg');
 const [l,t,r,b]=sheets.paris.view!;
 for(const id of ['cdg-airport','paris-roissypole']){const p=positionOf(id)!;expect(p.region).toBe('paris');expect(p.pin.x>r&&p.pin.y<t).toBe(true)}
 for(const p of sheets.paris.pins.filter(p=>!/^cdg-|roissypole/.test(p.id))){expect(p.x).toBeGreaterThanOrEqual(l);expect(p.x).toBeLessThanOrEqual(r);expect(p.y).toBeGreaterThanOrEqual(t);expect(p.y).toBeLessThanOrEqual(b)}
 for(const id of ['apple-park','google-canopy'])expect(positionOf(id)?.region).toBe('california');
 expect(positionOf('googleplex')).toBeUndefined();
});
it('browsing cannot create a cross-border shortcut; legal departures use the existing transaction only once',async()=>{
 const m=model(),state=JSON.stringify(m.state),interact=vi.fn(async()=>true),actions={interact} as unknown as ShellActions;
 for(const id of [m.state.locationId,'cdg-airport','apple-park']){expect(mapTrip(m,id).blocked).toBeTruthy();expect(await submitMapTrip(m,actions,id)).toBe(false)}
 expect(JSON.stringify(m.state)).toBe(state);expect(interact).not.toHaveBeenCalled();expect(await submitMapTrip(m,actions,'library')).toBe(true);expect(interact.mock.calls).toEqual([[{type:'novel_travel',locationId:'library'}]]);
 m.busy=true;expect(await submitMapTrip(m,actions,'library')).toBe(false);expect(interact).toHaveBeenCalledTimes(1);
});
it('keeps the 3D sandbox off until it is enabled, and switching back unmounts before releasing the retained cache',async()=>{
 const el=document.createElement('div'),events:number[]=[];const app=createApp({render:()=>h(MapView,{model:model(),actions:{} as ShellActions})});
 app.provide(sandboxCacheKey,{clear:()=>events.push(legacy.releases)} as unknown as NonNullable<ReturnType<typeof import('../src/frontend/sandbox-cache').createSandboxCache>>);
 app.mount(el);try{
 expect(el.querySelector('[data-map-view="2d"]')).toBeTruthy();expect(legacy.mounts).toBe(0);expect(el.querySelector('canvas')).toBeNull();
 setMapMode('3d');await nextTick();expect(el.querySelector('[data-map-view="2d"]')).toBeTruthy();expect(el.querySelector('[aria-label="切换立体沙盘"]')).toBeNull();expect(legacy.mounts).toBe(0);
 await sandboxPack()!.setEnabled(true);await vi.waitFor(()=>expect(el.querySelector('canvas')).toBeTruthy());expect(legacy.mounts).toBe(1);
 setMapMode('2d');await nextTick();expect(events).toEqual([1]);expect(el.querySelector('canvas')).toBeNull();expect(el.querySelector('.fm-svg')).toBeTruthy();
 expect(el.querySelector('[aria-label="切换立体沙盘"]')).toBeTruthy();
 setMapMode('3d');await vi.waitFor(()=>expect(el.querySelector('canvas')).toBeTruthy());await sandboxPack()!.setEnabled(false);await nextTick();expect(el.querySelector('canvas')).toBeNull();
 }finally{app.unmount();setMapMode('2d');await sandboxPack()!.setEnabled(false)}
});
it('opens every region, previews blocked trips and exhibits, and locates the same room without a renderer or save',async()=>{
 setMapMode('2d');
 const m=model(),snapshot=JSON.stringify(m.state),dispatch=vi.fn(),el=document.createElement('div');
 const gl=vi.spyOn(HTMLCanvasElement.prototype,'getContext'),raf=vi.spyOn(window,'requestAnimationFrame');
 const app=createApp(MapView,{model:m,actions:{dispatch} as unknown as ShellActions});
 try{app.mount(el);await nextTick();
 const original=el.querySelector('.fm-detail h3')?.textContent;
 for(const [region,id] of [['world','atlas-fuji'],['tokyo','library'],['beijing','beijing-forbidden-city'],['california','apple-park'],['london','london-anon-school'],['moscow','moscow-palace-soviets'],['paris','paris-eiffel'],['paris','cdg-airport']]){
  const area=el.querySelector<HTMLSelectElement>('.fm-region select')!;area.value=region;area.dispatchEvent(new Event('change'));await nextTick();
  const input=el.querySelector<HTMLInputElement>('.fm-tools input')!;input.value=id;input.dispatchEvent(new Event('input'));await nextTick();
  el.querySelector<HTMLButtonElement>('[data-place="'+id+'"]')!.click();await nextTick();
  expect(el.querySelector('.fm-detail h3')?.textContent).not.toBe('');
  if (['beijing','california','london','moscow','paris'].includes(region)) {
    expect(el.querySelector('[data-atlas-layers] [data-atlas-layer="block"] path')).not.toBeNull();
    const marker = el.querySelector('[data-atlas-annotations] .fm-mark.is-chosen');
    expect(marker?.getAttribute('data-pin')).toBe(id);
    expect(marker?.querySelector('image')?.getAttribute('href')).toMatch(/^data:image\/svg\+xml/);
    expect(el.querySelector('.fm-detail')?.textContent).not.toMatch(/LLM|Agent|世界状态|前端|后端|工程说明|测试用例|游戏时间结算|novel_travel/);
    const image = el.querySelector<HTMLImageElement>('.fm-bg-preview img');
    expect(image?.getAttribute('src')).toMatch(/(?:\.webp|data:image\/webp)/);
    expect(image?.alt).toContain(el.querySelector('.fm-detail h3')!.textContent);
  }
  const travel=el.querySelector<HTMLButtonElement>('.fm-go');
  if(['world','london','moscow'].includes(region))expect(travel).toBeNull();else expect(travel?.disabled).toBe(region!=='tokyo');
  if (region === 'california') {
    input.value = 'googleplex'; input.dispatchEvent(new Event('input')); await nextTick();
    el.querySelector<HTMLButtonElement>('[data-place="googleplex"]')!.click(); await nextTick();
    expect(el.querySelector('.fm-go')).toBeNull();
    el.querySelector<HTMLButtonElement>('[data-visit-entrance]')!.click(); await nextTick();
    expect(el.querySelector('.fm-detail h3')?.textContent).toBe('Google 访客体验中心');
    expect(el.querySelector<HTMLButtonElement>('.fm-go')?.disabled).toBe(true);
  }
  expect(el.querySelector('canvas')).toBeNull();
 }
 el.querySelector<HTMLButtonElement>('.fm-locate')!.click();await nextTick();expect(el.querySelector('.fm-detail h3')?.textContent).toBe(original);
 expect(dispatch).not.toHaveBeenCalled();expect(JSON.stringify(m.state)).toBe(snapshot);expect(gl).not.toHaveBeenCalled();expect(raf).not.toHaveBeenCalled();
 }finally{app.unmount();gl.mockRestore();raf.mockRestore()}
});

it('uses the approved in-world city titles',()=>{
 expect(sheets.tokyo.subtitle).toBe('东京 · 霓虹与青春之城');
 expect(sheets.beijing.subtitle).toBe('北京 · 千年古都');
 expect(sheets.california.subtitle).toBe('加利福尼亚 · 黄金之州');
 expect(sheets.london.subtitle).toBe('伦敦 · 帝国余晖');
 expect(sheets.moscow.subtitle).toBe('莫斯科 · 世界红色之心');
 expect(sheets.paris.subtitle).toBe('巴黎 · 光之城');
});

it('keeps Tokyo map descriptions in-world',()=>{
 for(const id of ['study-room','classroom','dorm-room','circle']) {
  const desc=sheets.tokyo.pins.find(p=>p.id===id)?.desc;
  expect(desc).toBeTruthy();
  expect(desc).not.toMatch(/示例室内|尚未设定|未安排|没有把室外行人|这座城市为这家店安排的/);
 }
});

it('describes the Anthropic visitor center independently of other companies',()=>{
 const desc=sheets.california.pins.find(p=>p.id==='california-anthropic')?.desc;
 expect(desc).toContain('Anthropic');
 expect(desc).not.toContain('另一家');
 expect(desc).toContain('神秘研究者');
});

it('keeps California rewards out of map location descriptions',()=>{
 for(const id of ['california-openai','california-market']) {
  const desc=sheets.california.pins.find(p=>p.id===id)?.desc;
  expect(desc).toBeTruthy();
  expect(desc).not.toMatch(/Pro200|申请领取/);
 }
});
