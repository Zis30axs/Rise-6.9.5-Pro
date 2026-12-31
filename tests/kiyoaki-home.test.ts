import { describe,expect,it } from 'vitest';
import { residentById,residentPresence } from '../src/runtime/npc-cast';
import { housingForPerson } from '../src/runtime/majo-housing';
import { getInteriorPeople,getInteriorPeopleForValidation } from '../src/runtime/scene-context';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { homeRoom } from '../src/runtime/home-floor-plan';
import { tokyoAtlas } from '../src/frontend/flat-map/tokyo-atlas';

describe('清告家的真实 NPC 与地址',()=>{
  const id='toyokawa-kiyoaki';
  it('registers the resident and existing house without overriding the room or door',()=>{
    expect(residentById(id)?.home).toBe('kiyoaki-house');
    expect(housingForPerson(id)?.interiorId).toBe('kiyoaki-house');
    expect(getCampusInterior('kiyoaki-house')?.interactions.map(x=>x.id)).toContain('kiyoaki-sofa-rest');
    expect(homeRoom('kiyoaki-house-bed1')?.room.owner).toBe(id);
    expect(tokyoAtlas().pins.filter(p=>p.id==='kiyoaki-house')).toHaveLength(1);
    expect(getInteriorPeopleForValidation('kiyoaki-house').some(p=>p.id===id)).toBe(true);
  });
  it('keeps him at the home during rest, and includes him when available there',()=>{
    expect(residentPresence(id,{day:1,hour:3,minute:0})).toMatchObject({locationId:'kiyoaki-house',available:false});
    const homeHours=[8,9,10,11,12,13,14,15,16,17,18,19,20,21,22].filter(hour=>{
      const p=residentPresence(id,{day:1,hour,minute:0});
      return p?.locationId==='kiyoaki-house'&&p.available;
    });
    expect(homeHours.length).toBeGreaterThan(0);
    const clock={day:1,hour:homeHours[0]!,minute:0};
    expect(getInteriorPeople('kiyoaki-house',[],clock).some(p=>p.id===id)).toBe(true);
  });
});
