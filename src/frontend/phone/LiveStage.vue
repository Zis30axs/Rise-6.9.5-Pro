<script setup lang="ts">
import {nextTick, onBeforeUnmount, onMounted, ref} from 'vue';
import {openKaguya, type KaguyaPlayer, type StageAction} from './kaguya/player.mjs';
import {startStageFrames} from './stage-frames';

defineProps<{live: boolean; binding: string}>();
const canvas = ref<HTMLCanvasElement>();
const panel = ref<HTMLElement>();
const ready = ref(false), failed = ref(false), near = ref(true), playing = ref(true);
const actions: Record<StageAction, string> = {hello: '打招呼', wave: '挥手', wink: '眨眼', turn: '转头', wind: '起风'};
const generation = ref(0), canFullscreen = ref(false);
let playOnce = false;
let player: KaguyaPlayer | undefined, abort: AbortController | undefined;
let stopFrames: (() => void) | undefined, resize: ResizeObserver | undefined;

function stop() {
  abort?.abort();
  stopFrames?.();
  resize?.disconnect();
  player?.dispose();
  player = undefined;
  ready.value = false;
}
async function open() {
  const surface = canvas.value!;
  const doc = surface.ownerDocument, win = doc.defaultView!;
  const request = abort = new win.AbortController();
  failed.value = false;
  try {
    const instance = await openKaguya(surface, request.signal);
    if (request.signal.aborted) { instance.dispose(); return; }
    player = instance;
    const reduce = win.matchMedia('(prefers-reduced-motion: reduce)');
    playing.value = !reduce.matches;
    canFullscreen.value = doc.fullscreenEnabled && !!panel.value?.requestFullscreen;
    reduce.addEventListener('change', () => { playing.value = !reduce.matches; }, {signal: request.signal});
    surface.addEventListener('webglcontextlost', () => { stop(); failed.value = true; }, {signal: request.signal});
    let accumulated = 0;
    const draw = () => instance.paint(0, near.value);
    draw();
    resize = new win.ResizeObserver(draw);
    resize.observe(surface);
    stopFrames = startStageFrames(doc, dt => {
      if (!playing.value && !(playOnce && instance.acting)) { accumulated = 0; return; }
      accumulated += dt;
      if (accumulated + .001 < 1 / instance.frameRate) return;
      instance.paint(accumulated, near.value);
      accumulated = 0;
    });
    ready.value = true;
  } catch (error) {
    if (request.signal.aborted) return;
    console.warn('[Twiitch] 辉夜舞台加载失败', error);
    stop();
    failed.value = true;
  }
}
async function retry() {
  generation.value++;
  await nextTick();
  if (canvas.value) await open();
}
function look(event: PointerEvent) {
  const r = canvas.value!.getBoundingClientRect();
  player?.look((event.clientX - r.left) * 2 / r.width - 1, 1 - (event.clientY - r.top) * 2 / r.height);
}
function play(action: StageAction) {
  playOnce = !playing.value;
  player?.play(action);
}
function togglePlayback() {
  playOnce = false;
  playing.value = !playing.value;
}
async function fullscreen() {
  const el = panel.value!;
  try {
    if (el.ownerDocument.fullscreenElement === el) await el.ownerDocument.exitFullscreen();
    else await el.requestFullscreen();
  } catch { canFullscreen.value = false; }
}
function changeView() { near.value = !near.value; player?.paint(0, near.value); }
onMounted(open);
onBeforeUnmount(stop);
</script>

<template>
  <section ref="panel" class="hs-stage-panel" aria-label="月读互动舞台">
    <div class="hs-stage tw-stage" data-phone-gesture-ignore>
      <canvas :key="generation" ref="canvas" aria-label="辉夜姬的月读舞台"
        @pointermove="look" @pointerdown="look" @pointerleave="player?.look(0, 0)" @pointercancel="player?.look(0, 0)"/>
      <span class="tw-stage-label">{{live ? '直播中' : '舞台预览'}}</span>
      <div v-if="!ready" class="tw-stage-status" role="status">
        <span>{{failed ? '舞台暂时无法打开，请检查离线素材。' : '正在连接月读舞台…'}}</span>
        <button v-if="failed" class="hs-primary" @click="retry">重新连接</button>
      </div>
    </div>
    <div v-if="ready" class="hs-tools">
      <button v-for="(label, id) in actions" :key="id" @click="play(id)">{{label}}</button>
      <button @click="changeView">{{near ? '看全身' : '看近景'}}</button>
      <button :aria-pressed="!playing" @click="togglePlayback">{{playing ? '暂停动画' : '播放动画'}}</button>
      <button v-if="canFullscreen" @click="fullscreen">全屏</button>
    </div>
  </section>
</template>
