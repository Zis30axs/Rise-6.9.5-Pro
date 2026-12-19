<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { playTravel, type TravelSpeed } from './travel-art/shots';
import HomeFloorPlan from './HomeFloorPlan.vue';
import type { TransitJourney, WorldState } from './types';
import TransitProgress from './TransitProgress.vue';
import TravelControls from './TravelControls.vue';

const props = defineProps<{ journey: TransitJourney; state?: WorldState }>();
const emit = defineEmits<{ finished: [] }>();
const threshold = shallowRef<TransitJourney['indoor']>();
const indoor = computed(() => props.journey.indoor ?? threshold.value);
const scene = computed(() => indoor.value ? undefined : props.journey.scene);
const root = ref<HTMLElement>();
const speed = ref<TravelSpeed>(1);
const elapsed = ref(0);
let dispose: (() => void) | undefined;
function finish() {
  if (!dispose) return;
  dispose();
  dispose = undefined;
  emit('finished');
}
onMounted(() => {
  const host = root.value!.ownerDocument.defaultView!;
  const playback = props.journey.indoor ?? props.journey.scene?.mode;
  if (!playback) { emit('finished'); return; }
  dispose = playTravel(host, playback, {
    read: () => ({ speed: speed.value }),
    paint: (position, inside) => { threshold.value = inside; elapsed.value = position * 100; },
    finish,
  }, props.journey.scene);
});
onBeforeUnmount(() => { dispose?.(); dispose = undefined; });
</script>

<template>
  <aside ref="root" class="transit-arrival" :data-indoor="indoor?.actor" :data-travel="scene?.actor"
    role="status">
    <HomeFloorPlan v-if="indoor" :room-id="indoor.rooms[0]" :busy="true"
      :walk="indoor" :elapsed="elapsed" :state="state" :protagonist="indoor.actor">
      <template #controls>
        <TravelControls :speed="speed" @speed="speed = $event" @skip="finish" />
      </template>
    </HomeFloorPlan>
    <TransitProgress v-else-if="scene" :scene="scene" :journey="journey" :elapsed="elapsed" />
    <div v-if="scene" class="travel-controls">
      <TravelControls :speed="speed" @speed="speed = $event" @skip="finish" />
    </div>
  </aside>
</template>
