<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import type { ShellActions, ShellModel } from './types';
import { activeProtagonist } from '../runtime/protagonist-world';
import { fortuneKioskView } from '../runtime/fortune-kiosk';
import { fortuneKiosk, SCRATCH_DAILY_LIMIT, SCRATCH_PITY_BLANKS, SCRATCH_PRICE, SCRATCH_TIERS } from '../runtime/fortune-kiosk-data';
import { slipArt, ticketArt } from './fortune-art/papers.js';
import { renderSignTube } from './fortune-art/scene.js';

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
const serial = computed(() => ticket.value ? String(ticket.value.serial).padStart(5, '0') : '见本');
const price = SCRATCH_PRICE;
const inkId = useId();
const paper = computed(() => ticketArt({
  id: inkId + '-ticket', num: serial.value, mult: ticket.value?.result?.multiplier ?? 0,
  price, payout: payout.value, label: ticket.value?.result?.name,
}));

const tube = renderSignTube(inkId + '-tube');
function splitInk(text: string, max: number) {
  const lines: string[] = [];
  let line = '';
  for (const phrase of text.split(/(?<=[，、。])/)) {
    if (line.length + phrase.length > max && line) { lines.push(line); line = ''; }
    line += phrase;
    while (line.length > max) { lines.push(line.slice(0, max)); line = line.slice(max); }
  }
  if (line) lines.push(line);
  return lines;
}
const signArt = computed(() => {
  const sign = view.value.sign;
  if (!sign) return '';
  return slipArt({
    id: inkId + '-sign', rank: sign.name, verseLines: splitInk(sign.verse, 8),
    perkLines: splitInk(sign.effect.replace(/^今日/, ''), 12),
    num: state.value.clock.day,
  });
});

const drawing = ref(false);
let animationTimer: number | undefined;
const signing = computed(() => !!view.value.sign && !drawing.value);
const svg = ref<SVGSVGElement | null>(null);
const direct = ref<HTMLButtonElement | null>(null);
const verdict = ref<HTMLElement | null>(null);
const live = ref('');
const error = ref('');
const pct = ref(0);
const strokes = ref('');
const W = 396, H = 156, X = 204, Y = 146, GRID_X = 38, GRID_Y = 16;
const occupied = new Uint8Array(GRID_X * GRID_Y);
let covered = 0, sent = false;
let pointer: number | null = null;
type Point = { x: number; y: number };
let previous: Point | null = null;

function resetFoil() {
  occupied.fill(0); covered = 0; pointer = null; previous = null;
  pct.value = 0; sent = false; strokes.value = '';
}
watch([owner, () => ticket.value?.serial], resetFoil, { flush: 'sync' });
function buy() {
  if (locked.value || !view.value.open || view.value.bought >= SCRATCH_DAILY_LIMIT || balance.value < price || (ticket.value && !ticket.value.settled)) return;
  error.value = '';
  props.actions.dispatch({ type: 'fortune_kiosk', command: 'buy', owner: owner.value, serial: view.value.nextSerial });
  if (props.model.notice) error.value = props.model.notice;
  else {
    live.value = '刮卡已取，扣除 ' + priceLabel(price) + '。可以刮开银箔，也可以直接揭晓。';
    void nextTick(() => direct.value?.focus({ preventScroll: true }));
  }
}
function reveal() {
  const pending = ticket.value;
  if (!pending || pending.settled || sent || locked.value) return;
  sent = true;
  error.value = '';
  props.actions.dispatch({ type: 'fortune_kiosk', command: 'reveal', owner: owner.value, serial: pending.serial });
  if (props.model.notice) {
    error.value = props.model.notice;
    // Keep the native pending receipt available and a fresh foil for retry.
    resetFoil();
  }
}
function draw() {
  if (!view.value.open || view.value.dailyDrawUsed || locked.value || drawing.value) return;
  error.value = '';
  drawing.value = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  props.actions.dispatch({ type: 'fortune_kiosk', command: 'draw', owner: owner.value, day: state.value.clock.day });
  if (props.model.notice) { error.value = props.model.notice; drawing.value = false; return; }
  if (drawing.value) animationTimer = window.setTimeout(() => { drawing.value = false; }, 720);
}
onBeforeUnmount(() => { if (animationTimer !== undefined) window.clearTimeout(animationTimer); });
watch(() => ticket.value?.settled && ticket.value.serial, (serial, previousSerial) => {
  if (serial && serial !== previousSerial && ticket.value?.result) {
    live.value = ticket.value.result.name + '，返还 ' + priceLabel(payout.value) + '，净变化 ' + netLabel.value + '。';
    void nextTick(() => verdict.value?.focus({ preventScroll: true }));
  }
});
watch(signing, (visible, previous) => {
  if (visible && !previous && view.value.sign) {
    live.value = view.value.sign.title + '。' + view.value.sign.verse + view.value.sign.effect + '，到今天午夜。';
    void nextTick(() => verdict.value?.focus({ preventScroll: true }));
  }
});

