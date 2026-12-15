<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { INTERACTION_DURATION_MS } from './interaction-controller';
import { TRAVEL_DURATION_MS } from './travel-art/shots';
import { travelSprite } from './travel-art/cast';
import type { TransitJourney } from './types';
import TransitProgress from './TransitProgress.vue';

const props = defineProps<{ journey: TransitJourney }>();
const emit = defineEmits<{ finished: [] }>();
const illustrated = computed(() => props.journey.scene && travelSprite(props.journey.scene.actor));
const duration = computed(() => illustrated.value ? TRAVEL_DURATION_MS : INTERACTION_DURATION_MS);
let timer: ReturnType<typeof setTimeout>;
function finish() {
  clearTimeout(timer);
  emit('finished');
}
onMounted(() => { timer = setTimeout(finish, duration.value + 350); });
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <aside class="transit-arrival" :data-travel="illustrated ? journey.scene?.actor : undefined"
    role="status" :style="{ '--ride-duration': duration + 'ms' }">
    <TransitProgress :journey="journey" />
    <div v-if="illustrated" class="travel-controls"><button type="button" aria-label="跳过行程动画" @click="finish">跳过 »</button></div>
  </aside>
</template>
