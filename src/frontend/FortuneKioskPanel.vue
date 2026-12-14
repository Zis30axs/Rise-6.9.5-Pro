<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { ShellActions, ShellModel } from './types';
import { activeProtagonist } from '../runtime/protagonist-world';
import { fortuneKioskView } from '../runtime/fortune-kiosk';
import { fortuneKiosk, SCRATCH_DAILY_LIMIT, SCRATCH_PITY_BLANKS, SCRATCH_PRICE, SCRATCH_TIERS } from '../runtime/fortune-kiosk-data';

const props = defineProps<{ model: ShellModel; actions: ShellActions; mode: 'ticket' | 'sign' }>();
const state = computed(() => props.model.state);
const owner = computed(() => activeProtagonist(state.value));
const view = computed(() => fortuneKioskView(state.value, owner.value));
const balance = computed(() => state.value.player.balance);
const ticket = computed(() => view.value.ticket);
const locked = computed(() => props.model.busy || !!props.model.switchingProtagonist);
const priceLabel = (yen: number) => '¥' + yen.toLocaleString('zh-CN');
const payout = computed(() => SCRATCH_PRICE * (ticket.value?.result?.multiplier ?? 0));
const net = computed(() => payout.value - SCRATCH_PRICE);
const netLabel = computed(() => (net.value < 0 ? '−' : net.value > 0 ? '+' : '') + priceLabel(Math.abs(net.value)));

const W = 640, H = 250, GRID_X = 38, GRID_Y = 16;
const canvas = ref<HTMLCanvasElement | null>(null);
const canDraw = ref(true);
const pct = ref(0);
const live = ref('');
const occupied = new Uint8Array(GRID_X * GRID_Y);
let mask: CanvasRenderingContext2D | null = null;
let covered = 0;
let pointer: number | null = null;
let previous: { x: number; y: number } | null = null;
let sent = false;
function announce(text: string) { live.value = text; }
function buy() {
  if (locked.value || !view.value.open || view.value.bought >= SCRATCH_DAILY_LIMIT || balance.value < SCRATCH_PRICE || (ticket.value && !ticket.value.settled)) return;
  props.actions.dispatch({ type: 'fortune_kiosk', command: 'buy', owner: owner.value, serial: view.value.nextSerial });
  if (props.model.notice) announce(props.model.notice);
  else announce('刮卡已取，扣除 ' + priceLabel(SCRATCH_PRICE) + '。可以刮开银箔，也可以直接揭晓。');
}
function reveal() {
  const pending = ticket.value;
  if (!pending || pending.settled || sent || locked.value) return;
  sent = true;
  props.actions.dispatch({ type: 'fortune_kiosk', command: 'reveal', owner: owner.value, serial: pending.serial });
  if (props.model.notice) {
    announce(props.model.notice);
    // Preserve the card. A fresh foil lets either method be tried again.
    initializeFoil();
  }
}
function draw() {
  if (!view.value.open || view.value.dailyDrawUsed || locked.value) return;
  props.actions.dispatch({ type: 'fortune_kiosk', command: 'draw', owner: owner.value, day: state.value.clock.day });
  if (props.model.notice) announce(props.model.notice);
}
watch(() => ticket.value?.settled && ticket.value.serial, (serial, previousSerial) => {
  if (serial && !previousSerial && ticket.value?.result)
    announce(ticket.value.result.name + '，返还 ' + priceLabel(payout.value) + '，净变化 ' + netLabel.value + '。');
});
watch(() => view.value.sign?.id, (id, old) => {
  if (id && id !== old && view.value.sign) announce(view.value.sign.title + '。' + view.value.sign.effect + '，到今天午夜。');
});

function initializeFoil() {
  const el = canvas.value;
  occupied.fill(0); covered = 0; pointer = null; previous = null; pct.value = 0; sent = false;
  mask = el?.getContext('2d') ?? null;
  canDraw.value = mask !== null;
  if (!el || !mask) return;
  const c = mask;
  c.globalCompositeOperation = 'source-over';
  const surface = c.createLinearGradient(0, H, W, 0);
  [[0, '#6f747e'], [.19, '#d5cabb'], [.36, '#8a8d98'], [.53, '#ead8b8'], [.68, '#aab1b6'], [.84, '#f3e7cf'], [1, '#707684']]
    .forEach(([at, color]) => surface.addColorStop(Number(at), String(color)));
  c.fillStyle = surface; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(255,249,219,0.30)'; c.lineWidth = 1.15;
  for (let y = -20; y <= H + 20; y += 7) {
    c.beginPath(); c.moveTo(0, y);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, y + 13 * Math.sin(x / 37 + y / 29) * Math.sin(x / 106 - y / 81));
    c.stroke();
  }
  for (let i = 0; i < 4500; i++) {
    const x = (i * 147.5367 + (i % 23) * 17.45) % W, y = (i * 35.8741 + (i % 41) * 7.67) % H;
    c.fillStyle = i % 3 ? 'rgba(23,26,37,.15)' : 'rgba(255,252,223,.55)';
    c.fillRect(x, y, i % 9 ? 1 : 3, i % 17 ? 1 : 2);
  }
  c.strokeStyle = 'rgba(30,28,33,.47)'; c.setLineDash([4, 7]); c.strokeRect(12, 12, W - 24, H - 24); c.setLineDash([]);
  c.fillStyle = 'rgba(33,30,33,.74)'; c.textAlign = 'center';
  c.font = '600 26px "Noto Serif SC", "Songti SC", serif'; c.fillText('刮 / 开 / 银 / 箔', W / 2, H / 2 + 2);
  c.font = '12px ui-monospace, monospace'; c.fillText('FUKU  •  01', W / 2, H / 2 + 28);
}
onMounted(initializeFoil);
watch(canvas, initializeFoil, { flush: 'post' });

