import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTavernBridge, equipmentStoryInstruction, overseasTravelRelevant, STORY_PROTOCOL, storyProtocolForTurn } from '../src/runtime/bridge';
import { createInitialState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { getAdjacentLocations } from '../src/runtime/location-links';
import type { WorldState } from '../src/frontend/types';

const response = '<story>她望向窗外。</story><phone_messages>[]</phone_messages>';
const OVERSEAS = '去羽田可从南门交通站';
function ordinary() { return enableProtagonists(createInitialState()); }
function transport() {
  const generate = vi.fn(async (_config: { user_input: string; injects: { content: string }[] }) => response);
  const script = {
    parent: { SillyTavern: { getContext: () => ({ characterId: 0, characters: { 0: { avatar: 'relevance.png' } }, chatId: 'relevance', mainApi: 'openai' }) } },
    getVariables: () => ({}), replaceVariables: vi.fn(), eventOn: vi.fn(), eventRemoveListener: vi.fn(),
    tavern_events: { CHAT_CHANGED: 'chat_changed' }, generate, stopGenerationById: vi.fn(() => true),
  } as unknown as Window;
  return { generate, bridge: createTavernBridge(script)! };
}
async function catalogServices(input: string, state: WorldState) {
  const h = transport();
  try {
    await h.bridge.generate(input, state).catch(() => null);
    const user = h.generate.mock.calls[0]![0].user_input;
    const start = user.indexOf('{');
    const summary = JSON.parse(user.slice(start, user.indexOf('\n玩家本次行动：')));
    return { ids: (summary.actionCatalog.services as string).split('\n').filter(Boolean).map(line => line.slice(0, line.indexOf('='))),
      local: (summary.locationServices as { id: string }[]).map(row => row.id) };
  } finally { h.bridge.dispose(); }
}

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('unread-city:long-term-memory:settings:v1', JSON.stringify({ enabled: false }));
});
afterEach(() => { vi.restoreAllMocks(); });

describe('overseas travel rule', () => {
  it('stays out of an ordinary Tokyo turn', () => {
    expect(storyProtocolForTurn(ordinary(), '去食堂吃饭')).not.toContain(OVERSEAS);
    expect(STORY_PROTOCOL).toContain(OVERSEAS);
  });
  it.each(['聊聊 Anthropic 的模型', 'OpenAI 的新模型不错', '用 Google 搜一下'])('does not mount travel rules for technology talk: %s', input => {
    expect(storyProtocolForTurn(ordinary(), input)).not.toContain(OVERSEAS);
  });
  it.each(['我想去巴黎玩', '飞去旧金山', '去 OpenAI 领 Pro200', '去羽田机场'])('is sent when the request heads abroad: %s', input => {
    expect(storyProtocolForTurn(ordinary(), input)).toContain(OVERSEAS);
  });
  it.each(['bus-stop', 'haneda-airport', 'sfo-airport', 'apple-park', 'california-market'])('is sent at or on the way to %s', locationId => {
    const state = ordinary(); state.locationId = locationId;
    expect(overseasTravelRelevant(state, '休息10分钟')).toBe(true);
  });
});

describe('service catalog', () => {
  it('lists only services next door, never the whole city', async () => {
    const state = ordinary();
    const nearby = new Set([state.locationId, ...getAdjacentLocations(state).map(place => place.id)]);
    const { ids } = await catalogServices('看看窗外', state);
    expect(ids).not.toContain('takao-onsen');
    expect(ids).not.toContain('openai-pro200-claim');
    expect(ids).not.toContain('court-observe');
    expect(ids.length).toBeLessThan(40);
    expect(nearby.size).toBeGreaterThan(1);
  });
  it('adds a place the request names and services the request asks for', async () => {
    const named = await catalogServices('去高尾山泡温泉', ordinary());
    expect(named.ids).toContain('takao-onsen');
    const coffee = await catalogServices('想找地方喝咖啡', ordinary());
    expect(coffee.ids).toContain('drink-coffee');
  });
  it('does not repeat services already quoted for the current place', async () => {
    const state = ordinary(); state.locationId = 'cafe'; state.interior = null;
    const { ids, local } = await catalogServices('看看窗外', state);
    for (const id of local) expect(ids).not.toContain(id);
  });
});


describe('compact action instructions', () => {
  it('keeps the closure rule without hardcoded equipment or calculation history', () => {
    expect(STORY_PROTOCOL).toContain('已打烊');
    expect(STORY_PROTOCOL).toContain('不执行该消费或服务');
    expect(STORY_PROTOCOL).not.toContain('crychic-photo');
    expect(STORY_PROTOCOL).not.toContain('【装备】');
    expect(STORY_PROTOCOL).not.toContain('原路线的0.1倍');
  });
  it('only adds generic equipment guidance for held gear or relevant intent', () => {
    const state = ordinary();
    state.inventory = [];
    expect(equipmentStoryInstruction(state, '看看窗外')).toBe('');
    expect(equipmentStoryInstruction(state, '换装后出门')).toBe('');
    expect(equipmentStoryInstruction(state, '卸下装备')).toContain('"type":"unequip"');
    state.inventory = [{ itemId: 'crychic-photo', quantity: 1 }];
    const rule = equipmentStoryInstruction(state, '看看窗外');
    expect(rule).toContain('"type":"equip"');
    expect(rule).not.toContain('crychic-photo');
  });
});
