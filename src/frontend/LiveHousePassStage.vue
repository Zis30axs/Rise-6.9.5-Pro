<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import type { LivehousePassView } from './credentials';
import type { MapAvatarIdentity } from './map-character-avatar';
import { studentBadgeArt } from './student-credential-art';

const props = defineProps<{
  view: LivehousePassView;
  avatar: MapAvatarIdentity;
}>();

const bandId = ref('');
const back = ref(false);
const pull = ref(0);
const gleam = ref('58%');
const pass = computed(() => props.view.passes.find(candidate => candidate.bandId === bandId.value) ?? props.view.passes[0]);
const beamPalette = [
  ['#f7b39d', '#bd6265', '#522733'], ['#c9b3f0', '#9b75cd', '#482a5a'],
  ['#bce3f0', '#6f9dbc', '#213c54'], ['#f6d7a1', '#bd8860', '#4d352e'],
];
const palette = computed(() => {
  const key = pass.value?.bandId ?? '';
  // Decorative color only; artist and venue access come from the registry.
  const color = beamPalette[key ? Array.from(key).reduce((n, c) => n + (c.codePointAt(0) ?? 0), 0) % beamPalette.length : 0]!;
  return { '--lh-light': color[0], '--lh-metal': color[1], '--lh-shade': color[2] };
});
const display = computed(() => ({
  ...palette.value, '--lh-rotation': (back.value ? 180 : 0) + 'deg',
  '--lh-pull': pull.value + 'deg', '--lh-glow': gleam.value,
}));
watch(() => pass.value?.bandId, () => { back.value = false; pull.value = 0; });

const bars = Array.from({ length: 25 }, (_, index) => {
  const h = 5 + Math.sin(index * 1.2) ** 2 * (13 + 12 * Math.sin(index * .54) ** 2);
  return { x: 5 + index * 5.6, y: 16 - h / 2, h };
});

