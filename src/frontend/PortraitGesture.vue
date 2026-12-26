<script setup lang="ts">
import { inject, onBeforeUnmount, ref, watch } from 'vue';
import { actorViewKey, type PortraitFrame } from './portrait-framing';

const HOLD_MS = 350, MOVE_SLOP = 8;
const view = inject(actorViewKey)!;
const frame = view.frame;
const pointers = new Map<number, PointerEvent>();
const phase = ref<'idle' | 'waiting' | 'held' | 'drag' | 'pinch' | 'blocked'>('idle');
const mark = ref({ left: '', top: '' });
let start: { frame: PortraitFrame; rect: DOMRect; x: number; y: number; span: number } | undefined;
let timer: number | undefined;
let changed = false;
let tap: PointerEvent | undefined;

function measure() {
  const [a, b = a] = pointers.values();
  return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
    span: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
}
function clearHold() {
  window.clearTimeout(timer);
  timer = undefined;
}
function begin(event: PointerEvent) {
  if (!frame.value || event.button !== 0 || pointers.size >= 2) return;
  const target = event.currentTarget as HTMLElement;
  const rect = target.parentElement!.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  clearHold();
  target.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, event);
  start = { ...measure(), frame: frame.value, rect };
  if (pointers.size === 2) {
    tap = undefined;
    phase.value = 'pinch';
    return;
  }
  phase.value = 'waiting';
  timer = window.setTimeout(() => {
    if (!frame.value || phase.value !== 'waiting') return;
    tap = undefined;
    // Re-anchor at the fingertip so small movements during the hold don't cause a jump.
    start = { ...measure(), frame: frame.value, rect };
    const box = target.getBoundingClientRect();
    mark.value = { left: (start.x - box.left) + 'px', top: (start.y - box.top) + 'px' };
    phase.value = 'held';
  }, HOLD_MS);
}
function move(event: PointerEvent) {
  if (!start || !pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, event);
  const { x, y, span } = measure();
  const dx = x - start.x, dy = y - start.y;
  if (phase.value === 'waiting' && Math.hypot(dx, dy) > MOVE_SLOP) {
    clearHold();
    phase.value = 'blocked';
  }
  if (phase.value === 'held' && Math.hypot(dx, dy) >= 3) phase.value = 'drag';
  if (phase.value !== 'drag' && phase.value !== 'pinch') return;
  changed = true;
  view.change({
    x: start.frame.x + dx / start.rect.width,
    y: start.frame.y + dy / start.rect.height,
    zoom: start.frame.zoom * (start.span > 0 ? span / start.span : 1),
  });
}
function end(event: PointerEvent) {
  if (!pointers.delete(event.pointerId) || !start) return;
  clearHold();
  if (pointers.size) {
    // A finger left after a pinch must not turn into a one-finger drag.
    phase.value = 'blocked';
    return;
  }
  const shortTap = phase.value === 'waiting' && event.type === 'pointerup' &&
    Math.hypot(event.clientX - start.x, event.clientY - start.y) <= MOVE_SLOP;
  phase.value = 'idle';
  start = undefined;
  if (changed) view.save();
  changed = false;
  if (!shortTap) tap = undefined;
  else if (tap && event.timeStamp - tap.timeStamp < 500 &&
      Math.hypot(event.clientX - tap.clientX, event.clientY - tap.clientY) < 24) {
    tap = undefined;
    view.change();
    view.save();
  } else tap = event;
}
function wheel(event: WheelEvent) {
  if (!frame.value || pointers.size || !event.deltaY) return;
  tap = undefined;
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 300 : 1);
  view.change({ ...frame.value, zoom: frame.value.zoom * Math.exp(-delta * .0015) });
  view.save();
}
function resetGesture() {
  clearHold();
  if (changed) view.save();
  changed = false;
  phase.value = 'idle';
  pointers.clear();
  start = undefined;
  tap = undefined;
}
watch(view.id, resetGesture);
onBeforeUnmount(resetGesture);
</script>

<template>
  <div v-if="frame" class="portrait-gesture" :class="{ 'is-held': phase === 'held' || phase === 'drag' }"
    :style="{ left: (50 + frame.x * 100) + '%' }" title="长按后拖动立绘，滚轮或双指缩放，双击复位"
    @pointerdown.stop.prevent="begin" @pointermove="move" @pointerup="end" @pointercancel="end"
    @lostpointercapture="end" @contextmenu.prevent @wheel.stop.prevent="wheel" @click.stop>
    <span v-if="phase === 'held'" class="portrait-hold-ring" :style="mark" />
  </div>
</template>
