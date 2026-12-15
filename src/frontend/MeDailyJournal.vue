<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue';
import MeGlyph from './MeGlyph.vue';
import journalCss from './me-daily-journal.css?inline';
import type { WorldState } from './types';
import { formatGameStamp } from '../runtime/game-calendar';
import { transitStops, transitVehicles } from '../runtime/transit';
import { dailyJournalRows, filterDailyJournal, groupDailyJournal } from './me-daily-journal';

const props = defineProps<{
  journal: WorldState['journal']; transit: WorldState['transit']; today: number; name: string;
}>();
const emit = defineEmits<{ transit: [] }>();
const heading = useId(), field = useId();
const PAGE_SIZE = 8;
const limit = ref(PAGE_SIZE);
const searching = ref(false);
const query = ref('');
const input = ref<HTMLInputElement>();
const toggle = ref<HTMLButtonElement>();
const rows = computed(() => dailyJournalRows(props.journal));
const shown = computed(() => filterDailyJournal(rows.value, query.value));
const days = computed(() => groupDailyJournal(shown.value.slice(0, limit.value)));
const remaining = computed(() => Math.max(0, shown.value.length - limit.value));
const dateLabel = (d: NonNullable<(typeof days.value)[number]['date']>) => `${d.year}年${d.month}月${d.date}日`;
const recentRide = computed(() => {
  const r = props.transit.lastRide;
  if (!r) return;
  const from = transitStops.find(s => s.id === r.fromStopId)?.label;
  const to = transitStops.find(s => s.id === r.toStopId)?.label;
  const vehicle = transitVehicles.find(v => v.id === r.vehicleId)?.label;
  return from && to ? { from, to, vehicle, at: formatGameStamp(r.at) } : undefined;
});
function toggleSearch() {
  searching.value = !searching.value;
  if (searching.value) void nextTick(() => input.value?.focus());
  else { query.value = ''; limit.value = PAGE_SIZE; toggle.value?.focus(); }
}
</script>

<template>
  <section class="me-journal" :aria-labelledby="heading" data-me-daily-journal tabindex="-1">
    <component :is="'style'">{{ journalCss }}</component>
    <header class="mj-heading">
      <span class="mj-book"><MeGlyph name="book" /></span>
      <div>
        <h3 :id="heading">出行与日常手记</h3>
        <p>{{ name }}<span> · </span>{{ journal.length }} 条</p>
      </div>
      <button v-if="journal.length" ref="toggle" class="mj-control" type="button" :aria-expanded="searching" :aria-controls="searching ? field : undefined" @click="toggleSearch">
        <svg v-if="!searching" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></svg>
        {{ searching ? '收起查找' : '查找' }}
      </button>
    </header>

    <div v-if="searching" :id="field" class="mj-search" @keydown.esc.stop.prevent="toggleSearch">
      <input ref="input" v-model="query" type="search" placeholder="搜手记、日期或站名" aria-label="查找出行与日常手记" @input="limit = PAGE_SIZE">
      <small v-if="query.trim()" role="status">{{ shown.length }} 条手记</small>
    </div>

    <div v-if="recentRide && !query.trim()" class="mj-ticket">
      <div>
        <small>{{ recentRide.vehicle || '最近乘车' }}</small>
        <div class="mj-route"><span>{{ recentRide.from }}</span><MeGlyph name="arrow" /><span>{{ recentRide.to }}</span></div>
        <small class="mj-ride-date">{{ recentRide.at }}</small>
      </div>
      <button type="button" class="mj-control" @click="emit('transit')">交通线路</button>
    </div>

    <div v-if="days.length" class="mj-ledger">
      <section v-for="day in days" :key="day.key" class="mj-day" :data-journal-day="day.key">
        <h4>
          <span v-if="day.day === today" class="mj-today">今天</span>
          <time v-if="day.date" :datetime="day.date.iso">{{ dateLabel(day.date) }}<span>{{ day.date.weekdayLabel }}</span></time>
          <span v-else>未标日期</span>
        </h4>
        <ol>
          <li v-for="row in day.rows" :key="row.entry.id">
            <time v-if="row.day !== null" class="mj-time" :datetime="row.time">{{ row.time }}</time>
            <span v-else class="mj-time">{{ row.time }}</span>
            <div class="mj-entry">
              <div v-if="row.route" class="mj-route"><span class="mj-mode">{{ row.mode }}</span><span>{{ row.route.from }}</span><MeGlyph name="arrow" /><span>{{ row.route.to }}</span></div>
              <p>{{ row.entry.text }}</p>
            </div>
          </li>
        </ol>
      </section>
    </div>
    <p v-else class="mj-empty">{{ query.trim() ? '没有找到相符的手记。' : '今天的出行和日常还没有留下记录。' }}</p>
    <button v-if="remaining" type="button" class="mj-older mj-control" @click="limit += PAGE_SIZE">
      {{ query.trim() ? '查看更多结果' : '翻看更早的手记' }}<small>还有 {{ remaining }} 条</small><MeGlyph name="down" />
    </button>
  </section>
</template>
