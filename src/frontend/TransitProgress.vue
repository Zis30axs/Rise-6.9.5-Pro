<script setup lang="ts">
import { computed } from 'vue';
import TravelScene from './TravelScene.vue';
import { vehicleLabels } from './travel-art/route';
import { travelSprite } from './travel-art/cast';
import type { Slot } from './travel-art/residents';
import { dayPhase } from '../runtime/day-phase';
import type { Meeting, Sighting } from './travel-art/encounters';
import type { TransitJourney } from './types';

const props = defineProps<{
  journey: TransitJourney;
  scene: NonNullable<TransitJourney['scene']>;
  progress?: number;
  elapsed: number;
  sightings?: readonly Sighting[];
  spotlight?: Sighting;
  meeting?: Meeting;
}>();
const emit = defineEmits<{ inspect: [id: string, slot: Slot] }>();
const sprite = computed(() => travelSprite(props.scene.actor));
const rain = computed(() => props.journey.weather === 'rain' || props.journey.weather === 'storm');
</script>

<template>
  <div class="transit-progress" :data-vehicle="journey.kind" :data-time="dayPhase(journey.departureHour)" :data-rain="rain"
    :role="progress === undefined ? 'img' : 'group'" :data-interaction-progress="progress === undefined ? undefined : ''"
    :aria-label="`${vehicleLabels[journey.kind]}：${journey.from}至${journey.to}${journey.via ? '，经' + journey.via : ''}`">
    <TravelScene :scene="scene" :sprite="sprite" :elapsed="elapsed" :replay="progress === undefined"
      :sightings="sightings" :spotlight="spotlight" :meeting="meeting" @inspect="(id, slot) => emit('inspect', id, slot)" />
    <div class="travel-route">
      <div class="travel-stops">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 22C8 17 4 14 4 9a8 8 0 1 1 16 0c0 5-4 8-8 13Z"/><circle cx="12" cy="9" r="2.8"/></svg>
        <span>{{ scene.campus?.from.title ?? journey.from }}</span>
        <svg width="28" height="16" viewBox="0 0 28 16" aria-hidden="true"><path d="M1 8H26L19 2M26 8L19 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <strong>{{ scene.campus?.to.title ?? journey.to }}</strong>
      </div>
      <div class="travel-track" :role="progress === undefined ? undefined : 'progressbar'" aria-label="行程进度" :aria-valuenow="elapsed">
        <div class="transit-travelled" :style="{ width: elapsed + '%' }"></div>
      </div>
      <div class="travel-method">{{ vehicleLabels[journey.kind] }}<span v-if="scene.campus"> · {{ scene.campus.from.name }}</span><span v-else-if="journey.via"> · 经{{ journey.via }}</span></div>
    </div>
  </div>
</template>
