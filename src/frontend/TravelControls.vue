<script setup lang="ts">
import { computed } from 'vue';
import type { TravelSpeed } from './travel-art/shots';

const props = defineProps<{ speed: TravelSpeed }>();
const emit = defineEmits<{ speed: [value: TravelSpeed]; skip: [] }>();
const next = computed(() => props.speed === 1 ? 2 : props.speed === 2 ? 4 : 1);
</script>

<template>
  <button type="button" :data-travel-speed="speed"
    :aria-label="'行程倍速：当前 ' + speed + ' 倍，切换到 ' + next + ' 倍'"
    :title="'切换到 ' + next + ' 倍速'" @click="emit('speed', next)">{{ speed }}×</button>
  <button type="button" data-skip-travel aria-label="跳过行程动画" @click="emit('skip')">
    跳过 <svg aria-hidden="true" width="15" height="13" viewBox="0 0 16 14" fill="currentColor"><path d="M1 1L8 7L1 13ZM8 1L15 7L8 13Z"/></svg>
  </button>
</template>
