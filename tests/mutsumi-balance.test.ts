import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTavernBridge } from '../src/runtime/bridge';
import { createInitialState, parseState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';
import { createGameStrategyState, settleStrategyState } from '../src/runtime/strategy';
import { identityStrategyDossier } from '../src/frontend/identity-strategy';

function makeMockBridge() {
  const generate = vi.fn(async (_config: { user_input: string; injects: { content: string }[] }) =>
    '<story>|旁白|平静|一阵风吹过行道树。|</story><phone_messages>[]</phone_messages>',
  );
  const script = {
    parent: {
      SillyTavern: {
        getContext: () => ({
          characterId: 0,
          characters: { 0: { avatar: 'mutsumi-bop-test.png' } },
          chatId: 'bop-test',
          mainApi: 'openai',
        }),
      },
    },
    getVariables: () => ({}),
    replaceVariables: vi.fn(),
    eventOn: vi.fn(),
    eventRemoveListener: vi.fn(),
    tavern_events: { CHAT_CHANGED: 'chat_changed' },
    generate,
    stopGenerationById: vi.fn(() => true),
  } as unknown as Window;
  return { generate, bridge: createTavernBridge(script)! };
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('unread-city:long-term-memory:settings:v1', JSON.stringify({ enabled: false }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});


describe('retired Mutsumi balance', () => {
  it('creates no hidden NPC progression on new games or daily settlement', () => {
    const base = createGameStrategyState(0);
    expect(base.people).not.toHaveProperty('bang-mutsumi');
    expect(settleStrategyState(base, 1440).people).not.toHaveProperty('bang-mutsumi');
  });

  it('does not inject the retired mechanic even when Mutsumi is mentioned', async () => {
    const state = parseState(enableProtagonists(createInitialState()));
    const h = makeMockBridge();
    try {
      await h.bridge.generate('找若叶睦聊聊', state);
      const config = h.generate.mock.calls[0]![0];
      expect(config.user_input).not.toContain('"mutsumiBalance"');
      expect(config.user_input).not.toMatch(/strategyFocus|factionFocus|strategyMajor/);
      expect(config.injects[0]!.content).not.toMatch(/国策|strategy_updates|strategy_major/);
      expect(config.injects[0]!.content).not.toContain('心境天平');
      expect(config.injects[0]!.content).not.toContain('mutsumi_balance');
    } finally { h.bridge.dispose(); }
    expect(identityStrategyDossier('mutsumi', 'bang-mutsumi', state)).not.toHaveProperty('mutsumiBalance');
  });
});
