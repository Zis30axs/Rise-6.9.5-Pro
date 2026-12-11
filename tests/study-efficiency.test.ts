import { describe, expect, it } from 'vitest';
import { createInitialState, reduceState, applyStoryActions, parseState } from '../src/runtime/model';
import { quoteStudyEfficiency, studyEfficiency, studyEfficiencyPoints } from '../src/runtime/study-efficiency';
describe('daily study efficiency', () => {
  it('integrates thresholds and midnight rather than rewarding an entire session at its opening rate', () => {
    const state = reduceState(createInitialState(), {type:'choose_academics',majorId:'music'});
    state.academics!.studyEfficiency = {day:state.clock.day,minutes:110};
    const quote = quoteStudyEfficiency(state,20);
    expect(quote.weight).toBe(1750);
    expect(studyEfficiencyPoints(20,20,quote.weight)).toBe(17.5);
    state.clock = {...state.clock,hour:23,minute:50};
    state.academics!.studyEfficiency.minutes = 480;
    expect(studyEfficiency(state)).toBe(10);
    expect(quoteStudyEfficiency(state,20)).toEqual({weight:1100,daily:{day:state.clock.day+1,minutes:10}});
  });
  it('does not allow narrative learning at the floor and refreshes on a new date', () => {
    let state = reduceState(createInitialState(), {type:'choose_academics',majorId:'music'});
    state = reduceState(state,{type:'novel_travel',locationId:'faculty-music-studio',mode:'walk'});
    state.academics!.studyEfficiency = {day:state.clock.day,minutes:480};
    expect(studyEfficiency(parseState(state))).toBe(10);
    expect(()=>applyStoryActions(state,[{type:'study',subjectId:'music-composition',minutes:20}])).toThrow(/学习疲劳/);
    expect(()=>applyStoryActions(state,[{type:'interact',interactionId:'faculty-music-studio-practice'}])).toThrow(/学习疲劳/);
    const next = {...state,clock:{...state.clock,day:state.clock.day+1}};
    expect(studyEfficiency(next)).toBe(100);
  });
});
