import { describe, expect, it } from 'vitest';
import { travelSprite } from '../src/frontend/travel-art/cast';
import type { TravelScene } from '../src/frontend/travel-art/route';
import { renderScenery } from '../src/frontend/travel-art/scene.js';
import { travelShots } from '../src/frontend/travel-art/shots';
import { estatePath, estatePins, estate } from '../src/runtime/tsurumaki-estate';
import { islandAddress, nobushi, takeshiba, tomari, lookout } from '../src/runtime/shikine';

const place = (id: string):TravelScene['from'] => ({
  id, name:id, x:1, kind:'street', region:islandAddress(id)?'shikine':'tokyo',
});
function render(from:string,to:string,mode:TravelScene['mode']='walk',direction:1|-1=1,mood:TravelScene['mood']='sun') {
  const scene:TravelScene={actor:'soyo',from:place(from),to:place(to),mode,direction,mood};
  const svg=renderScenery(scene,travelSprite('soyo')!,'test',travelShots(mode).duration);
  expect(svg).not.toMatch(/NaN|undefined|Infinity/);
  return svg;
}
function refs(svg:string) {
  const ids=[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  const set=new Set(ids);
  expect(set.size).toEqual(ids.length);
  for(const m of svg.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) expect(set.has(m[1]),m[1]).toBe(true);
}
describe('海岛路程',()=>{
  it('ships approach the correct port and do not replace mainland scenery',()=>{
    for(const [a,b] of [[takeshiba,nobushi],[nobushi,takeshiba]]) {
      const svg=render(a.id,b.id,'boat');
      expect(svg).toContain('data-island-window="ferry"');
      expect([...svg.matchAll(/data-shore="([^"]+)"/g)].map(m=>m[1])).toEqual([a.id,b.id]);
      expect(svg).toContain('data-role="platform"');
      refs(svg);
    }
    expect(render('bus-stop',takeshiba.id,'bus')).not.toContain('data-island-route');
  });
  it('draws the coastal road, three walking sections and the gate',()=>{
    for(const mood of ['sun','gold','night','rain','snow'] as const) {
      const bus=render(nobushi.id,estate.id,'bus',1,mood);
      expect(bus).toContain('data-island-window="shuttle"');
      expect(bus).toContain('TSURUMAKI');
      expect(bus).toContain('data-role="vehicle"');
      expect(render(nobushi.id,tomari.id,'walk',1,mood)).toContain('data-island-route="beach"');
      expect(render(tomari.id,lookout.id,'walk',-1,mood)).toContain('data-island-route="cape"');
      expect(render(lookout.id,estate.id,'walk',1,mood)).toContain('data-island-route="forest"');
    }
  });
  it('uses the connected park hubs and reverses the panorama for a leftward walk',()=>{
    for(const pin of estatePins.slice(1)) {
      const svg=render(estate.id,pin.id,'walk',-1);
      expect(svg).toContain('data-island-route="estate"');
      expect([...svg.matchAll(/data-island-stop="([^"]+)"/g)].map(m=>m[1])).toEqual(estatePath(estate.id,pin.id)!.reverse());
      expect(svg).toContain('data-pose="side"');
    }
    const garden=render('tsurumaki-orchard','tsurumaki-carousel');
    expect(garden).toContain('data-garden="peak"');
    expect(garden).not.toContain('data-garden="rose"');
    refs(garden);
  });
});