let pointer: { id: number; x: number; y: number } | null = null;
let ignoreTap = false;
function flip() {
  back.value = !back.value;
  pull.value = 0;
}
function onPress(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return;
  ignoreTap = false;
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
}
function onMove(event: PointerEvent) {
  const target = event.currentTarget as HTMLButtonElement;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (event.pointerType === 'mouse' && !reduce) {
    const rect = target.getBoundingClientRect();
    if (rect.width) gleam.value = Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100)).toFixed(1) + '%';
  }
  if (!pointer || pointer.id !== event.pointerId) return;
  const dx = Math.abs(event.clientX - pointer.x), dy = Math.abs(event.clientY - pointer.y);
  if (dx < 10 || dx <= dy) { pull.value = 0; return; }
  if (!target.hasPointerCapture(event.pointerId)) target.setPointerCapture(event.pointerId);
  if (!reduce) pull.value = Math.min(62, dx * .85) * (back.value ? -1 : 1);
}
function onRelease(event: PointerEvent) {
  if (!pointer || pointer.id !== event.pointerId) return;
  const x = Math.abs(event.clientX - pointer.x), y = Math.abs(event.clientY - pointer.y);
  pointer = null;
  if (event.type === 'pointerup' && x >= 35 && x >= y * 1.2) {
    ignoreTap = true;
    flip();
  } else pull.value = 0;
}
function onLeave(event: PointerEvent) {
  gleam.value = '58%';
  if (!(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) onRelease(event);
}
function onTap(event: MouseEvent) {
  if (event.detail > 0 && ignoreTap) { ignoreTap = false; return; }
  flip();
}
</script>

<template>
  <section class="lh-pass-stage" data-cred-mode="pass" aria-label="Live House 出演通行证" :style="palette">
    <div class="lh-night" aria-hidden="true">
      <img class="lh-stars" :src="studentBadgeArt.lights" alt="" draggable="false">
      <img class="lh-city" :src="studentBadgeArt.skyline" alt="" draggable="false">
      <svg class="lh-stage-rigging" viewBox="0 0 600 430" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
        <path d="M0 32H600M0 59H600M0 90H600M15 33 51 59 88 33 124 59 161 33 197 59 234 33 270 59 307 33 343 59 380 33 416 59 453 33 489 59 526 33 562 59 599 33" stroke="#bca1c8" stroke-opacity=".32" stroke-width="2"/>
        <path d="M105 59l15 30h-30Zm390 0 15 30h-30Z" fill="#e8bbbf" fill-opacity=".46"/>
        <path d="m105 78-105 220 278 8Z" fill="#cf8197" fill-opacity=".09"/>
        <path d="m495 78-173 232 278-12Z" fill="#ad92da" fill-opacity=".11"/>
      </svg>
    </div>

    <div v-if="view.passes.length > 1" class="lh-band-picker" role="group" aria-label="所属乐队">
      <span>所属乐队</span>
      <button v-for="item in view.passes" :key="item.bandId" type="button"
              :aria-pressed="item.bandId === pass?.bandId" @click="bandId = item.bandId">{{ item.bandName }}</button>
    </div>

    <template v-if="pass">
      <div class="lh-display">
        <div :key="pass.bandId" class="lh-rig" :class="{ 'lh-rig-back': back, 'lh-dragging': pull !== 0 }" :style="display">
          <div class="lh-lanyard" aria-hidden="true"></div>
          <svg class="lh-clasp" viewBox="0 0 56 70" aria-hidden="true">
            <path d="M17 3h22v19H17z" fill="#16141c" stroke="#ac928d"/>
            <path d="M23 14h10v10H23z" fill="#201923" stroke="#ad948a"/>
            <path d="M16 24h24v20q0 14-12 14T16 44z" fill="none" stroke="#1c121e" stroke-width="7"/>
            <path d="M16 24h24v20q0 14-12 14T16 44z" fill="none" stroke="#c3a6a0" stroke-width="4.3"/>
            <path d="M16 25h24M22 54q6 4 12 0" fill="none" stroke="#fff1d8" stroke-width="1.6"/>
            <rect x="12" y="16" width="32" height="12" rx="3" fill="#9e7b77" stroke="#efcec5"/>
            <path d="M15 19h26M15 25h26" stroke="#e5bfb6" stroke-width="1.1"/>
          </svg>
          <div class="lh-plate">
            <article class="lh-face lh-front" data-livehouse-pass :inert="back ? true : undefined" :aria-hidden="back ? true : undefined">
              <span class="lh-slot" aria-hidden="true"></span>
              <div class="lh-poster" aria-hidden="true"></div>
              <header class="lh-top">
                <div class="lh-brand"><small>LIVE HOUSE</small><strong>出演通行证</strong></div>
                <span class="lh-artist">ARTIST</span>
              </header>
              <div class="lh-headliner">
                <span class="lh-overline">所属乐队</span>
                <strong :class="{ 'lh-name-long': pass.bandName.length > 11 }">{{ pass.bandName }}</strong>
                <svg viewBox="0 0 144 32" fill="none" aria-hidden="true" class="lh-sound">
                  <path d="M0 16h144" stroke="currentColor" stroke-opacity=".45"/>
                  <rect v-for="{x,y,h} in bars" :key="x" :x="x" :y="y" width="1.8" :height="h" rx=".9" fill="currentColor"/>
                </svg>
              </div>
              <div class="lh-holder">
                <div class="lh-photo" role="img" :aria-label="avatar.name + '通行证照片'"><MapCharacterAvatar v-bind="avatar" class="idcard-avatar" /></div>
                <div class="lh-holder-data">
                  <span class="lh-overline">持证人</span>
                  <strong>{{ avatar.name }}</strong>
                  <span class="lh-role">{{ pass.role }}<b v-if="pass.isLeader">队长</b></span>
                </div>
              </div>
              <footer class="lh-stub">
                <span><small>登记</small><b>{{ pass.joinedOn }}</b></span>
                <span><small>通行证编号</small><b>{{ pass.passNo }}</b></span>
              </footer>
              <span class="lh-light-sweep" aria-hidden="true"></span>
            </article>

            <article class="lh-face lh-back" data-livehouse-pass-back :inert="!back ? true : undefined" :aria-hidden="!back ? true : undefined">
              <span class="lh-slot" aria-hidden="true"></span>
              <div class="lh-poster" aria-hidden="true"></div>
              <header class="lh-top lh-top-reverse">
                <div class="lh-brand"><small>LIVE HOUSE</small><strong>后台通行</strong></div>
                <span class="lh-artist">ACCESS</span>
              </header>
              <div class="lh-back-data">
                <section class="lh-access">
                  <h5>可出入</h5>
                  <ul aria-label="通行权限">
                    <li>舞台与后台</li><li>试音排练</li>
                    <li v-if="pass.isLeader">演出档期预约</li>
                  </ul>
                </section>
                <section class="lh-crew">
                  <h5>乐队成员 <small>{{ pass.memberNames.length }} 人</small></h5>
                  <p>{{ pass.memberNames.join('、') }}</p>
                  <small>队长 · {{ pass.leaderName }}</small>
                </section>
                <section class="lh-show">
                  <h5>下一场演出</h5>
                  <p v-if="pass.nextShow"><strong>{{ pass.nextShow.title }}</strong><small>{{ pass.nextShow.when }}</small></p>
                  <p v-else>暂无预约演出</p>
                </section>
              </div>
              <footer class="lh-stub lh-stub-back"><span>凭乐队登记发放 · 退团即失效</span></footer>
              <span class="lh-light-sweep" aria-hidden="true"></span>
            </article>
          </div>
          <button type="button" class="lh-hit" :aria-label="back ? '翻回通行证正面' : '翻到通行证背面'" :aria-pressed="back"
                  @click="onTap" @pointerdown="onPress" @pointermove="onMove" @pointerup="onRelease"
                  @pointercancel="onRelease" @lostpointercapture="onRelease" @pointerleave="onLeave" />
        </div>
      </div>
      <p class="lh-guide" aria-live="polite">{{ back ? '后台通行与演出记录' : '出演当天，进后台时出示' }}</p>
      <div class="lh-controls">
        <button type="button" data-livehouse-flip :aria-pressed="back" @click="flip">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6C2 7 1 9 1 12s4 6 10 6m2-12c6 0 10 2 10 6 0 2-1 3-3 4M8 15l3 3-3 3M16 9l-3-3 3-3"/><rect x="8" y="9.5" width="8" height="5" rx="1.2"/></svg>
          {{ back ? '看正面' : '看背面' }}
        </button>
      </div>
      <details class="lh-full-notes">
        <summary>通行证详细资料</summary>
        <p>所属乐队：{{ pass.bandName }}</p>
        <p>队长：{{ pass.leaderName }}</p>
        <p>成员：{{ pass.memberNames.join('、') }}</p>
        <p v-if="pass.nextShow">下一场演出：{{ pass.nextShow.title }} · {{ pass.nextShow.when }}</p>
      </details>
    </template>

    <div v-else data-livehouse-pass class="lh-empty">
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
        <path d="M16 26h32v27H16zM21 26l5-14h12l5 14M26 19h12M20 48h24M23 35h18"/>
        <circle cx="32" cy="41" r="2"/>
      </svg>
      <strong>没有出演通行证</strong>
      <p>乐队登记在册或正式入队后，才会发放。</p>
      <p v-if="view.former.length" class="lh-former">曾在 {{ view.former.map(item => item.bandName).join('、') }}，退团后证件已失效。</p>
    </div>
  </section>
</template>
