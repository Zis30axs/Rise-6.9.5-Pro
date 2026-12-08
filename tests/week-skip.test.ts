import { describe, expect, it } from 'vitest';
import { PROTAGONISTS } from '../src/runtime/dual-protagonists';
import { commitWeekSkip, createNewGameState } from '../src/runtime/model';
import { gameMinute, personState } from '../src/runtime/protagonist-world';
import { readWeekDraft, weekContext, weekWindow, WEEK_SKIP_MINUTES } from '../src/runtime/week-skip';

function draft(at: number) {
  return {
    stop: null,
    events: [{ at, title: '旧乐谱', summary: '两人核对旧乐谱。', present: ['soyo','sakiko'],
      dialogue: [{speaker:'soyo',text:'这一页找到了。'}] }],
    viewpoints: Object.fromEntries(PROTAGONISTS.map(id => [id,
      { update: id === 'emma' ? '独自记录了一点想法。' : '', next: '' }])),
  };
}

describe('one-week skip', () => {
  it('builds four bounded views and stops at a saved appointment', () => {
    const state = createNewGameState();
    const start = gameMinute(state), stop = start + 120;
    state.protagonists!.devices.renako.calendar.push({
      id:'week-appointment', title:'见面', locationId:state.locationId, start:stop, duration:30, reminded:false,
    });
    const window = weekWindow(state);
    expect(window.toMinute).toBe(stop);
    const request = weekContext(state, window, id => id);
    expect(request.cast.map(person => person.id)).toEqual(PROTAGONISTS);
    expect(window.toMinute - window.fromMinute).toBeLessThan(WEEK_SKIP_MINUTES);
  });
  it('rejects dialogue leaking past a decision or outside the attending cast', () => {
    const window = weekWindow(createNewGameState());
    const at = window.fromMinute + 10;
    const data = draft(at);
    expect(() => readWeekDraft(JSON.stringify({...data, stop:{at,owner:'soyo',reason:'未决定'}}),window)).toThrow();
    data.events[0]!.dialogue[0]!.speaker = 'emma';
    expect(() => readWeekDraft(JSON.stringify(data),window)).toThrow();
  });
  it('creates a new save with private scoped history and never mutates its starting snapshot', () => {
    const state = createNewGameState(), window = weekWindow(state), end = window.fromMinute + 15;
    const data = {...draft(end - 5), stop:{at:end,owner:'soyo',reason:'要选编曲'}};
    const snapshot = JSON.stringify(state);
    const next = commitWeekSkip(state, {window,end,draft:readWeekDraft(JSON.stringify(data),window)}, 'receipt');
    expect(JSON.stringify(state)).toBe(snapshot);
    expect(gameMinute(next)).toBe(end);
    expect(personState(next,'soyo').story.at(-1)?.text).toContain('这一页找到了');
    expect(personState(next,'sakiko').story.at(-1)?.text).toContain('旧乐谱');
    expect(personState(next,'emma').story.at(-1)?.text).not.toContain('旧乐谱');
    expect(personState(next,'renako').story.at(-1)?.text).not.toContain('独自记录');
  });
});
