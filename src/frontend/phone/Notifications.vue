<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { ShellActions, ShellModel } from '../types';
import { gameCalendar, gameMinute } from '../../runtime/game-calendar';
import { resolveWeather, weatherNarrative } from '../../runtime/weather';
import { phoneCalendarNoticeId, phoneNoticeRows, phoneNoticeSource } from './notification-center';
import { dayLabel, minuteLabel, useHandset } from './session';
import Glyph from './Glyph.vue';
import NotificationSky from './NotificationSky.vue';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const emit = defineEmits<{ open: [page: 'worldcalendar' | 'appie' | 'settings' | 'worldmessages', key?: string] }>();
const { owner, act, run, error, working } = useHandset(props);
const unreadOnly = ref(false);
const device = computed(() => props.model.state.protagonists?.devices[owner]);
const notices = computed(() => phoneNoticeRows(device.value?.notifications));
const unread = computed(() => notices.value.filter(n => !n.read).length);
const now = computed(() => gameMinute(props.model.state));
const date = computed(() => gameCalendar(props.model.state.clock.day));
const weather = computed(() => weatherNarrative(resolveWeather(props.model.state)));
const busy = computed(() => working.value || props.model.busy || !!props.model.switchingProtagonist);
const events = computed(() => new Map(device.value?.calendar.map(e => [phoneCalendarNoticeId(e), e])));
const nextEvent = computed(() => device.value?.calendar.filter(e => e.start >= now.value).sort((a, b) => a.start - b.start)[0]);
const feed = computed(() => {
  let previousDay = -1;
  return notices.value.filter(n => !unreadOnly.value || !n.read).map(n => {
    const day = Math.floor(n.at / 1440);
    const heading = day === previousDay ? '' : dayLabel(n.at, now.value);
    previousDay = day;
    const source = phoneNoticeSource(n.id);
    const key = n.id.split(':', 1)[0];
    const target = events.value.has(n.id) ? { page: 'worldcalendar', key: n.id, label: '查看日程' } as const
      : key === 'hotel' ? { page: 'appie', key: '', label: '打开 Appie Pay' } as const
      : key === 'access' ? { page: 'settings', key: '', label: '查看隐私设置' } as const
      : key === 'social' ? { page: 'worldmessages', key: '', label: '打开消息' } as const : null;
    return { ...n, heading, key, source, target };
  });
});
const flight = ref(0);
watch(unread, () => { flight.value++; });
const tray = ref<HTMLElement>(), unreadTab = ref<HTMLButtonElement>();
function filter(unread: boolean) {
  unreadOnly.value = unread;
  // Reset the feed to its first item without scrolling the outer story shell.
  const viewport = tray.value?.parentElement;
  if (viewport) viewport.scrollTop = 0;
}
async function markRead(id?: string) {
  if (busy.value || !unread.value || (id !== undefined && !notices.value.some(n => n.id === id && !n.read))) return;
  const position = feed.value.findIndex(n => n.id === id);
  const ok = await run(() => act(id === undefined ? { type: 'read_notifications' } : { type: 'read_notifications', id }));
  if (!ok || !unreadOnly.value || !tray.value) return;
  await nextTick();
  const buttons = tray.value?.querySelectorAll<HTMLButtonElement>('.nc-check');
  const next = buttons?.[Math.min(position, buttons.length - 1)] ?? unreadTab.value;
  next?.focus({preventScroll: true});
}

// Horizontal swipes acknowledge exactly the original receipt on release. Vertical
// scrolling, pinching and an aborted drag never consume it or open a linked app.
const drag = ref<{ id: string; pointer: number; x: number; y: number; distance: number }>();
function startDrag(event: PointerEvent, id: string) {
  if (!event.isPrimary) { drag.value = undefined; return; }
  if (busy.value || event.button !== 0 || (event.target as Element)?.closest('button')) return;
  drag.value = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
}
function moveDrag(event: PointerEvent, id: string) {
  const d = drag.value;
  if (!d || d.id !== id || d.pointer !== event.pointerId) return;
  const x = d.x - event.clientX, y = Math.abs(event.clientY - d.y);
  if (!d.distance && (y > 8 && y > x || x < -8)) { drag.value = undefined; return; }
  if (!d.distance && x < 9) return;
  const el = event.currentTarget as HTMLElement;
  if (!el.hasPointerCapture(event.pointerId)) el.setPointerCapture(event.pointerId);
  d.distance = Math.max(0, Math.min(x, 104));
}
function endDrag(event: PointerEvent, id: string) {
  const d = drag.value;
  drag.value = undefined;
  if (!d || d.id !== id || d.pointer !== event.pointerId || d.distance < 72) return;
  const travel = d.x - event.clientX;
  if (travel >= 72 && travel > Math.abs(d.y - event.clientY)) void markRead(id);
}
</script>

