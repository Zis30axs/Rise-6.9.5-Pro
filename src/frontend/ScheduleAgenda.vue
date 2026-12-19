<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';
import { FRESHMAN_REGISTRATION_DAY, gameCalendar, gameDayFromISO, GAME_DAY_LIMIT } from '../runtime/game-calendar';
import { japanPublicHoliday } from '../runtime/japan-calendar-events';
import { protagonistName } from '../runtime/protagonist-world';
import { agendaDateLabel, agendaDay, agendaTime, agendaView, agendaWeek, type AgendaEntry, type AgendaKind } from './agenda-view';
import { agendaRoute } from './agenda-route';
import agendaStyle from './schedule-agenda.css?inline';
import type { WorldState } from './types';

const props = defineProps<{ state: WorldState; scope?: string; weather?: string }>();
const root = ref<HTMLElement>();
const uid = useId();
const view = computed(() => agendaView(props.state));
const today = computed(() => view.value.today);
const todayDate = computed(() => gameCalendar(today.value));
const next = computed(() => view.value.next());
const selected = ref(today.value);
const monthOpen = ref(false);
const highlighted = ref('');
const day = computed(() => gameCalendar(selected.value));
const weekStart = computed(() => selected.value - day.value.weekday + 1);
const week = computed(() => agendaWeek(selected.value).map((date, i) => ({ date, number: weekStart.value + i })));
const month = computed(() => {
  const { year, month } = day.value;
  const head = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Array.from({ length: count }, (_, i) => {
    const iso = year + '-' + String(month).padStart(2, '0') + '-' + String(i + 1).padStart(2, '0');
    return { iso, value: fromISO(iso), label: i + 1 };
  });
  return { head, cells };
});
const holiday = computed(() => japanPublicHoliday(selected.value));
const entries = computed(() => view.value.entries(selected.value));
const routes = computed(() => Object.fromEntries(entries.value.map(row=>
  [row.key,agendaRoute(props.state,row,entries.value)] as const)));
const nearby = computed(() => {
  const meet = [] as AgendaEntry[];
  for (let i = today.value; i <= Math.min(today.value + 6, GAME_DAY_LIMIT); i++)
    for (const row of view.value.entries(i)) if (row.kind === 'meeting' && row.canTravel && agendaDay(row.start) !== selected.value) meet.push(row);
  return meet.slice(0, 4);
});
const labels: Record<AgendaKind,string> = {
  plan: '日常', lesson: '课程', meeting: '约定', calendar: '日历', stock: '看盘', performance: '演出',
};
const weekdays = ['一', '二', '三', '四', '五', '六', '日'];
function fromISO(iso: string) { try { return gameDayFromISO(iso); } catch { return null; } }
function atMonth(step: number) {
  const { year, month, date } = day.value;
  const n = new Date(Date.UTC(year, month - 1 + step, 1));
  const y = n.getUTCFullYear(), m = n.getUTCMonth();
  const cap = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const head = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const tail = new Date(Date.UTC(y, m, cap)).toISOString().slice(0, 10);
  const value = fromISO(new Date(Date.UTC(y, m, Math.min(cap, date))).toISOString().slice(0, 10));
  return value ?? (head <= gameCalendar(1).iso && tail >= gameCalendar(1).iso ? 1
    : head <= gameCalendar(GAME_DAY_LIMIT).iso && tail >= gameCalendar(GAME_DAY_LIMIT).iso ? GAME_DAY_LIMIT : null);
}
function select(value: number, focusWeek = false) {
  selected.value = Math.min(GAME_DAY_LIMIT, Math.max(1, value));
  highlighted.value = '';
  if (focusWeek) void nextTick(() => root.value?.querySelector<HTMLElement>('[data-agenda-week-day][aria-pressed="true"]')?.focus({ preventScroll: true }));
}
function pickMonth(value: number) { select(value, true); monthOpen.value = false; }
function goToday() { select(today.value); monthOpen.value = false; }
function live(row: AgendaEntry) { return row.end !== undefined && row.start <= view.value.now && row.end > view.value.now; }
function status(row: AgendaEntry) {
  if (row.status) return row.status;
  if (row.done) return row.kind === 'stock' ? '已回顾' : '已完成';
  if (row.kind === 'lesson') return live(row) ? '当前课时' : row.end! <= view.value.now ? '时段已过' : '';
  if (row.kind === 'plan' && row.start < view.value.now) return '仍待完成';
  if (row.end !== undefined && row.end <= view.value.now) return '时段已过';
  return live(row) ? '当前时段' : '';
}
function dateKey(event: KeyboardEvent, value: number) {
  const offset = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[event.key];
  if (offset !== undefined) { event.preventDefault(); select(value + offset, true); }
}
async function showEntry(row: AgendaEntry) {
  select(live(row) ? today.value : agendaDay(row.start));
  monthOpen.value = false;
  highlighted.value = row.key;
  await nextTick();
  const node = Array.from(root.value?.querySelectorAll<HTMLElement>('[data-agenda-entry]') ?? []).find(el => el.dataset.agendaEntry === row.key);
  node?.focus();
}
watch([() => view.value.owner, () => props.scope], () => goToday());
watch(today, (value, before) => { if (selected.value === before) select(value); });
</script>

