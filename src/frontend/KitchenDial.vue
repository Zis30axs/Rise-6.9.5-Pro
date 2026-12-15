<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { COOK_TRACK_END, type CookingSession } from '../runtime/cooking';

const props = defineProps<{ session: CookingSession; busy: boolean }>();
const emit = defineEmits<{ stop: [position: number] }>();
const dial = ref<SVGSVGElement>();
const position = ref(0);
const reduced = ref(false);
let frame = 0;
let player: Window | null = null;
let preference: MediaQueryList | undefined;
let origin = 0;

// Repainting the needle should never update the room, pantry or recipe list.
function point(pos: number, radius = 86) {
  const angle = Math.PI * (1 + pos / COOK_TRACK_END);
  return { x: 110 + radius * Math.cos(angle), y: 118 + radius * Math.sin(angle) };
}
function arc(from: number, to: number) {
  const start = point(from), end = point(to);
  return 'M ' + start.x.toFixed(2) + ' ' + start.y.toFixed(2) + ' A 86 86 0 0 1 ' + end.x.toFixed(2) + ' ' + end.y.toFixed(2);
}
const needle = computed(() => point(position.value));
const target = computed(() => (props.session.perfectLo + props.session.perfectHi) / 2);
const ticks = Array.from({ length: 41 }, (_, i) => {
  const pos = i * COOK_TRACK_END / 40;
  return { start: point(pos, 98), end: point(pos, i % 5 === 0 ? 105 : 101) };
});
const full = arc(0, COOK_TRACK_END);
const normal = computed(() => arc(props.session.normalLo, props.session.normalHi));
const perfect = computed(() => arc(props.session.perfectLo, props.session.perfectHi));

function loop(now: number) {
  if (!player) return;
  if (!origin) origin = now;
  const period = reduced.value ? 4800 : 2400;
  const phase = ((now - origin) % period) / period;
  position.value = Math.round((phase < .5 ? phase * 2 : 2 - phase * 2) * COOK_TRACK_END);
  frame = player.requestAnimationFrame(loop);
}
function updateMotion() {
  reduced.value = !!preference?.matches;
  origin = 0;
}
onMounted(() => {
  player = dial.value?.ownerDocument.defaultView ?? null;
  preference = player?.matchMedia?.('(prefers-reduced-motion: reduce)');
  updateMotion();
  preference?.addEventListener?.('change', updateMotion);
  if (player?.requestAnimationFrame) frame = player.requestAnimationFrame(loop);
});
onBeforeUnmount(() => {
  preference?.removeEventListener?.('change', updateMotion);
  if (frame) player?.cancelAnimationFrame(frame);
  player = null;
});
</script>

<template>
  <div class="cook-meter-wrap">
    <svg ref="dial" class="cook-meter" viewBox="0 0 220 132" data-cook-meter role="img" aria-label="料理指针，菱形标记对应完美区间">
      <g fill="none">
        <path :d="full" stroke="#9c7340" stroke-width="21" opacity=".17"/>
        <path :d="full" stroke="#fffcf3" stroke-width="18"/>
        <path :d="full" class="cook-zone-fail" stroke-width="14"/>
        <path :d="normal" class="cook-zone-normal" stroke-width="14"/>
        <path :d="perfect" class="cook-zone-perfect" stroke-width="14"/>
        <line v-for="(tick, i) in ticks" :key="i" :x1="tick.start.x" :y1="tick.start.y"
          :x2="tick.end.x" :y2="tick.end.y" stroke="#6b6754" :stroke-width="i % 5 === 0 ? 1.6 : .7"/>
      </g>
      <g :transform="'rotate(' + (target / COOK_TRACK_END * 180 - 90) + ' 110 118)'">
        <path d="m110 39 4 6-4 6-4-6z" fill="#14634c"/>
        <path d="m110 28 2 4-2 4-2-4z" fill="#fffbe9"/>
      </g>
      <g class="cook-needle">
        <line x1="110" y1="118" :x2="needle.x" :y2="needle.y" stroke="#fffcf3" stroke-width="5"/>
        <line data-cook-needle x1="110" y1="118" :x2="needle.x" :y2="needle.y" stroke="#253d38" stroke-width="2.8"/>
      </g>
      <circle cx="110" cy="118" r="12" fill="#fff7de" stroke="#dbc99e"/>
      <circle cx="110" cy="118" r="9" fill="#293e3b"/>
      <circle cx="110" cy="118" r="3" fill="#ffd380"/>
    </svg>
    <p class="cook-legend">
      <span><i class="cook-swatch-perfect"></i>完美</span>
      <span><i class="cook-swatch-normal"></i>普通</span>
      <span><i class="cook-swatch-fail"></i>失败料理</span>
    </p>
    <button type="button" class="cook-main cook-stop" data-cook-stop :disabled="busy" @click="emit('stop', position)">
      <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="4" width="12" height="12" rx="2" fill="currentColor"/></svg>停下
    </button>
  </div>
</template>
