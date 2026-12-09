import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTavernBridge } from '../src/runtime/bridge';
import { createInitialState } from '../src/runtime/model';
import { auxiliaryRouteIdentity, DEFAULT_STORY_API, loadStoryApiSettings, saveStoryApiSettings } from '../src/runtime/story-api';
import { DEFAULT_MEMORY_SETTINGS } from '../src/runtime/long-term-memory/settings';
import { memoryProviderReady, requestMemoryJson } from '../src/runtime/long-term-memory/providers';

const custom = { ...DEFAULT_STORY_API, mode: 'custom' as const, endpoint: 'https://model.example/v1', model: 'auxiliary' };

function helper() {
  const generate = vi.fn(async (_config: unknown) => '<story>窗外很安静。</story><phone_messages>[]</phone_messages>');
  const generateRaw = vi.fn(async (_config: unknown) => '[]');
  const stopGenerationById = vi.fn(() => true);
  const bridge = createTavernBridge({
    parent: { SillyTavern: { getContext: () => ({
      characterId: 0, characters: { 0: { avatar: 'unread-city.png' } }, chatId: 'routing', mainApi: 'openai',
    }) } },
    getVariables: () => ({}), replaceVariables: vi.fn(), eventOn: vi.fn(), eventRemoveListener: vi.fn(),
    tavern_events: { CHAT_CHANGED: 'chat_changed' }, generate, generateRaw, stopGenerationById,
  } as unknown as Window)!;
  return { bridge, generate, generateRaw, stopGenerationById };
}

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(() => vi.unstubAllGlobals());

describe('隔离正文和辅助模型', () => {
  it('保留旧地址和模型，首次不自动用旧正文接口处理应用上下文', () => {
    localStorage.setItem('unread-city:story-api:v1', JSON.stringify({ ...custom, preset: 'private' }));
    expect(loadStoryApiSettings()).toMatchObject({ mode: 'tavern', endpoint: custom.endpoint, model: custom.model, preset: '' });
  });

  it('Xitter 一类的短文本生成可切换来源，正文固定走酒馆', async () => {
    const h = helper();
    const fetcher = vi.fn(async (_url: unknown, _init?: RequestInit) => new Response(
      JSON.stringify({ choices: [{ message: { content: '[]' } }] }),
    ));
    vi.stubGlobal('fetch', fetcher);
    try {
      await expect(h.bridge.generatePhoneText!('只生成动态 JSON', '仅有公开信息')).resolves.toBe('[]');
      expect(h.generateRaw).toHaveBeenCalledTimes(1);
      expect(fetcher).not.toHaveBeenCalled();
      saveStoryApiSettings(custom);
      await expect(h.bridge.generatePhoneText!('只生成动态 JSON', '仅有公开信息')).resolves.toBe('[]');
      expect(h.generateRaw).toHaveBeenCalledTimes(1);
      expect(JSON.parse(String(fetcher.mock.calls[0]![1]?.body)).model).toBe(custom.model);
      await expect(h.bridge.generate('正常正文', createInitialState())).resolves.toMatchObject({ text: '窗外很安静。' });
      expect(h.generate).toHaveBeenCalledTimes(1);
      expect(fetcher).toHaveBeenCalledTimes(1);
    } finally { h.bridge.dispose(); }
  });

  it('记忆整理要确认当前路由，切换后不能把待整理历史发给另一提供方', async () => {
    const h = helper(), scope = h.bridge.session()!;
    const signal = new AbortController().signal;
    try {
      expect(memoryProviderReady(scope, DEFAULT_MEMORY_SETTINGS)).toBe(false);
      const approved = { ...DEFAULT_MEMORY_SETTINGS, archiveRoute: auxiliaryRouteIdentity() };
      await expect(requestMemoryJson(scope, approved, '整理', '已归档事件', signal)).resolves.toMatchObject({ text: '[]', estimated: true });
      expect(h.generateRaw.mock.calls[0]![0]).toMatchObject({ max_tokens: approved.outputBudget, max_chat_history: 0 });
      saveStoryApiSettings(custom);
      const fetcher = vi.fn(async () => new Response(JSON.stringify({
        choices: [{ message: { content: '[]' } }], usage: { prompt_tokens: 12, completion_tokens: 2 },
      })));
      vi.stubGlobal('fetch', fetcher);
      expect(memoryProviderReady(scope, approved)).toBe(false);
      await expect(requestMemoryJson(scope, approved, '整理', '已归档事件', signal)).rejects.toThrow('已变更');
      expect(fetcher).not.toHaveBeenCalled();
      await expect(requestMemoryJson(scope, { ...approved, archiveRoute: auxiliaryRouteIdentity() }, '整理', '已归档事件', signal))
        .resolves.toMatchObject({ text: '[]', usage: { input: 12, output: 2 }, estimated: false });
      expect(h.generateRaw).toHaveBeenCalledTimes(1);
    } finally { h.bridge.dispose(); }
  });
});
