import { describe, expect, it } from 'vitest';
import { agendaView } from '../src/frontend/agenda-view';
import { phoneCalendarNoticeId, phoneNoticeSource, phoneNoticeTarget } from '../src/frontend/phone/notification-center';
import { gameMinute, GAME_DAY_LIMIT } from '../src/runtime/game-calendar';
import { createInitialState, reduceState } from '../src/runtime/model';
import { residentCommitment } from '../src/runtime/npc-cast';
import { enableProtagonists, personalCalendar, settlePhoneTime } from '../src/runtime/protagonist-world';
import { bandRehearsalCalendar, RING_DESK_ID, RING_STUDIO_ID, ringGuestShiftForDay } from '../src/runtime/ring-venue';
import { getInteriorPeople } from '../src/runtime/scene-context';

const occupants = (room: string, day: number, hour: number, minute = 0) =>
  getInteriorPeople(room, [], { day, hour, minute }).map(p => p.id).sort();

describe('RiNG 排班与个人日历', () => {
  it('立希合练时离开前台，结束后回到岗位，两团使用各自的时段', () => {
    const mygo = ['bang-anon', 'bang-rana', 'bang-taki', 'bang-tomori'];
    const mujica = ['bang-mutsumi', 'bang-nyamu', 'bang-uika', 'bang-umiri'];
    for (const day of [2, 7]) {
      expect(occupants(RING_DESK_ID, day, 17, 59)).toContain('bang-taki');
      expect(occupants(RING_DESK_ID, day, 18)).not.toContain('bang-taki');
      expect(occupants(RING_STUDIO_ID, day, 18)).toEqual(mygo);
      expect(occupants(RING_STUDIO_ID, day, 19, 59)).toEqual(mygo);
      expect(occupants(RING_STUDIO_ID, day, 20)).toEqual([]);
      expect(occupants(RING_DESK_ID, day, 20)).toContain('bang-taki');
    }
    for (const day of [1, 5]) {
      expect(occupants(RING_STUDIO_ID, day, 19, 29)).toEqual([]);
      expect(occupants(RING_STUDIO_ID, day, 19, 30)).toEqual(mujica);
      expect(occupants(RING_STUDIO_ID, day, 21, 29)).toEqual(mujica);
      expect(occupants(RING_STUDIO_ID, day, 21, 30)).toEqual([]);
    }
  });

  it('临时帮手按当日排班出现，六花支援前台，多惠保留琴行班次', () => {
    const seen = new Set<string>();
    let rokkaOnDuty = false;
    for (let day = 1; day <= 56; day++) {
      const guest = ringGuestShiftForDay(day);
      if (!guest) continue;
      const clock = { day, hour: 15, minute: 0 };
      if (guest.id === 'bang-rokka') {
        expect(guest.locationId).toBe(RING_DESK_ID);
        expect(occupants(RING_DESK_ID, day, 14, 59)).not.toContain(guest.id);
        expect(occupants(RING_DESK_ID, day, 17, 29)).toContain(guest.id);
        rokkaOnDuty = true;
      }
      if (guest.id === 'poppin-tae') {
        expect(residentCommitment(guest.id, clock)?.locationId).toBe('edogawa-music');
        continue;
      }
      expect(residentCommitment(guest.id, clock)?.locationId).toBe(guest.locationId);
      expect(occupants(guest.locationId, day, 15)).toContain(guest.id);
      expect(occupants(guest.locationId, day, 17, 30)).not.toContain(guest.id);
      seen.add(guest.locationId);
    }
    expect(rokkaOnDuty).toBe(true);
    expect(seen).toEqual(new Set(['ring-entrance', 'ring-desk']));
  });

  it('个人手账和手机同步显示两周排练，切换主角后不串日程', () => {
    const world = enableProtagonists(createInitialState());
    const now = gameMinute(world);
    const dates = (owner: 'soyo' | 'sakiko' | 'emma') => bandRehearsalCalendar(owner, now)
      .map(e => Math.floor(e.start / 1440) + 1);
    expect(dates('soyo')).toEqual([2, 7, 9, 14]);
    expect(dates('sakiko')).toEqual([1, 5, 8, 12]);
    expect(dates('emma')).toEqual([]);
    const event = personalCalendar(world, 'soyo').find(e => e.id === 'band:mygo-ring:2')!;
    expect(agendaView(world).entries(2)).toContainEqual(expect.objectContaining({
      kind: 'performance', id: event.id, start: event.start, end: event.start + 120, locationId: RING_STUDIO_ID,
    }));
    const switched = reduceState(world, { type: 'switch_protagonist', target: 'sakiko' });
    expect(agendaView(switched).entries(2).some(e => e.id === event.id)).toBe(false);
    expect(agendaView(switched).entries(1).some(e => e.id === 'band:mujica-ring:1')).toBe(true);
    expect(world.protagonists!.devices.soyo.calendar.some(e => e.id === event.id)).toBe(false);
    expect(bandRehearsalCalendar('soyo', GAME_DAY_LIMIT * 1440 - 1)).toEqual([]);
  });

  it('提前半小时只提醒一次，入口定位到本人排练，结束后失效', () => {
    const world = enableProtagonists(createInitialState());
    const id = 'band:mygo-ring:2:soon';
    const devices = world.protagonists!.devices;
    world.clock = { day: 2, hour: 17, minute: 29 };
    settlePhoneTime(world);
    expect(devices.soyo.notifications.some(n => n.id === id)).toBe(false);
    world.clock.minute++;
    settlePhoneTime(world);
    settlePhoneTime(world);
    expect(devices.soyo.notifications.filter(n => n.id === id)).toEqual([
      expect.objectContaining({ at: gameMinute(world), read: false }),
    ]);
    expect(devices.sakiko.notifications.some(n => n.id === id)).toBe(false);
    expect(phoneNoticeSource(id).label).toBe('乐队日程');
    const event = bandRehearsalCalendar('soyo', gameMinute(world))[0]!;
    expect(phoneNoticeTarget(world, 'soyo', id)).toMatchObject({ page: 'worldcalendar', key: phoneCalendarNoticeId(event) });
    expect(phoneNoticeTarget(world, 'sakiko', id)).toBeNull();
    world.clock = { day: 2, hour: 20, minute: 0 };
    expect(phoneNoticeTarget(world, 'soyo', id)).toBeNull();
    expect(agendaView(world).entries(2).some(e => e.id === event.id)).toBe(false);
  });
});
