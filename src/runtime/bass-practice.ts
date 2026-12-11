import { initialBass, toneStats } from './edogawa';
import type { PlayerState, WorldState } from '../frontend/types';
import type { ProtagonistId } from './dual-protagonists';
import { MAX_ACADEMIC_POINTS } from './academics';
import { recordStudyEfficiency, studyEfficiencyAtEnd, studyEfficiencyPoints, studyEfficiencyReceipt } from './study-efficiency';
import { BASS_SCORE_THEORY_POINTS, soyoBassPractice, type BassPracticeMode, type InteriorInteraction } from './campus-interiors';
import { applyLivehouseVisit, instrumentPracticeGain } from './livehouse-visit';
import { advisorModifierMultiplier } from './npc-traits';

/** Room and backpack practice share the instrument, skill and wear. */
export function playBass(state: WorldState, authority: WorldState, owner: ProtagonistId, mode: BassPracticeMode, minutes: number) {
  const skillBefore = state.livehouseVisit?.skill[owner] ?? 0;
  const rate = advisorModifierMultiplier(authority, owner, 'practice_skill_rate');
  const bass = state.soyoBass ?? initialBass;
  const stats = toneStats(bass.build, bass.condition);
  const response = mode === 'score' ? (stats.clarity + stats.tuning) / 120 : (stats.feel + stats.sustain) / 122;
  const gain = instrumentPracticeGain(skillBefore, minutes, false, owner === 'soyo' ? rate * response : rate);
  if (owner === 'soyo') state.soyoBass = { ...bass, condition: Math.max(0, bass.condition - 1) };
  applyLivehouseVisit(state, { type: 'practice', owner, skillBefore, gain, partners: [] });
  return { gain, total: skillBefore + gain };
}

/** The room interaction has already charged the time and physical effects. */
export function settleBassPractice(state: WorldState, authority: WorldState, owner: ProtagonistId, mode: BassPracticeMode, before: PlayerState): string {
  const { gain, total } = playBass(state, authority, owner, mode, soyoBassPractice.minutes);
  const technique = mode === 'score' ? '对着谱子校准了节奏和音高' : '反复练习了换弦和指法';
  const result = `在长崎家的音乐角${technique}。乐器熟练度 +${gain}，累计 ${total}。`;
  const academics = state.academics;
  if (mode !== 'score' || !academics) return result;

  const subjectId = 'music-theory';
  let subject = academics.subjects.find(row => row.subjectId === subjectId);
  if (!subject) {
    if (academics.subjects.length >= 24) return result + '学科记录已满，基础乐理 +0。';
    subject = { subjectId, points: 0 };
    academics.subjects.push(subject);
  }
  const session = studyEfficiencyAtEnd(state, soyoBassPractice.minutes);
  recordStudyEfficiency(academics, session);
  const points = Math.min(studyEfficiencyPoints(BASS_SCORE_THEORY_POINTS, soyoBassPractice.minutes, session.weight), MAX_ACADEMIC_POINTS - subject.points);
  if (!points) return result + '基础乐理已达上限。';
  subject.points += points;
  const { day, hour, minute } = state.clock;
  academics.lastGain = { ...studyEfficiencyReceipt(soyoBassPractice.minutes, session.weight), subjectId, minutes: soyoBassPractice.minutes, points, totalPoints: subject.points,
    at: `第 ${day} 天 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    outcome: 'normal', channel: 'soyo-house', interactionId: soyoBassPractice.id, energyConsumed: -soyoBassPractice.energyDelta,
    moraleChange: state.player.morale - before.morale, stressChange: state.player.stress - before.stress };
  return result + `基础乐理 +${points}，累计 ${subject.points} 点。`;
}

export function settleInstrumentPractice(state: WorldState, authority: WorldState, owner: ProtagonistId, activity: InteriorInteraction, efficiency = 1): string {
  const skillBefore = state.livehouseVisit?.skill[owner] ?? 0;
  const rate = advisorModifierMultiplier(authority, owner, 'practice_skill_rate');
  const gain = instrumentPracticeGain(skillBefore, activity.minutes, false, rate * efficiency);
  applyLivehouseVisit(state, { type: 'practice', owner, skillBefore, gain, partners: [] });
  return `${activity.result}乐器熟练度 +${gain}，累计 ${skillBefore + gain}。`;
}
