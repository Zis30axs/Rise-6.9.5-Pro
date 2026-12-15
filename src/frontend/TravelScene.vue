<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { INTERACTION_DURATION_MS } from './interaction-controller';
import type { TravelScene } from './travel-art/route';
import { streetArt, type TravelSprite } from './travel-art/cast';
import neighbors from '../../assets/travel-pico/neighbors.webp?inline';
import { renderScenery } from './travel-art/scene.js';
import { travelShots } from './travel-art/shots';

const props = defineProps<{ scene: TravelScene; sprite: TravelSprite; elapsed?: number }>();
const prefix = 'uc-travel-' + useId();
const sequence = computed(() => travelShots(props.scene.mode));
const illustration = computed(() => renderScenery(
  props.scene, props.sprite, prefix, sequence.value.duration, neighbors, streetArt(props.scene.residents),
));
const svg = ref<SVGSVGElement>();
const automatic = ref(0);
const shot = computed(() => {
  const percent = props.elapsed ?? automatic.value;
  return sequence.value.shots.reduce((last, next) => percent >= next.start ? next : last);
});
const timers: ReturnType<typeof setTimeout>[] = [];
function frame() {
  const el = svg.value;
  if (!el?.setCurrentTime || !el.pauseAnimations || !el.unpauseAnimations) return;
  const reduced = el.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const { shots, duration } = sequence.value;
  const cut = reduced ? shots[shots.length - 1] : shot.value;
  el.setCurrentTime(cut.cue * duration);
  if (cut.still) el.pauseAnimations();
  else el.unpauseAnimations();
}
onMounted(() => {
  frame();
  // Saved narrative turns have no live interaction timer.
  if (props.elapsed === undefined) {
    for (const { start } of sequence.value.shots.slice(1)) {
      timers.push(setTimeout(() => { automatic.value = start; }, INTERACTION_DURATION_MS * start / 100));
    }
  }
});
watch([shot, illustration], frame, { flush: 'post' });
onBeforeUnmount(() => timers.forEach(timer => clearTimeout(timer)));
</script>

<template>
  <svg ref="svg" class="travel-illustration" aria-hidden="true" focusable="false"
    :data-traveler="scene.actor" :data-shot="shot.name" :data-mode="scene.mode"
    viewBox="90 0 1020 640" preserveAspectRatio="xMidYMid slice" v-html="illustration" />
</template>
