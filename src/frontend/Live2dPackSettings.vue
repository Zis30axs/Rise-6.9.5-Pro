<script lang="ts">
import { onScopeDispose, ref, shallowRef } from 'vue';
import { remoteAssetPacks } from '../runtime/remote-asset-packs';
import { live2dPack } from '../runtime/live2d-pack';

// Keep an ongoing import visible if the player closes and reopens settings.
export const live2dPackBusy = ref(false);
const notice = ref('');
const errorDetail = ref('');
const cancelling = shallowRef<AbortController>();
</script>

<script setup lang="ts">
const props = defineProps<{integrated?: boolean; locked?: boolean}>();
const api = live2dPack();
const remote = remoteAssetPacks();
const offer = remote?.offers.live2d;
const state = shallowRef(api?.status());
const input = ref<HTMLInputElement>();
if (api) onScopeDispose(api.subscribe(() => { state.value = api.status(); }));

async function perform(operation: () => Promise<void>) {
  if (live2dPackBusy.value) return;
  live2dPackBusy.value = true;
  notice.value = '正在处理…';
  errorDetail.value = '';
  try {
    await operation();
    notice.value = '已完成';
  } catch (error) {
    errorDetail.value = error instanceof Error ? error.message : '';
    notice.value = errorDetail.value || '未完成，请重试';
    console.warn('[UnreadCity Live2D]', error);
  } finally {
    live2dPackBusy.value = false;
  }
}
function downloadPack() {
  if (!api || !offer?.mirrorUrl || !remote || props.locked || state.value?.hydrating || state.value?.installed) return;
  void perform(async () => {
    const controller = new AbortController();
    cancelling.value = controller;
    let file: File;
    try { file = await remote.download('live2d', text => { notice.value = text; }, controller.signal); }
    finally { cancelling.value = undefined; }
    await api.install(file, text => { notice.value = text; });
  });
}
function selectFile(event: Event) {
  const picker = event.currentTarget as HTMLInputElement;
  const file = picker.files?.[0];
  picker.value = '';
  if (file && api) void perform(() => api.install(file, progress => { notice.value = progress; }));
}
</script>

<template>
  <section v-if="api && state && (!integrated || state.installed || offer)" class="uc-narrative-settings" aria-label="Live2D 素材">
    <div class="uc-narrative-heading"><h2>Live2D 素材</h2></div>
    <input v-if="!integrated" ref="input" type="file" accept=".zip,application/zip" style="display:none" @change="selectFile">
    <div class="uc-narrative-buttons">
      <button v-if="offer?.mirrorUrl && !state.installed" type="button" data-pack-download="live2d"
        :disabled="live2dPackBusy || state.hydrating || locked" @click="downloadPack">
        下载并安装 · {{ (offer.bytes / 1_000_000).toFixed(1) }} MB
      </button>
      <button v-if="cancelling" type="button" @click="cancelling.abort()">取消下载</button>
      <a v-if="offer?.releaseUrl && !state.installed" :href="offer.releaseUrl" target="_blank" rel="noopener noreferrer">用浏览器下载 ZIP</a>
      <button v-if="!integrated" type="button" :disabled="live2dPackBusy || state.hydrating" @click="input?.click()">{{ state.installed ? '更换' : '安装' }} Live2D 素材 ZIP</button>
      <template v-if="state.installed">
        <button type="button" :disabled="live2dPackBusy || locked" @click="perform(() => api!.setEnabled(!state!.enabled))">{{ state.enabled ? '停用' : '启用' }}</button>
        <button type="button" :disabled="live2dPackBusy || locked" @click="perform(() => api!.remove())">移除</button>
      </template>
    </div>
    <p v-if="notice" class="uc-narrative-notice" role="status" :title="errorDetail || undefined">{{ notice }}</p>
  </section>
</template>
