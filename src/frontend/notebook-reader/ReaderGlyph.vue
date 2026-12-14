<script setup lang="ts">
import { computed } from 'vue';
const props = defineProps<{ name: string }>();
const paths: Record<string, string> = {
  book:'M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 3v18m3-11 6-2m-5 6 5-1M2 8h3m-3 8h3',
  star:'m12 3 2.9 5.9 6.6 1-4.8 4.6 1.2 6.5-5.9-3.1L6.1 21l1.2-6.5-4.8-4.6 6.6-1Z',
  search:'M20 20l-4.7-4.7M17.5 10.5A7 7 0 1 1 3.5 10.5a7 7 0 0 1 14 0Z',
  close:'M6 6l12 12M6 18 18 6', down:'m6 9 6 6 6-6', prev:'m15 5-7 7 7 7', next:'m9 5 7 7-7 7', list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
  pen:'m4 20 1.1-5.1L16 4a2.86 2.86 0 0 1 4 4L9 19Zm10-14 4 4M5 15l4 4', flip:'M18.5 9.5H21V5M21 9.5A9 6.5 0 0 0 3 10M5.5 14.5H3V19m0-4.5A9 6.5 0 0 0 21 14m-9-6v8',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  cloud:'M6.5 18A4.5 4.5 0 1 1 7 9.1a6.5 6.5 0 0 1 12.7 1.7A3.75 3.75 0 0 1 19 18Z',
  rain:'M6.5 14A3.5 3.5 0 1 1 7 7a5.5 5.5 0 0 1 11.6 1.7A2.6 2.6 0 0 1 18 14ZM7 17l-2 4m8-4-2 4m8-4-2 4',
  sunCloud:'M20 9V7m-4.4-1.5 1.2-1.7M10.5 1v2M4 4l1.4 1.4M1 10h2m2.3 2a5.5 5.5 0 1 1 10.5-2M8 20a4 4 0 1 1 1-7.9 5.5 5.5 0 0 1 10.8 1.8A3.1 3.1 0 0 1 19 20Z',
  maxim:'M8 4H4v4m12-4h4v4m0 8v4h-4m-8 0H4v-4', min:'M8 4v4H4m16 0h-4V4m0 16v-4h4m-16 0h4v4',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14', mute:'M3 9h4l5-5v16l-5-5H3Zm13 1 5 5m0-5-5 5',
  pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.4 10a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 1 1 4.8 0Z',
  pause:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM10 8.5v7m4-7v7', play:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM10 8.5l6 3.5-6 3.5Z',
  clip:'M16 6a4 4 0 0 1 6 5.2l-9.3 10a5 5 0 0 1-7.2-6.8l8.4-9a3 3 0 0 1 4.4 4L10 18',
  check:'m4 12 5 5L20 6',
  soyo:'M3 9q9-2 15 0l-1 3q-1 5-7 5t-7-8Zm15 1q4-2 4 1t-5 3M2 18q8 3 18 0M8 7q-4-3 0-6m4 6q-2-2 0-4M8 13q2-2 3 0 1-2 2-1t-2 3Z',
  sakiko:'m7 16 .5-10 13-3-1 11M8 9l12-3M7 16c0-2-6-.5-6 2s6 .5 6-2Zm12-2c0-2-6-.5-6 2s6 .5 6-2ZM22 17v5m-2.5-2.5h5',
  emma:'m2 10 20-7-7 18-5-6-2 4-1-6Zm5 3L22 3 10 15m-2 4 4-3M3 17l2-2m-1 7 3-3',
  renako:'M6 9Q4 1 10 7Q14 6 16 7Q21 2 20 10Q23 21 13 21T6 9Zm4 4v1m7-2v1m-6 3q2 2 3 0 1 2 3 0M2 13l5 2m-5 3 5-1m12-1 4-2m-4 4 4 1',
  spark:'m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2Z',
};
const path = computed(() => paths[props.name] ?? paths.spark);
</script>
<template><svg class="nr-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path :d="path" pathLength="1" /></svg></template>
