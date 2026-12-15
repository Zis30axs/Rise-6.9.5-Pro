<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { INTERACTION_DURATION_MS } from './interaction-controller';
import type { Sighting } from './travel-art/encounters';
import type { TravelScene } from './travel-art/route';
import { streetArt, type TravelSprite } from './travel-art/cast';
import neighbors from '../../assets/travel-pico/neighbors.webp?inline';
import { renderScenery } from './travel-art/scene.js';
import { travelShots } from './travel-art/shots';

const props = defineProps<{
  scene: TravelScene;
  sprite: TravelSprite;
  elapsed?: number;
  spotlight?: Sighting;
  meeting?: Sighting;
}>();
const emit = defineEmits<{ inspect: [id: string] }>();
const prefix = 'uc-travel-' + useId();
const liveActor = computed(() => props.elapsed === undefined ? undefined : props.scene.actor);
const sequence = computed(() => travelShots(props.scene.mode));
const illustration = computed(() => renderScenery(
  props.scene, props.sprite, prefix, sequence.value.duration, neighbors, streetArt(
    props.scene.residents, props.meeting?.slot, liveActor.value,
  ),
));
const svg = ref<SVGSVGElement>();
const automatic = ref(0);
const anchor = ref<{ left: string; top: string; height: string }>();
// Measure the actual sprite after seeking. This includes SVG cropping, pan,
// reversed routes and platform transforms without duplicating their geometry.
function placeTarget() {
  const el = svg.value;
  const slot = props.spotlight?.slot;
  const image = slot && el?.querySelector('[data-spot="' + slot + '"] image');
  if (!el || !image) { anchor.value = undefined; return; }
  const box = el.getBoundingClientRect(), body = image.getBoundingClientRect();
  anchor.value = {
    left: body.left + body.width / 2 - box.left + 'px',
    top: body.top - box.top + 'px', height: body.height + 'px',
  };
}
let observer: ResizeObserver | undefined;
const shot = computed(() => {
  const percent = props.elapsed ?? automatic.value;
  return sequence.value.shots.reduce((last, next) => percent >= next.start ? next : last);
});
const timers: ReturnType<typeof setTimeout>[] = [];
function frame(resumingRoad = false) {
  const el = svg.value;
  if (!el?.setCurrentTime || !el.pauseAnimations || !el.unpauseAnimations) return;
  const reduced = el.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const { shots, duration } = sequence.value;
  const cut = reduced && !props.spotlight ? shots[shots.length - 1] : shot.value;
  const midpoint = props.spotlight?.slot === 'road' || (resumingRoad && cut.name === 'moving');
  const cue = midpoint ? (props.scene.mode === 'bike' ? .53 : .50) : cut.cue;
  if (cut.still || props.spotlight || reduced) el.pauseAnimations();
  else el.unpauseAnimations();
  el.setCurrentTime(cue * duration);
  placeTarget();
}
onMounted(() => {
  frame();
  if (svg.value && typeof ResizeObserver !== 'undefined' && props.elapsed !== undefined) {
    observer = new ResizeObserver(placeTarget);
    observer.observe(svg.value);
  }
  // Saved narrative turns have no live interaction timer.
  if (props.elapsed === undefined) {
    for (const { start } of sequence.value.shots.slice(1)) {
      timers.push(setTimeout(() => { automatic.value = start; }, INTERACTION_DURATION_MS * start / 100));
    }
  }
});
watch([shot, illustration, () => props.spotlight], (_, previous) => {
  frame(previous[2]?.slot === 'road');
}, { flush: 'post' });
onBeforeUnmount(() => {
  observer?.disconnect();
  timers.forEach(timer => clearTimeout(timer));
});
</script>

<template>
  <div class="travel-stage">
    <svg ref="svg" class="travel-illustration" aria-hidden="true" focusable="false"
      :data-traveler="scene.actor" :data-shot="shot.name" :data-mode="scene.mode"
      viewBox="90 0 1020 640" preserveAspectRatio="xMidYMid slice" v-html="illustration" />
    <button v-if="spotlight && anchor && !meeting" class="travel-target" type="button"
      :aria-label="'看看' + spotlight.name" :data-travel-meet="spotlight.id" :style="anchor"
      @click="emit('inspect', spotlight.id)"><span aria-hidden="true">•••</span></button>
    <div v-if="meeting?.call" class="travel-call" :class="{ 'from-left': scene.direction < 0 && (scene.mode === 'walk' || scene.mode === 'bike') }"
      role="status">{{ meeting.call }}</div>
  </div>
</template>