function coords(event: PointerEvent) {
  const box = canvas.value!.getBoundingClientRect();
  return { x: (event.clientX - box.left) * W / box.width, y: (event.clientY - box.top) * H / box.height };
}
function rub(a: { x: number; y: number }, b: { x: number; y: number }, zoom: number) {
  if (!mask || sent || !ticket.value || ticket.value.settled || locked.value) return;
  const radius = Math.max(22, Math.min(47, 17 / Math.max(.2, zoom)));
  mask.globalCompositeOperation = 'destination-out';
  mask.strokeStyle = '#000'; mask.fillStyle = '#000'; mask.lineWidth = 2 * radius; mask.lineCap = 'round';
  mask.beginPath(); mask.moveTo(a.x, a.y); mask.lineTo(b.x, b.y); mask.stroke();
  mask.beginPath(); mask.arc(b.x, b.y, radius, 0, Math.PI * 2); mask.fill();
  // Segment sampling keeps fast swipes and redraws equivalent; already scraped slots never count twice.
  const dx = b.x - a.x, dy = b.y - a.y, length2 = dx * dx + dy * dy;
  const cellW = W / GRID_X, cellH = H / GRID_Y;
  const minX = Math.max(0, Math.floor((Math.min(a.x, b.x) - radius) / cellW));
  const maxX = Math.min(GRID_X - 1, Math.floor((Math.max(a.x, b.x) + radius) / cellW));
  const minY = Math.max(0, Math.floor((Math.min(a.y, b.y) - radius) / cellH));
  const maxY = Math.min(GRID_Y - 1, Math.floor((Math.max(a.y, b.y) + radius) / cellH));
  for (let cy = minY; cy <= maxY; cy++) for (let cx = minX; cx <= maxX; cx++) {
    const slot = cy * GRID_X + cx;
    if (occupied[slot]) continue;
    const px = (cx + .5) * cellW - a.x, py = (cy + .5) * cellH - a.y;
    const t = length2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / length2)) : 0;
    if (Math.hypot(px - t * dx, py - t * dy) <= radius) { occupied[slot] = 1; covered++; }
  }
  pct.value = Math.round(covered / occupied.length * 100);
  if (pct.value >= 43) reveal();
}
function start(event: PointerEvent) {
  if (event.button !== 0 || pointer !== null || !canvas.value || !mask || locked.value) return;
  event.preventDefault();
  pointer = event.pointerId;
  try { canvas.value.setPointerCapture(pointer); } catch { /* Input can still be completed by the reveal button. */ }
  previous = coords(event);
  rub(previous, previous, canvas.value.clientWidth / W);
}
function move(event: PointerEvent) {
  if (event.pointerId !== pointer || !previous || !canvas.value) return;
  const point = coords(event);
  rub(previous, point, canvas.value.clientWidth / W);
  previous = point;
}
function end(event: PointerEvent) {
  if (event.pointerId === pointer) { pointer = null; previous = null; }
}
</script>

