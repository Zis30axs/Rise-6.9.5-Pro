import { describe, expect, it } from 'vitest';
import { characterForPerson, TSUKINOMORI_GATE_ID, TSUKINOMORI_STUDENT_TYPE, tsukinomoriPortraitIds } from '../src/frontend/character-appearance';
import { novelNpcAtlases } from '../src/frontend/novel-npc-atlases';
import { resolveNovelNpcPortrait } from '../src/frontend/novel-npc-portraits';
import { isCharacterPortraitId } from '../src/runtime/characters';
import { createInitialState, commitStoryTurn, parseState, reduceState } from '../src/runtime/model';
import { parseStoryNpcDetails } from '../src/runtime/npc-world';
import { getInteriorPeople } from '../src/runtime/scene-context';
import { parseGeneratedStory } from '../src/runtime/story-protocol';
import { worldSceneContext, worldScenePeople, worldSceneRoster } from '../src/runtime/world-presence';

describe('月之森学生立绘', () => {
  it('旧档身份文本仍可读取，未知类型被拒绝，普通 NPC 不进入校服立绘池', () => {
    const details = { name: '石井千鹤', identity: '月之森学生', description: '把练习册收进书包。' };
    expect(parseStoryNpcDetails(details)).toEqual(details);
    expect(() => parseStoryNpcDetails({ ...details, npcType: 'unknown' })).toThrow();
    expect(['deepseek', 'xiaoyang', 'claude']).toContain(characterForPerson('npc-test'));
    for (const id of tsukinomoriPortraitIds) {
      expect(isCharacterPortraitId(id)).toBe(true);
      expect(novelNpcAtlases[id].frames.neutral).toEqual({ x: 0, y: 0, width: 512, height: 1024 });
    }
  });

  it('校门使用独立场景，三张图分别固定，搭话状态经存档往返仍有效', () => {
    const base = createInitialState();
    const outside = reduceState(base, { type:'novel_travel', locationId:'city-park', mode:'walk' });
    outside.clock = { day:1,hour:17,minute:20 };
    const atGate = reduceState(outside, { type: 'enter_interior', roomId: TSUKINOMORI_GATE_ID });
    const people = getInteriorPeople(TSUKINOMORI_GATE_ID, [], atGate.clock);
    expect(new Set(people.map(p => p.portraitId))).toEqual(new Set(tsukinomoriPortraitIds));
    expect(people.every(p => p.npcType === TSUKINOMORI_STUDENT_TYPE)).toBe(true);
    const student = worldSceneRoster(atGate).find(r => r.person.npcType === TSUKINOMORI_STUDENT_TYPE)!.person;
    const talked = reduceState(atGate, { type: 'encounter', personId: student.id });
    const restored = parseState(JSON.parse(JSON.stringify(talked)));
    expect(restored.scene?.encounterId).toBe(student.id);
    expect(worldSceneContext(restored)?.nearbyPeople).toContainEqual(expect.objectContaining({ id: student.id, npcType: TSUKINOMORI_STUDENT_TYPE }));
    expect(worldScenePeople(outside).some(p => p.npcType === TSUKINOMORI_STUDENT_TYPE)).toBe(false);
  });

  it('AI 创建的学生经剧情协议、存档、联系人和对白保留同一张图', () => {
    const state = createInitialState();
    const npcId = 'npc-school-demo';
    const definition = { name: '石井千鹤', identity: '月之森学生', description: '把练习册收进书包。', npcType: TSUKINOMORI_STUDENT_TYPE };
    const actions = [{ type: 'create_npc', npcId, reason: '她停下来打招呼。', definition },
      { type: 'talk', personId: npcId },
      { type: 'exchange_contact', npcId, consentQuote: '可以，号码给你。' }];
    const reply = parseGeneratedStory('<story>|石井千鹤|平静|可以，号码给你。|</story><phone_messages>[]</phone_messages><world_actions>' + JSON.stringify(actions) + '</world_actions>', state);
    const saved = parseState(JSON.parse(JSON.stringify(commitStoryTurn(state, '和千鹤交换号码。', reply, { userId: 'u-school', assistantId: 'a-school' }))));
    expect(saved.npcWorld?.npcs.find(n => n.npcId === npcId)?.definition).toEqual(definition);
    const portraitId = characterForPerson(npcId, TSUKINOMORI_STUDENT_TYPE);
    expect(saved.contacts.find(c => c.sourcePersonId === npcId)?.portraitId).toBe(portraitId);
    expect(resolveNovelNpcPortrait(definition.name, { contacts: saved.contacts, scenePeople: worldScenePeople(saved) })).toBe(portraitId);
  });
});
