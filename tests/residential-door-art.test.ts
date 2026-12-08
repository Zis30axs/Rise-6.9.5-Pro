import { describe, expect, it } from 'vitest';
import { getNovelBackground } from '../src/frontend/novel-backgrounds';
import { getResidentialDoorBackground } from '../src/frontend/residential-door-art';
import { campusInteriors, getCampusInterior } from '../src/runtime/campus-interiors';
import { hereResidentialDoor } from '../src/runtime/residential-doors';
import type { WorldState } from '../src/frontend/types';

function exteriorAt(id: string): Parameters<typeof hereResidentialDoor>[0] {
  const room = getCampusInterior(id)!;
  return {
    locationId: room.parentLocationId, interior: null,
    scene: { ...room.entrance, areaId: room.parentLocationId } as WorldState['scene'],
  };
}

describe('住宅门口背景', () => {
  it.each([
    ['soyo-house', 'day'], ['toyokawa-house', 'dusk'],
    ['emma-yuki-home', 'day'], ['amaori-family-home', 'day'],
  ])('%s 仅在门口显示专属背景', (id, imagePhase) => {
    const outside = exteriorAt(id);
    const doorId = hereResidentialDoor(outside)?.id;
    const backdrop = getResidentialDoorBackground(doorId, 22);
    expect(backdrop).toMatchObject({ id: 'residential-door-' + id, phase: 'night', imagePhase });
    expect(backdrop?.src).toMatch(/^data:image\/webp;base64,/);
    expect(backdrop?.src).not.toBe(getNovelBackground(id, 22).src);
    const far = { ...outside, scene: { ...outside.scene!, x: outside.scene!.x + 1000 } };
    expect(getResidentialDoorBackground(hereResidentialDoor(far)?.id, 22)).toBeUndefined();
    const inside = { ...outside, locationId: id, interior: { roomId: id } as WorldState['interior'] };
    expect(getResidentialDoorBackground(hereResidentialDoor(inside)?.id, 22)).toBeUndefined();
  });

  it('区分甘织家、泽渡家和原本重叠的杂司谷接驳站', () => {
    const amaori = exteriorAt('amaori-family-home');
    expect(hereResidentialDoor(amaori)?.id).toBe('amaori-family-home');
    expect(hereResidentialDoor(exteriorAt('koko-old-house'))?.id).toBe('koko-old-house');
    const hub = { ...amaori, scene: { ...amaori.scene!, x: -180, z: 150 } };
    expect(hereResidentialDoor(hub)).toBeUndefined();
  });

  it('每处住宅使用自己的门口，不串到共用旧坐标的其他住宅', () => {
    for (const room of campusInteriors.filter(room => room.privateHome)) {
      expect(hereResidentialDoor(exteriorAt(room.id))?.id, room.id).toBe(room.id);
    }
  });

  it('无专属图时按建筑类型选图，若叶家保留原门口图', () => {
    const arts = [
      ['koko-old-house', 'house'], ['nanoka-honoka-home', 'apartment'],
      ['majo-highrise-home', 'highrise'], ['nikaido-house', 'estate'],
    ].map(([id, kind]) => {
      const door = hereResidentialDoor(exteriorAt(id));
      const backdrop = getResidentialDoorBackground(door?.id, 18);
      expect(backdrop).toMatchObject({ id: 'residential-door-' + kind, imagePhase: 'day', phase: 'dusk' });
      return backdrop?.src;
    });
    expect(new Set(arts).size).toBe(4);
    const wakaba = exteriorAt('residential-mutsumi');
    expect(getResidentialDoorBackground(hereResidentialDoor(wakaba)?.id, 12)).toBeUndefined();
    expect(getNovelBackground(wakaba.locationId, 12, wakaba.scene).id).toBe('wakaba-home-exterior-day');
  });
});

describe('小说背景组件', () => {
  it('按住宅门口切换，图损坏或进屋时恢复正常背景', async () => {
    const { createApp, h, nextTick, reactive } = await import('vue');
    const { default: NovelBackdrop } = await import('../src/frontend/NovelBackdrop.vue');
    const props = reactive({
      locationId: 'home', hour: 22, residentialDoorId: 'amaori-family-home' as string | undefined,
    });
    const el = document.createElement('div');
    document.body.append(el);
    const app = createApp({ render: () => h(NovelBackdrop, props) });
    app.mount(el);
    try {
      const backdrop = el.querySelector('.novel-backdrop')!;
      expect(backdrop.getAttribute('data-background-id')).toBe('residential-door-amaori-family-home');
      expect(backdrop.getAttribute('data-background-source')).toBe('residential-door-art');
      expect(backdrop.getAttribute('data-background-light')).toBe('night');
      el.querySelector('img')!.dispatchEvent(new Event('error'));
      await nextTick();
      expect(backdrop.getAttribute('data-background-id')).toBe(getNovelBackground('home', 22).id);
      expect(backdrop.getAttribute('data-background-status')).toBe('image');

      props.residentialDoorId = 'koko-old-house';
      await nextTick();
      expect(backdrop.getAttribute('data-background-id')).toBe('residential-door-house');
      props.locationId = 'amaori-family-home';
      props.residentialDoorId = undefined;
      await nextTick();
      expect(backdrop.getAttribute('data-background-id')).toBe(getNovelBackground('amaori-family-home', 22).id);
      expect(backdrop.getAttribute('data-background-space')).toBe('interior');
    } finally {
      app.unmount();
      el.remove();
    }
  });
});
