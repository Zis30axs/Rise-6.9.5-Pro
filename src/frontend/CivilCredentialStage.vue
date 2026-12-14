<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue';
import CivilCredentialFace from './CivilCredentialFace.vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import { civilCredential } from './civil-credential';
import { civilArt } from './civil-credential-art';
import type { ResidentIdentityCard } from './identity-card';
import type { MapAvatarIdentity } from './map-character-avatar';
import shyUrl from '../../assets/downtown-art/characters/mutsumi/uniform/shy.webp';
import smileUrl from '../../assets/downtown-art/characters/mutsumi/uniform/smile.webp';

const props = defineProps<{ card: ResidentIdentityCard; avatar: MapAvatarIdentity }>();
const data = computed(() => civilCredential(props.card));
const art = civilArt();
const poses = [
  { name: '正装', src: undefined },
  { name: '浅笑', src: smileUrl },
  { name: '微赧', src: shyUrl },
];
const pose = ref(0);
const turns = ref(0);
const back = computed(() => Math.abs(turns.value % 2) === 1);
const angled = ref(false);
const pitch = ref(0);
const yaw = ref(0);
const shine = ref(0);
const dragging = ref(false);
const rotation = computed(() => ({
  '--cv-y': (turns.value * 180 + yaw.value + (angled.value ? -22 : 0)) + 'deg',
  '--cv-x': (pitch.value + (angled.value ? -10 : 0)) + 'deg',
  '--cv-light': Math.round(63 + shine.value * 39 + (angled.value ? -33 : 0)) + '%',
  '--cv-hue': Math.round(shine.value * 112 + (angled.value ? -75 : 0)) + 'deg',
}));
const clamp = (n: number) => Math.min(1, Math.max(-1, n));
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let grab: { id: number; x: number; y: number; width: number } | undefined;
let dragged = false;

function resetTilt() {
  pitch.value = yaw.value = shine.value = 0;
}
function flip(direction = 1) {
  turns.value += direction;
  angled.value = false;
  resetTilt();
}
function tap(event: MouseEvent) {
  if (!dragged || event.detail === 0) flip();
  dragged = false;
}
function begin(event: PointerEvent) {
  if (grab || !event.isPrimary || event.button !== 0) return;
  const el = event.currentTarget as HTMLButtonElement;
  grab = { id: event.pointerId, x: event.clientX, y: event.clientY, width: el.clientWidth };
  dragged = false;
  el.setPointerCapture(event.pointerId);
}
function move(event: PointerEvent) {
  if (!grab) {
    if (event.pointerType !== 'mouse' || reduced()) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    shine.value = clamp((event.clientX - rect.left) * 2 / rect.width - 1);
    yaw.value = shine.value * 5;
    pitch.value = -clamp((event.clientY - rect.top) * 2 / rect.height - 1) * 5;
    return;
  }
  if (event.pointerId !== grab.id) return;
  const dx = event.clientX - grab.x, dy = event.clientY - grab.y;
  if (!dragged && Math.hypot(dx, dy) < 7) return;
  dragged = true;
  if (reduced()) return;
  dragging.value = true;
  pitch.value = -clamp(dy / 100) * 23;
  yaw.value = clamp(dx / (grab.width * .48)) * 168;
  shine.value = clamp(dx / (grab.width * .25));
}
function finish(event: PointerEvent) {
  if (!grab || event.pointerId !== grab.id) return;
  const dx = event.clientX - grab.x, dy = event.clientY - grab.y;
  if (event.type === 'pointerup' && Math.abs(dx) >= Math.min(74, grab.width * .17) && Math.abs(dx) > Math.abs(dy)) {
    dragged = true;
    flip(Math.sign(dx));
  }
  grab = undefined;
  dragging.value = false;
  resetTilt();
}

const dialog = ref<HTMLDialogElement>();
const opener = ref<HTMLButtonElement>();
const closeButton = ref<HTMLButtonElement>();
const zoom = ref(100);
const inspecting = ref(false);
const dialogTitle = useId() + '-civil-title';
async function inspect() {
  const el = dialog.value;
  if (!el || el.open) return;
  zoom.value = 100;
  inspecting.value = true;
  if (typeof el.showModal === 'function') el.showModal();
  else el.setAttribute('open', '');
  await nextTick();
  el.scrollTop = 0;
  closeButton.value?.focus({ preventScroll: true });
}
function closed() {
  inspecting.value = false;
  opener.value?.focus({ preventScroll: true });
}
function close() {
  const el = dialog.value;
  if (!el?.open) return;
  if (typeof el.close === 'function') el.close();
  else { el.removeAttribute('open'); closed(); }
}
function backdrop(event: MouseEvent) {
  const el = dialog.value;
  if (!el || event.target !== el) return;
  const r = el.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
}
function adjustZoom(delta: number) {
  zoom.value = Math.min(200, Math.max(100, zoom.value + delta));
}
</script>

