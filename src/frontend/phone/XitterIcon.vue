<script setup lang="ts">
const paths={back:'M15 4l-8 8 8 8',refresh:'M20 5v5h-5 M20 10a8 8 0 1 0 .1 4',home:'M3 11l9-8 9 8 M5 10v11h5v-7h4v7h5V10',search:'M16.5 16.5l5 5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',person:'M17 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M3 21v-2a9 6 0 0 1 18 0v2z',feather:'M3 22l12-14 M6 17C4 10 12 3 22 2c-1 7-5 15-13 16l3-5',heart:'M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-3 3-2 7 1 10l7 6 7-6c3-3 4-7 1-10z',comment:'M4 17a8 8 0 1 1 4 3l-5 2z'} as const;
defineProps<{name:keyof typeof paths}>();
</script>
<template><svg viewBox="0 0 24 24" class="xt-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name]"/></svg></template>
