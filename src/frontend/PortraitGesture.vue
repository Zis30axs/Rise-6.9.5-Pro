<script setup lang="ts">
import { inject, watch } from 'vue';
import { actorViewKey, type PortraitFrame } from './portrait-framing';

const view = inject(actorViewKey)!;
const frame = view.frame;
const pointers = new Map<number, PointerEvent>();
let start: { frame: PortraitFrame; rect: DOMRect; x: number; y: number; span: number } | undefined;
let moved = false;
let tap: PointerEvent | undefined;

function measure() {
  const [a, b = a] = pointers.values();
  return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
    span: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
}
function begin(event: PointerEvent) {
  if (!frame.value || event.button !== 0 || pointers.size >= 2) return;
  const target = event.currentTarget as HTMLElement;
  const rect = target.parentElement!.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  target.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, event);
  moved = pointers.size > 1;
  start = { ...measure(), frame: frame.value, rect };
}
function move(event: PointerEvent) {
  if (!start || !pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, event);
  const { x, y, span } = measure();
  const dx = x - start.x, dy = y - start.y;
  if (!moved && Math.hypot(dx, dy) < 4) return;
  moved = true;
  view.change({
    x: start.frame.x + dx / start.rect.width,
    y: start.frame.y + dy / start.rect.height,
    zoom: start.frame.zoom * (start.span > 0 ? span / start.span : 1),
  });
}
function end(event: PointerEvent) {
  if (!pointers.delete(event.pointerId) || !start) return;
  if (pointers.size && frame.value) {
    // Continue dragging from the remaining fingertip without a jump after pinching.
    start = { ...measure(), frame: frame.value, rect: start.rect };
    return;
  }
  start = undefined;
  if (moved || event.type !== 'pointerup') {
    tap = undefined;
    if (moved) view.save();
  } else if (tap && event.timeStamp - tap.timeStamp < 500 &&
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
watch(view.id, () => {
  pointers.clear();
  start = undefined;
  tap = undefined;
});
</script>

<template>
  <div v-if="frame" class="portrait-gesture" :style="{ left: (50 + frame.x * 100) + '%' }"
    title="拖动立绘，滚轮或双指缩放，双击复位"
    @pointerdown.stop.prevent="begin" @pointermove="move" @pointerup="end" @pointercancel="end"
    @lostpointercapture="end" @wheel.stop.prevent="wheel" @click.stop />
</template>
