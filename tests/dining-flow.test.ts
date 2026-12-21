import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick, toRaw } from 'vue';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { createDemoHost } from '../src/frontend/demo';
import { diningPicture, servingGesture, servingPortions, tableServing } from '../src/frontend/dining-art';
import { hasDiningCounter, restoreTableOrder, recheckOrder, tableRows } from '../src/frontend/dining-order';
import { mountShell } from '../src/frontend/lifecycle';
import { networkPhotos } from '../src/frontend/phone/network-art';
import { diningMenu, dishPhoto, teaRoomDishes } from '../src/runtime/dining';
import { getLocationServiceQuote, getTakeawayQuote, isCounterService, locationServiceCatalog } from '../src/runtime/location-services';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { networkPhoto } from '../src/runtime/network-media';
import { enableProtagonists, gameMinute } from '../src/runtime/protagonist-world';

const handles: ReturnType<typeof mountShell>[] = [];
afterEach(() => {
  handles.splice(0).forEach(handle => handle.dispose());
  vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
  document.body.replaceChildren(); localStorage.clear();
});

function venue(locationId: string) {
  const base = createInitialState();
  base.clock = { day:4,hour:locationId==='market'?17:12,minute:0 };
  const student = reduceState(enableProtagonists(base), {type:'choose_academics',majorId:'music'});
  if (locationId==='takao-teahouse') {
    const room=getCampusInterior(locationId)!;
    student.locationId='takao-mountain';
    student.scene={...room.entrance,areaId:'takao-mountain',seed:'mountain',encounterId:null};
    return parseState(reduceState(student,{type:'enter_interior',roomId:locationId}));
  }
  return parseState(reduceState(student, {type:'novel_travel',locationId}));
}

