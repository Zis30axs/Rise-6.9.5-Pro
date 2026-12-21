<script setup lang="ts">
import { computed, inject, ref } from 'vue';
import { useReadingFonts } from './reading-fonts';
import { dialogueInk, readingDefaults, readingFaces, readingKey, typeFaces, typeModes } from './reading-preferences';
import { dialogueInks } from './dialogue-inks';
import StoryText from './StoryText';

defineProps<{ sessionOnly: boolean }>();
const prefs = inject(readingKey)!;
const dialog = ref<HTMLDialogElement>();
const controls = ref<HTMLDivElement>();
const { busy, fileName, message, needsPack, supported, selectFile, removeFile } = useReadingFonts(dialog, prefs);
const paper = ref(false);
const customPicker = ref<HTMLInputElement>();
const packPicker = ref<HTMLInputElement>();
const faceLabels = computed(() => {
  const [a, b] = readingFaces(prefs.value);
  return a === b ? typeFaces[a] : '旁白用思源宋体，对白用霞鹜文楷屏幕阅读版';
});
const weights = [[400, '常规'], [500, '适中'], [600, '半粗'], [700, '加粗']] as const;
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
  paper.value = false;
  names.value = speakers;
  dialog.value.showModal();
  dialog.value.scrollTop = 0;
  controls.value?.scrollTo(0, 0);
}
function selectTab(showPaper: boolean) {
  if (paper.value === showPaper) return;
  paper.value = showPaper;
  controls.value?.scrollTo(0, 0);
  dialog.value?.scrollTo(0, 0);
}
function close() {
  if (!dialog.value?.open) return false;
  dialog.value.close();
  return true;
}
function reset() {
  prefs.value = readingDefaults();
  message.value = '';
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
      <div class="rs-tabs" role="group" aria-label="阅读选项">
        <button type="button" :aria-pressed="!paper" @click="selectTab(false)">字体与排版</button>
        <button type="button" :aria-pressed="paper" @click="selectTab(true)">信纸与配色</button>
      </div>
      <div class="rs-sample" aria-label="对白预览">
        <div class="rs-note">
          <StoryText text="晚风把谱纸翻了一页。" />
          <div class="rs-name">{{ sampleName }}</div>
          <StoryText :speaker="sampleName" text="**放学后**，一起去河边走走吧。" />
        </div>
      </div>
      <div ref="controls" class="rs-content">
        <div v-if="!paper" class="rs-type">
          <div class="rs-modes" role="group" aria-label="阅读字体">
            <button v-for="(label, key) in typeModes" :key="key" type="button" :aria-pressed="prefs.mode === key"
              :disabled="busy" @click="prefs.mode = key">{{ label }}</button>
          </div>
          <p v-if="prefs.mode !== 'custom'" class="rs-description">{{ faceLabels }}</p>
          <div v-else class="rs-import">
            <label v-for="field in (['narration', 'dialogue'] as const)" :key="field" class="rs-line">
              <span>{{ field === 'narration' ? '旁白' : '对白' }}</span>
              <select v-model="prefs[field]" :aria-label="field === 'narration' ? '旁白字体' : '对白字体'">
                <option v-for="(name, id) in typeFaces" :key="id" :value="id" :disabled="id === 'local' && !fileName">{{ id === 'local' && fileName ? fileName : name }}</option>
              </select>
            </label>
            <div class="rs-line">
              <button type="button" :disabled="busy || !supported" @click="customPicker?.click()">{{ fileName ? '更换字体' : '导入本地字体' }}</button>
              <button v-if="fileName" type="button" :disabled="busy" @click="removeFile">移除字体</button>
              <small v-else>TTF · OTF · WOFF2</small>
            </div>
            <input ref="customPicker" type="file" accept=".ttf,.otf,.woff2" aria-label="本地字体文件" hidden @change="selectFile($event)" />
            <p v-if="fileName" class="rs-file">{{ fileName }}</p>
            <p v-else-if="prefs.dialogue === 'local' || prefs.narration === 'local'">未找到本地字体，暂用系统字体。</p>
          </div>
          <div v-if="needsPack && supported" class="rs-pack">
            <p>使用附属素材 ZIP 可以单独补全字库。</p>
            <button type="button" :disabled="busy" @click="packPicker?.click()">补全字库</button>
            <input ref="packPicker" type="file" accept=".zip,application/zip" aria-label="附属字库" hidden @change="selectFile($event, true)" />
          </div>
          <p v-if="!supported" role="status">当前环境仅支持系统字体。</p>
          <p v-else-if="busy || message" role="status">{{ busy ? '正在读取字体…' : message }}</p>
          <div class="rs-line">
            <span>字重</span>
            <div class="rs-weights" role="group" aria-label="字重">
              <button v-for="[weight, label] in weights" :key="weight" type="button" :aria-pressed="weight === prefs.weight"
                @click="prefs.weight = weight">{{ label }}</button>
            </div>
          </div>
          <label class="rs-opacity">
            <span class="rs-line">字间距 <output>{{ prefs.tracking }}%</output></span>
            <input v-model.number="prefs.tracking" aria-label="字间距" type="range" min="0" max="16" step="1" :aria-valuetext="prefs.tracking + '%'" />
          </label>
          <label class="rs-opacity">
            <span class="rs-line">行间距 <output>{{ (prefs.leading / 100).toFixed(2) }} 倍</output></span>
            <input v-model.number="prefs.leading" aria-label="行间距" type="range" min="130" max="240" step="5" :aria-valuetext="prefs.leading + '%'" />
          </label>
        </div>
        <div v-else>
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
        </div>
      </div>
      <p v-if="sessionOnly" role="status">当前无法保存偏好，本次阅读仍可使用。</p>
      <footer>
        <button type="button" :disabled="busy" @click="reset">恢复默认</button>
        <button type="button" class="rs-done" @click="close">完成</button>
      </footer>
    </section>
  </dialog>
</template>
