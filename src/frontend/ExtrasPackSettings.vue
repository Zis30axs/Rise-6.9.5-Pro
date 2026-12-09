<script lang="ts">
import {ref} from 'vue';

type Installer = (file: File, report: (message: string) => void) => Promise<void>;
export const installExtras = (globalThis as typeof globalThis & {__UC_INSTALL_EXTRAS__?: Installer}).__UC_INSTALL_EXTRAS__;
export const extrasBusy = ref(false);
const message = ref('');
</script>

<script setup lang="ts">
defineProps<{locked?: boolean}>();
const input = ref<HTMLInputElement>();
async function select(event: Event) {
  const picker = event.currentTarget as HTMLInputElement;
  const file = picker.files?.[0];
  picker.value = '';
  if (!file || !installExtras || extrasBusy.value) return;
  extrasBusy.value = true;
  message.value = '正在读取素材…';
  try {
    await installExtras(file, progress => { message.value = progress; });
    message.value = '素材已就绪';
  } catch (error) {
    message.value = error instanceof Error ? error.message : '安装未完成，请重试';
  } finally {
    extrasBusy.value = false;
  }
}
</script>

<template>
  <section class="uc-narrative-settings" aria-label="附属素材">
    <div class="uc-narrative-heading"><h2>附属素材</h2></div>
    <p class="uc-narrative-notice">可以导入整合包，也可以只导入 Live2D 或立体沙盘的单独 ZIP。</p>
    <div class="uc-narrative-buttons"><button type="button" :disabled="extrasBusy || locked" @click="input?.click()">安装附属素材 ZIP</button></div>
    <input ref="input" type="file" accept=".zip,application/zip" hidden @change="select">
    <p v-if="message" class="uc-narrative-notice" role="status">{{message}}</p>
  </section>
</template>
