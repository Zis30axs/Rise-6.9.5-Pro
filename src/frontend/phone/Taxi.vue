<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { ShellActions, ShellModel, WorldAction } from '../types';
import { runInteraction } from '../interaction-action';
import { getNovelTaxiQuote, getNovelTramQuote, getNovelTravelQuote, getNovelWalkQuote, tokyoTaxiDestinations, tokyoTaxiPickup } from '../../runtime/model';
import { activeProtagonist, gameMinute } from '../../runtime/protagonist-world';
import { minuteLabel } from './session';
import Glyph from './Glyph.vue';
import map from '../flat-map/data.json';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const query = ref(''), selected = ref(''), tab = ref<'booking' | 'trips'>('booking');
const payButton = ref<HTMLButtonElement>();
const pending = ref<{ id: string; fare: number; destination: string }>();
const working = ref(false), error = ref(''), completed = ref('');
const busy = computed(() => working.value || props.model.busy || !!props.model.switchingProtagonist);
const state = computed(() => props.model.state);
const pickup = computed(() => tokyoTaxiPickup(state.value));
const quote = computed(() => selected.value ? getNovelTaxiQuote(state.value, selected.value) : undefined);
const trips = computed(() => state.value.journal.filter(entry => entry.taxi).slice(-12).reverse());
const allDestinations = tokyoTaxiDestinations();
const popular = ['gate','ring-entrance','sunshine-shopping','grand-commercial','downtown','haneda-airport'];
const fold = (value: string) => value.trim().normalize('NFKC').replace(/\s+/g, '').toLowerCase();
const destinations = computed(() => {
  const term = fold(query.value);
  const same = pickup.value?.id;
  if (!term) return popular.flatMap(id => {
    const row = allDestinations.find(place => place.id === id && place.id !== same);
    return row ? [row] : [];
  });
  return allDestinations.filter(p => p.id !== same && (fold(p.name).includes(term) || fold(p.id).includes(term))).slice(0, 12);
});
const last = computed(() => trips.value[0]?.taxi);
const mapRoute = computed(() => {
  const points = quote.value?.trip?.points;
  if (!points?.length) return;
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const w = Math.max(64, Math.max(...xs) - left + 26), h = Math.max(42, Math.max(...ys) - top + 24);
  const width = Math.max(w, h * 1.8), height = Math.max(h, w / 2.4);
  const x = left + (Math.max(...xs) - left - width) / 2;
  const y = top + (Math.max(...ys) - top - height) / 2;
  const inside = ([px, py]: readonly number[]) => px >= x - 22 && px <= x + width + 22 && py >= y - 22 && py <= y + height + 22;
  const streets = map.tokyo.graph.edges.filter(([a, b, foot]) => foot !== 1 && (inside(map.tokyo.graph.nodes[a]) || inside(map.tokyo.graph.nodes[b])))
    .map(([a,b]) => `M${map.tokyo.graph.nodes[a].join(' ')}L${map.tokyo.graph.nodes[b].join(' ')}`).join('');
  return { view: [x,y,width,height].join(' '), streets, line: points.map(p => p.join(',')).join(' '), start: points[0], end: points.at(-1)! };
});
const alternatives = computed(() => {
  if (!selected.value) return [];
  const to = selected.value, s = state.value;
  const walk = getNovelWalkQuote(s, to);
  const tram = getNovelTramQuote(s, to);
  const bus = getNovelTravelQuote(s, to);
  const rows = [
    { label:'步行', mode:'walk' as const, route:walk, eligible: true },
    { label:'轻轨', mode:'tram' as const, route:tram, eligible: !!tram.mobility },
    { label:'公交／地铁', mode:undefined, route:bus, eligible: !!bus.rides.length },
  ];
  return rows.filter(r => r.eligible && !r.route.blockedReason && !r.route.alreadyThere && r.route.minutes > 0);
});
const money = (yen: number) => '¥' + yen.toLocaleString('zh-CN');
const eta = computed(() => {
  if (!quote.value?.trip) return '';
  const now = gameMinute(state.value), arrival = now + quote.value.trip.minutes;
  return (Math.floor(now / 1440) === Math.floor(arrival / 1440) ? '' : '次日 ') + minuteLabel(arrival);
});
const scope = computed(() => JSON.stringify([props.model.memoryScope, activeProtagonist(state.value)]));
watch(() => quote.value?.quoteId, () => { pending.value = undefined; });
function choose(id: string) { selected.value = id; error.value = ''; completed.value = ''; }
function newBooking() { pending.value = undefined; query.value = ''; selected.value = ''; error.value = ''; completed.value = ''; tab.value = 'booking'; }
function back() {
  if (busy.value) return true;
  if (pending.value) { pending.value = undefined; return true; }
  if (tab.value === 'trips' || selected.value || completed.value) { newBooking(); return true; }
  return false;
}
defineExpose({back});
function review() {
  const q = quote.value;
  if (!q?.quoteId || !q.trip || !q.to || q.blockedReason || busy.value) return;
  pending.value = { id: q.quoteId, fare: q.trip.fare, destination: q.to.name };
  void nextTick(() => payButton.value?.focus());
}
async function travel(mode: 'taxi' | 'walk' | 'tram' | undefined) {
  if (!selected.value || busy.value) return;
  const destination = selected.value, booking = pending.value, binding = scope.value;
  const previousRide = trips.value[0]?.id;
  if (mode === 'taxi' && (!booking || quote.value?.blockedReason || booking.id !== quote.value?.quoteId)) {
    pending.value = undefined; error.value = '出发地点或报价已变化，请重新确认。'; return;
  }
  const action: WorldAction = { type: 'novel_travel', locationId: destination, mode, ...(booking ? { taxiQuoteId: booking.id } : {}) };
  working.value = true;
  error.value = '';
  try {
    if (!await runInteraction(props.model, props.actions, action)) {
      if (scope.value === binding) error.value = props.model.notice || '行程未完成。';
      return;
    }
    if (scope.value !== binding) return;
    if (mode === 'taxi') {
      pending.value = undefined;
      const ride = trips.value[0];
      if (!ride || ride.id === previousRide) { error.value = '本次未乘车。'; return; }
      completed.value = ride.id;
      tab.value = 'trips';
    } else newBooking();
  } catch (cause) {
    if (scope.value === binding) error.value = cause instanceof Error ? cause.message : '行程未完成。';
  } finally { working.value = false; }
}
</script>

