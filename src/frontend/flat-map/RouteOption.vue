<script setup lang="ts">
import { formatGameNumber } from '../format-game-number';
import { pinPaths } from './tokyo-art';

const paths = {
  bus: 'M5 18V6q0-3 7-3t7 3v12H5Zm0-6h14M5 7h14M8 15h1m6 0h1M7 18v3m10-3v3',
  rail: pinPaths.rail,
  walk: 'M15.8 4a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 1 1 3.6 0ZM5 12l2-3 5-1.8 3.5 4.4 3.5 1M12 7.2l-2.1 6L15 16l1 5M9.9 13.2 8 18l-4 2',
  bike: 'M9 16a3.6 3.6 0 1 1-7.2 0A3.6 3.6 0 1 1 9 16Zm13.2 0a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0ZM5.4 16 9 9h7L12 16H5.4ZM12 16 8 6H6m12.6 10L15 4h3',
  transfer: 'M3 7h17l-4-4m4 4-4 4M21 17H4l4-4m-4 4 4 4',
  route: 'M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM15 6H8a3 3 0 0 0 0 6h8a3 3 0 0 1 0 6H9',
};
defineProps<{
  icon: keyof typeof paths;
  method: string;
  label: string;
  trip: { minutes: number; energy: number; fare: number; blocked: string; regularTraining?: boolean };
  mode?: 'transfer' | 'walk' | 'bike' | 'tram';
  busy: boolean;
  via?: string[];
  scheduled?: boolean;
}>();
defineEmits<{ go: [] }>();
</script>

<template>
  <div class="fm-option" :data-mode="mode || 'direct'" :title="trip.blocked || undefined">
    <svg class="fm-mode-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
      <path :d="paths[icon]" />
    </svg>
    <div class="fm-estimate">
      <div class="fm-mode-line">
        <span :data-trip-method="scheduled ? '' : undefined">{{ method }}</span>
        <strong v-if="!trip.blocked">{{ trip.minutes }} <span>分钟</span></strong>
      </div>
      <div v-if="trip.blocked" class="fm-unavailable">
        <template v-if="trip.blocked === '精力不足'">需精力 {{ formatGameNumber(trip.energy) }} · </template>{{ trip.blocked }}
      </div>
      <div v-else class="fm-costs">
        <span>{{ trip.fare ? '¥' + trip.fare : '不花钱' }}</span>
        <span>{{ trip.energy ? '精力 −' + formatGameNumber(trip.energy) : '不耗精力' }}</span>
        <span v-if="trip.regularTraining">规律训练</span>
        <slot />
      </div>
    </div>
    <button class="fm-go" type="button" :class="mode && 'fm-' + mode"
      :data-quick-transfer="mode === 'transfer' ? '' : undefined" :data-walk="mode === 'walk' ? '' : undefined"
      :data-tram="mode === 'tram' ? '' : undefined" :data-bike="mode === 'bike' ? '' : undefined"
      :disabled="!!trip.blocked || busy" @click="$emit('go')">
      {{ label }}
      <svg v-if="!trip.blocked" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round"
        stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M2 8h11M8 3l5 5-5 5" /></svg>
    </button>
    <p v-if="via?.length" class="fm-transfer-via" data-transfer-via>经{{ via.join(' → ') }}</p>
  </div>
</template>
