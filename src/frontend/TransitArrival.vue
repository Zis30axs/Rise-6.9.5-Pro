<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { INTERACTION_DURATION_MS } from './interaction-controller';
import type { TransitJourney } from './types';
import TransitProgress from './TransitProgress.vue';

defineProps<{ journey: TransitJourney }>();
const emit = defineEmits<{ finished: [] }>();
let timer: ReturnType<typeof setTimeout>;
onMounted(() => { timer = setTimeout(() => emit('finished'), INTERACTION_DURATION_MS + 350); });
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <aside class="transit-arrival" role="status" :style="{ '--ride-duration': INTERACTION_DURATION_MS + 'ms' }">
    <TransitProgress :journey="journey" />
  </aside>
</template>
