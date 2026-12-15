<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { WorldState } from './types';
import type { IndoorWalk, IndoorFrame } from './travel-art/indoor';
import IndoorFigure from './IndoorFigure.vue';

const props = defineProps<{
  walk: IndoorWalk;
  frame: IndoorFrame;
  extent: number[];
  state?: WorldState;
}>();
const svg = ref<SVGSVGElement>();
const height = computed(() => Math.min(58, (props.extent[0] + 30) * .145, props.frame.point.y + 12));
const line = computed(() => props.frame.sheet.points.map(p => p.x + ',' + p.y).join(' '));
const target = computed(() => props.frame.sheet.points.at(-1)!);
// The same clock drives the footsteps, translation and floor cut. No loops in
// the background, and no footsteps while the player is stationary on a landing.
const phase = computed(() => props.frame.walked * .011);
function seek() {
  svg.value?.pauseAnimations?.();
  svg.value?.setCurrentTime?.(phase.value);
}
onMounted(seek);
watch(phase, seek, { flush: 'post' });
</script>

<template>
  <svg ref="svg" class="floor-walker" aria-hidden="true" :data-actor="walk.actor" :data-level="frame.sheet.level"
       :data-arrived="frame.arrived" :viewBox="[-15, -14, extent[0]+30, extent[1]+48].join(' ')">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <polyline :points="line" stroke="#fffcf4" stroke-width="5" opacity=".92"/>
      <polyline :points="line" stroke="#57726d" stroke-width="2.7" stroke-dasharray="1 5"/>
      <polyline :points="line" stroke="#1d7460" stroke-width="2.6" :stroke-dasharray="frame.walked + ' ' + (frame.distance + 2)"/>
    </g>
    <g :transform="'translate('+target.x+' '+target.y+')'">
      <circle r="10" fill="#38745e" opacity=".19"/>
      <circle r="5.5" stroke="#fffdf7" stroke-width="2" fill="#28725b"/>
      <path d="M-2 0l1.5 1.5 3-3" stroke="#fffdf7" stroke-width="1.3" fill="none"/>
    </g>
    <g data-floor-traveler :transform="'translate('+frame.point.x+' '+frame.point.y+')'" :opacity="frame.opacity">
      <ellipse rx="12" ry="3.1" fill="#3b352c" opacity=".25"/>
      <IndoorFigure :actor="walk.actor" :height="height" :state="state" :phase="phase" :arrived="frame.arrived" :facing="frame.facing"/>
    </g>
  </svg>
</template>
