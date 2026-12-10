import type { toneStats } from '../../runtime/edogawa';

/** Pluck the same four notes for both samples so only the proposed setup changes. */
export function playBenchSample(ctx: AudioContext, stats: ReturnType<typeof toneStats>, guitar: boolean) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 400 + stats.clarity * 36 - stats.warmth * 14;
  filter.Q.value = 0.68;
  filter.connect(ctx.destination);
  const notes = [0, 7, 10, 12];
  const decay = 0.22 + stats.sustain / 90;
  for (const [index, semitones] of notes.entries()) {
    const when = ctx.currentTime + 0.02 + index * 0.42;
    const fundamental = (guitar ? 82.41 : 41.2) * 2 ** (semitones / 12);
    for (const [harmonic, amplitude] of [
      [1, 0.19],
      [2, stats.warmth / 800],
      [3, stats.clarity / 1000],
      [5, 0.025],
    ]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = fundamental * harmonic;
      osc.detune.setValueAtTime((100 - stats.tuning) / 3, when);
      osc.detune.exponentialRampToValueAtTime(0.15, when + 0.12);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(amplitude, when + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + decay / Math.sqrt(harmonic));
      osc.connect(gain);
      gain.connect(filter);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(when);
      osc.stop(when + decay);
    }
  }
  window.setTimeout(() => filter.disconnect(), (2 + decay) * 1000);
}
