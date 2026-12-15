<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { INTERACTION_DURATION_MS } from './interaction-controller';
import { playTravel, type TravelSpeed } from './travel-art/shots';
import { travelSprite } from './travel-art/cast';
import type { TransitJourney } from './types';
import TransitProgress from './TransitProgress.vue';
import TravelControls from './TravelControls.vue';

const props = defineProps<{ journey: TransitJourney }>();
const emit = defineEmits<{ finished: [] }>();
const illustrated = computed(() => props.journey.scene && travelSprite(props.journey.scene.actor));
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
  if (illustrated.value && props.journey.scene) {
    dispose = playTravel(host, props.journey.scene.mode, {
      read: () => ({ speed: speed.value }),
      paint: position => { elapsed.value = position * 100; },
      finish,
    });
  } else {
    const timer = host.setTimeout(finish, INTERACTION_DURATION_MS + 350);
    dispose = () => host.clearTimeout(timer);
  }
});
onBeforeUnmount(() => { dispose?.(); dispose = undefined; });
</script>

<template>
  <aside ref="root" class="transit-arrival" :data-travel="illustrated ? journey.scene?.actor : undefined"
    role="status" :style="{ '--ride-duration': INTERACTION_DURATION_MS + 'ms' }">
    <TransitProgress :journey="journey" :elapsed="illustrated ? elapsed : undefined" />
    <div v-if="illustrated" class="travel-controls">
      <TravelControls :speed="speed" @speed="speed = $event" @skip="finish" />
    </div>
  </aside>
</template>