<template>
  <section class="fortune-panel" :class="'fortune-panel-' + mode">
    <div class="fortune-panel-mast">
      <div class="fortune-mast-title"><small>商店街市场区 / 〇七</small><h2>{{ mode === 'ticket' ? '金曜刮卡' : '木筒一日签' }}</h2></div>
      <p class="fortune-mast-seal" aria-hidden="true">{{ mode === 'ticket' ? '福' : '签' }}</p>
    </div>
    <p class="sr-only" role="status" aria-atomic="true">{{ live }}</p>

    <template v-if="mode === 'ticket'">
      <div class="fortune-ticket" :data-revealed="ticket?.settled ? '' : undefined" :data-fortune-serial="ticket?.serial"
        :class="{ 'is-prize': ticket?.settled && net > 0 }">
        <div aria-hidden="true" class="fortune-ticket-etch"></div>
        <div class="fortune-ticket-id"><span>福运亭制 / 刮奖票</span><span>{{ ticket ? String(ticket.serial).padStart(5, '0') : '见本' }}</span></div>
        <div class="fortune-scratch-window">
          <Transition name="fortune-flare" mode="out-in">
            <div v-if="ticket?.result" :key="'settled' + ticket.serial" class="fortune-ticket-result" data-fortune-result>
              <span aria-hidden="true" class="fortune-result-mark">{{ ticket.result.mark }}</span>
              <strong>{{ ticket.result.name }} <small>{{ ticket.result.multiplier }}×</small></strong>
              <span>返还 {{ priceLabel(payout) }} · 净变化 {{ netLabel }}</span>
            </div>
            <div v-else :key="ticket?.serial ?? 'sample'" class="fortune-ticket-blank"><span>{{ ticket ? '福' : '样' }}</span><small>{{ ticket ? '刮开银箔后见结果' : '从柜台取卡后刮开' }}</small></div>
          </Transition>
          <canvas v-if="ticket && !ticket.settled" :key="ticket.serial" ref="canvas" :width="W" :height="H"
            aria-hidden="true" :class="{ 'is-unavailable': !canDraw }"
            @pointerdown="start" @pointermove="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end" />
        </div>
        <div class="fortune-ticket-footer"><span>银箔一经揭开，即按票面返还</span><span>{{ priceLabel(SCRATCH_PRICE) }}</span></div>
      </div>
      <div v-if="ticket && !ticket.settled" class="fortune-scratch-actions">
        <div v-if="canDraw"><span>{{ pct }}% 已刮开</span><div class="fortune-progress"><i :style="{ width: pct + '%' }"></i></div></div>
        <button type="button" class="fortune-button fortune-button-ghost" data-fortune-reveal :disabled="locked" @click="reveal">直接揭晓</button>
      </div>
      <div v-else class="fortune-purchase">
        <div><strong>{{ priceLabel(balance) }}</strong><span>游戏内余额 · 今日 {{ view.bought }}/{{ SCRATCH_DAILY_LIMIT }} 张</span></div>
        <button type="button" class="fortune-button" data-fortune-buy :disabled="locked || !view.open || view.bought >= SCRATCH_DAILY_LIMIT || balance < SCRATCH_PRICE" @click="buy">
          {{ !view.open ? '已打烊' : view.bought >= SCRATCH_DAILY_LIMIT ? '今日已取完' : balance < SCRATCH_PRICE ? '余额不足' : (ticket ? '再取一张' : '取一张刮卡') + ' · ' + priceLabel(SCRATCH_PRICE) }}
        </button>
      </div>
      <p class="fortune-pity"><strong>{{ view.blanks >= SCRATCH_PITY_BLANKS ? '下一张保底' : '连续空票 ' + view.blanks + ' / ' + SCRATCH_PITY_BLANKS }}</strong> · 连续四张返还为零，下一张至少返还 {{ priceLabel(SCRATCH_PRICE / 2) }}。保底仍可能亏损。</p>
      <details class="fortune-odds" open>
        <summary>票种与常规概率</summary>
        <dl><div v-for="tier in SCRATCH_TIERS" :key="tier.name">
          <dt>{{ tier.name }}</dt><dd>{{ tier.multiplier }}× · {{ priceLabel(tier.multiplier * SCRATCH_PRICE) }}</dd><dd>{{ tier.odds }}%</dd>
        </div></dl>
        <p>倍率按 {{ priceLabel(SCRATCH_PRICE) }} 票价计算。保底张原本抽到 0× 时改为 0.5×，其他档位概率不变。</p>
      </details>
    </template>

    <template v-else>
      <div class="fortune-scroll-stage" :class="{ 'is-drawn': view.sign }">
        <div class="fortune-sign-halo" aria-hidden="true"></div>
        <Transition name="fortune-scroll">
          <article v-if="view.sign" :key="view.sign.id" class="fortune-sign-paper" data-fortune-sign-result>
            <span class="fortune-sign-kicker">福运亭 / 今日之签</span>
            <strong>{{ view.sign.name }}</strong>
            <p>{{ view.sign.verse }}</p>
            <span class="fortune-sign-effect">{{ view.sign.effect }}</span>
            <small>民族精神 · 今日 24:00 到期</small>
          </article>
          <div v-else class="fortune-tube-decoration" aria-hidden="true">
            <i></i><i></i><i></i><i></i><strong>福</strong>
          </div>
        </Transition>
      </div>
      <p class="fortune-sign-rule">每天每人可免费抽一支，签意作为民族精神只在今天生效。</p>
      <button v-if="!view.sign" type="button" class="fortune-button fortune-sign-draw" data-fortune-draw
        :disabled="locked || !view.open || view.dailyDrawUsed" @click="draw">
        {{ view.dailyDrawUsed ? '今日已抽过' : view.open ? '摇出一支签' : '已打烊 · ' + fortuneKiosk.hours }}
      </button>
    </template>
  </section>
</template>
