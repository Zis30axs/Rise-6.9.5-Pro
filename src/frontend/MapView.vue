<script setup lang="ts">
import { computed, inject, watch } from 'vue';
import FlatMap from './flat-map/FlatMap.vue';
import { mapMode, watchSandboxPack } from './flat-map/preference';
import { sandboxCacheKey } from './sandbox-cache';
import { SandboxMap } from './sandbox-loader';
import type { ShellModel, ShellActions } from './types';
import style from './flat-map/map.css?inline';
import { isLondonLocation } from '../runtime/london';
import { isMoscowLocation } from '../runtime/moscow';

const props = defineProps<{
  model: ShellModel;
  actions: ShellActions;
  tokyoOnly?: boolean;
  refreshToken?: number;
  closable?: boolean;
}>();
const emit = defineEmits<{ travelled: []; close: []; transit: [] }>();
watchSandboxPack();
const cache = inject(sandboxCacheKey, undefined);
// These destinations have an interactive 2D atlas and no 3D sandbox.
const effectiveMode = computed(() => isLondonLocation(props.model.state.locationId) || isMoscowLocation(props.model.state.locationId) ? '2d' : mapMode.value);
// The old component parks its scene during unmount. Clear it after Vue swaps branches.
watch(effectiveMode, v => { if (v === '2d') cache?.clear(); }, { flush: 'post' });
</script>
<template>
  <section class="uc-map-view" :data-map-view="effectiveMode">
    <component :is="'style'">{{ style }}</component>
    <FlatMap
      v-if="effectiveMode === '2d'"
      v-bind="props"
      @travelled="emit('travelled')"
      @close="emit('close')"
      @transit="emit('transit')"
    />
    <SandboxMap
      v-else
      v-bind="props"
      @travelled="emit('travelled')"
      @close="emit('close')"
      @transit="emit('transit')"
    />
  </section>
</template>
