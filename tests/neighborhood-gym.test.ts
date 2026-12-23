import { createApp, nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import PlaceActions from '../src/frontend/PlaceActions.vue';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';
import { positionOf } from '../src/frontend/flat-map/maps';
import type { ShellModel } from '../src/frontend/types';
import { getAdjacentLocations } from '../src/runtime/location-links';
import { getLocationServiceQuote, getLocationServices, getLocationStatus } from '../src/runtime/location-services';
import { createInitialState, getNovelTravelQuote, reduceState } from '../src/runtime/model';
import { GYM_ID, GYM_PARENT_ID } from '../src/runtime/neighborhood-gym';
import { gameMinute } from '../src/runtime/protagonist-world';

const outdoors = (hour = 11, minute = 0) => {
  const initial = reduceState(createInitialState(), { type: 'novel_travel', locationId: GYM_PARENT_ID });
  return { ...initial,
    clock: { day: 2, hour, minute }, player: { ...initial.player, balance: 1000, energy: 60, health: 80, stress: 40 } };
};
const travel = { type: 'novel_travel', locationId: GYM_ID } as const;
const strength = { type: 'location_service', serviceId: 'gym-strength' } as const;

describe('Shinjuku neighborhood gym', () => {
  it('is an enterable Tokyo map destination and keeps the original street on exit', () => {
    const outside = outdoors();
    expect(positionOf(GYM_ID)).toMatchObject({ region: 'tokyo', pin: { cat: 'sport', kind: 'place' } });
    expect(getAdjacentLocations(outside)).toContainEqual({ id: GYM_ID, label: '新宿街区健身房', kind: 'enter' });
    expect(getNovelTravelQuote(outside, GYM_ID)).toMatchObject({ blockedReason: null, fare: 0 });
    const inside = reduceState(outside, travel);
    expect(inside).toMatchObject({ locationId: GYM_ID, interior: { roomId: GYM_ID } });
    expect(inside.player.balance).toBe(outside.player.balance);
    expect(getAdjacentLocations(inside)).toContainEqual(expect.objectContaining({ id: GYM_PARENT_ID, kind: 'exit' }));
    expect(reduceState(inside, { type: 'leave_interior' }).locationId).toBe(GYM_PARENT_ID);
  });

  it('uses dedicated art in all day phases without changing the street backdrop', () => {
    const day = getNovelBackground(GYM_ID, 12), night = getNovelBackground(GYM_ID, 21);
    expect(day.id).toBe('shinjuku-gym-day');
    expect(night.src).toBe(day.src);
    expect(night).toMatchObject({ imagePhase: 'day', phase: 'night' });
    expect(getNovelBackground(GYM_PARENT_ID, 12).src).not.toBe(day.src);
  });

  it('quotes and settles each training and rejects purchases from outside', () => {
    const outside = outdoors();
    const inside = reduceState(outside, travel);
    expect(getLocationServices(inside).map(s => s.id)).toEqual(['gym-cardio', 'gym-strength', 'gym-stretch']);
    expect(() => reduceState(outside, strength)).toThrow(/当前地点不提供/);
    const q = getLocationServiceQuote(inside, 'gym-strength');
    expect(q).toMatchObject({ price: 600, minutes: 35, blockedReason: null,
      changes: { energy: -18, balance: -600, stress: -7, health: 4 } });
    const after = reduceState(inside, strength);
    expect(gameMinute(after) - gameMinute(inside)).toBe(35);
    expect(after.player.balance).toBe(inside.player.balance - 600);
    expect(after.player.energy).toBe(inside.player.energy - 18);
    expect(getLocationServiceQuote(inside, 'gym-stretch')).toMatchObject({ price: 0, minutes: 12 });
    expect(getLocationServiceQuote({ ...inside, player: { ...inside.player, energy: 2 } }, 'gym-strength').blockedReason).toContain('精力不足');
    expect(getLocationServiceQuote({ ...inside, player: { ...inside.player, balance: 599 } }, 'gym-strength').blockedReason).toContain('余额不足');
  });

  it('gates entry on arrival and rejects training past closing', () => {
    const late = outdoors(22);
    expect(getLocationStatus(GYM_ID, late.clock)?.isOpen).toBe(false);
    expect(getNovelTravelQuote(late, GYM_ID).blockedReason).toContain('健身房已关闭');
    expect(() => reduceState(late, travel)).toThrow(/健身房已关闭/);
    expect(() => reduceState(late, { type: 'enter_interior', roomId: GYM_ID })).toThrow(/健身房已关闭/);
    const nearClose = reduceState(outdoors(21, 40), travel);
    expect(getLocationServiceQuote(nearClose, 'gym-stretch').blockedReason).toContain('距打烊');
    const stillOpen = reduceState(outdoors(21, 24), travel);
    expect(getLocationServiceQuote(stillOpen, 'gym-strength').blockedReason).toContain('距打烊');
    expect(getLocationServiceQuote(stillOpen, 'gym-stretch').blockedReason).toBeNull();
  });

  it('uses the existing nearby-place and place-service buttons', async () => {
    const m = (state: ReturnType<typeof createInitialState>) => ({ state, busy: false } as ShellModel);
    const host = document.createElement('div'), insideHost = document.createElement('div');
    const onTravel = vi.fn(), onService = vi.fn();
    const street = createApp(PlaceActions, { model: m(outdoors()), onTravel });
    const gym = createApp(PlaceActions, { model: m(reduceState(outdoors(), travel)), onService });
    try {
      street.mount(host); gym.mount(insideHost); await nextTick();
      host.querySelector<HTMLButtonElement>(`[data-adjacent-place="${GYM_ID}"]`)!.click();
      insideHost.querySelector<HTMLButtonElement>('[data-quick-service="gym-cardio"]')!.click();
      expect(onTravel).toHaveBeenCalledWith(GYM_ID);
      expect(onService).toHaveBeenCalledWith('gym-cardio');
    } finally { street.unmount(); gym.unmount(); }
  });
});
