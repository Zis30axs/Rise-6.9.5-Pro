import { describe, expect, it } from 'vitest';
import { characterForPerson, streetNpcTypes } from '../src/frontend/character-appearance';
import { novelNpcAtlases } from '../src/frontend/novel-npc-atlases';
import { isCharacterPortraitId } from '../src/runtime/characters';
import { parseNpcWorld, parseStoryNpcDetails } from '../src/runtime/npc-world';
import { sampleScenePerson, scenePersonAnchors, streetNpcTypeFor } from '../src/runtime/scene-context';

describe('普通路人立绘', () => {
  it('四种 AI 类型准确对应四张立绘，经存档读取仍有效', () => {
    const base = { name: '浅野和也', identity: '街头路人', description: '在路口停下来等绿灯。' };
    for (const npcType of streetNpcTypes) {
      const npcId = 'npc-sample-' + npcType;
      const record = { npcId, definition: { ...base, npcType }, presence: null };
      const world = parseNpcWorld({ npcs: [record], items: [], bags: {} });
      expect(world.npcs[0]).toEqual(record);
      expect(characterForPerson(npcId, world.npcs[0]?.definition.npcType)).toBe(npcType);
      expect(isCharacterPortraitId(npcType)).toBe(true);
      expect(novelNpcAtlases[npcType].frames.neutral).toEqual({ x: 0, y: 0, width: 444, height: 887 });
    }
    expect(parseStoryNpcDetails(base)).toEqual(base);
    expect(() => parseStoryNpcDetails({ ...base, npcType: 'arbitrary-url' })).toThrow();
  });

  it('地图在既有角色池内选图，且同一个人物不随机换脸', () => {
    expect(streetNpcTypeFor('ped-one', '职员')).toBe('busin');
    expect(streetNpcTypeFor('ped-two', '访客')).toBe('teene');
    expect(streetNpcTypeFor('ped-three', '骑手')).toBeUndefined();
    const residentTypes = Array.from({ length: 20 }, (_, i) => streetNpcTypeFor(`ped-${i}`, '居民'));
    expect(new Set(residentTypes)).toEqual(new Set(['elder', 'woman']));
    for (const anchor of scenePersonAnchors) {
      const person = sampleScenePerson('street-preview', anchor);
      expect(sampleScenePerson('street-preview', anchor)).toEqual(person);
      expect(person.portraitId).toBe(characterForPerson(person.id, person.npcType));
    }
  });
});
