<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { INTERACTION_DURATION_MS } from './interaction-controller';
import { playTravel, type TravelSpeed } from './travel-art/shots';
import { travelSprite } from './travel-art/cast';
import HomeFloorPlan from './HomeFloorPlan.vue';
import type { TransitJourney, WorldState } from './types';
import TransitProgress from './TransitProgress.vue';
import TravelControls from './TravelControls.vue';

const props = defineProps<{ journey: TransitJourney; state?: WorldState }>();
const emit = defineEmits<{ finished: [] }>();
const threshold = shallowRef<TransitJourney['indoor']>();
const indoor = computed(() => props.journey.indoor ?? threshold.value);
const illustrated = computed(() => !threshold.value && props.journey.scene && travelSprite(props.journey.scene.actor));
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
  const playback = props.journey.indoor ?? (illustrated.value && props.journey.scene?.mode);
  if (playback) {
    dispose = playTravel(host, playback, {
      read: () => ({ speed: speed.value }),
      paint: (position, inside) => { threshold.value = inside; elapsed.value = position * 100; },
      finish,
    }, props.journey.scene);
  } else {
    const timer = host.setTimeout(finish, INTERACTION_DURATION_MS + 350);
    dispose = () => host.clearTimeout(timer);
  }
});
onBeforeUnmount(() => { dispose?.(); dispose = undefined; });
</script>

<template>
  <aside ref="root" class="transit-arrival" :data-indoor="indoor?.actor" :data-travel="illustrated ? journey.scene?.actor : undefined"
    role="status" :style="{ '--ride-duration': INTERACTION_DURATION_MS + 'ms' }">
    <HomeFloorPlan v-if="indoor" :room-id="indoor.rooms[0]" :busy="true"
      :walk="indoor" :elapsed="elapsed" :state="state" :protagonist="indoor.actor">
      <template #controls>
        <TravelControls :speed="speed" @speed="speed = $event" @skip="finish" />
      </template>
    </HomeFloorPlan>
    <TransitProgress v-else :journey="journey" :elapsed="illustrated ? elapsed : undefined" />
    <div v-if="illustrated" class="travel-controls">
      <TravelControls :speed="speed" @speed="speed = $event" @skip="finish" />
    </div>
  </aside>
</template>