<template>
  <section class="taxi-app" aria-label="东都出行">
    <header class="taxi-brand">
      <div><small>东京 · 城市交通</small><h2>东都出行</h2></div>
      <svg viewBox="0 0 70 36" aria-hidden="true" fill="none"><path d="M8 26v-8l9-3 9-9h23l9 10 6 3v7H8Z" fill="#f4ba5b"/><path d="M23 15l6-6h17l6 6H23Z" fill="#223749"/><path d="M33 4h11M15 19h5m34 0h6" stroke="#ffeea8" stroke-width="3" stroke-linecap="round"/><circle cx="22" cy="27" r="6" fill="#142136" stroke="#ffd273" stroke-width="2"/><circle cx="51" cy="27" r="6" fill="#142136" stroke="#ffd273" stroke-width="2"/></svg>
    </header>
    <nav class="taxi-tabs" aria-label="出行服务">
      <button type="button" :aria-pressed="tab==='booking'" :disabled="busy" @click="newBooking">叫车</button>
      <button type="button" :aria-pressed="tab==='trips'" :disabled="busy" @click="tab='trips';pending=undefined;error=''">行程记录</button>
    </nav>
    <p v-if="error" class="taxi-alert" role="alert">{{ error }}</p>
    <template v-if="tab==='trips'">
      <p v-if="completed && last" class="taxi-arrived" role="status"><span>已到达</span><strong>{{ last.to }}</strong></p>
      <ul v-if="trips.length" class="taxi-trips">
        <li v-for="ride in trips" :key="ride.id"><small>{{ride.at}} · 已完成</small><strong>{{ride.taxi!.from}} → {{ride.taxi!.to}}</strong><div>{{ride.taxi!.minutes}} 分钟 <b>{{money(ride.taxi!.fare)}}</b></div></li>
      </ul>
      <p v-else class="taxi-empty">还没有乘车记录。</p>
    </template>
    <template v-else>
      <div class="taxi-address">
        <span class="taxi-start" aria-hidden="true"></span>
        <div><small>上车点</small><strong>{{pickup?.name ?? '此处不能上车'}}</strong></div>
        <span class="taxi-end" aria-hidden="true"></span>
        <label><small>下车点</small><input v-model="query" type="search" :disabled="busy" aria-label="搜索下车点" placeholder="搜索地点或门口" @input="choose('')"></label>
      </div>
      <p v-if="!pickup" class="taxi-alert">请先走到东京市内可停车的道路。</p>
      <template v-if="!selected">
        <p class="taxi-kicker">{{query.trim() ? '搜索结果' : '常用地点'}}</p>
        <div class="taxi-destinations">
          <button v-for="p in destinations" :key="p.id" :disabled="busy" type="button" @click="choose(p.id)"><Glyph name="search"/><span>{{p.name}}</span><Glyph name="next"/></button>
          <p v-if="!destinations.length" class="taxi-empty">没找到这个下车点。</p>
        </div>
      </template>
      <template v-else-if="quote">
        <div class="taxi-destination"><strong>{{quote.to?.name}}</strong><button type="button" :disabled="busy" @click="choose('');query=''">重选</button></div>
        <svg v-if="mapRoute" class="taxi-map" :viewBox="mapRoute.view" role="img" aria-label="出租车行驶路线">
          <path :d="mapRoute.streets" fill="none" stroke="#5c7083" stroke-opacity=".55" stroke-width="1.1" vector-effect="non-scaling-stroke"/>
          <polyline :points="mapRoute.line" fill="none" stroke="#171e2c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <polyline :points="mapRoute.line" fill="none" stroke="#ffc65a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <circle :cx="mapRoute.start[0]" :cy="mapRoute.start[1]" :r="Number(mapRoute.view.split(' ')[2])*.014" fill="#a3ead7"/>
          <circle :cx="mapRoute.end[0]" :cy="mapRoute.end[1]" :r="Number(mapRoute.view.split(' ')[2])*.019" fill="#ffc65a"/>
        </svg>
        <article v-if="quote.trip" class="taxi-quote">
          <div><small>普通出租车</small><strong>{{money(quote.trip.fare)}}</strong></div>
          <p>{{quote.trip.pickupMinutes}} 分钟接驾 · 车程 {{quote.trip.rideMinutes}} 分钟</p>
          <p>{{(quote.trip.metres/1000).toFixed(1)}} 公里 · 预计 {{eta}} 抵达 <span v-if="quote.trip.night">· 含夜间加价</span></p>
          <button type="button" class="taxi-primary" :disabled="busy || !!quote.blockedReason" @click="review">确认叫车</button>
        </article>
        <p v-if="quote.blockedReason" class="taxi-alert">{{quote.blockedReason}}</p>
        <details v-if="alternatives.length" class="taxi-alternatives">
          <summary>其他交通方式</summary>
          <button v-for="option in alternatives" :key="option.label" :disabled="busy" type="button" @click="travel(option.mode)">
            <strong>{{option.label}}</strong><span>{{option.route.minutes}} 分钟 · {{option.route.fare ? money(option.route.fare) : '免费'}}</span><Glyph name="next"/>
          </button>
        </details>
      </template>
    </template>
    <div v-if="pending" class="taxi-sheet">
      <div role="group" aria-label="确认乘车和付款"><small>Appie Pay</small><h3>{{pending.destination}}</h3><strong>{{money(pending.fare)}}</strong><p>下车后结算车费</p>
        <button type="button" ref="payButton" class="taxi-primary" :disabled="busy" @click="travel('taxi')">{{working ? '行程中…' : '呼叫出租车'}}</button>
        <button type="button" class="taxi-secondary" :disabled="busy" @click="pending=undefined;error=''">取消</button>
      </div>
    </div>
  </section>
</template>
