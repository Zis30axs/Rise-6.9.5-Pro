<script setup lang="ts">
const paths = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', up: 'M6 14l6-6 6 6', plus: 'M12 5v14M5 12h14',
  send: 'M12 19V5M6 11l6-6 6 6', income: 'M12 5v14M6 13l6 6 6-6',
  sticker: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9 10h.01M15 10h.01M8.5 14a4 4 0 0 0 7 0',
  search: 'M16.5 16.5L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  music: 'M9 17V6l10-2v11M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0M19 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  reply: 'M10 8l-5 5 5 5M5 13h9a5 5 0 0 0 5-5V6',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  pin: 'M19.5 10c0 5.2-7.5 11.2-7.5 11.2S4.5 15.2 4.5 10a7.5 7.5 0 1 1 15 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  truck: 'M2 5h12v12H8m-5 0H2V5m12 3h4l4 5v4h-2m-6 0h1m-7 .5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm12 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  card: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM2 10h20',
  receipt: 'M5 3h14v18l-2.5-2-2.3 2-2.2-2-2.2 2-2.3-2L5 21V3ZM8.5 7.5h7m-7 4h5',
  signal: 'M5 19v-3M10 19v-6M15 19v-9M20 19V6',
  wifi: 'M3 9.5a13 13 0 0 1 18 0M6.5 13.2a8 8 0 0 1 11 0M10 16.8a3 3 0 0 1 4 0M12 20h.01',
  battery: 'M3 8h15v8H3zM21 11v2M6.5 11v2M10.5 11v2M14.5 11v2',
  meal: 'M3 11h18a9 9 0 0 1-18 0zM8 3c-1 2 1 3 0 5M12 3c-1 2 1 3 0 5M16 3c-1 2 1 3 0 5',
  snack: 'M21 12a9 9 0 1 1-9-9 3 3 0 0 0 3 4 3 3 0 0 0 3 3 3 3 0 0 0 3 2M8 10h.01M10 15.5h.01M15 15h.01',
  drink: 'M6 9h12l-1.5 12h-9zM5 9l1-3h12l1 3M13 6l2-4',
  cigarette: 'M3 15h14v4H3zM20.5 15v4M17 11c0-2-3-2-3-4s2-2 2-4',
  medicine: 'M8.5 8.5l7 7M5 12l7-7a4.95 4.95 0 0 1 7 7l-7 7a4.95 4.95 0 0 1-7-7z',
  ingredient: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 14zM5 19l8-8',
  stationery: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4M4 20l4-4',
  collectible: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.1L12 17l-5.6 3 1.2-6.1L3 9.6l6.3-.8z',
  tool: 'M14.5 6.5a4 4 0 0 1 5-4L17 5l2 2 2.5-2.5a4 4 0 0 1-5 5L8 18a2.1 2.1 0 0 1-3-3z',
  supply: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
} as const;
defineProps<{ name: keyof typeof paths }>();
</script>
<template><svg class="hs-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path :d="paths[name]" /></svg></template>
