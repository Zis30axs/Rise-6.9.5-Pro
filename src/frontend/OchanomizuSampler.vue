<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps<{ esp: boolean; disabled: boolean }>();
const strings = [
  { note: 'E2', midi: 40 }, { note: 'A2', midi: 45 }, { note: 'D3', midi: 50 },
  { note: 'G3', midi: 55 }, { note: 'B3', midi: 59 }, { note: 'E4', midi: 64 },
];
// The sound check is local to the display amp. Only the parent's shop action spends game time.
const lit = ref(new Set<number>());
const pitch = ref('');
const unavailable = ref(false);
let ctx: AudioContext | undefined;
let pickup: PeriodicWave | undefined;
const voices = new Map<number, OscillatorNode>();
const lights = new Map<number, ReturnType<typeof setTimeout>>();
const sequence: ReturnType<typeof setTimeout>[] = [];
let gesture: { pointer: number; index: number; left: number; width: number } | undefined;

function silence() {
  gesture = undefined;
  sequence.splice(0).forEach(clearTimeout);
  lights.forEach(clearTimeout);
  lights.clear();
  lit.value.clear();
  pitch.value = '';
  voices.forEach(voice => voice.stop());
  voices.clear();
  pickup = undefined;
}
function dispose() {
  silence();
  if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
  ctx = undefined;
}
function visibility() {
  if (document.hidden) dispose();
}
onMounted(() => document.addEventListener('visibilitychange', visibility));
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', visibility);
  dispose();
});
watch(() => [props.esp, props.disabled], silence);

// The two pickups have different overtones and decay; each string damps its own previous note.
function sound(index: number, midi: number) {
  try {
    if (!ctx || ctx.state === 'closed') {
      const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) throw new Error();
      ctx = new Audio();
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => { unavailable.value = true; });
    if (!pickup) {
      const partials = props.esp ? [0, 1, .61, .18, .34, .25, .11, .04, .13] : [0, 1, .32, .48, .12, .17, .19, .15, .06, .13];
      pickup = ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials));
    }
    const time = ctx.currentTime;
    const freq = 440 * 2 ** ((midi - 69) / 12);
    const duration = props.esp ? 1.9 : 1.25;
    const voice = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    voice.setPeriodicWave(pickup);
    voice.frequency.setValueAtTime(freq * 1.008, time);
    voice.frequency.exponentialRampToValueAtTime(freq, time + .05);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(props.esp ? 3150 : 4800, time);
    filter.frequency.exponentialRampToValueAtTime(620, time + duration);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(.145, time + .005);
    gain.gain.exponentialRampToValueAtTime(.06, time + .095);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    voice.connect(filter).connect(gain).connect(ctx.destination);
    voices.get(index)?.stop();
    voices.set(index, voice);
    voice.onended = () => {
      voice.disconnect(); filter.disconnect(); gain.disconnect();
      if (voices.get(index) === voice) voices.delete(index);
    };
    voice.start(time);
    voice.stop(time + duration + .01);
    unavailable.value = false;
  } catch { unavailable.value = true; }
}
function pick(index: number, chord = false) {
  if (props.disabled) return;
  if (!chord) sequence.splice(0).forEach(clearTimeout);
  const string = strings[index];
  pitch.value = chord ? 'Em' : string.note;
  clearTimeout(lights.get(index));
  lit.value.add(index);
  lights.set(index, setTimeout(() => {
    lit.value.delete(index);
    lights.delete(index);
  }, 580));
  sound(index, string.midi + (chord && (index === 1 || index === 2) ? 2 : 0));
}
function playChord() {
  silence();
  pick(0, true);
  for (let i = 1; i < strings.length; i++) sequence.push(setTimeout(() => pick(i, true), i * 62));
}
function start(event: PointerEvent) {
  if (props.disabled || event.button !== 0 || !event.isPrimary) return;
  const deck = event.currentTarget as HTMLElement;
  const { left, width } = deck.getBoundingClientRect();
  if (!width) return;
  const index = stringAt(event.clientX, left, width);
  gesture = { pointer: event.pointerId, index, left, width };
  deck.setPointerCapture?.(event.pointerId);
  pick(index);
}
function release(event: PointerEvent) {
  if (gesture?.pointer === event.pointerId) gesture = undefined;
}
function stringAt(x: number, left: number, width: number) {
  return Math.max(0, Math.min(strings.length - 1, Math.floor((x - left) * strings.length / width)));
}
function sweep(event: PointerEvent) {
  if (!gesture || gesture.pointer !== event.pointerId) return;
  const next = stringAt(event.clientX, gesture.left, gesture.width);
  // Catch intermediate strings even on coarse touch hardware.
  while (gesture.index !== next) {
    gesture.index += Math.sign(next - gesture.index);
    pick(gesture.index);
  }
}
</script>

<template>
  <div class="ocha-amp" data-ocha-amp>
    <div class="ocha-amp-strip">
      <span>拨弦试听 · 可横扫</span>
      <span class="ocha-level" :class="{ live: lit.size }" aria-hidden="true"></span>
      <output data-ocha-pitch>{{ pitch || '—' }}</output>
    </div>
    <div class="ocha-board" role="group" aria-label="空弦试听" @pointerdown="start" @pointermove="sweep"
      @pointerup="release" @lostpointercapture="release" @pointercancel="release">
      <button v-for="(string, index) in strings" :key="string.midi" type="button" :data-ocha-string="index"
        :class="{ resonating: lit.has(index) }" :disabled="disabled" :aria-label="'试听第' + (6-index) + '弦 ' + string.note"
        @click="!$event.detail && pick(index)">
        <i :style="{ '--gauge': (3.25 - index * .45) + 'px' }"></i><span>{{ string.note }}</span>
      </button>
    </div>
    <button type="button" class="ocha-play" aria-label="试听 Em 和弦" :disabled="disabled" data-ocha-chord @click="playChord">
      <svg viewBox="0 0 50 50" aria-hidden="true"><path d="M14 13Q25 9 36 13C46 16 33 39 25 41C17 39 4 16 14 13Z" fill="currentColor"/><path d="M22 18L31 24L22 30Z" fill="#422f21"/></svg>
      听和弦
    </button>
    <p v-if="unavailable" class="ocha-audio-note" role="status">暂时无法播放声音。</p>
  </div>
</template>
