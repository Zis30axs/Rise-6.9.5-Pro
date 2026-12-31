import { createApp, h } from 'vue';
import { describe, expect, it } from 'vitest';
import TokyoStreetLayers from '../src/frontend/flat-map/TokyoStreetLayers.vue';
import { tokyoAtlas, tokyoGeometry } from '../src/frontend/flat-map/tokyo-atlas';
import backgroundCharacters from '../src/worldbook/background-characters.json';

describe('distinct high school map silhouettes', () => {
  for (const [w,hgt,scale] of [[390,844,.8],[1440,900,1.4]] as const) {
    for (const day of [true,false]) {
      it(`renders distinct facilities at ${w}x${hgt} in ${day?'day':'night'} theme`, () => {
        const sheet = tokyoAtlas();
        const view = { sheet, pins: sheet.pins, center: { x: 110, y: 427 },
          size:{w,h:hgt},scale,zoom:scale/.4,chosen:'',here:'gate',origin:'',
          controls:[],showLabels:true,showRail:true,showPins:true };
        const el = document.createElement('div');
        const app = createApp({ render:()=>h('svg',[h(TokyoStreetLayers,{view,day,buildings:true,rail:true})]) });
        app.mount(el);
        try {
          const schools = [...el.querySelectorAll('[data-tokyo-school]')];
          expect(schools).toHaveLength(4);
          const [tsukinomori,haneoka,hanasakigawa] = schools;
          expect(tsukinomori.querySelectorAll('circle')).toHaveLength(3);
          expect(tsukinomori.querySelectorAll('line')).toHaveLength(2);
          expect(haneoka.querySelectorAll('circle')).toHaveLength(1);
          expect(hanasakigawa.querySelectorAll('circle')).toHaveLength(4);
          expect(new Set(schools.slice(0,3).map(s=>s.getAttribute('transform'))).size).toBe(3);
          expect(new Set(schools.slice(0,3).map(s=>s.querySelector('rect')?.getAttribute('fill'))).size).toBe(3);
          expect(el.querySelector('[data-university-roofs]')).not.toBeNull();
          // The native display pin must actually sit on its matching building,
          // not the garden or a different school's generic position.
          for (const [index,id] of ['tsukinomori','haneoka','hanasakigawa'].entries()) {
            const [cx,cy,,,a] = tokyoGeometry().schools[index];
            for (const [suffix,facility] of [['court','teaching'],[id==='haneoka'?'music-room':'music','club'],['gym','gym']]) {
              const pin=sheet.pins.find(p=>p.id===id+'-'+suffix)!;
              expect(pin).toBeTruthy();
              const localX=(pin.x-cx)*Math.cos(a)+(pin.y-cy)*Math.sin(a);
              const localY=-(pin.x-cx)*Math.sin(a)+(pin.y-cy)*Math.cos(a);
              const roof=schools[index].querySelector('[data-school-facility="'+facility+'"]')!;
              const [rx,ry,rw,rh]=['x','y','width','height'].map(k=>Number(roof.getAttribute(k)));
              expect(localX, pin.id).toBeGreaterThan(rx);
              expect(localX, pin.id).toBeLessThan(rx+rw);
              expect(localY, pin.id).toBeGreaterThan(ry);
              expect(localY, pin.id).toBeLessThan(ry+rh);
            }
          }
        } finally { app.unmount(); }
      });
    }
  }
  it('references the existing Kiyoaki home in the background character metadata', () => {
    const kiyoaki = backgroundCharacters.entries.find(e=>e.extensions.personId==='toyokawa-kiyoaki');
    expect(kiyoaki?.extensions.home).toBe('kiyoaki-house');
    expect(tokyoAtlas().pins.find(pin=>pin.id==='kiyoaki-house')?.priority).toBeGreaterThanOrEqual(0);
  });
});
