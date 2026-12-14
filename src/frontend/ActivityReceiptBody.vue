<script setup lang="ts">
import type { ReceiptContent } from './activity-receipt';
import ConsumableEffect from './ConsumableEffect.vue';

defineProps<{ receipt: ReceiptContent; detailsOpen?: boolean; hideConsumableEffect?: boolean }>();
</script>

<template>
  <template v-if="typeof receipt === 'string'">{{ receipt }}</template>
  <template v-else>
    <strong class="activity-receipt-title" data-receipt-title>{{ receipt.title }}</strong>
    <span v-if="receipt.chips.length" class="activity-receipt-chips" data-receipt-chips>
      <span v-for="chip in receipt.chips" :key="chip.label" class="activity-receipt-chip" :data-tone="chip.tone">{{ chip.label }} {{ chip.text }}</span>
    </span>
    <img v-if="receipt.illustration" class="activity-receipt-cg" data-activity-receipt-cg
      :src="receipt.illustration" alt="" width="896" height="504" decoding="async" />
    <ConsumableEffect v-if="receipt.consumableEffect && !hideConsumableEffect" :variant="receipt.consumableEffect" />
    <details v-if="receipt.details.length" :open="detailsOpen" class="activity-receipt-details" data-receipt-details>
      <summary>详情</summary>
      <span v-for="(line, index) in receipt.details" :key="index">{{ line }}</span>
    </details>
  </template>
</template>
