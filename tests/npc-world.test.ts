import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorldState } from '../src/frontend/types';
import { createTavernBridge } from '../src/runtime/bridge';
import { createInitialState, commitStoryTurn, parseState, reduceState } from '../src/runtime/model';
import { addToNpcBag, adoptNpcStoryItem, knownStoryNpcs, npcBag, STORY_NPC_PRESENCE_MINUTES, takeFromNpcBag } from '../src/runtime/npc-world';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { parseGeneratedStory } from '../src/runtime/story-protocol';
import { worldSceneRoster } from '../src/runtime/world-presence';

const clerk = {
  type: 'create_npc', npcId: 'npc-night-clerk-kana', reason: '收银时她顺口问我是不是常来。',
  definition: { name: '白石加奈', identity: '便利店夜班店员', description: '二十出头，说话很快，收银台下藏着一本翻旧的乐谱。' },
} as const;
const talk = { type: 'talk', personId: clerk.npcId } as const;
const exchange = { type: 'exchange_contact', npcId: clerk.npcId, consentQuote: '行啊，号码给你。' } as const;
const cookie = {
  type: 'create_item', itemId: 'story-kana-pick', quantity: 2, reason: '我在路边捡到两枚拨片。',
  definition: { name: '蓝色拨片', description: '边缘磨得发亮。', category: 'collectible', unit: '枚' },
} as const;
const giveKana = { type: 'gift', itemId: cookie.itemId, quantity: 2, npcId: clerk.npcId, affinityDelta: 2, reason: '她说自己在练吉他。' } as const;
const backToMe = { type: 'npc_give', npcId: clerk.npcId, itemId: cookie.itemId, quantity: 1, reason: '她把其中一枚塞回给我。' } as const;

const envelope = (actions: unknown[]) =>
  '<story>|白石加奈|平静|行啊，号码给你。|</story><phone_messages>[]</phone_messages><world_actions>' + JSON.stringify(actions) + '</world_actions>';
const ids = (id: string) => ({ userId: 'u-' + id, assistantId: 'a-' + id });
function turn(state: WorldState, actions: unknown[], id: string, input = '我和店员聊了几句。') {
  return commitStoryTurn(state, input, parseGeneratedStory(envelope(actions), state), ids(id));
}
const restore = (s: WorldState) => parseState(JSON.parse(JSON.stringify(s)));
const present = (s: WorldState, id: string) => worldSceneRoster(s).some(row => row.person.id === id && row.canTalk);
const held = (s: WorldState, itemId: string) => s.inventory.find(row => row.itemId === itemId)?.quantity ?? 0;

afterEach(() => { localStorage.clear(); sessionStorage.clear(); vi.restoreAllMocks(); });

