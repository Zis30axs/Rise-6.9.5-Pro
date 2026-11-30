<script setup lang="ts">
import { computed } from 'vue';
import { switchEase, type ProtagonistSwitchPhase, type SwitchEndpoint } from '../protagonist-switch';
import { positionOf, sheets, type Region } from './maps';
import MapLayers from './MapLayers.vue';

const props = defineProps<{
  source: SwitchEndpoint;
  target: SwitchEndpoint;
  phase: ProtagonistSwitchPhase;
  progress: number;
  committed: boolean;
}>();

// The flat map uses its own authored pins, not the 3D camera's scene coordinates.
function locate(endpoint: SwitchEndpoint) {
  return positionOf(endpoint.interior?.roomId ?? '') ?? positionOf(endpoint.locationId);
}
const from = computed(() => locate(props.source));
const to = computed(() => locate(props.target));
const crossRegion = computed(() => from.value?.region !== to.value?.region);
function atlasPin(region?: Region) {
  // The airport has a detailed local sheet but shares Paris's world pin.
  return sheets.world.pins.find(p => p.kind === 'region' && p.id === (region === 'cdg' ? 'paris' : region));
}
const atlasFrom = computed(() => atlasPin(from.value?.region));
const atlasTo = computed(() => atlasPin(to.value?.region));

const altitude = computed(() => props.phase === 'ascent' ? switchEase(props.progress)
  : props.phase === 'descent' ? 1 - switchEase(props.progress) : props.phase === 'fade' ? 0 : 1);
const travel = computed(() => props.phase === 'traverse' ? switchEase(props.progress) : Number(props.committed));
const atlasOpacity = computed(() => crossRegion.value ? switchEase((altitude.value - .65) / .35) : 0);

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type Point = { x: number; y: number };
function frame(region: Region, start: Point | undefined, end: Point | undefined, t: number, span: number) {
  const sheet = sheets[region];
  const [left, top, right, bottom] = sheet.bounds;
  const center = { x: (left + right) / 2, y: (top + bottom) / 2 };
  const x = mix((start ?? center).x, (end ?? center).x, t);
  const y = mix((start ?? center).y, (end ?? center).y, t);
  const w = (right - left) * span, h = (bottom - top) * span;
  return { region, sheet, viewBox: `${x - w / 2} ${y - h / 2} ${w} ${h}`, radius: Math.min(w, h) * .012,
    pins: [start, end].filter((p, i): p is Point => !!p && (i === 0 || p !== start)) };
}

const local = computed(() => {
  const here = props.committed ? to.value : from.value;
  const region = here?.region ?? 'world';
  const span = mix(.15, .55, altitude.value);
  return crossRegion.value ? frame(region, here?.pin, here?.pin, 0, span)
    : frame(region, from.value?.pin, to.value?.pin, travel.value, span);
});
// Cross-sheet coordinates aren't comparable. Travel on the atlas, then blend
// back into the destination's street map as the existing overlay descends.
const atlas = computed(() => frame('world', atlasFrom.value, atlasTo.value, travel.value, .48));
const layers = computed(() => [
  ...(atlasOpacity.value < 1 ? [{ view: local.value, opacity: 1, key: 'local' }] : []),
  ...(atlasOpacity.value > 0 ? [{ view: atlas.value, opacity: atlasOpacity.value, key: 'atlas' }] : []),
]);
</script>

<template>
  <div class="switch-flat-map" aria-hidden="true">
    <svg v-for="{ view, opacity, key } in layers" :key="key" :data-switch-region="view.region"
      :viewBox="view.viewBox" preserveAspectRatio="xMidYMid slice" :style="{ opacity }">
      <MapLayers :sheet="view.sheet" />
      <circle v-for="(pin, i) in view.pins" :key="i" :cx="pin.x" :cy="pin.y" :r="view.radius"
        fill="#7fe8d7" stroke="#fff" vector-effect="non-scaling-stroke" />
    </svg>
  </div>
</template>
