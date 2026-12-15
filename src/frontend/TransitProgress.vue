<script setup lang="ts">
import { computed, useId } from 'vue';
import TravelScene from './TravelScene.vue';
import { vehicleLabels } from './travel-art/route';
import { travelSprite } from './travel-art/cast';
import { dayPhase } from '../runtime/day-phase';
import type { Sighting } from './travel-art/encounters';
import type { TransitJourney } from './types';
import tramCar from './art/tram-car.svg?raw';
import cityBus from './art/city-bus.svg?raw';
import busStreet from './art/bus-street.svg?raw';

const props = defineProps<{
  journey: TransitJourney;
  progress?: number;
  elapsed?: number;
  spotlight?: Sighting;
  meeting?: Sighting;
}>();
const emit = defineEmits<{ inspect: [id: string] }>();
// A queued arrival may coexist with the interaction bar. Give each SVG its own paint servers.
const sprite = computed(() => props.journey.scene && travelSprite(props.journey.scene.actor));
const paintPrefix = useId() + '-uc-';
const car = computed(() => (props.journey.kind === 'bus' ? cityBus : tramCar).replaceAll('uc-', paintPrefix));
const rain = computed(() => props.journey.weather === 'rain' || props.journey.weather === 'storm');
</script>

<template>
  <div class="transit-progress" :class="{ 'transit-arriving': progress === undefined }"
    :data-vehicle="journey.kind" :data-time="dayPhase(journey.departureHour)" :data-rain="rain" :style="{ '--trip-position': (progress ?? 0) + '%' }"
    :role="progress === undefined ? 'img' : sprite ? 'group' : 'progressbar'" :aria-label="`${vehicleLabels[journey.kind]}：${journey.from}至${journey.to}${journey.via ? '，经' + journey.via : ''}`"
    :aria-valuemin="sprite || progress === undefined ? undefined : 0" :aria-valuemax="sprite || progress === undefined ? undefined : 100"
    :aria-valuenow="sprite ? undefined : progress" :data-interaction-progress="progress === undefined ? undefined : ''">
    <template v-if="journey.scene && sprite">
      <TravelScene :scene="journey.scene" :sprite="sprite" :elapsed="elapsed" :spotlight="spotlight" :meeting="meeting" @inspect="emit('inspect', $event)" />
      <div class="travel-line" :role="progress === undefined ? undefined : 'progressbar'" aria-label="行程进度" :aria-valuenow="progress"><div class="transit-travelled"></div></div>
    </template>
    <div v-else-if="journey.kind === 'bus' || journey.kind === 'tram'" class="transit-platform" aria-hidden="true">
      <div v-if="journey.kind === 'bus'" class="bus-street" v-html="busStreet" />
      <div class="transit-distance"><div class="transit-travelled"></div></div>
      <div class="transit-runway"><span class="transit-car" v-html="car" /></div>
    </div>
    <div v-else class="travel-line" aria-hidden="true"><div class="transit-travelled"></div></div>
    <div class="transit-stations" aria-hidden="true"><span>{{ journey.from }}</span><small v-if="journey.via">经{{ journey.via }}</small><span>{{ journey.to }}</span></div>
  </div>
</template>
