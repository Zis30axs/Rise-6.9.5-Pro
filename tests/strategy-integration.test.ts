import { describe, it, expect } from 'vitest';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { applyStrategyCommand, parseStrategyState, settleStrategyState } from '../src/runtime/strategy';
import { enableProtagonists } from '../src/runtime/protagonist-world';

describe('offline strategy state integration', () => {
  it('round-trips only the active systems from a new game', () => {
    const parsed = parseState(enableProtagonists(createInitialState()));
    expect(parsed.protagonists).not.toHaveProperty('factionFocuses');
    expect(Object.keys(parsed.protagonists!.strategy!.people)).toEqual(['soyo','sakiko','emma','renako']);
    expect(parsed.protagonists!.strategy!.people.soyo).not.toHaveProperty('active');
    expect(parsed.protagonists!.strategy).not.toHaveProperty('majorQueue');
    expect(parsed.protagonists?.strategy?.people.soyo.traits).toContain('soyo_crychic_obsession');
    expect(parseState(JSON.parse(JSON.stringify(parsed))).protagonists?.strategy).toEqual(parsed.protagonists?.strategy);
  });
  it('keeps trading locks independent and never starts personal plans on clock ticks', () => {
    const state = enableProtagonists(createInitialState());
    const configured = reduceState(state, { type: 'strategy', requestId: 'test-auto-on',
      command: { type: 'set_control', owner: 'emma', controller: 'auto' } });
    expect(configured.protagonists?.strategy?.people.emma.controller).toBe('auto');
    const moved = reduceState(configured, { type: 'wait', minutes: 60 });
    expect(moved.protagonists!.strategy!.people.emma.controller).toBe('auto');
    expect(moved.protagonists!.strategy!.people.soyo.controller).toBe('manual');
    expect(moved.protagonists!.strategy!.history).toEqual([]);
    expect(parseState(moved).protagonists?.strategy?.cursor).toBe(moved.clock.hour * 60 + moved.clock.minute + (moved.clock.day - 1) * 1440);
  });
  it('rejects conflicting retries without changing state', () => {
    const state = enableProtagonists(createInitialState());
    const command = { type: 'set_control' as const, owner: 'renako' as const, controller: 'auto' as const };
    const first = reduceState(state, { type: 'strategy', requestId: 'same-id', command });
    expect(reduceState(first, { type: 'strategy', requestId: 'same-id', command })).toEqual(first);
    expect(() => reduceState(first, { type: 'strategy', requestId: 'same-id',
      command: { ...command, controller: 'manual' } })).toThrow(/重复请求/);
  });
  it('spends protagonist energy as token to execute foundational decisions such as Soyo practicing bass', () => {
    const state = enableProtagonists(createInitialState());
    const startEnergy = state.player.energy;
    const after = reduceState(state, {
      type: 'strategy',
      requestId: 'soyo-bass-1',
      command: { type: 'choose_decision', owner: 'soyo', decisionId: 'soyo_practice_bass' },
    });
    expect(after.player.energy).toBe(startEnergy - 25);
    expect(after.protagonists?.strategy?.stats.soyo_resolve).toBe(3);
    expect(after.livehouseVisit?.skill.soyo).toBe(4);

    const lowEnergy = structuredClone(state);
    lowEnergy.player.energy = 20;
    expect(() => reduceState(lowEnergy, {
      type: 'strategy',
      requestId: 'soyo-bass-low',
      command: { type: 'choose_decision', owner: 'soyo', decisionId: 'soyo_practice_bass' },
    })).toThrow(/精力不足/);
  });
  it('rejects unknown controls and invalid state instead of scheduling them', () => {
    const saved = enableProtagonists(createInitialState()).protagonists!.strategy!;
    expect(() => applyStrategyCommand(saved, {type: 'start_focus', owner: 'soyo', focusId:'soyo_face_past'} as never, 'retired')).toThrow();
    expect(() => parseStrategyState({...saved, flags:{arbitrary:true}}, saved.cursor)).toThrow();
    expect(() => parseStrategyState({...saved, cursor:saved.cursor+1}, saved.cursor)).toThrow();
    expect(() => parseStrategyState({...saved, people:{...saved.people,soyo:{...saved.people.soyo,active:{id:'old'}}}}, saved.cursor)).toThrow();
    expect(saved.history).toEqual([]);
  });
  it('preserves decision cooldowns and chronological spirit expiry during long skips', () => {
    const initial = enableProtagonists(createInitialState()).protagonists!.strategy!;
    const at = initial.cursor;
    const command = { type:'choose_decision', owner:'soyo', decisionId:'soyo_practice_bass' } as const;
    const next = applyStrategyCommand(initial, command, 'practice');
    expect(applyStrategyCommand(next, command, 'practice')).toBe(next);
    expect(() => applyStrategyCommand(next, command, 'again')).toThrow(/冷却/);
    next.people.soyo.spirits.push({ id:'fragile_resolve', grantedAt:at, expiresAt:at+50 });
    next.people.emma.spirits.push({ id:'fragile_resolve', grantedAt:at, expiresAt:at+10 });
    const long = settleStrategyState(next, at+360);
    expect(long).toEqual(settleStrategyState(settleStrategyState(next, at+20), at+360));
    expect(long.history.map(({at})=>at)).toEqual([at,at+10,at+50]);
    expect(parseStrategyState(long, at+360)).toEqual(long);
    expect(applyStrategyCommand(long, command, 'next').stats.soyo_resolve).toBe(6);
  });
});
