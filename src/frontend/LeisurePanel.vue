<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { gameMinute } from '../runtime/game-calendar';
import { filmExercises, films, luneRates, pastimes, reflections, roomMenu, snacks, stations } from '../runtime/leisure-data';
import { canReview, clockLabel, currentPass, leisureGuests, planLeisure, screenings, seatBlock,
  seatName, seatTier, sold, visitOf, type LeisureAction } from '../runtime/leisure';
import { activeHotelStay, hotelCheckoutLabel } from '../runtime/lodging';
import { runInteraction } from './interaction-action';
import { leisureArt } from './leisure-art';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{model: ShellModel; actions: ShellActions}>();
const emit = defineEmits<{write: [text: string]; invitations: []}>();
const state = computed(() => props.model.state);
const now = computed(() => gameMinute(state.value));
const here = computed(() => state.value.locationId);
const cinema = computed(() => here.value === 'star-cinema');
const net = computed(() => here.value === 'star-net');
const visit = computed(() => visitOf(state.value));
const pass = computed(() => currentPass(state.value));
const stay = computed(() => activeHotelStay(state.value,'hotel-lune'));
const room = computed(() => luneRates.find(r => r.price === stay.value?.price));
const busy = computed(() => !!props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist);
const root = ref<HTMLElement>();
const mode = ref<'box'|'tickets'|'screen'>(cinema.value && canReview(state.value) ? 'tickets' : 'box');
const selectedFilm = ref('bang');
const selectedTime = ref(-1);
const snack = ref('none');
const seats = Array.from({length:48}, (_,n) => n);
const seat = ref(-1);
const guests = ref<string[]>([]);
const available = computed(() => cinema.value || net.value ? leisureGuests(state.value) : []);
const showtimes = computed(() => screenings(now.value));
const bill = computed(() => [...new Set(showtimes.value.map(s => s.film))]);
const times = computed(() => showtimes.value.filter(s => s.film.id === selectedFilm.value));
const show = computed(() => times.value.find(s => s.at === selectedTime.value) ?? times.value[0]);
const ticket = computed(() => visit.value.tickets[0]);
const seen = computed(() => films.find(f => f.id === ticket.value?.film));
const film = computed(() => mode.value === 'box' ? show.value?.film : seen.value);
watch(bill, list => {
  if (!list.some(f => f.id === selectedFilm.value)) selectedFilm.value = list[0]?.id ?? 'bang';
});
const guestsCount = computed(() => guests.value.length + 1);
const picked = computed(() => show.value && seatBlock(show.value.at,seat.value,guestsCount.value));
const station = ref('desk');
const hours = ref(1);
const receipt = ref('');
const error = ref('');
const day = (at: number) => Math.floor(at/1440) === Math.floor(now.value/1440) ? '今天' : '明天';
const filmName = (id: string) => films.find(f => f.id === id)?.name;
const canPick = (n: number) => !!show.value && !!seatBlock(show.value.at,n,guestsCount.value);
watch([() => show.value?.at, guestsCount], () => {
  seat.value = seats.find(canPick) ?? -1;
  station.value = guestsCount.value === 1 ? 'desk' : guestsCount.value === 2 ? 'duo' : 'team';
}, { immediate:true });
const order = computed<LeisureAction | null>(() => {
  if (cinema.value && show.value && picked.value) return {type:'leisure',kind:'watch',key:show.value.film.id,
    at:show.value.at,seat:seat.value,snack:snack.value,guests:guests.value};
  if (net.value && !pass.value) return {type:'leisure',kind:'start',key:station.value,hours:hours.value,guests:guests.value};
  return null;
});
function preview(action: LeisureAction | null) {
  if (!action) return { reason: '请选择场次和相邻座位。' };
  try { return { ...planLeisure(state.value,action), reason:'' }; }
  catch (e) { return { reason:(e as Error).message }; }
}
const quote = computed(() => preview(order.value));
const options = computed(() => (net.value ? pastimes : roomMenu).map(item => {
  const action: LeisureAction = {type:'leisure',kind:net.value ? 'net':'room',key:item.id};
  return {item,action,reason:preview(action).reason};
}));
function toggle(id: string) {
  guests.value = guests.value.includes(id) ? guests.value.filter(g => g !== id) : [...guests.value,id];
}
function switchMode(next: typeof mode.value) {
  mode.value = next;
  nextTick(() => root.value?.parentElement?.scrollTo(0,0));
}
async function settle(action: LeisureAction | null) {
  if (!action || busy.value) return;
  error.value = receipt.value = '';
  const result = preview(action);
  if (result.reason || !('label' in result)) { error.value = result.reason; return; }
  if (!await runInteraction(props.model, props.actions, action)) {
    error.value = props.model.notice || '此次操作未完成。';
    return;
  }
  if (action.kind === 'watch') {
    guests.value = [];
    snack.value = 'none';
    switchMode('screen');
  } else if (action.kind === 'reflect') {
    const p = state.value.protagonists, gain = p?.socialSkills?.people[p.accounts.active].latest?.earned ?? 0;
    receipt.value = (reflections.find(r => r.skill === action.key)?.label ?? '') +
      (gain ? ' 经验 +' + gain : ' · 已达经验上限') + '　·　15 分钟';
    switchMode('tickets');
  } else {
    receipt.value = result.label + ' · ' + result.minutes + ' 分钟' + (result.price ? ' · 已付 ¥' + result.price : '');
    if (action.kind === 'start') guests.value = [];
  }
}
</script>