<template>
  <section ref="root" class="agenda" data-agenda :data-agenda-owner="view.owner" aria-label="日程">
    <component :is="'style'">{{ agendaStyle }}</component>
    <header class="agenda-mast">
      <div><p class="agenda-owner">{{ protagonistName(state, view.owner) }}的日程</p><h3>{{ todayDate.month }}月{{ todayDate.date }}日 <small>{{ todayDate.weekdayLabel }}</small></h3></div>
      <div class="agenda-actions">
        <button type="button" @click="goToday">今天</button>
        <slot name="go-journal"/>
      </div>
    </header>
    <button v-if="next" type="button" class="agenda-next" @click="showEntry(next)">
      <span class="agenda-next-time"><small>{{ live(next) ? '当前时段' : '接下来' }}</small><strong>{{ agendaTime(next.start) }}</strong></span>
      <span class="agenda-next-title"><small>{{ agendaDateLabel(agendaDay(next.start), today) }} · {{ labels[next.kind] }}</small><strong>{{ next.title }}</strong><span>{{ next.place }}</span></span>
      <span class="agenda-next-arrow" aria-hidden="true">›</span>
    </button>
    <div v-else class="agenda-next agenda-next-empty"><span class="agenda-next-time"><small>接下来</small><strong>—</strong></span><span class="agenda-next-title"><strong>暂无待办</strong></span></div>

    <div class="agenda-selector">
      <nav class="agenda-nav" aria-label="日期导航">
        <button type="button" :aria-label="monthOpen ? '上个月' : '上一周'" :disabled="monthOpen ? atMonth(-1)===null : weekStart<=1" @click="select(monthOpen ? atMonth(-1)! : selected - 7)"><span aria-hidden="true">‹</span></button>
        <button type="button" class="agenda-month-toggle" :aria-expanded="monthOpen" :aria-controls="uid+'-month'" @click="monthOpen=!monthOpen">{{ day.year }}年{{ day.month }}月 <span aria-hidden="true">{{ monthOpen ? '▴' : '▾' }}</span></button>
        <button type="button" :aria-label="monthOpen ? '下个月' : '下一周'" :disabled="monthOpen ? atMonth(1)===null : weekStart+6>=GAME_DAY_LIMIT" @click="select(monthOpen ? atMonth(1)! : selected + 7)"><span aria-hidden="true">›</span></button>
      </nav>
      <div v-if="monthOpen" :id="uid+'-month'" class="agenda-month" aria-label="月历">
        <small v-for="weekday in weekdays" :key="weekday" aria-hidden="true">{{ weekday }}</small>
        <span v-for="pad in month.head" :key="'pad'+pad" aria-hidden="true"></span>
        <button v-for="cell in month.cells" :key="cell.iso" type="button" :disabled="cell.value===null" :aria-label="cell.iso"
          :aria-current="cell.value===today?'date':undefined" :aria-pressed="cell.value===selected" :data-marked="cell.value!==null&&view.count(cell.value)>0||undefined"
          @click="cell.value!==null&&pickMonth(cell.value)">{{ cell.label }}</button>
      </div>
      <div class="agenda-week" role="group" aria-label="本周日期">
        <template v-for="(cell,i) in week" :key="cell.number">
          <button v-if="cell.date" type="button" data-agenda-week-day :aria-label="cell.date.iso+' '+cell.date.weekdayLabel"
            :aria-current="cell.number===today?'date':undefined" :aria-pressed="cell.number===selected"
            :data-marked="view.count(cell.number)>0||undefined" @click="select(cell.number)" @keydown="dateKey($event, cell.number)">
            <span aria-hidden="true">{{ weekdays[i] }}</span><b>{{ cell.date.date }}</b>
          </button>
          <span v-else class="agenda-blind" aria-hidden="true">{{ weekdays[i] }}</span>
        </template>
      </div>
    </div>

    <section class="agenda-timeline" aria-label="所选日期安排">
      <header class="agenda-list-head">
        <h4 aria-live="polite">{{ agendaDateLabel(selected, today) }}<small><time :datetime="day.iso">{{ day.iso }}</time> · {{ day.weekdayLabel }}</small></h4>
        <span v-if="selected===today&&weather">{{ weather }}</span>
      </header>
      <p v-if="holiday" class="agenda-holiday">{{ holiday.name }} · 常规课程停课</p>
      <p v-else-if="selected===FRESHMAN_REGISTRATION_DAY" class="agenda-holiday">大一报到日 · 尚无常规课程</p>
      <ul v-if="entries.length" class="agenda-list">
        <li v-for="row in entries" :key="row.key" :data-agenda-entry="row.key" :data-agenda-kind="row.kind"
          :class="{ 'is-highlighted': highlighted===row.key }" tabindex="-1">
          <div class="agenda-hour">
            <time :datetime="agendaTime(row.start)">{{ agendaTime(row.start) }}</time>
            <small v-if="agendaDay(row.start)!==selected">前一天</small>
            <small v-if="row.end!==undefined">至{{ agendaDay(row.end)!==agendaDay(row.start)?'次日':'' }}{{ agendaTime(row.end) }}</small>
          </div>
          <div class="agenda-item">
            <div class="agenda-label"><b>{{ labels[row.kind] }}</b><small v-if="status(row)">{{ status(row) }}</small></div>
            <strong>{{ row.title }}</strong>
            <p>{{ row.place }}<span v-if="row.detail"> · {{ row.detail }}</span></p>
            <template v-if="routes[row.key]">
              <p v-if="routes[row.key]?.notice" class="agenda-route" :class="{ 'agenda-late':routes[row.key]?.late }">
                {{ routes[row.key]?.notice }}
                <span v-for="trip in routes[row.key]?.options" :key="trip.name"> · {{ trip.name }} {{trip.minutes}} 分钟</span>
              </p>
              <p v-if="routes[row.key]?.hint">{{ routes[row.key]?.hint }}</p>
            </template>
            <slot name="entry-actions" :row="row" :route="routes[row.key]"/>
          </div>
        </li>
      </ul>
      <p v-else class="agenda-empty">这一天没有安排。</p>
    </section>
    <section v-if="nearby.length" class="agenda-nearby" aria-label="近期约定">
      <h4>近期约定</h4>
      <button v-for="row in nearby" :key="row.key" type="button" @click="showEntry(row)">
        <span><small>{{ agendaDateLabel(agendaDay(row.start), today) }} {{ agendaTime(row.start) }}</small><strong>{{ row.title }}</strong></span>
        <span aria-hidden="true">›</span>
      </button>
    </section>
  </section>
</template>

<style scoped>
.agenda-item .agenda-route {color:#24675d; font-size:12px; line-height:1.65; font-weight:600}
.agenda-item .agenda-route.agenda-late {color:#b34437}
</style>
