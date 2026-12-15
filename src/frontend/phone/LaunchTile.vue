<script setup lang="ts">
import { computed, useId } from 'vue';
import LaunchIcon from './LaunchIcon.vue';
import type { HandsetApp } from './launcher';

const props = defineProps<{ app: HandsetApp; name: string; date: number; weekday: string; unread?: number }>();
defineEmits<{ open: [app: HandsetApp] }>();
const unreadId = useId();
const description = computed(() => props.unread ? props.unread + (props.app === 'mail' ? ' 封未读邮件'
  : props.app === 'notifications' ? ' 条未读通知' : ' 条未读消息') : undefined);
</script>

<template>
  <button type="button" class="hs-app-tile" :data-open-app="app" :aria-label="name"
    :aria-describedby="description ? unreadId : undefined" @click="$emit('open', app)">
    <span class="hs-tile-art" aria-hidden="true">
      <LaunchIcon :app="app" :date="date" :weekday="weekday" />
      <b v-if="unread" class="hs-badge">{{ unread > 99 ? '99+' : unread }}</b>
    </span>
    <span class="hs-tile-label">{{ name }}</span>
    <span v-if="description" :id="unreadId" class="hs-a11y">{{ description }}</span>
  </button>
</template>
