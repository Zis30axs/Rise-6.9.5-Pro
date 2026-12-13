<script setup lang="ts">
import { computed } from 'vue';
import { clamp, type MapSheet } from './maps';

const props = defineProps<{
  sheet: MapSheet; day: boolean; scale: number; showBuildings: boolean; showRail: boolean;
}>();

const colors = computed<Record<string, string>>(() => props.day ? {
  land: props.sheet.base || '#e9edf3', water: props.sheet.water || '#9bcfec', coast: '#86c0de',
  park: '#bfdfc0', outside: '#efe6d1', block: '#dce1eb', border: '#93a0b0',
  minor: '#fdfefe', road: '#fffffd', roadEdge: '#c9d0da', major: '#ffe6a0', majorEdge: '#dfc585',
  railEdge: '#f3f5f9', rail: '#8c97a8', sleeper: '#f9fcff',
} : {
  land: '#253446', water: '#112941', coast: '#365372',
  park: '#245448', outside: '#2e3b49', block: '#3d5065', border: '#8297ab',
  minor: '#475b70', road: '#697d94', roadEdge: '#1a2a39', major: '#cb9c57', majorEdge: '#594731',
  railEdge: '#253244', rail: '#93a2bb', sleeper: '#495776',
});
const strokes = computed(() => {
  const k = clamp(props.scale ** .6, .38, 2.1);
  return {
    minor: clamp(1.95 * k, .67, 4.1), road: clamp(4.9 * k, 1.6, 9),
    major: clamp(7.6 * k, 3.1, 13.4), rail: clamp(3.6 * k, 2.2, 5.8),
    opacity: clamp(k * 1.35, .48, .94),
  };
});
const layers = computed(() => props.sheet.atlasLayers?.filter(layer =>
  (layer.type !== 'block' || props.showBuildings) && (layer.type !== 'rail' || props.showRail)
));
</script>
<template>
  <!-- Preserve paint order, including river islands, parks inside courtyards and rail crossings. -->
  <g data-atlas-layers pointer-events="none" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <rect :x="sheet.bounds[0]" :y="sheet.bounds[1]" :width="sheet.bounds[2] - sheet.bounds[0]"
          :height="sheet.bounds[3] - sheet.bounds[1]" :fill="colors.land" />
    <g v-for="(layer, i) in layers" :key="i" :data-atlas-layer="layer.type">
      <template v-if="layer.type === 'road' || layer.type === 'major'">
        <path :d="layer.d" :stroke="colors[layer.type + 'Edge']" vector-effect="non-scaling-stroke"
              :stroke-width="strokes[layer.type] + (layer.type === 'major' ? 1.5 : .8)" />
        <path :d="layer.d" :stroke="day && layer.color || colors[layer.type]"
              :stroke-width="strokes[layer.type]" vector-effect="non-scaling-stroke" />
      </template>
      <path v-else-if="layer.type === 'minor'" :d="layer.d" :stroke="day && layer.color || colors.minor"
            :stroke-width="strokes.minor" vector-effect="non-scaling-stroke" />
      <g v-else-if="layer.type === 'rail'" stroke-linecap="butt">
        <path :d="layer.d" :stroke="colors.railEdge" :stroke-width="strokes.rail + 1.2" vector-effect="non-scaling-stroke" />
        <path :d="layer.d" :stroke="day && layer.color || colors.rail" :stroke-width="strokes.rail" vector-effect="non-scaling-stroke" />
        <path :d="layer.d" :stroke="colors.sleeper" :stroke-width="strokes.rail * .55" vector-effect="non-scaling-stroke"
              :stroke-dasharray="strokes.rail * 1.95 + ' ' + strokes.rail * 1.5" />
      </g>
      <path v-else-if="layer.type === 'border'" :d="layer.d" :stroke="day && layer.color || colors.border"
            stroke-width="1.35" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" />
      <path v-else-if="layer.type === 'waterline'" :d="layer.d" :stroke="colors.water" :stroke-width="layer.width || 6" />
      <path v-else :d="layer.d" :fill="day && layer.color || colors[layer.type] || colors.land"
            :fill-rule="layer.rule || 'nonzero'" :opacity="layer.type === 'block' ? strokes.opacity : 1"
            :stroke="layer.type === 'water' ? colors.coast : 'none'" stroke-width="1.4"
            paint-order="stroke fill" vector-effect="non-scaling-stroke" />
    </g>
  </g>
</template>
