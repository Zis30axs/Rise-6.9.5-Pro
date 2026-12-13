<script setup lang="ts">
defineProps<{ name: string }>();
const paths: Record<string, string> = {
  brand: 'M4 18V7l5 7 5-7v11M17 18h3M17 7h3m-3 5h3',
  pulse: 'M2 12h5l3-7 3.5 14 3-7H22',
  bag: 'M5 9h14l2 12H3L5 9Zm4 0V6a3 3 0 0 1 6 0v3',
  shirt: 'm8 4-5 3 2 5 3-1v9h8v-9l3 1 2-5-5-3a4 4 0 0 1-8 0Z',
  wallet: 'M20 9V5H5a2 2 0 0 0 0 4h16v11H5a2 2 0 0 1-2-2V7m18 6h-5v3h5',
  people: 'M15 11a3 3 0 1 0-6 0m9 6a6 6 0 0 0-12 0m-1-6a2 2 0 1 1 2-3M2 17a4 4 0 0 1 3-4m14-2a2 2 0 1 0-2-3m5 9a4 4 0 0 0-3-4',
  book: 'M5 4h14v16H5zM8 4v16m3-11h5m-5 4h5',
  settings: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',
  close: 'm6 6 12 12M18 6 6 18',
  down: 'm6 9 6 6 6-6',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  plus: 'M5 12h14m-7-7v14',
  pin: 'M12 21s6-5.6 6-11a6 6 0 1 0-12 0c0 5.4 6 11 6 11Z M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v5l3 2',
  spark: 'm12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z',
  route: 'M3 19h5l8-14h5m-4-2h4v4',
};
</script>

<template>
  <svg class="me-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>
