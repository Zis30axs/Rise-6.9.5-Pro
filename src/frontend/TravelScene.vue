<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { Meeting, Sighting } from './travel-art/encounters';
import { callingSlot } from './travel-art/lines';
import type { TravelScene } from './travel-art/route';
import { streetArt, type TravelSprite } from './travel-art/cast';
import neighbors from '../../assets/travel-pico/neighbors.webp?inline';
import { renderScenery } from './travel-art/scene.js';
import { REDUCED_MOTION, travelShots } from './travel-art/shots';
import { sceneCamera } from './travel-art/camera';

const props = defineProps<{
  scene: TravelScene;
  sprite: TravelSprite;
  elapsed: number;
  replay: boolean;
  spotlight?: Sighting;
  meeting?: Meeting;
}>();
const emit = defineEmits<{ inspect: [id: string] }>();
const prefix = 'uc-travel-' + useId();
const caller = computed(() => props.replay ? undefined : callingSlot(props.scene));
const sequence = computed(() => travelShots(props.scene.mode));
const illustration = computed(() => renderScenery(
  props.scene, props.sprite, prefix, sequence.value.duration, neighbors,
  streetArt(props.scene.residents, props.meeting?.slot, caller.value),
));
const svg = ref<SVGSVGElement>();
const reduced = ref(false);
const position = computed(() => reduced.value && !props.spotlight ? 1 : props.elapsed / 100);
const shot = computed(() => sequence.value.shots.reduce((last, next) => position.value >= next.start ? next : last));
const size = ref({ width: 1200, height: 750 });
const cameras = computed(() => sequence.value.shots.map(cut => ({
  start: cut.start, box: sceneCamera(props.scene, cut.name, caller.value, size.value).split(' ').map(Number),
})));
const box = computed(() => {
  // Ease between adjacent framings as the SVG changes pose or enters the cabin.
  const frames = cameras.value;
  let box = frames[0].box;
  for (const frame of frames.slice(1)) {
    const t = (position.value - frame.start) / .06 + .5;
    if (t <= 0) break;
    if (t >= 1) { box = frame.box; continue; }
    const weight = t * t * (3 - 2 * t);
    box = box.map((value, index) => value + (frame.box[index] - value) * weight);
    break;
  }
  return box.join(' ');
});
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
let motion: MediaQueryList | undefined;
function updateMotion() { reduced.value = !!motion?.matches; }
function frame() {
  const el = svg.value;
  if (!el) return;
  // Speed, encounters, camera and progress all follow the same position.
  el.pauseAnimations?.();
  el.setCurrentTime?.(position.value * sequence.value.duration);
  if (props.spotlight || anchor.value) placeTarget();
}
onMounted(() => {
  const el = svg.value!;
  motion = el.ownerDocument.defaultView?.matchMedia?.(REDUCED_MOTION);
  motion?.addEventListener?.('change', updateMotion);
  updateMotion();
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
});
watch([size, speech], placeTarget, { flush: 'post' });
watch([position, illustration, () => props.spotlight], frame, { flush: 'post' });
onBeforeUnmount(() => {
  observer?.disconnect();
  motion?.removeEventListener?.('change', updateMotion);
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
