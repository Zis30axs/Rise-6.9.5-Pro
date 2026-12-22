import { describe, expect, it } from 'vitest';
import { gameMinute } from '../src/runtime/game-calendar';
import { getCampusInterior } from '../src/runtime/campus-interiors';
import { novelDestinations } from '../src/runtime/model';
import { applyPhoneEvent, createPhoneEvents, eventBoard, eventVenueLocation, parsePhoneEventCommand, parsePhoneEvents,
  phoneEventCalendar, PHONE_EVENT_LISTINGS, settlePhoneEvents, type PhoneEventCommand, type PhoneEventId,
} from '../src/runtime/phone-events';

const start = gameMinute({ clock: { day: 2, hour: 18, minute: 30 } }); // First Friday
const id: PhoneEventId = 'ring-open-stage';
const cmd = (type: PhoneEventCommand['type'], eventId = id, time = start): PhoneEventCommand => ({ type, eventId, start: time });
const ctx = (now = start - 1, locationId = 'home') => ({ owner: 'soyo' as const, now, locationId });

describe('native city events', () => {
  it('creates real location catalog routes with distinct Friday, Saturday and Sunday dates', () => {
    const upcoming = eventBoard(undefined, 'soyo', start - 1, 'home');
    expect(upcoming.slice(0, 5).map(e => [e.eventId, e.category, e.start / 1440 | 0])).toEqual([
      [id, '演出', 1], ['edogawa-bass-care', '工坊', 2], ['pasupare-budokan-live', '演出', 2],
      ['harajuku-sunday-swap', '市集', 3], ['poppin-budokan-live', '演出', 3],
    ]);
    for (const listing of Object.values(PHONE_EVENT_LISTINGS)) {
      expect(novelDestinations.some(d => d.id === listing.locationId)).toBe(true);
    }
    expect(getCampusInterior('ring-studio')?.outdoors).not.toBe(true);
    expect(getCampusInterior('harajuku-pop-up')?.outdoors).toBe(true);
  });

  it('rejects fabricated times, venues, owner fields and accepts each canonical occurrence', () => {
    expect(parsePhoneEventCommand({ type: 'game_nothing' })).toBeNull();
    expect(parsePhoneEventCommand(cmd('event_reserve'))).toEqual(cmd('event_reserve'));
    expect(() => parsePhoneEventCommand(cmd('event_reserve', id, start + 1))).toThrow('场次');
    expect(() => parsePhoneEventCommand({ ...cmd('event_reserve'), owner: 'emma' })).toThrow();
    expect(() => parsePhoneEventCommand({ type: 'event_reserve', eventId: 'not-real', start })).toThrow('找不到');
    expect(() => applyPhoneEvent(createPhoneEvents(), ctx(start - 15 * 1440 + 2000), { ...cmd('event_reserve'), start: start + 2 * 7 * 1440 })).toThrow();
  });

  it('publishes a saved reservation as a separate read-only event calendar entry for its owner', () => {
    const base = createPhoneEvents(), open = applyPhoneEvent(base, ctx(), cmd('event_reserve'));
    expect(base.bookings).toEqual([]);
    expect(open.effects).toBeNull();
    expect(open.notice?.text).toContain('已加入日程');
    const restored = parsePhoneEvents(JSON.parse(JSON.stringify(open.state)), ['soyo', 'emma'], start - 1);
    expect(phoneEventCalendar(restored, 'soyo', start - 1)).toEqual([
      { id: 'event:ring-open-stage:' + start, title: '放课后试音夜', locationId: 'ring-studio', start, duration: 60 },
    ]);
    expect(phoneEventCalendar(restored, 'emma', start - 1)).toEqual([]);
    expect(eventBoard(restored, 'emma', start - 1, 'home').find(r => r.start === start)?.status).toBe('available');
    expect(applyPhoneEvent(restored, ctx(), cmd('event_reserve')).notice).toBeNull();
  });

  it('checks in only at the canonical interior and exact time window, then grants the effect once', () => {
    const open = applyPhoneEvent(createPhoneEvents(), ctx(), cmd('event_reserve')).state;
    expect(eventVenueLocation({ locationId: 'ring-studio', interior: null })).toBe('');
    expect(eventVenueLocation({ locationId: 'ring-desk', interior: { roomId: 'ring-desk' } } as Parameters<typeof eventVenueLocation>[0])).toBe('ring-desk');
    expect(eventVenueLocation({ locationId: 'harajuku-pop-up', interior: null })).toBe('harajuku-pop-up');
    expect(() => applyPhoneEvent(open, ctx(start, 'ring-desk'), cmd('event_check_in'))).toThrow('现场');
    expect(() => applyPhoneEvent(open, ctx(start - 1, 'ring-studio'), cmd('event_check_in'))).toThrow('25 分钟');
    expect(() => applyPhoneEvent(open, ctx(start + 25, 'ring-studio'), cmd('event_check_in'))).toThrow('25 分钟');
    expect(() => applyPhoneEvent(open, { ...ctx(start, 'ring-studio'), owner: 'emma' }, cmd('event_check_in'))).toThrow('没有报名');
    const attended = applyPhoneEvent(open, ctx(start + 24, 'ring-studio'), cmd('event_check_in'));
    expect(attended.effects).toEqual({ energy: -5, morale: 11, stress: -7 });
    const loaded = parsePhoneEvents(JSON.parse(JSON.stringify(attended.state)), ['soyo'], start + 24);
    expect(eventBoard(loaded, 'soyo', start + 24, 'ring-studio').find(r => r.start === start)).toMatchObject({ status: 'attended', canCheckIn: false });
    expect(applyPhoneEvent(loaded, ctx(start + 24, 'ring-studio'), cmd('event_check_in')).effects).toBeNull();
  });

  it('allows cancellation and rebooking before kickoff, and expires unclaimed tickets once across reload', () => {
    const open = applyPhoneEvent(createPhoneEvents(), ctx(), cmd('event_reserve'));
    const cancel = applyPhoneEvent(open.state, ctx(), cmd('event_cancel'));
    expect(phoneEventCalendar(cancel.state, 'soyo', start - 1)).toEqual([]);
    const again = applyPhoneEvent(cancel.state, ctx(), cmd('event_reserve'));
    expect(again.notice?.id).not.toEqual(open.notice?.id);
    expect(() => applyPhoneEvent(again.state, ctx(start), cmd('event_cancel'))).toThrow('已开始');
    expect(settlePhoneEvents(again.state, start + 24).notices).toEqual([]);
    const expiry = settlePhoneEvents(again.state, start + 60);
    expect(expiry.notices).toMatchObject([{ owner: 'soyo', at: start + 25 }]);
    expect(phoneEventCalendar(expiry.state, 'soyo', start + 60)).toEqual([]);
    const restored = parsePhoneEvents(expiry.state, ['soyo'], start + 60);
    expect(settlePhoneEvents(restored, start + 70).notices).toEqual([]);
    expect(eventBoard(restored, 'soyo', start + 60, 'ring-studio').find(r => r.start === start)?.status).toBe('expired');
  });
});
