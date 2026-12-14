<script setup lang="ts">
import cat from '../../assets/consumable-effects/dessert-cat.svg?raw';
import spring from '../../assets/consumable-effects/dessert-spring.svg?raw';
import type { DessertEffect } from './dessert-effect';

defineProps<{ variant: DessertEffect }>();
// This small vector is part of the UI and remains available without the media pack.
const svgImage = (source: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
const art = { cat: svgImage(cat), spring: svgImage(spring) };
</script>

<template>
  <img :src="art[variant]" :data-dessert-effect="variant" class="dessert-effect" alt=""
    width="512" height="512" />
</template>
