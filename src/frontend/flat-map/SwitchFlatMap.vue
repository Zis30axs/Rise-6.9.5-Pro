<script setup lang="ts">
import { computed } from 'vue';
import { switchEase, type ProtagonistSwitchPhase, type SwitchEndpoint } from '../protagonist-switch';
import { clamp, sheets, type MapSheet, type Region } from './maps';
import { positionOfMapPresence } from './presence';
import MapLayers from './MapLayers.vue';
import RegionalAnnotations from './RegionalAnnotations.vue';
import type { RegionalView } from './regional-layout';
import { tokyoAtlas } from './tokyo-atlas';
import TokyoStreetLayers from './TokyoStreetLayers.vue';
import TokyoAnnotations from './TokyoAnnotations.vue';
import mapStyle from './map.css?inline';

const props = defineProps<{
  source: SwitchEndpoint;
  target: SwitchEndpoint;
  phase: ProtagonistSwitchPhase;
  progress: number;
  committed: boolean;
  size: { width: number; height: number };
  day: boolean;
}>();

// Resolve rooms and doorways before projecting the resulting address. Native
// scene coordinates (including unmapped future addresses) aren't atlas points.
function streetPosition(endpoint: SwitchEndpoint) {
  const place = positionOfMapPresence(endpoint);
  if (place?.region !== 'tokyo') return place;
  const pin = tokyoAtlas().pins.find(p => p.id === place.pin.id && p.priority >= 0);
  return pin && { region: place.region, pin };
}
const from = computed(() => streetPosition(props.source));
const to = computed(() => streetPosition(props.target));
// Only two positive, distinct map matches justify a globe transition.
const crossRegion = computed(() => !!from.value && !!to.value && from.value.region !== to.value.region);
function atlasPin(region?: Region) {
  return sheets.world.pins.find(p => p.kind === 'region' && p.id === region);
}
const atlasFrom = computed(() => atlasPin(from.value?.region));
const atlasTo = computed(() => atlasPin(to.value?.region));

const altitude = computed(() => props.phase === 'ascent' ? switchEase(props.progress)
  : props.phase === 'descent' ? 1 - switchEase(props.progress) : props.phase === 'fade' ? 0 : 1);
const travel = computed(() => props.phase === 'traverse' ? switchEase(props.progress) : Number(props.committed));
const atlasOpacity = computed(() => crossRegion.value ? switchEase((altitude.value - .65) / .35) : 0);

const noHighlights = new Set<string>();
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type Point = { x: number; y: number };
function frame(region: Region, start: Point | undefined, end: Point | undefined, t: number, span: number) {
  const tokyo = region === 'tokyo';
  const sheet: MapSheet = tokyo ? tokyoAtlas() : sheets[region];
  const [left, top, right, bottom] = sheet.view || sheet.bounds;
  const center = { x: (left + right) / 2, y: (top + bottom) / 2 };
  const x = mix((start ?? center).x, (end ?? center).x, t);
  const y = mix((start ?? center).y, (end ?? center).y, t);
  const w = Math.max(1, props.size.width), h = Math.max(1, props.size.height);
  const sx = w / (right - left), sy = h / (bottom - top);
  // Keep the existing slice framing on other sheets. Tokyo fits the street
  // grid to the narrow side, so portrait screens still see the neighbourhood.
  const scale = tokyo ? clamp(Math.min(sx, sy) / span, .18, 3.2) : Math.max(sx, sy) / span;
  const width = w / scale, height = h / scale, x0 = x - width / 2, y0 = y - height / 2;
  // Streets use atlas units; annotations use screen pixels. No selectable
  // destinations or navigation controls in this decorative flyover.
  const camera: RegionalView = {
    sheet, pins: [], center: { x, y }, size: { w, h }, scale, zoom: 1 / span,
    chosen: '', here: '', origin: '', showPins: false, showLabels: true, showRail: !tokyo,
    controls: [[w / 2 - 32, h / 2 - 32, w / 2 + 32, h / 2 + 32], [w - 240, 0, w, 70], [0, h - 120, 220, h]],
  };
  return { region, sheet, camera, tokyo, day: tokyo && props.day,
    viewBox: `${x0} ${y0} ${width} ${height}`, labelTransform: `translate(${x0} ${y0}) scale(${1 / scale})`, radius: 9 / scale,
    pins: [start, end].filter((p, i): p is Point => !!p && (i === 0 || p !== start)) };
}

const local = computed(() => {
  const here = props.committed ? to.value : from.value;
  const region = here?.region ?? from.value?.region ?? to.value?.region ?? 'tokyo';
  const span = mix(.15, .55, altitude.value);
  return crossRegion.value ? frame(region, here?.pin, here?.pin, 0, span)
    : frame(region, (from.value ?? to.value)?.pin, (to.value ?? from.value)?.pin, travel.value, span);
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
  <div class="switch-flat-map" aria-hidden="true" inert>
    <component :is="'style'">{{ mapStyle }}</component>
    <svg v-for="{ view, opacity, key } in layers" :key="key" :data-switch-region="view.region"
      class="fm-regional" :class="{ 'fm-tokyo': view.tokyo }" :data-fm-theme="view.day ? 'day' : 'dark'"
      :viewBox="view.viewBox" preserveAspectRatio="xMidYMid slice"
      :style="{ opacity, background: view.tokyo ? (view.day ? '#e9ebef' : '#202d41') : undefined }">
      <TokyoStreetLayers v-if="view.tokyo" :view="view.camera" :day="view.day" :buildings="true" :rail="false" />
      <MapLayers v-else :sheet="view.sheet" :scale="view.camera.scale" />
      <g :transform="view.labelTransform">
        <TokyoAnnotations v-if="view.tokyo" :view="view.camera" :timed="noHighlights" :filtered="false" :tram="false" />
        <RegionalAnnotations v-else-if="view.sheet.atlasLayers" :view="view.camera" :timed="noHighlights" />
      </g>
      <circle v-for="(pin, i) in view.pins" :key="i" :cx="pin.x" :cy="pin.y" :r="view.radius"
        fill="#7fe8d7" stroke="#fff" vector-effect="non-scaling-stroke" />
    </svg>
  </div>
</template>
