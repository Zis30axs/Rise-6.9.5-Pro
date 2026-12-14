<script setup lang="ts">
import cat from '../../assets/consumable-effects/dessert-cat.svg?raw';
import spring from '../../assets/consumable-effects/dessert-spring.svg?raw';
import tea from '../../assets/consumable-effects/drink-tea.svg?raw';
import meal from '../../assets/consumable-effects/eat-meal.svg?raw';
import type { ConsumableEffect } from './consumable-effect';

defineProps<{ variant: ConsumableEffect }>();
// These small vectors are part of the UI and remain available without the media pack.
const svgImage = (source: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
const art = { cat: svgImage(cat), spring: svgImage(spring), tea: svgImage(tea), meal: svgImage(meal) };
</script>

<template>
  <img :src="art[variant]" :data-consumable-effect="variant"
    :data-dessert-effect="variant === 'cat' || variant === 'spring' ? variant : undefined" class="consumable-effect" alt=""
    width="512" height="512" />
</template>