function coords(event: PointerEvent): Point | null {
  const el = svg.value;
  const matrix = el?.getScreenCTM?.();
  if (!el || !matrix) return null;
  const point = el.createSVGPoint();
  point.x = event.clientX; point.y = event.clientY;
  const p = point.matrixTransform(matrix.inverse());
  return { x: Math.max(X-32, Math.min(X+W+32, p.x)), y: Math.max(Y-32, Math.min(Y+H+32, p.y)) };
}
function rub(a: Point, b: Point) {
  if (!svg.value || sent || !ticket.value || ticket.value.settled || locked.value) return;
  const radius = 25, dx = b.x - a.x, dy = b.y - a.y, length2 = dx * dx + dy * dy;
  strokes.value += `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${(b.x + .03).toFixed(2)} ${b.y.toFixed(1)}`;
  const cellW = W / GRID_X, cellH = H / GRID_Y;
  const minX = Math.max(0, Math.floor((Math.min(a.x, b.x) - X - radius) / cellW));
  const maxX = Math.min(GRID_X - 1, Math.floor((Math.max(a.x, b.x) - X + radius) / cellW));
  const minY = Math.max(0, Math.floor((Math.min(a.y, b.y) - Y - radius) / cellH));
  const maxY = Math.min(GRID_Y - 1, Math.floor((Math.max(a.y, b.y) - Y + radius) / cellH));
  for (let cy = minY; cy <= maxY; cy++) for (let cx = minX; cx <= maxX; cx++) {
    const slot = cy * GRID_X + cx;
    if (occupied[slot]) continue;
    const px = X + (cx + .5) * cellW - a.x, py = Y + (cy + .5) * cellH - a.y;
    const t = length2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / length2)) : 0;
    if (Math.hypot(px - t * dx, py - t * dy) <= radius) { occupied[slot] = 1; covered++; }
  }
  pct.value = Math.round(covered / occupied.length * 100);
  if (pct.value >= 43) reveal();
}
function start(event: PointerEvent) {
  if (event.button !== 0 || pointer !== null || !svg.value || locked.value) return;
  const point = coords(event);
  if (!point) return;
  event.preventDefault();
  pointer = event.pointerId;
  try { svg.value.setPointerCapture(pointer); } catch { /* The direct reveal button remains available. */ }
  previous = point; rub(point, point);
}
function move(event: PointerEvent) {
  if (event.pointerId !== pointer || !previous) return;
  const point = coords(event);
  if (!point || Math.hypot(point.x - previous.x, point.y - previous.y) < 1.6) return;
  rub(previous, point); previous = point;
}
function end(event: PointerEvent) {
  if (event.pointerId === pointer) { pointer = null; previous = null; }
}
</script>

