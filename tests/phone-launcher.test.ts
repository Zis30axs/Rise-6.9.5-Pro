import { createApp, h, nextTick, reactive, toRaw } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Handset from '../src/frontend/phone/Handset.vue';
import { appLibrary, dockApps, handsetApps, quickApps } from '../src/frontend/phone/launcher';
import { createInitialState, reduceState } from '../src/runtime/model';
import { activeProtagonist, defaultPhoneAppearance, enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';
import type { ShellActions, ShellModel } from '../src/frontend/types';

const cleanup: (()=>void)[] = [];
afterEach(() => { cleanup.splice(0).forEach(f=>f()); vi.unstubAllGlobals(); });

function handset() {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const state = enableProtagonists(createInitialState());
  const { soyo, sakiko } = state.protagonists!.devices;
  soyo.appearance = { ...defaultPhoneAppearance('soyo'), lockOnOpen:false };
  sakiko.appearance = { ...defaultPhoneAppearance('sakiko'), lockOnOpen:false };
  const at = gameMinute(state);
  soyo.notifications.push({ id:'transfer:ask', text:'给素世的收据', at, read:false });
  sakiko.notifications.push({ id:'calendar:sakiko:', text:'祥子的私密约定', at, read:false });
  sakiko.calendar.push({ id:'private', title:'仅祥子可见的排练', locationId:'gate', start:at+30, duration:30, reminded:false });
  const model = reactive<ShellModel>({
    state, mode:'demo', connection:'launcher-test', busy:false, memoryScope:'launcher-test',
    phoneContactUnread:[], phoneUnread:102, notice:'', externalPhoneAvailable:true, externalPhoneOpen:true,
    phoneStatus:'ready', phoneError:'', phoneSource:'native', phoneLinkStatus:'ready', phoneLinkError:'',
  });
  const actions = { dispatch:vi.fn() } as unknown as ShellActions;
  const host = document.body.appendChild(document.createElement('div'));
  const app = createApp({ render:()=>h(Handset, { key:activeProtagonist(model.state), model, actions }) });
  app.mount(host);
  cleanup.push(()=>{app.unmount();host.remove();});
  const tile = (id:string) => host.querySelector<HTMLButtonElement>('[data-open-app="'+id+'"]');
  const count = (id:string) => tile(id)?.querySelector('.hs-badge')?.textContent;
  return { model, actions, host, tile, count };
}

describe('handset launcher',()=>{
  it('assigns each existing app to exactly one place without manufacturing a new app',()=>{
    const ids=[...dockApps,...quickApps,...appLibrary.flatMap(row=>row.apps)];
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(Object.keys(handsetApps).sort());
  });
  it('keeps owner data, mail, notifications, and optional app flags separate',async()=>{
    const { model, actions, host, tile, count } = handset();
    expect(Array.from(host.querySelectorAll('.hs-dock button')).map(el=>el.getAttribute('data-open-app'))).toEqual(dockApps);
    expect(count('worldmessages')).toBe('99+');
    expect(count('mail')).toBe('1');
    expect(count('notifications')).toBeUndefined();
    expect(tile('worldmessages')?.getAttribute('aria-label')).toBe('消息');
    const label=tile('worldmessages')?.getAttribute('aria-describedby');
    expect(host.querySelector('[id="'+label+'"]')?.textContent).toBe('102 条未读消息');
    expect(host.textContent).not.toContain('仅祥子可见的排练');
    expect(tile('radio')).toBeNull();

    model.state=reduceState(toRaw(model.state),{type:'handset_store',owner:'soyo',app:'radio',operation:'install'});
    await nextTick();
    expect(tile('radio')).not.toBeNull();
    model.state=reduceState(toRaw(model.state),{type:'switch_protagonist',target:'sakiko'});
    model.phoneUnread=0;
    await nextTick();
    expect(host.querySelector('[data-handset-screen]')?.getAttribute('data-owner')).toBe('sakiko');
    expect(host.querySelector('.hs-horizon [data-scene="sakiko"] .hw-petals')).not.toBeNull();
    expect(host.querySelector('.hw-wheel')).toBeNull();
    expect(count('notifications')).toBe('1');
    expect(count('mail')).toBeUndefined();
    expect(count('worldmessages')).toBeUndefined();
    expect(host.textContent).toContain('仅祥子可见的排练');
    expect(tile('radio')).toBeNull();
    expect(actions.dispatch).not.toHaveBeenCalled();
  });
  it('opens the app index without duplicating tiles and restores both scroll positions',async()=>{
    const {host,tile}=handset();
    const scroll=()=>host.querySelector<HTMLElement>('.hs-launch-scroll')!;
    const appIDs=()=>Array.from(host.querySelectorAll('[data-open-app]')).map(el=>el.getAttribute('data-open-app')).sort();
    const ids=appIDs();
    scroll().scrollTop=46;
    host.querySelector<HTMLButtonElement>('.hs-library-jump')!.click();
    await nextTick();await nextTick();
    expect(document.activeElement).toBe(host.querySelector('.hs-search-tools input'));
    expect(appIDs()).toEqual(ids);
    expect(scroll().scrollTop).toBe(0);
    scroll().scrollTop=162;
    tile('appstore')!.click();
    await nextTick();await nextTick();
    expect(host.querySelector('[data-handset-screen]')?.getAttribute('data-app')).toBe('appstore');
    const escape=()=>host.dispatchEvent(new Event('handset-back',{cancelable:true}));
    expect(escape()).toBe(false);
    await nextTick();await nextTick();
    expect(scroll().scrollTop).toBe(162);
    expect(host.querySelector('.hs-search-tools')).not.toBeNull();
    expect(escape()).toBe(false);
    await nextTick();await nextTick();
    expect(scroll().scrollTop).toBe(46);
    expect(host.querySelector('.hs-search-tools')).toBeNull();
    expect(escape()).toBe(true);
  });

  it('searches installed and permitted apps by Chinese aliases, handles IME composition and never marks a notice read',async()=>{
    const {host,actions,tile,count}=handset();
    host.querySelector<HTMLButtonElement>('.hs-library-jump')!.click();
    await nextTick();
    const box=host.querySelector<HTMLInputElement>('.hs-search-tools input')!;
    const search=async(value:string)=>{box.value=value;box.dispatchEvent(new Event('input'));await nextTick();};
    await search('收件箱');
    expect(count('mail')).toBe('1');
    expect(tile('notifications')).toBeNull();
    await search('广播');
    expect(tile('radio')).toBeNull();
    expect(host.textContent).toContain('没有匹配的应用');
    await search('程序');
    expect(tile('code')).toBeNull();
    await search('短 信');
    expect(count('worldmessages')).toBe('99+');
    await search('ＡＰＰ Store');
    expect(tile('appstore')).not.toBeNull();
    box.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true}));
    await nextTick();
    expect(host.querySelector('.hs-home')).not.toBeNull();
    box.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
    await nextTick();
    expect(host.querySelector('[data-app=appstore]')).not.toBeNull();
    host.querySelector<HTMLButtonElement>('.hs-homebar button')!.click();
    await nextTick();await nextTick();
    expect(host.querySelector('.hs-search-tools')).toBeNull();
    expect(count('mail')).toBe('1');
    expect(count('worldmessages')).toBe('99+');
    expect(actions.dispatch).not.toHaveBeenCalled();
  });

  it('follows the game date and weather; plain wallpaper, schedule count and owner stay local',async()=>{
    const {model,host,tile,actions}=handset();
    const device=model.state.protagonists!.devices.soyo;
    const now=gameMinute(model.state);
    for (const n of [4,3,2,1]) device.calendar.push({id:'plan'+n,title:'排练'+n,start:now+n*60,duration:10,locationId:'gate',reminded:false});
    model.state.weather={id:'snow',day:model.state.clock.day};
    await nextTick();
    expect(host.querySelector('.hs-sky')?.getAttribute('data-weather')).toBe('snow');
    expect(host.querySelector('.hs-horizon [data-scene="soyo"] .hw-wheel')).not.toBeNull();
    expect(host.querySelector('.hw-petals')).toBeNull();
    expect(host.querySelector('.hs-glance time')?.textContent).toBe('17:20');
    expect(tile('worldcalendar')?.querySelector('strong')?.textContent).toBe('28');
    expect(host.querySelectorAll('.hs-glance-event')).toHaveLength(1);
    expect(host.querySelector('.hs-glance-event')?.textContent).toContain('排练1');
    device.appearance!.layout='focus';device.appearance!.wallpaper='plain';
    await nextTick();
    expect(host.querySelectorAll('.hs-glance-event')).toHaveLength(3);
    expect(host.querySelector('.hs-sky')).toBeNull();
    expect(host.textContent).not.toMatch(/排练4|world_actions|LLM|应用资源库|暂无日程/);
    expect(actions.dispatch).not.toHaveBeenCalled();
  });

  it('uses the imported persona’s own name and real symbols instead of a generic icon for every app',async()=>{
    const {model,host}=handset();
    model.state=reduceState(toRaw(model.state),{type:'add_custom_protagonist',profile:{name:'星野美咲',description:'新同学'}});
    model.phoneUnread=0;
    await nextTick();
    expect(host.querySelector('.handset')?.getAttribute('aria-label')).toBe('星野美咲的手机');
    host.querySelector<HTMLButtonElement>('.hs-unlock')!.click();
    await nextTick();
    expect(host.querySelector('.hs-owner')?.textContent).toBe('星野美咲');
    for(const button of host.querySelectorAll('[data-open-app]')){
      expect(button.querySelector('[data-symbol]')?.getAttribute('data-symbol')).toBe(button.getAttribute('data-open-app'));
      expect(button.querySelector('svg path,img[src],.hs-live-date')).not.toBeNull();
    }
    expect(host.textContent).not.toMatch(/长崎素世|仅祥子可见|自定义主角/);
  });
});