describe('原创人物与人物背包', () => {
  it('在口袋公园创建柊真奈、搭话、观察、记录穿搭，同轮提交后可读档', () => {
    const state = reduceState(enableProtagonists(createInitialState()), {type:'novel_travel', locationId:'pocket-park'});
    const npcId = 'npc-kii-shina';
    const actions = [{ type:'create_npc', npcId, reason:'正在弹琴', definition:{
      name:'柊真奈', identity:'附近街区的高中应届毕业生', description:'正在照着视频练琴。', npcType:'teene',
    } }, {type:'talk',personId:npcId}, {type:'social_skill',skillId:'perception',deviation:0,reason:'听出相同的旋律'}];
    const details = {top:'卷起袖子的浅色T恤',bottom:'深色运动短裤',accessories:'脑后扎成一团的头发'};
    const outfits = '<wardrobe_updates>'+JSON.stringify([{person:'npc-ghost',details},{person:npcId,details}])+'</wardrobe_updates>';
    const draft = parseGeneratedStory(envelope(actions).replace('白石加奈','柊真奈')+outfits, state);
    const saved = restore(commitStoryTurn(state, '看看那件不寻常的事', draft, ids('park')));
    expect(saved.wardrobe?.[npcId]).toEqual({details,changedTurnId:'a-park'});
    expect(saved.scene?.encounterId).toBe(npcId);
    expect(saved.wardrobe?.['npc-ghost']).toBeUndefined();
    expect(()=>restore({...saved,wardrobe:{'npc-ghost':{details}}})).toThrow();
    const later = restore(turn(saved, [{type:'rest',kind:'wait',minutes:STORY_NPC_PRESENCE_MINUTES+1}], 'later'));
    expect(parseGeneratedStory(envelope([])+outfits,later).wardrobeUpdates).toBeUndefined();
    expect(later.wardrobe?.[npcId]).toEqual(saved.wardrobe?.[npcId]);
  });
  it('新人物出现在身边，可同轮搭话、交换号码，送礼进入对方背包，对方再当面递回', () => {
    const base = enableProtagonists(createInitialState());
    const met = restore(turn(base, [clerk, talk, exchange], 'meet'));
    expect(present(met, clerk.npcId)).toBe(true);
    expect(met.scene?.encounterId).toBe(clerk.npcId);
    const contact = met.contacts.find(row => row.sourcePersonId === clerk.npcId)!;
    expect(contact.name).toBe('白石加奈');
    expect(met.npcWorld?.npcs).toHaveLength(1);

    const gifted = restore(turn(met, [cookie, giveKana], 'gift'));
    expect(held(gifted, cookie.itemId)).toBe(0);
    expect(npcBag(gifted, clerk.npcId)).toEqual([{ itemId: cookie.itemId, quantity: 2 }]);
    expect(gifted.npcWorld?.items.map(row => row.itemId)).toEqual([cookie.itemId]);
    // Replaying the same saved turn changes nothing.
    expect(restore(turn(gifted, [cookie, giveKana], 'gift'))).toEqual(gifted);

    const returned = restore(turn(gifted, [backToMe], 'back'));
    expect(held(returned, cookie.itemId)).toBe(1);
    expect(npcBag(returned, clerk.npcId)).toEqual([{ itemId: cookie.itemId, quantity: 1 }]);
    expect(() => turn(returned, [{ ...backToMe, quantity: 2 }], 'too-many')).toThrow();
  });

  it('普通联系人也有背包，送出的物品不再凭空消失', () => {
    const base = createInitialState();
    const got = turn(base, [{ ...cookie, itemId: 'story-taki-gift', definition: { ...cookie.definition, name: '鼓棒贴纸' } },
      { type: 'gift', itemId: 'story-taki-gift', quantity: 1, npcId: 'bang-taki', affinityDelta: 1, reason: '顺手送她' }], 'taki');
    expect(npcBag(restore(got), 'bang-taki')).toEqual([{ itemId: 'story-taki-gift', quantity: 1 }]);
    expect(held(got, 'story-taki-gift')).toBe(1);
  });

  it('人物约三小时后离开现场，之后可复用编号再次出现，不能改写身份', () => {
    const met = turn(enableProtagonists(createInitialState()), [clerk], 'meet');
    const later = restore(turn(met, [{ type: 'rest', kind: 'wait', minutes: STORY_NPC_PRESENCE_MINUTES + 10 }], 'wait'));
    expect(present(later, clerk.npcId)).toBe(false);
    expect(knownStoryNpcs(later, '')).toContainEqual({ npcId: clerk.npcId, ...clerk.definition });
    const again = turn(restore(later), [{ type: 'create_npc', npcId: clerk.npcId, reason: '她下班后又在门口遇见我。' }], 'again');
    expect(present(again, clerk.npcId)).toBe(true);
    expect(again.npcWorld?.npcs).toHaveLength(1);
    expect(() => turn(restore(later), [{ ...clerk, definition: { ...clerk.definition, identity: '偶像' } }], 'rewrite')).toThrow();
  });

  it('非法编号、缺少定义、与固定角色同名或对方不在场时整轮不写入', () => {
    const base = enableProtagonists(createInitialState());
    for (const bad of [
      [{ ...clerk, npcId: 'story-kana' }],
      [{ type: 'create_npc', npcId: 'npc-unknown', reason: '凭空出现' }],
      [{ ...clerk, definition: { ...clerk.definition, name: '若叶睦' } }],
      [{ ...clerk, definition: { ...clerk.definition, name: '长崎素世' } }],
      [{ ...clerk, definition: { name: '白石加奈', identity: '店员' } }],
      [{ ...clerk, extra: 1 }],
      [clerk, clerk],
      [backToMe],
      [exchange],
    ]) expect(() => turn(base, bad, 'bad')).toThrow();
    expect(base.npcWorld).toBeUndefined();
    const saved = restore(turn(base, [clerk], 'ok'));
    expect(() => parseState({ ...saved, npcWorld: { ...saved.npcWorld, bags: { 'bang-taki': [{ itemId: 'story-not-registered', quantity: 1 }] } } })).toThrow();
    expect(() => parseState({ ...saved, npcWorld: { ...saved.npcWorld, bags: { 'protagonist-soyo': [{ itemId: 'no-such-item', quantity: 1 }] } } })).toThrow();
  });

  it('提示词带上原创人物说明、已登记人物与在场人物的持有物', async () => {
    const met = turn(enableProtagonists(createInitialState()), [clerk, talk, exchange], 'meet');
    const gifted = turn(met, [cookie, giveKana], 'gift');
    localStorage.setItem('unread-city:long-term-memory:settings:v1', JSON.stringify({ enabled: false }));
    const generate = vi.fn(async (_request: { user_input: string; injects: { content: string }[] }) => envelope([]));
    const bridge = createTavernBridge({ parent: { SillyTavern: { getContext: () => ({
      characterId: 0, characters: { 0: { avatar: 'npc-world.png' } }, chatId: 'test-npc-world', mainApi: 'openai',
    }) } }, getVariables: () => ({}), replaceVariables: vi.fn(), generate,
      eventOn: vi.fn(), eventRemoveListener: vi.fn(), tavern_events: { CHAT_CHANGED: 'change' }, stopGenerationById: () => true,
    } as unknown as Window)!;
    try {
      await bridge.generate('我问加奈拨片好不好用。', gifted);
      const call = generate.mock.calls[0]![0];
      expect(call.injects.map(row => row.content).join('')).toContain('"type":"create_npc"');
      expect(call.injects.map(row => row.content).join('')).toContain('"type":"npc_give"');
      expect(call.user_input).toContain('knownStoryNpcs');
      expect(call.user_input).toContain('npcBags');
      expect(call.user_input).toContain('蓝色拨片');
    } finally { bridge.dispose(); }
  });
});

describe('人物背包的剧情物品定义', () => {
  it('物品定义随物品进入人物背包，再交给没见过它的主角时一并登记', () => {
    const giver = createInitialState();
    giver.storyItems = [{ itemId: cookie.itemId, definition: { ...cookie.definition } }];
    addToNpcBag(giver, 'bang-taki', cookie.itemId, 1);
    expect(giver.npcWorld?.items).toEqual(giver.storyItems);
    const other = { ...createInitialState(), npcWorld: structuredClone(giver.npcWorld) };
    other.storyItems = [];
    expect(takeFromNpcBag(other, 'bang-taki', cookie.itemId, 1)).toBe(1);
    adoptNpcStoryItem(other, cookie.itemId);
    expect(other.storyItems).toEqual(giver.storyItems);
    expect(npcBag(other, 'bang-taki')).toEqual([]);
    expect(() => addToNpcBag(giver, 'protagonist-sakiko', cookie.itemId, 1)).toThrow();
  });
});
