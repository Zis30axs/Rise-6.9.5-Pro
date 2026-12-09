import type { WorldState } from '../frontend/types';
import type { PersonalState } from './protagonist-world';
import { getCampusInterior } from './campus-interiors';
import { initialPlayerNeeds } from './convenience-store';
import { getSceneArea } from './scene-context';

/** Existing unoccupied studio, not a renamed home belonging to a stock character. */
export const CUSTOM_PROTAGONIST_HOME = 'majo-studio';
export const CUSTOM_PROTAGONIST_START_YEN = 9_500;

export function newCustomPersonalState(world: Pick<WorldState, 'clock' | 'scene'>): PersonalState {
  const room = getCampusInterior(CUSTOM_PROTAGONIST_HOME);
  const area = room && getSceneArea(room.entrance.x, room.entrance.z);
  if (!room || !area) throw new Error('找不到单身公寓的入口。');
  const { day, hour, minute } = world.clock;
  return {
    locationId: room.id,
    scene: { ...room.entrance, areaId: area.id, seed: world.scene?.seed ?? 'novel-world-v1', encounterId: null },
    interior: { roomId: room.id, ...room.spawn, activityId: null, lastRest: null, lastStudy: null },
    transit: { sequence: 0, lastRide: null },
    player: { energy: 80, balance: CUSTOM_PROTAGONIST_START_YEN, ...initialPlayerNeeds },
    inventory: [], storyItems: [], academics: null,
    contacts: [], phone: [], schedule: [],
    journal: [{ id: 'custom-apartment-opening', at: `第 ${day} 天 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, text: '在神田川沿岸的单身公寓开始生活。' }],
    story: [{ id: 'custom-opening', role: 'assistant', text: '门钥匙放在小桌上。窗外是神田川沿岸的街景；屋里只有一张床、一张桌和一间小厨房。一天怎么开始，由你决定。' }],
  };
}
