<script setup lang="ts">
defineProps<{ name: string }>();
const paths: Record<string, string> = {
  brand: 'M12 2C10.7 9.3 9.3 10.7 2 12c7.3 1.3 8.7 2.7 10 10 1.3-7.3 2.7-8.7 10-10-7.3-1.3-8.7-2.7-10-10Zm4.5 2.6a8.5 8.5 0 0 1 3 3m-15 8.8a8.5 8.5 0 0 0 3 3',
  stars: 'M4 18.5 8 7l8 6 4-8M6 18.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm4-11.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm8 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm2-11v6m-3-3h6',
  badge: 'M8.5 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4.5M9 3h6v4H9zM5.5 16a3 3 0 0 1 5.5 0m-1-5a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM14 11h5m-5 4h4',
  stock: 'M3 3v17h18M6 15l5-6 4 3 6-8m-5 0h5v5',
  shop: 'M4 12v9h16v-9M5 3h14l3 6c0 4-5 4-5 0 0 4-5 4-5 0 0 4-5 4-5 0 0 4-5 4-5 0ZM9 21v-6h6v6',
  diamond: 'M12 2l8 10-8 10-8-10Z',
  moon: 'M20.8 14.6A9 9 0 0 1 9.4 3.2a9 9 0 1 0 11.4 11.4ZM17 2v7m-3.5-3.5h7',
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
