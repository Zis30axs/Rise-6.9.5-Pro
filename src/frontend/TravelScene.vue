<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { Meeting, Sighting } from './travel-art/encounters';
import { callingSlot } from './travel-art/lines';
import type { TravelScene } from './travel-art/route';
import { streetArt, type TravelSprite } from './travel-art/cast';
import neighbors from '../../assets/travel-pico/neighbors.webp?inline';
import { renderScenery } from './travel-art/scene.js';
import { roadMidpoint, travelShots, TRAVEL_DURATION_MS } from './travel-art/shots';
import { sceneCamera } from './travel-art/camera';

const props = defineProps<{
  scene: TravelScene;
  sprite: TravelSprite;
  elapsed?: number;
  spotlight?: Sighting;
  meeting?: Meeting;
}>();
const emit = defineEmits<{ inspect: [id: string] }>();
const prefix = 'uc-travel-' + useId();
const caller = computed(() => props.elapsed === undefined ? undefined : callingSlot(props.scene));
const sequence = computed(() => travelShots(props.scene.mode));
const illustration = computed(() => renderScenery(
  props.scene, props.sprite, prefix, sequence.value.duration, neighbors,
  streetArt(props.scene.residents, props.meeting?.slot, caller.value),
));
const svg = ref<SVGSVGElement>();
const automatic = ref(0);
const reduced = ref(false);
const shot = computed(() => {
  const { shots } = sequence.value;
  if (reduced.value && !props.spotlight) return shots[shots.length - 1];
  const percent = props.elapsed ?? automatic.value;
  return shots.reduce((last, next) => percent >= next.start ? next : last);
});
const size = ref({ width: 1200, height: 750 });
const box = computed(() => sceneCamera(props.scene, shot.value.name, caller.value, size.value));
const anchor = ref<Record<string, string>>();
const speech = ref<HTMLElement>();
function placeTarget() {
  const el = svg.value;
  const slot = props.spotlight?.slot;
  const image = slot && el?.querySelector('[data-spot="' + slot + '"] image');
  if (!el || !image) { anchor.value = undefined; return; }
  const rect = el.getBoundingClientRect(), body = image.getBoundingClientRect();
  const x = body.left + body.width / 2 - rect.left;
  const y = body.top - rect.top;
  const margin = (speech.value?.offsetWidth ?? 0) / 2 + 14;
  const bubbleX = Math.max(margin, Math.min(rect.width - margin, x));
  anchor.value = {
    '--bubble-x': bubbleX + 'px', '--actor-x': x + 'px', '--actor-y': y + 'px', '--actor-size': body.height + 'px',
  };
}
let observer: ResizeObserver | undefined;
const timers: ReturnType<typeof setTimeout>[] = [];
function frame(resumingRoad = false) {
  const el = svg.value;
  if (!el) return;
  const cut = shot.value;
  const midpoint = props.spotlight?.slot === 'road' || (resumingRoad && cut.name === 'moving');
  const cue = midpoint ? roadMidpoint(props.scene.mode) : cut.cue;
  if (cut.still || props.spotlight || reduced.value) el.pauseAnimations?.();
  else el.unpauseAnimations?.();
  el.setCurrentTime?.(cue * sequence.value.duration);
  placeTarget();
}
onMounted(() => {
  const el = svg.value!;
  reduced.value = !!el.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = el;
    if (width && height) size.value = { width, height };
  };
  resize();
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(resize);
    observer.observe(el);
  }
  frame();
  if (props.elapsed === undefined) {
    for (const { start } of sequence.value.shots.slice(1)) {
      timers.push(setTimeout(() => { automatic.value = start; }, TRAVEL_DURATION_MS * start / 100));
    }
  }
});
watch([size, box, speech], placeTarget, { flush: 'post' });
watch([shot, illustration, () => props.spotlight], (_, previous) => {
  frame(previous[2]?.slot === 'road');
}, { flush: 'post' });
onBeforeUnmount(() => {
  observer?.disconnect();
  timers.forEach(timer => clearTimeout(timer));
});
</script>

<template>
  <div class="travel-stage" :style="anchor">
    <svg ref="svg" class="travel-illustration" aria-hidden="true" focusable="false"
      :data-traveler="scene.actor" :data-shot="shot.name" :data-mode="scene.mode"
      :viewBox="box" preserveAspectRatio="xMidYMid slice" v-html="illustration" />
    <button v-if="spotlight && anchor && !meeting" class="travel-target" type="button"
      :aria-label="'看看' + spotlight.name" :data-travel-meet="spotlight.id"
      @click="emit('inspect', spotlight.id)"><span aria-hidden="true">{{ spotlight.name }} <b>•••</b></span></button>
    <div v-if="meeting?.voice && anchor" ref="speech" class="travel-call" role="status">{{ meeting.voice }}</div>
  </div>
</template>
