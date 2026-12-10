<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ShellActions, ShellModel } from '../types';
import { gameMinute } from '../../runtime/protagonist-world';
import Glyph from './Glyph.vue';
import { phoneNoticeRows, phoneNoticeSource } from './notification-center';
import { dayLabel, minuteLabel, useHandset } from './session';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const { owner, act, run, error, working } = useHandset(props);
const unreadOnly = ref(false);
const notices = computed(() => phoneNoticeRows(props.model.state.protagonists?.devices[owner]?.notifications));
const unread = computed(() => notices.value.filter(notice => !notice.read).length);
const visible = computed(() => unreadOnly.value ? notices.value.filter(notice => !notice.read) : notices.value);
const now = computed(() => gameMinute(props.model.state));
const busy = computed(() => working.value || props.model.busy || !!props.model.switchingProtagonist);
function markRead(id?: string) {
  if (busy.value) return;
  return run(() => act(id === undefined ? { type: 'read_notifications' } : { type: 'read_notifications', id }));
}
</script>

<template>
  <section class="hs-page nc">
    <div class="nc-controls">
      <p role="status">{{ unread ? unread + ' 条未读' : '没有未读通知' }}</p>
      <button type="button" class="hs-chip" :disabled="!unread || busy" @click="markRead()">全部标为已读</button>
    </div>
    <div v-if="notices.length" class="hs-segment" role="group" aria-label="筛选通知">
      <button type="button" :aria-pressed="!unreadOnly" @click="unreadOnly = false">全部</button>
      <button type="button" :aria-pressed="unreadOnly" @click="unreadOnly = true">未读</button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-if="!visible.length" class="hs-card nc-empty">
      <i class="nc-icon"><Glyph name="bell"/></i>
      <strong>{{ unreadOnly ? '都读完了' : '暂无通知' }}</strong>
      <p v-if="!unreadOnly">日程、读书进度和系统提醒会显示在这里。</p>
    </div>
    <ul v-else class="nc-list" aria-label="通知记录">
      <li v-for="notice in visible" :key="notice.id" class="hs-card nc-row">
        <i class="nc-icon"><Glyph :name="phoneNoticeSource(notice.id).glyph"/></i>
        <div class="nc-detail">
          <div class="nc-meta">
            <strong>{{ phoneNoticeSource(notice.id).label }}</strong>
            <time>{{ dayLabel(notice.at, now) }} {{ minuteLabel(notice.at) }}</time>
          </div>
          <p>{{ notice.text }}</p>
          <div class="nc-actions">
            <small v-if="!notice.read" class="nc-new">未读</small>
            <button v-if="!notice.read" type="button" class="hs-chip" :disabled="busy" @click="markRead(notice.id)">标为已读</button>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>
