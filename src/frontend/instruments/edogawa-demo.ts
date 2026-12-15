import { ESP_ULTRATONE_ITEM_ID, STARTER_GUITAR_ITEM_ID } from '../../runtime/online-shop';

// Listening at the counter is an unrecorded, local sound effect. Actual practice is still a bag action.
type Voice = 'clean' | 'lead' | 'bass' | 'keys' | 'snare' | 'brass';
interface Sound {
  name: string;
  voice: Voice;
  pads: string[];
  pitches: number[];
  phrase: number[];
}
const guitar = { pads: ['E₂', 'A₂', 'D₃', 'G₃', 'B₃', 'E₄'], pitches: [40, 45, 50, 55, 59, 64] };
const melody = { pads: ['C', 'D', 'E', 'F', 'G', 'A'], pitches: [60, 62, 64, 65, 67, 69] };
export const counterSounds: Readonly<Record<string, Sound>> = {
  [STARTER_GUITAR_ITEM_ID]: { name: '弦岬', voice: 'clean', ...guitar, phrase: [0, 2, 3, 4, 5, 4, 3, 2] },
  [ESP_ULTRATONE_ITEM_ID]: { name: 'ESP', voice: 'lead', ...guitar, phrase: [1, 3, 4, 3, 5, 4, 3, 0] },
  'edogawa-bass': { name: '贝斯', voice: 'bass', pads: ['E₁', 'A₁', 'D₂', 'G₂'], pitches: [28, 33, 38, 43], phrase: [0, 0, 2, 3, 2, 1, 0] },
  'edogawa-keys': { name: '电子琴', voice: 'keys', ...melody, phrase: [0, 2, 4, 5, 3, 2, 1, 0] },
  'edogawa-snare': { name: '军鼓', voice: 'snare', pads: ['鼓边', '轻击', '鼓心', '重击'], pitches: [77, 54, 56, 55], phrase: [2, 1, 0, 1, 3, 1, 1, 2] },
  'edogawa-cornet': { name: '短号', voice: 'brass', ...melody, phrase: [0, 0, 4, 5, 4, 2, 0] },
};

const levels: Record<Voice, number[]> = {
  clean: [.16, .07, .04, .013, .026],
  lead: [.12, .08, .059, .034, .022, .014, .018],
  bass: [.2, .12, .082, .041, .013],
  keys: [.17, .046, .014, .01],
  brass: [.09, .08, .057, .043, .023, .014],
  snare: [.14, .059, .038],
};

/** All pitches are scheduled on an audio clock, not on animation frames. */
export function soundPad(ctx: AudioContext, sound: Sound, pad: number, start: number) {
  const { voice, pitches } = sound;
  const hz = 440 * 2 ** ((pitches[pad] - 69) / 12);
  const brass = voice === 'brass';
  const drum = voice === 'snare';
  const sustain = drum ? .17 : brass ? .35 : voice === 'lead' ? 1.4 : .98;
  const intensity = drum ? [.62, .43, .8, 1][pad] : 1;
  const output = ctx.createGain();
  output.connect(ctx.destination);
  output.gain.setValueAtTime(.0001, start);
  output.gain.exponentialRampToValueAtTime(intensity, start + (brass ? .065 : .004));
  if (brass) output.gain.setValueAtTime(intensity * .9, start + .22);
  output.gain.exponentialRampToValueAtTime(.0001, start + sustain);
  for (const [index, gain] of levels[voice].entries()) {
    const osc = ctx.createOscillator(), partial = ctx.createGain();
    const pitch = hz * (1 + index) * (voice === 'keys' ? 1 + index ** 2 * .0007 : 1);
    osc.frequency.setValueAtTime(pitch * (drum ? 1.65 : brass ? .956 : 1.006), start);
    osc.frequency.exponentialRampToValueAtTime(pitch, start + (drum ? .045 : .08));
    partial.gain.setValueAtTime(gain, start);
    if (index && !brass) partial.gain.exponentialRampToValueAtTime(.0005, start + sustain / Math.sqrt(index + 1));
    osc.connect(partial);
    partial.connect(output);
    osc.start(start); osc.stop(start + sustain);
    osc.onended = () => { osc.disconnect(); partial.disconnect(); if (!index) output.disconnect(); };
  }
  if (drum) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * sustain), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let k = 0; k < data.length; k++) data[k] = (Math.random() - .5) * (pad === 0 ? .28 : .76);
    const wires = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    wires.buffer = buffer;
    filter.type = 'highpass';
    filter.frequency.value = 1400;
    wires.connect(filter); filter.connect(output); wires.start(start);
    wires.onended = () => { wires.disconnect(); filter.disconnect(); };
  }
}
