import type { AcademicState, WorldState } from '../frontend/types';

type Clock = WorldState['clock'];
type StudyView = Pick<WorldState, 'clock' | 'academics'>;
export const STUDY_EFFICIENCY_MIN = 10;
export function dailyStudyMinutes(state: StudyView): number {
  return state.academics?.studyEfficiency?.day === state.clock.day ? state.academics.studyEfficiency.minutes : 0;
}
export function efficiencyForMinutes(minutes: number): number {
  return minutes < 120 ? 100 : minutes < 240 ? 75 : minutes < 360 ? 50 : minutes < 480 ? 25 : STUDY_EFFICIENCY_MIN;
}
export function studyEfficiency(state: StudyView): number {
  return efficiencyForMinutes(dailyStudyMinutes(state));
}
export const STUDY_EXHAUSTED = '当前主角今天已经学习疲劳，无法继续执行学习交互。';
/** Integrate each minute at its own rate, including midnight and threshold crossings. */
export function quoteStudyEfficiency(state: StudyView, duration: number) {
  let day = state.clock.day, minute = state.clock.hour * 60 + state.clock.minute;
  let studied = dailyStudyMinutes(state), weight = 0;
  for (let i = 0; i < duration; i++) {
    weight += efficiencyForMinutes(studied++);
    if (++minute === 1440) { minute = 0; day++; studied = 0; }
  }
  return { weight, daily: { day, minutes: studied } };
}
export function studyEfficiencyPoints(basePoints: number, minutes: number, weight = minutes * 100): number {
  return weight === minutes * 100 ? basePoints : Math.round(basePoints * weight / (minutes * 100) * 4) / 4;
}
export function studyEfficiencyReceipt(minutes: number, weight: number) {
  return weight === minutes * 100 ? {} : { efficiencyWeight: weight };
}
export function recordStudyEfficiency(academic: AcademicState, session: ReturnType<typeof quoteStudyEfficiency>) {
  academic.studyEfficiency = session.daily;
}
/** Special learning awards settle after advancing the world clock. */
export function studyEfficiencyAtEnd(state: StudyView, duration: number) {
  const start = (state.clock.day - 1) * 1440 + state.clock.hour * 60 + state.clock.minute - duration;
  const clock: Clock = { day: Math.floor(start / 1440) + 1, hour: Math.floor((start % 1440) / 60), minute: start % 60 };
  return quoteStudyEfficiency({ academics: state.academics, clock }, duration);
}
