<script setup lang="ts">
import { computed, ref } from 'vue';
import { residentById } from '../runtime/npc-cast';
import { pictures, readSheets, setPictures, SheetError } from './travel-art/wardrobe';
import { streetArt } from './travel-art/cast';
import { residents } from './travel-art/residents';

const input = ref<HTMLInputElement>();
const busy = ref(false);
const notice = ref('');
const installed = computed(() => residents.flatMap(id => {
  const pose = streetArt({ destination: id }).destination;
  return pose ? [pose] : [];
}));
async function selectFile() {
  const picker = input.value!;
  const file = picker.files?.[0];
  picker.value = '';
  if (!file || busy.value) return;
  busy.value = true;
  notice.value = '正在整理图片…';
  try {
    const { saved, count, skipped } = await readSheets(file);
    notice.value = '已导入 ' + count + ' 人。' + (saved ? '' : '设备空间不足，仅本次有效。') +
      (skipped.length ? '未识别 ' + skipped.join('、') + ' 的图片。' : '');
  } catch (error) {
    notice.value = error instanceof SheetError ? error.message : '无法读取压缩包，请重新选择。';
  } finally { busy.value = false; }
}
function clearPictures() {
  notice.value = setPictures({}) ? '已恢复默认画面。' : '仅本次恢复默认画面。';
}
</script>

<template>
  <section class="uc-narrative-settings" aria-label="沿途偶遇">
    <div class="uc-narrative-heading"><h2>沿途偶遇</h2><small>{{ installed.length }} / {{ residents.length }} 人</small></div>
    <p class="uc-narrative-note">出门时，点一下头顶有气泡的人，就能和她打招呼。用双视图 ZIP 更换的图片只保存在本机。</p>
    <div v-if="installed.length" class="uc-travel-portraits">
      <img v-for="{ id, src } in installed" :key="id" :src="src" :alt="residentById(id)?.name" :title="residentById(id)?.name">
    </div>
    <input ref="input" type="file" accept=".zip,application/zip" style="display:none" @change="selectFile">
    <div class="uc-narrative-buttons">
      <button type="button" :disabled="busy" @click="input?.click()">{{ installed.length ? '更换双视图' : '导入双视图' }}</button>
      <button v-if="Object.keys(pictures).length" type="button" :disabled="busy" @click="clearPictures">恢复默认</button>
    </div>
    <p v-if="notice" class="uc-narrative-notice" role="status">{{ notice }}</p>
  </section>
</template>
