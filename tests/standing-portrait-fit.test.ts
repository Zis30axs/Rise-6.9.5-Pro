import { describe, expect, it } from 'vitest';
import { standingPortraitWindow, standingSilhouette } from '../src/frontend/standing-portrait-fit';
describe('standing portrait visible framing', () => {
  it('removes transparent borders and ignores a single stray pixel', () => {
    const w=100,h=150,data=new Uint8ClampedArray(w*h*4);
    for(let y=18;y<128;y++) for(let x=29;x<72;x++) data[(y*w+x)*4+3]=255;
    data[3]=255;
    expect(standingSilhouette(data,w,h)).toEqual({x:29,y:18,width:43,height:110});
  });
  it('fits the whole silhouette, even on a narrow stage', () => {
    const body={x:40,y:20,width:120,height:300};
    const frame=standingPortraitWindow(body);
    expect(body.height/frame.height).toBeCloseTo(.88,2);
    expect(frame.x+frame.width/2).toBe(100);
    expect(frame.y).toBeLessThan(body.y);
    expect(frame.y+frame.height).toBeGreaterThan(body.y+body.height);
    for(const [width,height] of [[880,852],[390,447],[164,300]]) {
      const scale=Math.min(width/frame.width,height/frame.height);
      const bottom=height-(frame.y+frame.height-body.y-body.height)*scale;
      expect(bottom).toBeLessThan(height);
      expect(bottom-body.height*scale).toBeGreaterThan(0);
    }
  });
  it('keeps the regular renderer when transparency cannot give a usable figure', () => {
    expect(standingSilhouette(new Uint8ClampedArray(200*100*4),200,100)).toBeNull();
  });
});
