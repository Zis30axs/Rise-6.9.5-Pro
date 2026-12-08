import { describe, expect, it } from 'vitest';
import { STANDING_TORSO_FRACTION, standingPortraitWindow, standingSilhouette } from '../src/frontend/standing-portrait-fit';
describe('standing portrait visible framing', () => {
  it('removes transparent borders and ignores a single stray pixel', () => {
    const w=100,h=150,data=new Uint8ClampedArray(w*h*4);
    for(let y=18;y<128;y++) for(let x=29;x<72;x++) data[(y*w+x)*4+3]=255;
    data[3]=255;
    expect(standingSilhouette(data,w,h)).toEqual({x:29,y:18,width:43,height:110});
  });
  it('matches Live2D headroom and the narrow two-person layout without stretching the art', () => {
    const body={x:40,y:20,width:120,height:300};
    const frame=standingPortraitWindow(body);
    expect(body.height*STANDING_TORSO_FRACTION/frame.height).toBeCloseTo(.88,2);
    expect(body.height*STANDING_TORSO_FRACTION/frame.width).toBeCloseTo(1.1,2);
    expect(frame.x+frame.width/2).toBe(100);
    expect(frame.y+frame.height).toBeCloseTo(203,6);
    expect(standingPortraitWindow({...body,width:330}).width).toBeGreaterThan(330);
  });
  it('keeps the regular renderer when transparency cannot give a usable figure', () => {
    expect(standingSilhouette(new Uint8ClampedArray(200*100*4),200,100)).toBeNull();
  });
});
