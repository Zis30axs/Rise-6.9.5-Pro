<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import { fortuneKiosk, SCRATCH_PRICE } from '../runtime/fortune-kiosk-data';
import { renderStall } from './fortune-art/scene.js';
import { fortuneFrame, fortuneTarget } from './fortune-kiosk-frame';

const props = defineProps<{ hour: number; open: boolean; blocked: boolean }>();
const emit = defineEmits<{ object: ['ticket' | 'sign'] }>();
const stage = ref<HTMLElement | null>(null);
const frame = ref(fortuneFrame(780, 750));
const art = renderStall(useId(), SCRATCH_PRICE);
let observer: ResizeObserver | undefined;
function resize() {
  const el = stage.value;
  if (el?.clientWidth && el.clientHeight) frame.value = fortuneFrame(el.clientWidth, el.clientHeight);
}
onMounted(() => {
  resize();
  if (typeof ResizeObserver !== 'undefined' && stage.value) {
    observer = new ResizeObserver(resize);
    observer.observe(stage.value);
  } else window.addEventListener('resize', resize);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener('resize', resize);
});
const ticketTarget = computed(() => fortuneTarget(frame.value, 'ticket'));
const signTarget = computed(() => fortuneTarget(frame.value, 'sign'));
</script>

<template>
  <section ref="stage" class="fortune-scene" :class="{ 'is-daylight': hour >= 7 && hour < 17, 'is-closed': !open }"
    :inert="blocked" :aria-hidden="blocked || undefined" aria-label="福运亭的柜台">
    <svg class="fortune-scene-art" :viewBox="frame.viewBox" preserveAspectRatio="none" aria-hidden="true" v-html="art" />
    <div class="fortune-scene-shade" aria-hidden="true"></div>
    <span class="fortune-placard"><i aria-hidden="true"></i>{{ open ? '营业中' : '已打烊' }}<small>{{ fortuneKiosk.hours }}</small></span>
    <button type="button" data-fortune-object="ticket" class="fortune-hotspot fortune-hotspot-ticket"
      :style="ticketTarget" aria-label="查看柜台上的刮卡" @click="emit('object', 'ticket')"></button>
    <button type="button" data-fortune-object="sign" class="fortune-hotspot fortune-hotspot-sign"
      :style="signTarget" aria-label="查看柜台上的签筒" @click="emit('object', 'sign')"></button>
  </section>
</template>
