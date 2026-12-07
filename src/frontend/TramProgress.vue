<script setup lang="ts">
import { computed } from 'vue';
import { dayPhase } from '../runtime/day-phase';
import type { TramJourney } from './types';
import tramCar from './art/tram-car.svg?raw';

const props = defineProps<{ journey: TramJourney; progress?: number }>();
const rain = computed(() => props.journey.weather === 'rain' || props.journey.weather === 'storm');
</script>

<template>
  <div class="tram-progress" :class="{ 'tram-arriving': progress === undefined }"
    :data-time="dayPhase(journey.departureHour)" :data-rain="rain" :style="{ '--trip-position': (progress ?? 0) + '%' }"
    :role="progress === undefined ? 'img' : 'progressbar'" :aria-label="`轻轨：${journey.from}至${journey.to}`"
    :aria-valuemin="progress === undefined ? undefined : 0" :aria-valuemax="progress === undefined ? undefined : 100"
    :aria-valuenow="progress" :data-interaction-progress="progress === undefined ? undefined : ''">
    <div class="tram-platform" aria-hidden="true">
      <div class="tram-distance"><div class="tram-travelled"></div></div>
      <div class="tram-runway"><span class="tram-car" v-html="tramCar" /></div>
    </div>
    <div class="tram-stations" aria-hidden="true"><span>{{ journey.from }}</span><span>{{ journey.to }}</span></div>
  </div>
</template>