// Mount the native shell, including its real phone, progress controller, demo bridge and save guard.
// Only the viewport, elapsed real time, optional encounter roll and image load are simulated.
function visit(place='commercial', reduced=false, roll=.98) {
  vi.useFakeTimers();
  vi.spyOn(document,'hidden','get').mockReturnValue(false);
  vi.stubGlobal('innerWidth',390); vi.stubGlobal('innerHeight',844);
  vi.stubGlobal('ResizeObserver',class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia',()=>({ matches:reduced,addEventListener() {}, removeEventListener() {} }));
  const host=createDemoHost();
  const bridge=host.createBridge();
  bridge.save(venue(place));
  const other=host.createBridge();
  const initial=other.load();
  const save=vi.spyOn(bridge,'save');
  const handle=mountShell(window,window,bridge,()=>{});
  handles.push(handle);
  vi.spyOn(Math,'random').mockReturnValue(roll);
  const root=document.querySelector('[data-unread-city-root]')!.shadowRoot!;
  const {model}=handle;
  const flush=async(ms=0)=>{await vi.advanceTimersByTimeAsync(ms);await nextTick();};
  const click=async(selector:string)=>{
    const button=root.querySelector<HTMLButtonElement>(selector);
    expect(button,selector).not.toBeNull();expect(button!.disabled,selector).toBe(false);
    vi.advanceTimersByTime(1); // Vue ignores clicks captured on the same tick as mount.
    button!.click();await flush();
  };
  const arrive=async()=>{
    await flush();
    const here=root.querySelector<HTMLDialogElement>('[data-here-strip]')!;
    here.showModal ??= () => { here.open=true; };
    here.close ??= () => { here.open=false; };
    await click('[data-here-open]');
    expect(here.open).toBe(true);
    await click('[data-here-strip] [data-place-counter]');
    expect(here.open).toBe(false);
    expect(root.querySelector('[data-table-stage="cover"]')).toBeTruthy();
  };
  const enter=async()=>{await arrive(); await click('[data-counter-open]'); await flush(550);};
  const pick=async(id:string,method='dine')=>{
    await click('[data-counter-select="'+id+'"]');
    await click('[data-counter-'+method+'="'+id+'"]');
    await click('[data-table-confirm]');
  };
  const snap=async()=>{
    const img=root.querySelector<HTMLImageElement>('.fc-photo img')!;
    expect(img.src).toMatch(/^data:image\/svg\+xml/);
    img.dispatchEvent(new Event('load'));await flush();
    const image=diningPicture(root.querySelector<HTMLElement>('[data-serving-id]')!.dataset.servingId!);
    await click('[data-table-photo]');
    await click('[data-table-share]');
    if (root.querySelector('.hs-unlock')) await click('.hs-unlock');
    return image;
  };
  const bite=async(n=1)=>{
    for(let i=0;i<n;i++){await click('[data-table-eat]');await flush(300);}
  };
  return {model,handle,bridge,other,save,root,initial,click,arrive,enter,pick,flush,snap,bite};
}

describe('地点点单 → 上桌 → 食用 → 结算', () => {
  it('covers all counter entries and only serves registered game illustrations', () => {
    expect(locationServiceCatalog.filter(s=>isCounterService(s.id)).map(s=>s.id).sort())
      .toEqual([...diningMenu.keys()].filter(id=>!teaRoomDishes(id)).sort());
    for(const id of diningMenu.keys()){
      const photo=dishPhoto(id)!;
      expect(networkPhoto(photo)).toBe(photo);
      const src=diningPicture(id);
      expect(networkPhotos[photo]).toBe(src);
      const svg=new DOMParser().parseFromString(decodeURIComponent(src.split(',')[1]),'image/svg+xml');
      expect(svg.documentElement.localName,id).toBe('svg');
      expect(svg.querySelector('parsererror,script,image,foreignObject'),id).toBeNull();
      const servings=Array.from({length:servingPortions(id)+1},(_,i)=>tableServing(id,i));
      expect(new Set(servings.map(uri=>decodeURIComponent(uri).replace(/ data-taken="\d+"/u,''))).size,id).toBe(servings.length);
      for(const [frame,uri] of servings.entries()){
        const xml=new DOMParser().parseFromString(decodeURIComponent(uri.split(',')[1]),'image/svg+xml');
        expect(xml.querySelector('parsererror,script,image,foreignObject'),id+':'+frame).toBeNull();
        expect(xml.documentElement.getAttribute('data-taken')).toBe(String(frame));
        for(const ref of xml.documentElement.outerHTML.matchAll(/url\(#([^)]*)\)/g)) expect(xml.getElementById(ref[1]),id+':'+ref[1]).not.toBeNull();
      }
    }
    expect(diningPicture('arbitrary')).toBe('');
    expect(()=>networkPhoto('dish:arbitrary')).toThrow();
    expect(hasDiningCounter(venue('convenience'))).toBe(false);
    expect(tableRows(venue('market'))).toHaveLength(15);
    expect(tableRows(venue('otsuka-diner')).map(s=>s.id)).not.toContain('otsuka-diner-floor-shift');
  });
  it('tracks a real drag, springs back below its threshold, and reveals the menu on a full pull',async()=>{
    const {root,arrive,flush}=visit();
    await arrive();
    const folio=root.querySelector<HTMLElement>('[data-folio]')!;
    const button=root.querySelector<HTMLButtonElement>('[data-counter-open]')!;
    const pointer=async(type:string,y:number)=>{
      const event=new Event(type,{bubbles:true});
      Object.assign(event,{isPrimary:true,button:0,pointerId:3,clientX:150,clientY:y});
      vi.advanceTimersByTime(1);button.dispatchEvent(event);await flush();
    };
    await pointer('pointerdown',330);await pointer('pointermove',313);
    expect(folio.dataset.folio).toBe('pulling');
    expect(Number.parseFloat(folio.style.getPropertyValue('--folio-lift'))).toBeGreaterThan(0);
    await pointer('pointerup',313);
    expect(folio.dataset.folio).toBe('at-rest');
    expect(root.querySelector('[data-counter-menu]')).toBeNull();
    await pointer('pointerdown',330);await pointer('pointermove',250);await pointer('pointerup',250);
    expect(folio.dataset.folio).toBe('opening');
    expect(root.querySelector('[data-counter-menu]')).toBeNull();
    await flush(541);
    expect(root.querySelector('[data-counter-menu]')).toBeTruthy();
  });
  it('renders the bite immediately, only advances per deliberate tap and bills exactly once at the last bite', async()=>{
    const {initial,root,enter,pick,click,flush,other,save,bite}=visit();
    await enter();await pick('eat-meal');
    expect(root.querySelector('[data-table-stage="served"]')?.textContent).toContain('待结算');
    expect(root.querySelector('.fc-serving img')?.getAttribute('src')).toBe(tableServing('eat-meal',0));
    const first=root.querySelector<HTMLButtonElement>('[data-table-eat]')!;
    vi.advanceTimersByTime(1);first.click();first.click();await flush();
    expect(root.querySelector('[data-eaten-portions="1"]')).toBeTruthy();
    expect(root.querySelector('.fc-serving img')?.getAttribute('src')).toBe(tableServing('eat-meal',1));
    expect(root.querySelector('[data-taste="chopsticks"]')).toBeTruthy();
    expect(root.querySelector('[data-interaction-overlay]')).toBeNull();
    expect(other.load().clock).toEqual(initial.clock);
    await flush(300);await click('[data-table-cancel]');
    expect(root.querySelector('[data-food-counter]')).toBeNull();
    expect(other.load().player).toEqual(initial.player);
    expect(other.load().tableMeals?.[0]).toMatchObject({id:'eat-meal',owner:'soyo',eaten:1});
    await click('[data-here-open]');await click('[data-place-counter]');
    expect(root.querySelector('[data-eaten-portions="1"]')).toBeTruthy();
    const count=servingPortions('eat-meal');await bite(count-2);
    expect(root.querySelector('[data-eaten-portions="'+(count-1)+'"]')).toBeTruthy();
    expect(decodeURIComponent(root.querySelector('.fc-serving img')!.getAttribute('src')!)).toContain('data-last-morsel');
    const eat=root.querySelector<HTMLButtonElement>('[data-table-eat]')!;
    vi.advanceTimersByTime(1);eat.click();eat.click();await flush(294);
    expect(other.load().tableMeals?.[0].eaten).toBe(count);
    expect(other.load().player.balance).toBe(initial.player.balance);
    await flush(1);
    expect(save).toHaveBeenCalledTimes(count+1);
    expect(save.mock.calls.every(call=>call[1]?.dining)).toBe(true);
    expect(other.load().tableMeals).toBeUndefined();
    const paid=other.load(), quote=getLocationServiceQuote(initial,'eat-meal');
    expect(paid.player.balance).toBe(initial.player.balance-quote.price);
    expect(gameMinute(paid)-gameMinute(initial)).toBe(quote.minutes);
    expect(paid.inventory).toEqual(initial.inventory);
    expect(root.querySelector('[data-counter-receipt]')?.textContent).toContain('吃简餐');
    expect(root.querySelector('[data-consumable-effect]')).toBeNull();
    eat.click();await flush(3600);expect(save).toHaveBeenCalledTimes(count+1);
  });
  it.each(['venue','owner','clock','chat'])('keeps the saved plate without leaking it across %s changes',async(change)=>{
    const {root,model,save,enter,pick,flush,other,bite}=visit();
    await enter();await pick('eat-meal');await bite(2);
    const ticket=restoreTableOrder(model)!;
    if(change==='owner')model.state=reduceState(toRaw(model.state),{type:'switch_protagonist',target:'sakiko'});
    if(change==='venue')model.state=reduceState(toRaw(model.state),{type:'novel_travel',locationId:'cafe'});
    if(change==='clock')model.state=reduceState(toRaw(model.state),{type:'wait',minutes:1});
    if(change==='chat')model.memoryScope='elsewhere';
    expect(recheckOrder(model,ticket)).toBeNull();await flush();
    expect(Boolean(root.querySelector('[data-eaten-portions="2"]'))).toBe(change==='clock');
    if(change==='venue') {
      expect(root.querySelector('[data-table-away]')?.textContent).toContain('简餐');
      expect(root.querySelector('[data-counter-open]')).toBeNull();
      model.state=reduceState(toRaw(model.state),{type:'novel_travel',locationId:'commercial'});await flush();
      expect(root.querySelector('[data-eaten-portions="2"]')).toBeTruthy();
    }
    expect(other.load().tableMeals?.[0]).toMatchObject({owner:'soyo',eaten:2});
    expect(save).toHaveBeenCalledTimes(2);
  });
  it('can still cancel before tasting and refuses a failed first bite without changing the plate',async()=>{
    const {root,enter,pick,click,other,save,bite,initial}=visit();
    await enter();await pick('eat-meal');await click('[data-table-cancel]');
    expect(root.querySelector('[data-counter-menu]')).toBeTruthy();expect(save).not.toHaveBeenCalled();
    await pick('eat-noodles');save.mockImplementationOnce(()=>{throw Error('写入失败');});
    await bite();expect(root.querySelector('[data-eaten-portions="0"]')).toBeTruthy();
    expect(other.load()).toEqual(initial);expect(root.querySelector('.fc-warning')?.textContent).toContain('写入失败');
    await bite();expect(other.load().tableMeals?.[0]).toMatchObject({id:'eat-noodles',eaten:1});
  });
  it('opens an editable Xitter draft, returns to the same table and only persists the game photo key on explicit publish',async()=>{
    const {root,model,enter,pick,click,flush,snap,other,save,initial,bite}=visit();
    await enter();await pick('eat-meal');
    const src=await snap();
    expect(root.querySelector<HTMLTextAreaElement>('[data-xt-page="compose"] textarea')?.value).toContain('简餐');
    expect(root.querySelector<HTMLImageElement>('.xt-compose img.xt-photo')?.src).toBe(src);
    expect(save).not.toHaveBeenCalled();
    await click('.xt-compose-tools button[type=button]');
    expect(root.querySelector('[data-table-eat]')).not.toBeNull();
    expect(save).not.toHaveBeenCalled();
    await bite(2);
    expect(root.querySelector('[data-eaten-portions="2"]')).toBeTruthy();
    expect(root.querySelector('[data-table-photo]')).toBeNull();
    await click('[data-table-share]');
    if(root.querySelector('.hs-unlock'))await click('.hs-unlock');
    const editor=root.querySelector<HTMLTextAreaElement>('.xt-compose textarea')!;
    editor.value='今天吃简餐。';editor.dispatchEvent(new Event('input'));
    await flush();await click('.xt-compose .xt-primary');
    const state=other.load();
    const post=state.protagonists?.internet?.posts?.at(-1);
    expect(post).toMatchObject({author:'person:soyo',photo:'dish:eat-meal',text:'今天吃简餐。'});
    expect(JSON.stringify(post)).not.toContain('data:image');
    expect(model.phoneRoute).toBeUndefined();
    expect(state.player.balance).toBe(initial.player.balance);
    expect(state.clock).toEqual(initial.clock);
    expect(root.querySelector('[data-eaten-portions="2"]')).toBeTruthy();
    await bite(servingPortions('eat-meal')-2);
    expect(other.load().protagonists?.internet?.posts?.at(-1)).toEqual(post);
    expect(other.load().player.balance).toBe(initial.player.balance-360);
  });
  it('keeps cup purchase and actual packaging quotes separate from dine-in',async()=>{
    const {enter,click,pick,flush,initial,other,root}=visit('street-cafe');
    await enter();
    await click('[data-counter-select="cafe-latte"]');
    await click('[data-buy-cafe-drink="cafe-latte"]');
    expect(other.load().player).toEqual(initial.player);
    await click('[data-table-confirm]');await flush(3000);
    const cup=other.load();
    expect(cup.inventory).toContainEqual({itemId:'cafe-latte',quantity:1});
    expect(cup.player.balance).toBe(initial.player.balance-440);
    expect(root.querySelector('[data-table-eat]')).toBeNull();
    const quote=getTakeawayQuote(cup,'margo-caramel-pudding');
    await pick('margo-caramel-pudding','pack');await flush(3000);
    const pack=other.load();
    expect(pack.inventory).toContainEqual({itemId:quote.item!.id,quantity:1});
    expect(pack.player.balance).toBe(cup.player.balance-quote.totalPrice);
    expect(pack.clock).toEqual(initial.clock);
  });
  it.each([
    ['matcha-shop','matcha-parfait','spoon',1480,25],
    ['street-cafe','drink-tea','sip',240,10],
    ['market','market-takoyaki','chopsticks',320,8],
    ['takao-teahouse','teahouse-tea','sip',220,15],
    ['takao-teahouse','teahouse-snack','fingers',460,25],
  ] as const)('uses the actual %s quote for %s, shows its portion and settles once',async(place,id,effect,price,minutes)=>{
    const {root,enter,pick,bite,save,other,initial}=visit(place);
    expect(root.querySelector('[data-quick-service="'+id+'"],[data-place-activity="'+id+'"]')).toBeNull();
    await enter();await pick(id);
    expect(save).not.toHaveBeenCalled();
    await bite();
    expect(servingGesture(id,1)).toBe(effect);
    expect(root.querySelector('[data-taste="'+effect+'"]')).toBeTruthy();
    expect(other.load().tableMeals?.[0]).toMatchObject({id,eaten:1});
    expect(root.querySelector('button.fc-serving img')?.getAttribute('src')).toBe(tableServing(id,1));
    await bite(servingPortions(id)-1);
    expect(save).toHaveBeenCalledTimes(servingPortions(id)+1);
    expect(root.querySelector('[data-counter-receipt]')).toBeTruthy();
    expect(root.querySelector('[data-interaction-overlay],[data-taste]')).toBeNull();
    const saved=other.load();
    expect(saved.player.balance).toBe(initial.player.balance-price);
    expect(gameMinute(saved)-gameMinute(initial)).toBe(minutes);
  });
  it('does not grant anything on a failed save; normal retry commits just the original prepared serving',async()=>{
    const {root,enter,pick,click,bite,flush,save,other,initial}=visit('commercial',true);
    await enter();await pick('eat-meal');
    await bite(servingPortions('eat-meal')-1);await click('[data-table-eat]');
    save.mockImplementationOnce(()=>{throw new Error('保存失败');});await flush(150);
    expect(root.querySelector('[data-table-transaction]')).toBeTruthy();
    expect(root.querySelector('[data-interaction-overlay]')).toBeNull();
    expect(root.querySelector('[data-interaction-phase="error"]')?.textContent).toContain('保存失败');
    expect(other.load().player).toEqual(initial.player);expect(other.load().tableMeals?.[0].eaten).toBe(servingPortions('eat-meal'));
    expect(root.querySelector('[data-counter-receipt]')).toBeNull();
    await click('[data-interaction-reject]');
    expect(other.load().player.balance).toBe(initial.player.balance-360);
    expect(gameMinute(other.load())-gameMinute(initial)).toBe(20);
    expect(root.querySelector('[data-counter-receipt]')).toBeTruthy();
  });
  it('protects newer saves even when a different tab pays first',async()=>{
    const {root,enter,pick,click,bite,other,initial}=visit();
    await enter();await pick('eat-meal');
    other.save(reduceState(initial,{type:'location_service',serviceId:'eat-noodles'}),{dining:true});
    const newer=other.load();
    await bite();
    expect(root.querySelector('.fc-warning')?.textContent).toContain('进度已经改变');
    expect(other.load()).toEqual(newer);
    await click('[data-table-cancel]');
    expect(root.querySelector('[data-counter-receipt]')).toBeNull();
  });
  it('holds the last-bite event inline and retires the pending transaction if the table owner changes',async()=>{
    const {root,model,enter,pick,bite,flush,save,other,initial}=visit('commercial',false,.01);
    await enter();await pick('eat-meal');await bite(servingPortions('eat-meal'));
    expect(root.querySelector('[data-table-transaction] [data-interaction-phase="choice"]')).toBeTruthy();
    expect(root.querySelector('[data-interaction-overlay]')).toBeNull();
    const retired=root.querySelector<HTMLButtonElement>('[data-interaction-reject]')!;
    model.state=reduceState(toRaw(model.state),{type:'switch_protagonist',target:'sakiko'});
    retired.click();await flush();
    expect(model.interaction).toBeNull();expect(model.busy).toBe(false);
    expect(save).toHaveBeenCalledTimes(servingPortions('eat-meal'));expect(other.load().player).toEqual(initial.player);
    expect(other.load().tableMeals?.[0]).toMatchObject({owner:'soyo',eaten:servingPortions('eat-meal')});
  });
});
