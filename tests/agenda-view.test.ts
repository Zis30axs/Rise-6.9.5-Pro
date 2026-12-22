import { describe, expect, it } from 'vitest';
import { agendaDay, agendaView, agendaWeek } from '../src/frontend/agenda-view';
import { gameDayFromISO, gameMinute, GAME_DAY_LIMIT } from '../src/runtime/game-calendar';
import { createNewGameState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import type { SocialInvitation } from '../src/runtime/natural-interactions';

const day = gameDayFromISO;
const enrolled = () => enableProtagonists(reduceState(createNewGameState(), { type: 'choose_academics', majorId: 'computer-science' }));

describe('personal agenda on the game calendar', () => {
  it('shows no courses before reporting or on holidays, without filling empty dates with today’s plans', () => {
    const world = enrolled();
    world.schedule = [{ id: 'wanted', time: '21:00', locationId: 'cafe', title: '读书', done: false }];
    const agenda = agendaView(world);
    expect(agenda.entries(world.clock.day).map(p => p.id)).toEqual(['wanted']);
    expect(agenda.entries(day('2025-09-01'))).toEqual([]);
    expect(agenda.entries(day('2025-09-02')).map(p => p.kind)).toContain('lesson');
    expect(agenda.entries(day('2025-09-15'))).toEqual([]);
    expect(agenda.next()?.id).toBe('wanted');
    expect(agendaWeek(1).slice(0, 3)).toEqual([null, null, null]);
    expect(agendaWeek(GAME_DAY_LIMIT).every(entry => !entry || day(entry.iso) <= GAME_DAY_LIMIT)).toBe(true);
  });

  it('reads only the active character and shared invitations in which they actually participate', () => {
    const world = enrolled();
    const now = gameMinute(world), account = world.protagonists!;
    account.devices.soyo.calendar.push({ id: 'mine', title: '自习', start: now + 15, duration: 30, locationId: 'library', reminded: false });
    account.devices.emma.calendar.push({ id: 'private-emma', title: '写草稿', start: now + 5, duration: 30, locationId: 'library', reminded: false });
    const makeInvite = (invite: Partial<SocialInvitation> & {id: string}): SocialInvitation => ({
      owner: 'soyo', targetId: 'watanare-mai', targetName: '真唯', time: '18:45', source: 'meeting',
      locationId: 'cafe', day: world.clock.day, message: '喝茶吗？', response: null, status: 'accepted', createdAt: now,
      messageId: null, ...invite,
    });
    account.socialInvitations = [makeInvite({ id: 'shared' }), makeInvite({ id: 'private', owner: 'emma' }),
      makeInvite({ id: 'awaiting', status: 'pending', time: '17:22' })];
    const first = agendaView(world);
    const isoBefore = JSON.stringify(world);
    expect(first.entries(world.clock.day).map(p => p.id)).toEqual(['awaiting', 'mine', 'shared']);
    expect(first.next()?.id).toBe('mine');
    expect(first.entries(world.clock.day).find(p => p.id === 'awaiting')).toMatchObject({ status: '待回应', canTravel: false });
    expect(first.entries(world.clock.day).find(p => p.id === 'shared')?.canTravel).toBe(true);
    expect(JSON.stringify(world)).toBe(isoBefore);
    // Test the projection on both views without modifying reminders or NPC logic.
    const switched = reduceState(world, { type: 'switch_protagonist', target: 'emma' });
    expect(agendaView(switched).entries(switched.clock.day).map(p => p.id)).toEqual(['private-emma', 'private']);
  });

  it('keeps an ongoing event visible after midnight and does not pick completed or past rows', () => {
    const world = enrolled();
    world.clock = { day: 2, hour: 0, minute: 10 };
    const now = gameMinute(world);
    world.schedule = [{ id: 'done', time: '05:00', locationId: 'library', title: '已完成的一件事', done: true }];
    world.protagonists!.devices.soyo.calendar.push(
      { id: 'early', title: '先前的安排', start: now - 60, duration: 20, locationId: 'library', reminded: true },
      { id: 'live', title: '夜间自习', start: now - 20, duration: 45, locationId: 'library', reminded: true },
    );
    const agenda = agendaView(world);
    expect(agenda.entries(2).map(p => p.id)).toEqual(['live', 'done', 'band:mygo-ring:2']);
    expect(agenda.next()?.id).toBe('live');
    expect(agendaDay(agenda.next()!.start)).toBe(1);
  });
});
