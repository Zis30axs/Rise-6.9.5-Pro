<script setup lang="ts">
import { computed } from 'vue';
import DecisionsPanel from './DecisionsPanel.vue';
import { formatGameNumber } from './format-game-number';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{
  model: ShellModel;
  actions: ShellActions;
}>();
const emit = defineEmits<{ close: [] }>();

const actor = computed(() => activeProtagonist(props.model.state));
</script>

<template>
  <section class="uc-route-view" data-route-panel aria-label="日常决议">
    <header class="pn-head">
      <h2>日常决议</h2>
      <span class="pn-sub">{{ protagonistName(model.state, actor) }}</span>
      <div class="pn-sp"></div>
      <span class="chip-energy" title="当前精力">
        <svg class="uc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor" stroke="none" /></svg>
        <span>{{ formatGameNumber(model.state.player.energy) }}</span>
      </span>
      <button type="button" class="pn-close" aria-label="关闭日常决议窗口" @click="emit('close')">×</button>
    </header>

    <div class="pn-body">
      <DecisionsPanel :model="model" :actions="actions" />
    </div>
  </section>
</template>