<template>
  <section class="fortune-panel" :class="'fortune-panel-' + mode">
    <p class="sr-only" role="status" aria-atomic="true">{{ live }}</p>
    <template v-if="mode === 'ticket'">
      <svg ref="svg" class="fortune-paper fortune-ticket" :class="{ 'is-prize': ticket?.settled && payout > 0 }"
        viewBox="0 0 660 388" aria-hidden="true" :data-revealed="ticket?.settled ? '' : undefined" :data-fortune-serial="ticket?.serial"
        @pointermove="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end">
        <g v-html="paper" />
        <template v-if="!ticket?.settled">
          <defs>
            <linearGradient :id="inkId + '-foil'" x1="0" y1="0" x2="1" y2=".52">
              <stop stop-color="#787887"/><stop offset=".19" stop-color="#d5cabb"/><stop offset=".36" stop-color="#8a8d98"/><stop offset=".53" stop-color="#ead8b8"/>
              <stop offset=".68" stop-color="#aab1b6"/><stop offset=".84" stop-color="#f3e7cf"/><stop offset="1" stop-color="#707684"/>
            </linearGradient>
            <pattern :id="inkId + '-grid'" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 0L24 24M24 0L0 24" stroke="#fff" opacity=".26" stroke-width="2"/></pattern>
            <mask :id="inkId + '-erase'" maskUnits="userSpaceOnUse" :x="X" :y="Y" :width="W" :height="H" style="mask-type:luminance">
              <rect :x="X" :y="Y" :width="W" :height="H" rx="9" fill="#fff"/>
              <path :d="strokes" stroke="#000" stroke-linecap="round" stroke-width="50" fill="none"/>
            </mask>
          </defs>
          <g :mask="`url(#${inkId}-erase)`" pointer-events="none">
            <rect :x="X" :y="Y" :width="W" :height="H" rx="9" :fill="`url(#${inkId}-foil)`"/>
            <rect :x="X" :y="Y" :width="W" :height="H" rx="9" :fill="`url(#${inkId}-grid)`"/>
            <rect x="215" y="157" width="374" height="134" rx="8" fill="none" stroke="#fff9dc" stroke-opacity=".8" stroke-width="1.5" stroke-dasharray="3 7"/>
            <path d="M230 259Q306 234 402 265T575 261" stroke="#fff9dc" stroke-width="3" fill="none" opacity=".60"/>
            <text x="402" y="232" fill="#382e39" font-size="37" text-anchor="middle" font-weight="700" letter-spacing="4">{{ ticket ? '刮 开 此 处' : '见 本' }}</text>
          </g>
          <rect v-if="ticket" class="fortune-foil-target" :x="X" :y="Y" :width="W" :height="H" rx="9" fill="none" pointer-events="all" @pointerdown="start"/>
        </template>
        <g v-else class="fortune-ticket-stamp" fill="none" stroke="#a4292f" opacity=".88">
          <rect x="466" y="268" width="134" height="69" rx="6" stroke-width="4"/><rect x="470" y="272" width="126" height="61" rx="3" stroke-width="1.4"/>
          <text x="533" y="311" stroke="none" fill="#a4292f" font-size="32" font-weight="bold" text-anchor="middle">{{ payout ? '已兑' : '已刮' }}</text>
        </g>
      </svg>
      <div v-if="ticket?.settled && ticket.result" ref="verdict" tabindex="-1" class="fortune-verdict" data-fortune-result>
        <strong>{{ ticket.result.name }} · {{ ticket.result.multiplier }}×</strong>
        <span>返还 {{ priceLabel(payout) }} · 净变化 {{ netLabel }}</span>
      </div>
      <div v-if="ticket && !ticket.settled" class="fortune-scratch-actions">
        <div><span>{{ pct }}% 已刮开</span><div class="fortune-progress"><i :style="{ width: pct + '%' }"></i></div></div>
        <button ref="direct" type="button" class="fortune-button" data-fortune-reveal :disabled="locked" @click="reveal">直接揭晓</button>
      </div>
      <div v-else class="fortune-purchase">
        <div><strong>{{ priceLabel(balance) }}</strong><span>余额 · 今日 {{ view.bought }}/{{ SCRATCH_DAILY_LIMIT }} 张</span></div>
        <button type="button" class="fortune-button" data-fortune-buy :disabled="locked || !view.open || view.bought >= SCRATCH_DAILY_LIMIT || balance < price" @click="buy">
          {{ !view.open ? '已打烊' : view.bought >= SCRATCH_DAILY_LIMIT ? '今日已取完' : balance < price ? '余额不足' : (ticket ? '再取一张' : '取一张刮卡') + ' · ' + priceLabel(price) }}
        </button>
      </div>
      <details class="fortune-odds">
        <summary>票种、返还与保底</summary>
        <p><strong>{{ view.blanks >= SCRATCH_PITY_BLANKS ? '下一张保底' : '连续空票 ' + view.blanks + ' / ' + SCRATCH_PITY_BLANKS }}</strong> · 连续四张返还为零，下一张至少返还 {{ priceLabel(price / 2) }}。保底仍可能亏损。</p>
        <dl><div v-for="tier in SCRATCH_TIERS" :key="tier.name">
          <dt>{{ tier.name }}</dt><dd>{{ tier.multiplier }}× · {{ priceLabel(tier.multiplier * price) }}</dd><dd>{{ tier.odds }}%</dd>
        </div></dl>
        <p>倍率按 {{ priceLabel(price) }} 票价计算。保底张原本抽到 0× 时改为 0.5×，其他档位概率不变。</p>
      </details>
    </template>

    <template v-else>
      <div class="fortune-sign-stage">
        <Transition name="fortune-scroll" mode="out-in">
          <svg v-if="signing" :key="view.sign?.id" class="fortune-paper fortune-sign-slip" viewBox="0 0 340 642" aria-hidden="true" v-html="signArt"/>
          <svg v-else key="tube" class="fortune-paper fortune-sign-tube" :class="{ 'is-shaking': drawing }" viewBox="-132 0 264 426" aria-hidden="true" v-html="tube"/>
        </Transition>
      </div>
      <div v-if="signing && view.sign" ref="verdict" tabindex="-1" class="fortune-verdict" data-fortune-sign-result>
        <strong class="sr-only">{{ view.sign.name }}</strong><span class="sr-only">{{ view.sign.verse }}</span>
        <span>{{ view.sign.effect }}</span><small>民族精神 · 今日 24:00 到期</small>
      </div>
      <p v-else class="fortune-sign-rule">每天每人可免费抽一支。</p>
      <button v-if="!signing" type="button" class="fortune-button fortune-sign-draw" data-fortune-draw
        :disabled="locked || !view.open || view.dailyDrawUsed || drawing" @click="draw">
        {{ drawing ? '听签响' : view.dailyDrawUsed ? '今日已抽过' : view.open ? '摇出一支签' : '已打烊 · ' + fortuneKiosk.hours }}
      </button>
    </template>
    <p v-if="error" class="fortune-error" role="alert">{{ error }}</p>
  </section>
</template>
