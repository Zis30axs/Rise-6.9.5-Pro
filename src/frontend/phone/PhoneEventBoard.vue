<script setup lang="ts">
import { computed, ref } from 'vue';
import { gameCalendar } from '../../runtime/game-calendar';
import type { PhoneEventCommand, PhoneEventRow } from '../../runtime/phone-events';

const props = defineProps<{ events: PhoneEventRow[]; busy: boolean }>();
const emit = defineEmits<{ review: [PhoneEventCommand, string]; close: [] }>();
const current = ref<'discover' | 'tickets'>('discover');
const expanded = ref('');
const tickets = computed(() => props.events.filter(e => e.status !== 'available').sort((a, b) =>
  Number(b.status === 'reserved') - Number(a.status === 'reserved') || a.start - b.start));
const visible = computed(() => current.value === 'tickets' ? tickets.value :
  props.events.filter(e => e.status === 'available' || e.status === 'reserved' || e.canReserve));
const labels = { available: '开放报名', reserved: '已报名', cancelled: '已取消', attended: '已签到', expired: '已失效' };
const clock = (at: number) => {
  const min = at % 1440;
  return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
};
const date = (at: number) => {
  const d = gameCalendar(Math.floor(at / 1440) + 1);
  return d.month + '月' + d.date + '日 · ' + d.weekdayLabel;
};
function request(type: PhoneEventCommand['type'], item: PhoneEventRow) {
  if (props.busy || type === 'event_check_in' && !item.canCheckIn || type === 'event_reserve' && !item.canReserve ||
      type === 'event_cancel' && !item.canCancel) return;
  const text = type === 'event_reserve' ? '报名「' + item.title + '」？' + date(item.start) + ' ' + clock(item.start) + '，地点：' + item.venue + '。'
    : type === 'event_cancel' ? '取消「' + item.title + '」的报名？'
    : '在「' + item.venue + '」签到参加「' + item.title + '」，并留到 ' + clock(item.end) + ' 散场？';
  emit('review', { type, eventId: item.eventId, start: item.start }, text);
}
</script>

<template>
<section class="events-board" aria-label="同城活动">
  <header class="events-mast">
    <div class="events-mastline"><span class="events-kicker">CITY / WEEKLY</span><button type="button" class="hs-chip events-close" @click="emit('close')">首页</button></div>
    <div class="events-title"><b>同城<br>活动簿</b><span aria-hidden="true">✦</span></div>
    <p>这两周值得出门的几件事。</p>
  </header>
  <nav class="events-tabs" aria-label="活动视图">
    <button type="button" :aria-pressed="current==='discover'" @click="current='discover'">周末刊</button>
    <button type="button" :aria-pressed="current==='tickets'" @click="current='tickets'">我的票夹 <span>{{tickets.filter(e=>e.status==='reserved').length}}</span></button>
  </nav>
  <div class="events-files">
    <p v-if="!visible.length" class="events-empty">{{current==='tickets'?'票夹还是空的。去周末刊挑一场吧。':'暂时没有开放的新场次。'}}</p>
    <article v-for="item in visible" :key="item.id" class="events-ticket" :data-category="item.category" :data-event="item.eventId">
      <button class="events-summary" type="button" :aria-expanded="expanded===item.id" @click="expanded=expanded===item.id?'':item.id">
        <span class="events-identity"><span class="events-tag">{{item.category}}</span><span>{{date(item.start)}} · {{clock(item.start)}}</span></span>
        <strong>{{item.title}}</strong>
        <span class="events-footline"><span>{{item.venue}}</span><small>{{labels[item.status]}} {{expanded===item.id?'⌃':'⌄'}}</small></span>
      </button>
      <div v-if="expanded===item.id" class="events-detail">
        <p>{{item.summary}}</p>
        <dl>
          <div><dt>举办</dt><dd>{{item.host}}</dd></div>
          <div><dt>场次</dt><dd>{{clock(item.start)}}–{{clock(item.end)}}</dd></div>
          <div><dt>签到</dt><dd>{{clock(item.start)}} 起，{{clock(item.checkInUntil)}} 截止 · 仅限现场</dd></div>
          <div><dt>怎么走</dt><dd>{{item.directions}}</dd></div>
        </dl>
        <p v-if="item.status==='reserved'&&!item.atVenue" class="events-hint">到活动地点后才能签到。</p>
        <div class="events-actions">
          <button v-if="item.canReserve" type="button" class="events-main" :disabled="busy" @click="request('event_reserve',item)">免费报名</button>
          <button v-if="item.status==='reserved'" type="button" class="events-main" :disabled="busy||!item.canCheckIn" @click="request('event_check_in',item)">签到并参加</button>
          <button v-if="item.canCancel" type="button" class="hs-chip" :disabled="busy" @click="request('event_cancel',item)">取消报名</button>
        </div>
      </div>
    </article>
  </div>
</section>
</template>
