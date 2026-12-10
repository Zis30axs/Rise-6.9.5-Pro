<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { benchImage } from './bench-art';
import { createBenchViewport } from './bench-viewport';

const props = defineProps<{
  build: string;
  guitar: boolean;
  generic: boolean;
  focus: number;
  inspect: boolean;
  name: string;
  condition: string;
}>();
const emit = defineEmits<{ select: [number] }>();
const stage = ref<HTMLElement>();
let view: ReturnType<typeof createBenchViewport> | undefined;

onMounted(() => {
  if (!stage.value) return;
  view = createBenchViewport(stage.value, props.guitar, props.generic, (index) => {
    emit('select', index);
    view?.setSelected(index);
    view?.setFocus(true);
  });
  view.setBuild(props.build);
  view.setSelected(props.focus);
});
watch(
  () => props.build,
  (value) => view?.setBuild(value),
);
watch(
  () => props.focus,
  (value) => view?.setSelected(value),
);
watch(
  () => props.inspect,
  () => view?.setFocus(false),
);
onBeforeUnmount(() => {
  view?.dispose();
  view = undefined;
});
</script>
<template>
  <section ref="stage" class="stage" aria-label="乐器外观">
    <div class="noise" aria-hidden="true"></div>
    <div
      data-view="rig"
      class="rig"
      tabindex="0"
      role="group"
      aria-label="拖动或按方向键转动乐器，加减键缩放，Home 键复位。"
    >
      <img data-view="poster" :src="generic ? undefined : benchImage('bass')" :alt="name" :hidden="generic" />
    </div>
    <div class="stage-title">
      <div v-if="!generic" class="owner">长崎素世的四弦贝斯</div>
      <h2>{{ generic ? name : 'ESP GB Soyo' }}</h2>
      <p v-if="!generic">三色渐变漆面，枫木指板</p>
    </div>
    <div class="condition">{{ condition }}</div>
    <svg class="leaders" data-view="leaders" aria-hidden="true"></svg>
    <div data-view="pins" v-show="!inspect"></div>
    <div class="stage-bottom">
      <button data-view="whole" class="whole" type="button" hidden>看整把琴</button>
      <span data-view="guide" class="guide">拖动旋转</span>
      <div class="tools">
        <button data-view="minus" type="button" aria-label="缩小">−</button>
        <button data-view="plus" type="button" aria-label="放大">+</button>
        <button data-view="resetView" type="button" aria-label="重置视角">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M5 8a7.5 7.5 0 1 1-1 6m1-11v5h5" />
          </svg>
        </button>
      </div>
    </div>
  </section>
</template>
