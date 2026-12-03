import { describe, expect, it } from 'vitest';
import { novelSpeakerProfile } from '../src/frontend/novel-speaker-profile';
import { storeCatalog } from '../src/runtime/convenience-store';
import { createInitialState } from '../src/runtime/model';
import { addToNpcBag } from '../src/runtime/npc-world';
import type { WorldScenePerson } from '../src/runtime/world-presence';

const person = (row: Partial<WorldScenePerson> & Pick<WorldScenePerson, 'id' | 'name'>): WorldScenePerson => ({
  candidateName: row.name, identity: '', tags: [], description: '', x: 0, z: 0, color: 0,
  portraitId: 'claude', contactId: null, isMain: false, ...row,
} as WorldScenePerson);

describe('小说人物详情卡的数据', () => {
  it('联系人：乐队分工与关系合成一行，带好感、此刻、随身物品和两个入口', () => {
    const state = createInitialState();
    const item = storeCatalog[0]!;
    addToNpcBag(state, 'bang-mutsumi', item.id, 3);
    const here = [person({ id: 'bang-mutsumi', name: '若叶睦', contactId: 'bang-mutsumi' })];
    const card = novelSpeakerProfile(state, {
      speaker: { name: '若叶睦' }, activeProtagonist: 'soyo', viewpoint: 'soyo', present: { people: here, place: '若叶家' },
    });
    expect(card.subtitle).toBe('Ave Mujica 吉他 · 月之森同窗 · CRYCHIC 旧友 · 暗藏内疚与复杂牵挂');
    expect(card.affinity).toBe(62);
    expect(card.presence).toBe('若叶家 · 已互加好友');
    expect(card.items).toEqual([expect.objectContaining({ itemId: item.id, name: item.name, quantity: 3 })]);
    expect(card.contactId).toBe('bang-mutsumi');
    expect(card.relationsId).toBe('bang-mutsumi');
  });

  it('联系人标签里重复的乐队名不再写第二次；不在身边时不写地点', () => {
    const card = novelSpeakerProfile(createInitialState(), { speaker: { name: '椎名立希' }, activeProtagonist: 'soyo', viewpoint: 'soyo' });
    expect(card.subtitle).toBe('MyGO!!!!! 鼓 · 欢喜冤家');
    expect(card.presence).toBe('已互加好友');
    expect(card.items).toBeUndefined();
  });

  it('主角自己：只有乐队分工和完整档案，没有好感、状态、背包和短信', () => {
    const card = novelSpeakerProfile(createInitialState(), {
      speaker: { name: '长崎素世', protagonistId: 'soyo' }, activeProtagonist: 'soyo', viewpoint: 'soyo',
      present: { people: [], place: '长崎家' },
    });
    expect(card).toEqual({ subtitle: 'MyGO!!!!! 贝斯', relationsId: 'soyo' });
  });

  it('另一位主角是联系人时照常显示关系，但不读她的背包', () => {
    const card = novelSpeakerProfile(createInitialState(), {
      speaker: { name: '丰川祥子', protagonistId: 'sakiko' }, activeProtagonist: 'soyo', viewpoint: 'soyo',
    });
    expect(card.subtitle).toBe('Ave Mujica 键盘 · 旧识 · 手机联系人 · 微尴尬的和解');
    expect(card.contactId).toBe('protagonist-sakiko');
    expect(card.items).toBeUndefined();
  });

  it('路人：只显示身份和地点，没有好感、短信；找不到档案时不给完整档案', () => {
    const here = [person({ id: 'walker-7', name: '店员', identity: '便利店店员' })];
    const card = novelSpeakerProfile(createInitialState(), {
      speaker: { name: '店员' }, activeProtagonist: 'soyo', viewpoint: 'soyo', present: { people: here, place: '便利店' },
    });
    expect(card).toEqual({ subtitle: '便利店店员', presence: '便利店' });
  });

  it('旁线视角读的不是当前主角的联系人，不显示好感和短信', () => {
    const card = novelSpeakerProfile(createInitialState(), { speaker: { name: '若叶睦' }, activeProtagonist: 'soyo', viewpoint: 'sakiko' });
    expect(card.subtitle).toBe('Ave Mujica 吉他');
    expect(card.affinity).toBeUndefined();
    expect(card.contactId).toBeUndefined();
    expect(card.relationsId).toBe('bang-mutsumi');
  });
});