<template>
  <section class="cv-stage" data-cred-mode="civil" aria-label="个人番号卡">
    <img class="cv-river" :src="art.river" draggable="false" alt="">
    <div v-if="!data.issued" class="cv-no-record" data-civil-unissued>
      <MapCharacterAvatar class="idcard-avatar" v-bind="avatar" />
      <strong>{{ data.name }}</strong><p>暂无个人番号卡登记记录</p>
    </div>

    <template v-else>
      <div class="cv-table" data-idcard-3d-stage>
        <div class="cv-frame" :style="rotation">
          <div class="cv-rotor" :class="{ 'cv-dragging': dragging }">
            <div class="cv-layer cv-obverse" :inert="back || undefined" :aria-hidden="back || undefined">
              <CivilCredentialFace :data="data" :avatar="avatar" :pose-url="poses[pose].src" />
            </div>
            <div class="cv-layer cv-back" :inert="!back || undefined" :aria-hidden="!back || undefined">
              <CivilCredentialFace reverse :data="data" :avatar="avatar" />
            </div>
          </div>
          <button class="cv-hit" type="button" :aria-label="back ? '翻回证件正面' : '翻到证件背面'"
                  :aria-pressed="back" @pointerdown="begin" @pointermove="move" @pointerup="finish"
                  @pointercancel="finish" @lostpointercapture="finish" @pointerleave="!grab && resetTilt()"
                  @click="tap" @keydown.left.prevent="flip(-1)" @keydown.right.prevent="flip()" />
        </div>
      </div>
      <div class="cv-tools">
        <div v-if="card.id === 'bang-mutsumi' && !back" class="cv-poses" role="group" aria-label="证件照神态">
          <span>证件照</span>
          <button v-for="(item, i) in poses" :key="item.name" type="button"
                  :aria-pressed="pose === i" @click="pose = i">{{ item.name }}</button>
        </div>
        <p v-else class="cv-caption" aria-live="polite">{{ back ? '个人番号与追记栏' : '轻点或横向拖动翻面' }}</p>
        <div class="cv-actions">
          <button type="button" data-civil-flip :aria-pressed="back" @click="flip()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8Q1 9 1 12t8 4m9 0q5-1 5-4t-8-4M6 13l3 3-3 3m12-8-3-3 3-3"/><rect x="10" y="4" width="4" height="16" rx="1"/></svg>
            {{ back ? '正面' : '翻面' }}
          </button>
          <button type="button" data-civil-angle :aria-pressed="angled" @click="angled = !angled">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 7 16-4 4 14-16 4zM4 11l15-4M5 14l15-4"/></svg>
            {{ angled ? '平视' : '斜看' }}
          </button>
          <button ref="opener" type="button" class="cv-enlarge" data-civil-inspect aria-haspopup="dialog" @click="inspect">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg>
            放大查看
          </button>
        </div>
        <p class="cv-foot">{{ data.authority }} · {{ data.issue }} 交付</p>
      </div>

      <dialog ref="dialog" class="cv-dialog" data-shell-native-dialog :aria-labelledby="dialogTitle"
              aria-modal="true" @keydown.esc.stop.prevent="close" @cancel.prevent="close" @close="closed" @click="backdrop">
        <div class="cv-dialog-head">
          <h5 :id="dialogTitle">身份证 · {{ back ? '背面' : '正面' }}</h5>
          <button ref="closeButton" type="button" aria-label="关闭" @click="close">×</button>
        </div>
        <template v-if="inspecting">
          <div class="cv-zoom-area" tabindex="0" aria-label="证件放大图">
            <CivilCredentialFace :data="data" :avatar="avatar" :pose-url="poses[pose].src" :reverse="back"
                                 :style="{ width: zoom + '%' }" />
          </div>
          <div class="cv-zoom-controls">
            <button type="button" aria-label="缩小证件" :disabled="zoom <= 100" @click="adjustZoom(-25)">−</button>
            <output>{{ zoom }}%</output>
            <button type="button" aria-label="放大证件" :disabled="zoom >= 200" @click="adjustZoom(25)">＋</button>
            <button type="button" @click="flip()">{{ back ? '看正面' : '看背面' }}</button>
          </div>
          <dl class="cv-reading">
            <div><dt>姓名</dt><dd>{{ data.name }}<small v-if="data.nativeName !== data.name">{{ data.nativeName }}</small></dd></div>
            <div><dt>出生</dt><dd>{{ data.birthLabel }}</dd></div>
            <template v-if="!back">
              <div><dt>性别</dt><dd>{{ data.gender }}</dd></div>
              <div><dt>住所</dt><dd>{{ data.address }}</dd></div>
              <div><dt>交付机关</dt><dd>{{ data.authority }}</dd></div>
              <div><dt>交付日期</dt><dd>{{ data.issue }}</dd></div>
              <div><dt>证件有效期至</dt><dd>{{ data.expiry }}</dd></div>
              <div><dt>电子证明书有效期至</dt><dd>{{ data.certificate }}</dd></div>
            </template>
            <template v-else>
              <div><dt>个人番号</dt><dd>{{ data.blocks.join(' ') }}</dd></div>
              <div><dt>追记栏</dt><dd>无追记事项</dd></div>
            </template>
          </dl>
        </template>
      </dialog>
    </template>
  </section>
</template>
