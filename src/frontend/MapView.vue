<script setup lang="ts">
import FlatMap from './flat-map/FlatMap.vue';
import type { ShellModel, ShellActions } from './types';
import type { MapBrowseMemory } from './flat-map/browse-memory';
import style from './flat-map/map.css?inline';

const props = defineProps<{
  model: ShellModel;
  actions: ShellActions;
  tokyoOnly?: boolean;
  viewMemory?: MapBrowseMemory;
  refreshToken?: number;
  closable?: boolean;
}>();
const emit = defineEmits<{ travelled: []; close: []; transit: []; hotel: []; estateActivity: [id: string] }>();
</script>
<template>
  <section class="uc-map-view" data-map-view="2d">
    <component :is="'style'">{{ style }}</component>
    <FlatMap
      v-bind="props"
      @hotel="emit('hotel')"
      @estate-activity="emit('estateActivity', $event)"
      @travelled="emit('travelled')"
      @close="emit('close')"
      @transit="emit('transit')"
    />
  </section>
</template>
