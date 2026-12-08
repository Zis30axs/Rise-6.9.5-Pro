<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { measureStandingPortrait, type PortraitWindow } from './standing-portrait-fit';

const props = defineProps<{src:string;width:number;height:number;frame?:PortraitWindow}>();
const emit = defineEmits<{error:[event:Event]}>();
const clipId = useId();
const probe = ref<HTMLImageElement>();
const box = ref<PortraitWindow | null>(null);
const fittedReady = ref(false);
const natural = ref<{width:number;height:number} | null>(null);
const sourceWidth = computed(() => props.frame ? props.width : natural.value?.width || props.width);
const sourceHeight = computed(() => props.frame ? props.height : natural.value?.height || props.height);
const windowBox = computed(() => box.value ?? props.frame);
const viewBox = computed(() => {
  const area = windowBox.value;
  return area ? `${area.x} ${area.y} ${area.width} ${area.height}` : '';
});
const clip = computed(() => {
  const area = windowBox.value;
  if (!area || !props.frame) return area;
  const cell = props.frame;
  const x = Math.max(area.x, cell.x), y = Math.max(area.y, cell.y);
  return {x,y,width:Math.max(0,Math.min(area.x+area.width,cell.x+cell.width)-x),
    height:Math.max(0,Math.min(area.y+area.height,cell.y+cell.height)-y)};
});
function calibrate() {
  const image = probe.value;
  if (image?.complete && image.naturalWidth) {
    natural.value = {width:image.naturalWidth,height:image.naturalHeight};
    box.value = measureStandingPortrait(image, props.frame);
  }
}
watch(() => [props.src, props.frame], ([src], [old]) => {
  box.value = null;
  fittedReady.value = false;
  natural.value = null;
  if (src === old) calibrate();
}, {flush:'post'});
</script>

<template>
  <img :key="src" ref="probe" v-show="!frame && !fittedReady" class="novel-npc-portrait__sprite" :src="src" :width="width"
    :height="height" alt="" draggable="false" @load="calibrate" @error="emit('error', $event)">
  <svg v-if="viewBox" class="novel-npc-portrait__fitted" :data-portrait-calibrated="!!box"
    :viewBox="viewBox" :style="{visibility: frame || fittedReady ? undefined : 'hidden'}" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">
    <defs v-if="clip">
      <clipPath :id="clipId" clipPathUnits="userSpaceOnUse">
        <rect :x="clip.x" :y="clip.y" :width="clip.width" :height="clip.height" />
      </clipPath>
    </defs>
    <image :key="src" :href="src" :width="sourceWidth" :height="sourceHeight" @load="fittedReady=true"
      :clip-path="`url(#${clipId})`" />
  </svg>
</template>
