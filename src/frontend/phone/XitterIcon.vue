<script setup lang="ts">
const paths={
  bell:'M11 3V2h2v1a6 6 0 0 1 5 6v3c0 3 1.5 4.5 2 5v1H4v-1c.5-.5 2-2 2-5V9a6 6 0 0 1 5-6 M9.5 20a3 3 0 0 0 5 0',
  image:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 16l5-5 6 6m-2-2 4-4 5 5M14 8h.1',
  close:'M5 5l14 14M5 19 19 5',
  forward:'M7 17 17 7M7 7h10v10',
  check:'M5 12l4 4L19 6',
  plus:'M4 12h16M12 4v16',
  globe:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M3 12h18 M12 3a14 14 0 0 0 0 18 14 14 0 0 0 0-18',
  back:'M15 4l-8 8 8 8',refresh:'M20 5v5h-5 M20 10a8 8 0 1 0 .1 4',home:'M3 11l9-8 9 8 M5 10v11h5v-7h4v7h5V10',search:'M16.5 16.5l5 5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',person:'M17 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M3 21v-2a9 6 0 0 1 18 0v2z',feather:'M3 22l12-14 M6 17C4 10 12 3 22 2c-1 7-5 15-13 16l3-5',heart:'M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-3 3-2 7 1 10l7 6 7-6c3-3 4-7 1-10z',comment:'M4 17a8 8 0 1 1 4 3l-5 2z'} as const;
defineProps<{name:keyof typeof paths}>();
</script>
<template><svg viewBox="0 0 24 24" class="xt-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name]"/></svg></template>