<template>
  <section ref="tray" class="hs-page nc" aria-label="通知中心" :data-vacant="!notices.length">
    <header class="nc-hero">
      <button class="nc-landscape" type="button" aria-label="放飞纸飞机" @click="flight++">
        <NotificationSky :hour="model.state.clock.hour" :weather="weather.id" :flight="flight" :wide="!!notices.length" />
      </button>
      <div class="nc-heading">
        <p>{{ date.month }}月{{ date.date }}日&nbsp; {{ date.weekdayLabel }} <span>·</span> {{ weather.label }}</p>
        <h2 role="status" aria-live="polite" aria-atomic="true">
          <template v-if="unread"><b :key="unread">{{ unread }}</b> 条未读</template>
          <template v-else>{{ notices.length ? '全部已读' : '暂无通知' }}</template>
        </h2>
      </div>
    </header>

    <div v-if="notices.length" class="nc-controls">
      <div class="nc-tabs" role="group" aria-label="筛选通知" :data-unread="unreadOnly">
        <button type="button" :aria-pressed="!unreadOnly" @click="filter(false)">全部</button>
        <button ref="unreadTab" type="button" :aria-pressed="unreadOnly" @click="filter(true)">未读<span v-if="unread" aria-hidden="true">{{ unread }}</span></button>
      </div>
      <button type="button" class="nc-read-all" aria-label="全部标为已读" :disabled="!unread || busy" @click="markRead()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 12 5 5L18 6M11 15l2 2 9-10"/></svg>
        全部已读
      </button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>

    <div v-if="!feed.length" class="nc-empty">
      <template v-if="!notices.length">
        <div v-if="nextEvent" class="nc-upcoming">
          <span>下一项日程</span>
          <button type="button" @click="emit('open', 'worldcalendar', phoneCalendarNoticeId(nextEvent))">
            <i class="nc-icon" data-kind="calendar"><Glyph name="today"/></i>
            <span><small>{{ dayLabel(nextEvent.start, now) }} {{ minuteLabel(nextEvent.start) }}</small><strong>{{ nextEvent.title }}</strong></span>
            <Glyph name="next"/>
          </button>
        </div>
        <template v-else>
          <p>日程、见面和阅读提醒会留在这里。</p>
          <button type="button" class="nc-link" @click="emit('open', 'worldcalendar')"><Glyph name="today"/>打开日历<Glyph name="next"/></button>
        </template>
      </template>
      <template v-else>
        <svg class="nc-finished" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="19"/><path d="m15 24 7 7 12-14"/>
        </svg>
        <strong>都读完了</strong>
        <button type="button" class="nc-link" @click="filter(false)">查看全部通知<Glyph name="next"/></button>
      </template>
    </div>

    <ul v-else :key="String(unreadOnly)" class="nc-list" aria-label="通知记录">
      <li v-for="(n,i) in feed" :key="n.id" class="nc-item" :style="{'--nc-order': Math.min(i, 5)}">
        <h3 v-if="n.heading" class="nc-day">{{ n.heading }}</h3>
        <div class="nc-sleeve" :data-ready="drag?.id === n.id && drag.distance >= 72">
          <span v-if="drag?.id === n.id && drag.distance" class="nc-swipe-label" aria-hidden="true">{{ drag.distance >= 72 ? '松开已读' : '左滑已读' }}</span>
          <article class="nc-row" :data-read="n.read" :data-kind="n.key" :data-dragging="drag?.id === n.id && !!drag.distance"
            :style="drag?.id === n.id && drag.distance ? { transform: 'translateX(-' + drag.distance + 'px)' } : undefined"
            @pointerdown="!n.read && startDrag($event, n.id)" @pointermove="moveDrag($event, n.id)" @pointerup="endDrag($event, n.id)"
            @pointercancel="drag = undefined" @lostpointercapture.self="drag = undefined">
            <i class="nc-icon" :data-kind="n.key" aria-hidden="true"><Glyph :name="n.source.glyph"/></i>
            <div class="nc-detail">
              <div class="nc-meta">
                <strong>{{ n.source.label }}</strong>
                <span v-if="!n.read" class="nc-new"><span class="hs-a11y">未读</span></span>
                <time>{{ minuteLabel(n.at) }}</time>
              </div>
              <p>{{ n.text }}</p>
              <button v-if="n.target" class="nc-open" type="button" :disabled="busy" @click="emit('open', n.target.page, n.target.key)">
                {{ n.target.label }}<Glyph name="next"/>
              </button>
            </div>
            <button v-if="!n.read" class="nc-check" type="button" :disabled="busy" aria-label="标为已读" title="标为已读" @click="markRead(n.id)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m7.5 12 3 3 6-6"/></svg>
            </button>
          </article>
        </div>
      </li>
    </ul>
  </section>
</template>
