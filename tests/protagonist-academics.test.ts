import { describe, expect, it } from 'vitest';
import { createInitialState, parseState, reduceState } from '../src/runtime/model';
import { activeProtagonist, enableProtagonists, personState } from '../src/runtime/protagonist-world';
import type { WorldAction } from '../src/frontend/types';

const owners = ['soyo', 'sakiko', 'emma', 'renako'] as const;
const assignments = {
  soyo: 'computer-science',
  sakiko: 'music',
  emma: 'psychology',
  renako: 'design',
} as const;
const fresh = () => enableProtagonists(createInitialState());
const roundTrip = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('per-protagonist academic majors', () => {
  it('does not seed the current major into other protagonists when enabling viewpoints', () => {
    const soyoOnly = reduceState(createInitialState(), { type: 'choose_academics', majorId: 'computer-science' });
    const state = parseState(enableProtagonists(soyoOnly));
    expect(state.academics?.majorId).toBe('computer-science');
    for (const owner of owners.filter(id => id !== 'soyo')) {
      expect(personState(state, owner).academics).toBeNull();
    }
    expect(parseState(roundTrip(state))).toEqual(state);
  });

  it('keeps unchosen majors null across switches rather than copying the previously active major', () => {
    let state = reduceState(fresh(), { type: 'choose_academics', majorId: 'computer-science' });
    for (const target of ['sakiko', 'emma', 'renako'] as const) {
      state = reduceState(state, { type: 'switch_protagonist', target });
      expect(activeProtagonist(state)).toBe(target);
      expect(state.academics).toBeNull();
      state = parseState(roundTrip(state));
      expect(state.academics).toBeNull();
    }
    state = reduceState(state, { type: 'switch_protagonist', target: 'soyo' });
    expect(state.academics?.majorId).toBe('computer-science');
  });

  it('saves independent majors for all four viewpoints across switches and JSON reloads', () => {
    let state = fresh();
    for (const target of owners) {
      if (activeProtagonist(state) !== target) state = reduceState(state, { type: 'switch_protagonist', target });
      expect(state.academics).toBeNull();
      state = reduceState(state, { type: 'choose_academics', majorId: assignments[target] });
      expect(state.academics?.majorId).toBe(assignments[target]);
      state = parseState(roundTrip(state));
    }
    for (const target of [...owners, ...owners].reverse()) {
      state = reduceState(state, { type: 'switch_protagonist', target });
      expect(state.academics?.majorId).toBe(assignments[target]);
      for (const owner of owners) expect(personState(state, owner).academics?.majorId).toBe(assignments[owner]);
      state = parseState(roundTrip(state));
    }
  });

  it('accepts the first choice, allows an idempotent retry, and rejects changing an assigned major', () => {
    const chosen = reduceState(fresh(), { type: 'choose_academics', majorId: 'computer-science' });
    const saved = parseState(roundTrip(chosen));
    expect(saved.academics?.majorId).toBe('computer-science');
    expect(saved.academics?.subjects).toHaveLength(3);
    expect(reduceState(saved, { type: 'choose_academics', majorId: 'computer-science' }).academics).toEqual(saved.academics);
    expect(() => reduceState(saved, { type: 'choose_academics', majorId: 'music' })).toThrow('专业已经确认');
    expect(personState(saved, 'sakiko').academics).toBeNull();
  });

  it('rejects the retired correction command without changing the save', () => {
    const chosen = reduceState(fresh(), { type: 'choose_academics', majorId: 'computer-science' });
    const snapshot = roundTrip(chosen);
    const retired = { type: 'correct_academics', majorId: 'music', keepProgress: true } as unknown as WorldAction;
    expect(() => reduceState(chosen, retired)).toThrow('不支持的行动');
    expect(roundTrip(chosen)).toEqual(snapshot);
  });

  it('still reads retained points already recorded by an earlier version', () => {
    const saved = roundTrip(reduceState(fresh(), { type: 'choose_academics', majorId: 'music' }));
    saved.academics!.correction = { previousMajorId: 'computer-science', keepProgress: true };
    saved.academics!.subjects.push({ subjectId: 'cs-programming', points: 30 });
    const loaded = parseState(saved);
    expect(loaded.academics).toEqual(saved.academics);
    expect(parseState(roundTrip(loaded))).toEqual(loaded);
  });
});
