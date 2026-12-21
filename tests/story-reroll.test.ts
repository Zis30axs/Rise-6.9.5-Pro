import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTavernBridge } from '../src/runtime/bridge';
import { commitStoryTurn, createNewGameState, parseState, reduceState } from '../src/runtime/model';
import { makeStoryCheckpoint, STORY_NOTEBOOK_QUEUE_KEY } from '../src/runtime/story-reroll';
import type { WorldState } from '../src/frontend/types';

const input = '整理房间。';
const ids = { userId: 'act-1', assistantId: 'story-1' };
const safeReply = (text: string, minutes: number, balance: number) => ({
  text, phoneMessages: [],
  worldActions: [{ type: 'activity' as const, label: text, minutes,
    effects: { energy: -4, morale: 1, stress: 0, health: 0, balance, satiety: 0, foodEnergy: 0 } }],
});

function helper(initial = createNewGameState()) {
  let vars: Record<string, unknown> = { unread_city: initial };
  const replace = vi.fn((next: Record<string, unknown>) => { vars = structuredClone(next); });
  const generate = vi.fn(async (_config: unknown) => '<story>房间打扫好了。</story><phone_messages>[]</phone_messages>');
  const window = {
    parent: { SillyTavern: { getContext: () => ({ characterId: 0, characters: { 0: { avatar: 'card.png' } }, chatId: 'reroll', mainApi: 'openai' }) } },
    getVariables: () => structuredClone(vars), replaceVariables: replace, generate, stopGenerationById: vi.fn(),
    eventOn: vi.fn(), eventRemoveListener: vi.fn(), tavern_events: { CHAT_CHANGED: 'chat_changed' },
  } as unknown as Window;
  const bridge = createTavernBridge(window)!;
  const before = bridge.load();
  return { bridge, before, replace, generate, saved: () => vars, reopen: () => createTavernBridge(window)! };
}

const first = (state: WorldState) => commitStoryTurn(state, input, safeReply('整理了书桌', 15, -100), ids);

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('unread-city:long-term-memory:settings:v1', JSON.stringify({ enabled: false }));
});

describe('正文重写事务', () => {
  it('读取重开后的检查点，并对扣费、时钟和行动日志做整轮替换', () => {
    const h = helper(), old = first(h.before);
    h.bridge.save(old, { storyTurn: makeStoryCheckpoint(h.before, old, input, ids, [])! });
    const reopened = h.reopen();
    reopened.load();
    const checkpoint = reopened.loadStoryCheckpoint!()!;
    expect(checkpoint.before).toEqual(h.before);
    const newIds = { userId: checkpoint.userId, assistantId: 'story-2' };
    const next = commitStoryTurn(checkpoint.before, checkpoint.input, safeReply('收拾了衣柜', 5, -20), newIds);
    reopened.save(next, { replaceStoryId: ids.assistantId,
      storyTurn: makeStoryCheckpoint(checkpoint.before, next, input, newIds, [])! });
    const saved = parseState(h.saved().unread_city);
    expect(saved.story.filter(row => row.id === ids.userId)).toHaveLength(1);
    expect(saved.story.some(row => row.id === ids.assistantId)).toBe(false);
    expect(saved.player.balance).toBe(h.before.player.balance - 20);
    expect(saved.clock).toEqual(next.clock);
    expect(saved.journal.some(row => row.text.includes('整理了书桌'))).toBe(false);
    expect(reopened.loadStoryCheckpoint!()?.assistantId).toBe('story-2');
    h.bridge.dispose(); reopened.dispose();
  });

  it('重写请求只用原输入和原存档，请求失败不会写入', async () => {
    const h = helper(), old = first(h.before);
    h.bridge.save(old, { storyTurn: makeStoryCheckpoint(h.before, old, input, ids, [])! });
    const checkpoint = h.bridge.loadStoryCheckpoint!()!;
    h.generate.mockRejectedValueOnce(new Error('连接失败'));
    await expect(h.bridge.generate(checkpoint.input, checkpoint.before)).rejects.toThrow('连接失败');
    expect(h.replace).toHaveBeenCalledTimes(1);
    expect(parseState(h.saved().unread_city)).toEqual(old);
    expect(JSON.stringify(h.generate.mock.calls[0]![0])).not.toContain('整理了书桌');
    expect(h.bridge.loadStoryCheckpoint!()?.assistantId).toBe(ids.assistantId);
    h.bridge.dispose();
  });

  it('后续等待保留重写，完整的旧状态不能覆盖等待进度；下一轮才归档手账', () => {
    const h = helper(), old = first(h.before);
    const page = { id: 'story-1:0', sourceId: 'story-1', kind: 'character' as const, personId: 'soyo', title: '日记', text: '此后只归档一份', turn: 1, at: 0 };
    h.bridge.save(old, { storyTurn: makeStoryCheckpoint(h.before, old, input, ids, [page])! });
    expect(h.saved()[STORY_NOTEBOOK_QUEUE_KEY]).toBeUndefined();
    const later = reduceState(old, { type: 'wait', minutes: 15 });
    h.bridge.save(later);
    expect(h.bridge.loadStoryCheckpoint!()?.assistantId).toBe(ids.assistantId);
    expect(h.saved()[STORY_NOTEBOOK_QUEUE_KEY]).toBeUndefined();
    const newIds = { ...ids, assistantId: 'story-2' };
    const next = commitStoryTurn(h.before, input, safeReply('收拾了衣柜', 5, -20), newIds);
    expect(() => h.bridge.save(next, { replaceStoryId: ids.assistantId,
      storyTurn: makeStoryCheckpoint(h.before, next, input, newIds, [])! })).toThrow('不能重写');
    expect(parseState(h.saved().unread_city)).toEqual(parseState(later));
    const followIds = {userId:'act-3', assistantId:'story-3'};
    const follow = commitStoryTurn(later, input, safeReply('清点书本', 5, -10), followIds);
    h.bridge.save(follow, {storyTurn: makeStoryCheckpoint(later, follow, input, followIds, [])!});
    expect(h.saved()[STORY_NOTEBOOK_QUEUE_KEY]).toEqual([page]);
    h.bridge.dispose();
  });
});
