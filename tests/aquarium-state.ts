import { createInitialState, reduceState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

// Only seed the starting conditions. Travel, offers and commits all use the real game.
export function aquariumState(query = '') {
  const params = new URLSearchParams(query);
  const start = createInitialState();
  start.clock = { day: 4, hour: 12, minute: 0 };
  Object.assign(start.player, { balance: params.has('poor') ? 1000 : 12_000, energy: 70, morale: 32, stress: 75 });
  const student = reduceState(enableProtagonists(start), { type: 'choose_academics', majorId: params.has('bio') ? 'biology' : 'music' });
  if (params.has('points')) {
    const subject = student.academics!.subjects.find(row => row.subjectId === 'bio-ecology')!;
    subject.points = 120;
    student.academics!.lastGain = {
      subjectId: subject.subjectId, minutes: 120, points: 120, totalPoints: 120, at: '第 3 天 15:30',
      outcome: null, channel: null, interactionId: null, energyConsumed: null, moraleChange: null, stressChange: null,
    };
  }
  let arrived = reduceState(student, { type: 'novel_travel', locationId: 'aquarium' });
  if (params.has('hour')) {
    const target = Number(params.get('hour')) * 60 + Number(params.get('minute') ?? '0');
    const now = arrived.clock.hour * 60 + arrived.clock.minute;
    for (let remaining = (target - now + 1440) % 1440; remaining > 0; remaining -= 120) {
      arrived = reduceState(arrived, { type: 'wait', minutes: Math.min(120, remaining) });
    }
  }
  return arrived;
}