<template>
  <article ref="root" class="uc-venue" :data-venue="here" :class="{dim:stay && visit.dimmedAt === stay.checkedInAt}">
    <template v-if="mode === 'screen' && seen">
      <section class="uv-projector">
        <img :src="leisureArt[here]" alt="聚光灯亮起的银幕">
        <div><small>星映影院　/　{{ seen.genre }}　·　{{ clockLabel(now) }} 散场</small><h2>{{ seen.name }}</h2>
          <p>{{ seen.ending }}</p>
          <button type="button" class="uv-main" @click="switchMode('tickets')">灯亮了，去映后谈 ↗</button>
        </div>
      </section>
    </template>
    <template v-else>
      <header class="uv-hero">
        <img :src="leisureArt[here]" alt="">
        <aside>{{ clockLabel(now) }}　·　余额 ¥{{ state.player.balance.toLocaleString() }}</aside>
        <div v-if="cinema"><small>星映影院　/　{{ film?.genre }}　·　{{ film?.duration }} 分钟</small>
          <h2>{{ film?.name || '今日场次已结束' }}</h2><p>{{ mode === 'box' ? film?.hook : film?.ending }}</p></div>
        <div v-else-if="net"><small>东池袋　/　24 H</small><h2>电竞漫画网吧</h2>
          <p>{{ pass ? '席位保留至 ' + day(pass.end) + clockLabel(pass.end) + '，离店期间照常计时。' : '窗边开一局，或者去书架挑本漫画。' }}</p></div>
        <div v-else-if="stay"><small>月隐　/　{{ stay.roomNumber }} 号房</small><h2>{{ room?.name }}</h2>
          <p>{{ room?.detail }}　·　{{ hotelCheckoutLabel(stay) }} 退房</p></div>
      </header>
      <div class="uv-body">
        <nav v-if="cinema" class="uv-row">
          <button type="button" :aria-pressed="mode === 'box'" @click="switchMode('box')">本周热映</button>
          <button type="button" :aria-pressed="mode === 'tickets'" @click="switchMode('tickets')">票根与映后谈 · {{ visit.tickets.length }}</button>
        </nav>
        <p v-if="error || receipt" class="uv-notice" role="status">{{ error || receipt }}</p>
        <template v-if="mode === 'tickets'">
          <p v-if="!ticket">看完第一场电影，票根就会留在这里。</p>
          <template v-else-if="seen">
            <section class="uv-ticket">
              <b>第 {{ Math.floor(ticket.at / 1440) + 1 }} 天　{{ clockLabel(ticket.at) }}　·　{{ seatName(ticket.seat) }} 起 {{ ticket.guests.length+1 }} 席</b>
              <span>{{ ticket.guests.join('、') || '单人观影' }}　/　{{ snacks.find(s => s.id === ticket.snack)?.name }}</span>
            </section>
            <h3>{{ seen.topic }}</h3>
            <button type="button" class="uv-link" @click="emit('write','想起《' + seen.name + '》的结尾，我想聊聊这个问题。' + seen.topic)">把这个话题带入正文 ↗</button>
            <template v-if="canReview(state)">
              <p>散场一小时内可以参加一次映后谈。任选一项，15 分钟，基础经验 +4，计入每日上限。</p>
              <div class="uv-grid">
                <button v-for="r in filmExercises(seen.id)" :key="r.skill" type="button" :disabled="busy" :data-skill="r.skill"
                  @click="settle({type:'leisure',kind:'reflect',at:ticket.at,key:r.skill})"><b>{{ r.label }}</b><span>{{ r.text }}</span></button>
              </div>
            </template>
            <p v-else>{{ ticket.review ? '已参加 · ' + reflections.find(r => r.skill === ticket.review)?.label : '这场映后谈已经结束。' }}</p>
            <details v-if="visit.tickets.length > 1">
              <summary>之前的票根</summary>
              <p v-for="t in visit.tickets.slice(1)" :key="t.at">第 {{ Math.floor(t.at/1440)+1 }} 天 · {{ clockLabel(t.at) }} 《{{ filmName(t.film) }}》 {{ t.guests.join('、') }}</p>
            </details>
          </template>
        </template>
        <template v-else-if="cinema || (net && !pass)">
          <template v-if="cinema">
            <div class="uv-grid uv-bill">
              <button v-for="f in bill" :key="f.id" type="button" :aria-pressed="selectedFilm === f.id" @click="selectedFilm = f.id">
                <small>{{ f.genre }}</small><b>{{ f.name }}</b>
              </button>
            </div>
            <div class="uv-row">
              <button v-for="s in times" :key="s.at" type="button" :aria-pressed="show?.at === s.at" @click="selectedTime = s.at">
                {{ day(s.at) }} {{ clockLabel(s.at) }}
              </button>
            </div>
          </template>
          <div class="uv-row"><h3>同行 · {{ guestsCount }} 人</h3>
            <button type="button" class="uv-link" @click="emit('invitations')">去邀约 ↗</button>
          </div>
          <p v-if="!available.length">赴约的同伴到了就能一起入场。</p>
          <div v-else class="uv-row">
            <button v-for="g in available" :key="g.id" type="button" :aria-pressed="guests.includes(g.id)"
              :disabled="guests.length >= 4 && !guests.includes(g.id)" @click="toggle(g.id)">{{ g.name }}</button>
          </div>
          <template v-if="cinema && show">
            <section class="uv-hall">
              <div class="uv-screen">{{ show.hall }} 号厅 · 银幕</div>
              <div class="uv-seats">
                <button v-for="n in seats" :key="n" type="button" :aria-label="seatName(n) + seatTier(n) + '座'"
                  :class="{sold:sold(show.at,n), pair:seatTier(n)==='双人', vip:seatTier(n)==='臻享'}"
                  :disabled="!canPick(n)" :aria-pressed="!!picked?.includes(n)" @click="seat=n">{{ sold(show.at,n) ? '×' : seatName(n) }}</button>
              </div>
              <p>普通 ¥1,500　·　双人 ¥1,800/人　·　臻享 ¥2,300</p>
            </section>
            <div class="uv-row">
              <button v-for="s in snacks" :key="s.id" type="button" :aria-pressed="snack === s.id" @click="snack = s.id">{{ s.name }} {{ s.price ? '¥'+s.price : '' }}</button>
            </div>
            <p>{{ seatTier(seat) }}座 {{ picked?.map(seatName).join(' / ') }}　·　等候 {{ show.at-now }} 分钟　·　{{ day(show.at+show.film.duration) }} {{ clockLabel(show.at+show.film.duration) }} 散场</p>
          </template>
          <template v-else-if="net">
            <div class="uv-grid uv-trio">
              <button v-for="s in stations" :key="s.id" type="button" :aria-pressed="station === s.id" :disabled="guestsCount < s.min || guestsCount > s.max" @click="station=s.id">
                <b>{{ s.name }}</b><span>{{ s.min === s.max ? s.min : '2–5' }} 人 · ¥{{ s.price }}/时</span>
              </button>
            </div>
            <div class="uv-row">
              <button v-for="h in [1,3,8]" :key="h" type="button" :aria-pressed="hours===h" @click="hours=h">{{ h===8?'夜场 ':'' }}{{ h }} 小时</button>
            </div>
            <p>三小时八折，夜场半价。开机耗时 2 分钟，按席位总价结账。</p>
          </template>
          <footer class="uv-pay">
            <span>{{ quote.reason || ('price' in quote ? '合计 ¥' + quote.price : '') }}</span>
            <button type="button" class="uv-main" data-leisure-pay :disabled="busy || !!quote.reason" @click="settle(order)">
              {{ cinema ? '购票并看完' : '付款上机' }}
            </button>
          </footer>
        </template>
        <template v-else>
          <h3 v-if="pass && net">{{ stations.find(s => s.id === pass?.station)?.name }}　·　剩余 {{ pass.end-now }} 分钟</h3>
          <p v-if="net && pass?.guests.length">一起开台 · {{ pass.guests.join('、') }}</p>
          <p v-if="stay">剩余 {{ stay.expiresAt-now }} 分钟　·　{{ visit.dimmedAt === stay.checkedInAt ? '月光灯' : '主灯' }}</p>
          <div class="uv-grid">
            <button v-for="{item,action,reason} in options" :key="item.id" type="button" :data-service="item.id"
              :disabled="busy || !!reason" @click="settle(action)">
              <b>{{ item.name }}</b>
              <span>{{ item.minutes }} 分钟　{{ item.price ? '¥' + item.price : '已含' }}</span>
              <small v-if="reason">{{ reason }}</small>
            </button>
          </div>
          <button v-if="net && pass?.guests.length" type="button" class="uv-link" @click="emit('write','我在东池袋电竞漫画网吧，想和还在这里的同伴聊聊下一局怎么打。')">聊聊下一局 ↗</button>
        </template>
      </div>
    </template>
  </article>
</template>
