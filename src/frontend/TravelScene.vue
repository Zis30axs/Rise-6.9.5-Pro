<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue';
import type { Meeting, Sighting } from './travel-art/encounters';
import { callingSlot } from './travel-art/lines';
import type { TravelScene } from './travel-art/route';
import { schoolArt, streetArt, type TravelSprite } from './travel-art/cast';
import neighbors from '../../assets/travel-pico/neighbors.webp?inline';
import { renderScenery } from './travel-art/scene.js';
import type { Slot } from './travel-art/residents';
import { isStreetTrip, REDUCED_MOTION, travelShots } from './travel-art/shots';
import { sceneCamera } from './travel-art/camera';

const props = defineProps<{
  scene: TravelScene;
  sprite: TravelSprite;
  elapsed: number;
  replay: boolean;
  sightings?: readonly Sighting[];
  spotlight?: Sighting;
  meeting?: Meeting;
}>();
const emit = defineEmits<{ inspect: [id: string, slot: Slot] }>();
const prefix = 'uc-travel-' + useId();
const caller = computed(() => props.replay ? undefined : callingSlot(props.scene));
const sequence = computed(() => travelShots(props.scene.mode, props.scene.passage));
const illustration = computed(() => renderScenery(
  props.scene, props.sprite, prefix, sequence.value.duration, neighbors,
  streetArt(props.scene.residents, props.meeting?.slot, caller.value),
  schoolArt(props.scene.campus?.from.school, props.scene.campus?.students, props.scene.campus?.minutes),
));
const svg = ref<SVGSVGElement>();
const reduced = ref(false);
const position = computed(() => reduced.value && (!props.spotlight || props.spotlight.slot === 'destination') ? 1 : props.elapsed / 100);
// On vehicles only the scheduled platform window is interactive. In
// particular, a partially faded-in arrival is not yet a place to get off.
const candidates = computed(() => props.replay || props.meeting ? []
  : isStreetTrip(props.scene.mode) ? props.sightings ?? [] : props.spotlight ? [props.spotlight] : []);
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
type Target = { person: Sighting; style: Record<string, string> };
const targets = shallowRef<Target[]>([]);
const speech = ref<HTMLElement>();
const anchor = ref<Record<string, string>>();
const px = (n: number) => n + 'px';
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

let measuredArt: string | undefined;
let figures: Partial<Record<Slot, SVGImageElement>> = {};
function findFigures(el: SVGSVGElement) {
  if (illustration.value === measuredArt) return;
  measuredArt = illustration.value;
  figures = {};
  for (const slot of ['departure', 'road', 'destination'] as const) {
    const image = el.querySelector<SVGImageElement>('[data-resident][data-spot="' + slot + '"] image');
    if (image) figures[slot] = image;
  }
}
function residentBounds(slot: Slot) {
  return figures[slot]?.getBoundingClientRect();
}

function positionTargets(el: SVGSVGElement) {
  findFigures(el);
  const viewport = el.getBoundingClientRect();
  const { width, height } = viewport;
  const next: Target[] = [];
  if (width && height) {
    for (const person of candidates.value) {
      const body = residentBounds(person.slot);
      if (!body) continue;
      const center = (body.left + body.right) / 2 - viewport.left;
      // Crop the transparent margins, and don't leave a button on an empty edge.
      const left = Math.max(0, center - body.width * .375);
      const right = Math.min(width, center + body.width * .375);
      const top = Math.max(0, body.top - viewport.top);
      const bottom = Math.min(height, body.bottom - viewport.top);
      if (right - left < 8 || bottom - top < 8) continue;
      const w = Math.min(width, Math.max(44, right - left));
      const h = Math.min(height, Math.max(44, bottom - top));
      const x = clamp((left + right - w) / 2, 0, width - w);
      const y = clamp((top + bottom - h) / 2, 0, height - h);
      const margin = Math.min(74, width / 2);
      next.push({ person, style: {
        '--hit-x': px(x), '--hit-y': px(y), '--hit-w': px(w), '--hit-h': px(h),
        '--badge-x': px(clamp(center, margin, width - margin) - x),
      } });
    }
  }
  if (next.length || targets.value.length) {
    // A keyboard user whose target leaves the frame can still tab to the controls.
    const active = (el.getRootNode() as Document | ShadowRoot).activeElement;
    const focusedId = active?.getAttribute('data-travel-meet');
    if (focusedId && !props.meeting && !next.some(({ person }) => person.id === focusedId)) {
      el.closest<HTMLElement>('.interaction-dialog')?.focus({ preventScroll: true });
    }
    targets.value = next;
  }
  if (props.meeting?.voice) {
    const body = residentBounds(props.meeting.slot);
    if (body && width) {
      const x = (body.left + body.right) / 2 - viewport.left;
      const margin = Math.min(width / 2, (speech.value?.offsetWidth ?? 0) / 2 + 14);
      anchor.value = { '--bubble-x': px(clamp(x, margin, width - margin)), '--actor-x': px(x),
        '--actor-y': px(body.top - viewport.top) };
      return;
    }
  }
  anchor.value = undefined;
}
function inspect(person: Sighting) {
  if (targets.value.some(target => target.person === person)) emit('inspect', person.id, person.slot);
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
  if (candidates.value.length || props.meeting || targets.value.length || anchor.value) positionTargets(el);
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
watch([position, illustration, size, speech, candidates, () => props.meeting], frame, { flush: 'post' });
onBeforeUnmount(() => {
  observer?.disconnect();
  motion?.removeEventListener?.('change', updateMotion);
});
</script>

<template>
  <div class="travel-stage" :style="anchor">
    <svg ref="svg" class="travel-illustration" aria-hidden="true" focusable="false"
      :data-campus="scene.campus?.from.school" :data-traveler="scene.actor" :data-shot="shot.name" :data-mode="scene.mode"
      :viewBox="box" preserveAspectRatio="xMidYMid slice" v-html="illustration" />
    <button v-for="{ person, style } in targets" :key="person.slot" class="travel-target" type="button"
      :aria-label="'看看' + person.name" :data-travel-meet="person.id" :data-prompt="spotlight?.slot === person.slot ? '' : undefined"
      :style="style" @click="inspect(person)"><span aria-hidden="true">{{ person.name }} <b>•••</b></span></button>
    <div v-if="meeting?.voice && anchor" ref="speech" class="travel-call" role="status">{{ meeting.voice }}</div>
  </div>
</template>
