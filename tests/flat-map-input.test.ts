import { expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import MapView from '../src/frontend/MapView.vue';
import { createInitialState } from '../src/runtime/model';
import type { ShellActions, ShellModel } from '../src/frontend/types';
import { labels, type Pin } from '../src/frontend/flat-map/maps';

it('pan and pinch on the 2D map do not select a tapped label or change the save', async () => {
  const state=createInitialState(), before=JSON.stringify(state), interact=vi.fn();
  const root=document.createElement('div');
  document.body.append(root);
  const app=createApp(MapView,{model:{state,busy:false,notice:''} as ShellModel,
    actions:{interact} as unknown as ShellActions,tokyoOnly:true});
  try {
    app.mount(root);await nextTick();
    const svg=root.querySelector<SVGSVGElement>('.fm-svg')!;
    svg.setPointerCapture=vi.fn();
    const select=()=>root.querySelector('.fm-mark.is-chosen')?.getAttribute('data-pin');
    const initial=select();
    const initialTitle=root.querySelector('.fm-detail h3')?.textContent;
    const transform=()=>svg.querySelector('[data-tokyo-atlas]')!.getAttribute('transform');
    const pin=[...svg.querySelectorAll<SVGGElement>('.fm-mark[data-pin]')].find(el=>el.getAttribute('data-pin')!==initial)!;
    const send=(target:Element,kind:string,id:number,x:number,y:number)=>{
      const e=new MouseEvent(kind,{bubbles:true,cancelable:true,button:0,clientX:x,clientY:y});
      Object.defineProperty(e,'pointerId',{value:id});
      target.dispatchEvent(e);
    };
    const first=transform();
    send(pin,'pointerdown',1,70,150);
    send(svg,'pointerdown',2,170,150);
    send(svg,'pointermove',2,235,147);
    send(svg,'pointerup',1,70,150);
    send(svg,'pointerup',2,235,147);
    await nextTick();
    expect(transform()).not.toBe(first);
    expect(root.querySelector('.fm-detail h3')?.textContent).toBe(initialTitle);
    const zoomed=transform();
    const other=[...svg.querySelectorAll<SVGGElement>('.fm-mark[data-pin]')].find(el=>el.getAttribute('data-pin')!==initial)!;
    send(other,'pointerdown',1,130,160);
    send(svg,'pointermove',1,145,190);
    send(svg,'pointerup',1,145,190);
    await nextTick();
    expect(transform()).not.toBe(zoomed);
    expect(root.querySelector('.fm-detail h3')?.textContent).toBe(initialTitle);
    const visible=[...svg.querySelectorAll<SVGGElement>('.fm-mark[data-pin]')].find(el=>el.getAttribute('data-pin')!==initial)!;
    const target=visible.getAttribute('data-pin');
    send(visible,'pointerdown',1,130,160);
    send(svg,'pointerup',1,130,160);
    await nextTick();
    expect(select()).toBe(target);
    expect(JSON.stringify(state)).toBe(before);
    expect(interact).not.toHaveBeenCalled();
  } finally { app.unmount();root.remove(); }
});

it.each([[620,420],[350,340],[280,260]])('declutters flat overview labels at %ix%i while retaining selected and current places',(width,height)=>{
  const make=(id:string,x:number,y:number)=>({pin:{id,name:id,kind:'place',x,y,group:''} as Pin,x,y});
  const pins=[make('current',width*.25,height*.25),make('selected',width*.6,height*.65),
    ...Array.from({length:30},(_,i)=>make('place'+i,width/2+(i%5-2)*24,height/2+(Math.floor(i/5)-2)*25))];
  const layout=labels(pins,width,height,'selected','current');
  expect(layout.map(p=>p.pin.id)).toEqual(expect.arrayContaining(['selected','current']));
  expect(layout.length).toBeGreaterThan(3);
  const boxes=layout.map(({pin,tx,anchor,y})=>{
    const w=pin.name.length*7+10, x=anchor==='start'?tx:tx-w;
    return [x,y-11,x+w,y+11];
  });
  for (const [i,[l,t,r,b]] of boxes.entries()) {
    expect(l).toBeGreaterThanOrEqual(6);expect(t).toBeGreaterThanOrEqual(6);
    expect(r).toBeLessThanOrEqual(width-6);expect(b).toBeLessThanOrEqual(height-6);
    for (const [x,y,z,k] of boxes.slice(i+1)) expect(l<z && r>x && t<k && b>y).toBe(false);
  }
});
