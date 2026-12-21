<script setup lang="ts">
import { computed, inject, ref } from 'vue';
import { dialogueInk, readingDefaults, readingKey } from './reading-preferences';
import { dialogueInks } from './dialogue-inks';
import StoryText from './StoryText';

defineProps<{ sessionOnly: boolean }>();
const prefs = inject(readingKey)!;
const dialog = ref<HTMLDialogElement>();
const target = ref('');
const names = ref<string[]>([]);
const palette = [
  ['海蓝', '#185aab'], ['青松', '#08705f'], ['紫藤', '#7746aa'],
  ['莓红', '#b33068'], ['琥珀', '#974818'], ['墨黑', '#152942'],
];
const chosen = computed(() => target.value ? prefs.value.voices[target.value] || '' : prefs.value.ink);
const sampleName = computed(() => target.value || (!prefs.value.ink &&
  names.value.find(name => dialogueInks.has(name) && !prefs.value.voices[name])) || '对白预览');
const resolvedInk = computed(() => dialogueInk(prefs.value, sampleName.value) || '#123354');
const inkLabel = computed(() => {
  if (chosen.value) return chosen.value.toUpperCase();
  if (!target.value) return '按角色配色';
  if (prefs.value.ink) return '跟随所有角色';
  return dialogueInks.has(target.value) ? '默认色 · ' + resolvedInk.value.toUpperCase() : '跟随阅读主题';
});
const resetLabel = computed(() => !target.value ? '恢复角色配色'
  : prefs.value.ink ? '跟随所有角色' : '恢复默认色');
function setColor(color: string) {
  if (!target.value) prefs.value.ink = color;
  else if (color) prefs.value.voices[target.value] = color;
  else delete prefs.value.voices[target.value];
}
function show(speakers: string[]) {
  if (!dialog.value || dialog.value.open) return;
  target.value = '';
  names.value = speakers;
  dialog.value.showModal();
}
function close() {
  if (!dialog.value?.open) return false;
  dialog.value.close();
  return true;
}
function reset() {
  prefs.value = readingDefaults();
  target.value = '';
}
defineExpose({ show, close });
</script>

<template>
  <dialog ref="dialog" class="reader-settings" aria-label="阅读设置" @cancel.prevent="close" @click.self="close" @wheel.stop>
    <section>
      <header>
        <h2>阅读设置</h2>
        <button type="button" class="rs-close" autofocus aria-label="关闭阅读设置" @click="close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>
        </button>
      </header>
      <div class="rs-sample" aria-label="对白预览">
        <div class="rs-note">
          <span>{{ sampleName }}</span>
          <StoryText :speaker="sampleName" text="**放学后**，一起去河边走走吧。" />
        </div>
      </div>
      <label class="rs-line">
        <span>渲染 Markdown</span>
        <input v-model="prefs.markdown" type="checkbox" role="switch" aria-label="渲染 Markdown" />
      </label>
      <label class="rs-opacity">
        <span class="rs-line">信纸透明度 <output>{{ prefs.transparency }}%</output></span>
        <input v-model.number="prefs.transparency" aria-label="信纸透明度" type="range" min="0" max="100" step="1"
          :aria-valuetext="prefs.transparency + '%'" />
      </label>
      <div class="rs-line">
        <span>角色对白颜色</span>
        <select v-model="target" aria-label="选择对白角色">
          <option value="">所有角色</option>
          <option v-for="name in names" :key="name" :value="name">{{ name }}</option>
        </select>
      </div>
      <div class="rs-colors" role="group" aria-label="对白颜色">
        <button v-for="[name, color] in palette" :key="color" type="button" :aria-label="name"
          :aria-pressed="chosen === color" :style="{ '--swatch': color }" @click="setColor(color)">
          <svg v-if="chosen === color" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>
        </button>
        <label class="rs-custom" title="自定义颜色">
          <input type="color" aria-label="自定义对白颜色" :value="resolvedInk"
            @input="setColor(($event.target as HTMLInputElement).value)" />
        </label>
      </div>
      <div class="rs-hint">
        <span>{{ inkLabel }}</span>
        <button type="button" :disabled="!chosen" @click="setColor('')">{{ resetLabel }}</button>
      </div>
      <p v-if="sessionOnly" role="status">当前无法保存偏好，本次阅读仍可使用。</p>
      <footer>
        <button type="button" @click="reset">恢复默认</button>
        <button type="button" class="rs-done" @click="close">完成</button>
      </footer>
    </section>
  </dialog>
</template>
