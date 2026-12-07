<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { INTERACTION_DURATION_MS } from './interaction-controller';
import type { TramJourney } from './types';
import TramProgress from './TramProgress.vue';

defineProps<{ journey: TramJourney }>();
const emit = defineEmits<{ finished: [] }>();
let timer: ReturnType<typeof setTimeout>;
onMounted(() => { timer = setTimeout(() => emit('finished'), INTERACTION_DURATION_MS + 350); });
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <aside class="tram-arrival" role="status" :style="{ '--ride-duration': INTERACTION_DURATION_MS + 'ms' }">
    <TramProgress :journey="journey" />
  </aside>
</template>
