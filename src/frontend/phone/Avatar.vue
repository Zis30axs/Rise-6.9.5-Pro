<script setup lang="ts">
import { computed } from 'vue';
import { handsetImage } from './handset-media';
const props = defineProps<{ name: string; src?: string }>();
const image = computed(() => handsetImage(props.src));
const hue = computed(() => { let value = 0; for (const c of props.name) value = (value * 31 + c.charCodeAt(0)) % 360; return value; });
</script>
<!-- The initial is drawn by CSS so it never becomes part of a row's text. -->
<template><span class="hs-avatar" aria-hidden="true" :style="{ '--hue': hue }" :data-initial="image ? undefined : Array.from(name.trim())[0]"><img v-if="image" :src="image" alt=""></span></template>
