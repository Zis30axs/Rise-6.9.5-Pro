<script setup lang="ts">
import { computed, useId } from 'vue';
import TravelScene from './TravelScene.vue';
import { vehicleLabels } from './travel-art/route';
import { travelSprite } from './travel-art/cast';
import type { Slot } from './travel-art/residents';
import { dayPhase } from '../runtime/day-phase';
import type { Meeting, Sighting } from './travel-art/encounters';
import type { TransitJourney } from './types';
import tramCar from './art/tram-car.svg?raw';
import cityBus from './art/city-bus.svg?raw';
import busStreet from './art/bus-street.svg?raw';

const props = defineProps<{
  journey: TransitJourney;
  progress?: number;
  elapsed?: number;
  sightings?: readonly Sighting[];
  spotlight?: Sighting;
  meeting?: Meeting;
}>();
const emit = defineEmits<{ inspect: [id: string, slot: Slot] }>();
// A queued arrival may coexist with the interaction bar. Give each SVG its own paint servers.
const sprite = computed(() => props.journey.scene && travelSprite(props.journey.scene.actor));
const paintPrefix = useId() + '-uc-';
const car = computed(() => (props.journey.kind === 'bus' ? cityBus : tramCar).replaceAll('uc-', paintPrefix));
const rain = computed(() => props.journey.weather === 'rain' || props.journey.weather === 'storm');
</script>

<template>
  <div class="transit-progress" :class="{ 'transit-arriving': progress === undefined && !sprite }"
    :data-vehicle="journey.kind" :data-time="dayPhase(journey.departureHour)" :data-rain="rain" :style="{ '--trip-position': (progress ?? 0) + '%' }"
    :role="progress === undefined ? 'img' : sprite ? 'group' : 'progressbar'" :aria-label="`${vehicleLabels[journey.kind]}：${journey.from}至${journey.to}${journey.via ? '，经' + journey.via : ''}`"
    :aria-valuemin="sprite || progress === undefined ? undefined : 0" :aria-valuemax="sprite || progress === undefined ? undefined : 100"
    :aria-valuenow="sprite ? undefined : progress" :data-interaction-progress="progress === undefined ? undefined : ''">
    <template v-if="journey.scene && sprite">
      <TravelScene :scene="journey.scene" :sprite="sprite" :elapsed="elapsed ?? 0" :replay="progress === undefined"
        :sightings="sightings" :spotlight="spotlight" :meeting="meeting" @inspect="(id, slot) => emit('inspect', id, slot)" />
      <div class="travel-route">
        <div class="travel-stops">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 22C8 17 4 14 4 9a8 8 0 1 1 16 0c0 5-4 8-8 13Z"/><circle cx="12" cy="9" r="2.8"/></svg>
          <span>{{ journey.scene.campus?.from.title ?? journey.from }}</span>
          <svg width="28" height="16" viewBox="0 0 28 16" aria-hidden="true"><path d="M1 8H26L19 2M26 8L19 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <strong>{{ journey.scene.campus?.to.title ?? journey.to }}</strong>
        </div>
        <div class="travel-track" :role="progress === undefined ? undefined : 'progressbar'" aria-label="行程进度" :aria-valuenow="elapsed">
          <div class="transit-travelled" :style="{ width: elapsed === undefined ? undefined : elapsed + '%' }"></div>
        </div>
        <div class="travel-method">{{ vehicleLabels[journey.kind] }}<span v-if="journey.scene.campus"> · {{ journey.scene.campus.from.name }}</span><span v-else-if="journey.via"> · 经{{ journey.via }}</span></div>
      </div>
    </template>
    <div v-else-if="journey.kind === 'bus' || journey.kind === 'tram'" class="transit-platform" aria-hidden="true">
      <div v-if="journey.kind === 'bus'" class="bus-street" v-html="busStreet" />
      <div class="transit-distance"><div class="transit-travelled"></div></div>
      <div class="transit-runway"><span class="transit-car" v-html="car" /></div>
    </div>
    <div v-else class="travel-line" aria-hidden="true"><div class="transit-travelled"></div></div>
    <div v-if="!sprite" class="transit-stations" aria-hidden="true"><span>{{ journey.from }}</span><small v-if="journey.via">经{{ journey.via }}</small><span>{{ journey.to }}</span></div>
  </div>
</template>
