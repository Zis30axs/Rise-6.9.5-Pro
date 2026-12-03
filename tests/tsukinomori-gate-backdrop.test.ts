import { describe, expect, it } from 'vitest';
import { positionOf } from '../src/frontend/flat-map/maps';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { novelDestinations } from '../src/runtime/model';

const gate = 'tsukinomori-gate';

describe('月之森女子学园正门', () => {
  it('在东京地图以现有户外地点机制接入，归属神田川沿岸接驳', () => {
    expect(positionOf(gate)).toMatchObject({ region: 'tokyo', pin: { id: gate, kind: 'place' } });
    expect(novelDestinations.find(place => place.id === gate))
      .toMatchObject({ kind: 'outdoor', parentLocationId: 'city-park' });
    expect(getCampusInterior(gate)).toMatchObject({ outdoors: true, interactions: [] });
  });

  it('只显示于月之森正门，暮色与夜间保留日景来源', () => {
    const day = getNovelBackground(gate, 13);
    expect(day).toMatchObject({ id: 'tsukinomori-gate-day', phase: 'day', imagePhase: 'day' });
    expect(day.src).toMatch(/^data:image\/webp/);
    expect(getNovelBackground(gate, 18)).toEqual({ ...day, phase: 'dusk' });
    expect(getNovelBackground(gate, 22)).toEqual({ ...day, phase: 'night' });
    expect(getNovelBackground('city-park', 13).src).not.toBe(day.src);
  });
});
