<script lang="ts">
import { onScopeDispose, ref, shallowRef } from 'vue';
import { remoteAssetPacks } from '../runtime/remote-asset-packs';
import { sandboxPack } from '../runtime/sandbox-pack';

// Keep an ongoing import visible if the player closes and reopens settings.
export const sandboxPackBusy = ref(false);
const notice = ref('');
const errorDetail = ref('');
const cancelling = shallowRef<AbortController>();
</script>

<script setup lang="ts">
const props = defineProps<{integrated?: boolean; locked?: boolean}>();
const api = sandboxPack();
const remote = remoteAssetPacks();
const offer = remote?.offers.sandbox;
const state = shallowRef(api?.status());
const input = ref<HTMLInputElement>();
if (api) onScopeDispose(api.subscribe(() => { state.value = api.status(); }));

async function perform(operation: () => Promise<void>) {
  if (sandboxPackBusy.value) return;
  sandboxPackBusy.value = true;
  notice.value = '正在处理…';
  errorDetail.value = '';
  try {
    await operation();
    notice.value = '已完成';
  } catch (error) {
    errorDetail.value = error instanceof Error ? error.message : '';
    notice.value = errorDetail.value || '未完成，请重试';
    console.warn('[UnreadCity Sandbox]', error);
  } finally {
    sandboxPackBusy.value = false;
  }
}
function downloadPack() {
  if (!api || !offer?.mirrorUrl || !remote || props.locked || state.value?.hydrating || state.value?.installed) return;
  void perform(async () => {
    const controller = new AbortController();
    cancelling.value = controller;
    let file: File;
    try { file = await remote.download('sandbox', text => { notice.value = text; }, controller.signal); }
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
  <section v-if="api && state && (!integrated || state.installed || offer)" class="uc-narrative-settings" aria-label="立体沙盘">
    <div class="uc-narrative-heading"><h2>立体沙盘</h2></div>
    <input v-if="!integrated" ref="input" type="file" accept=".zip,application/zip" style="display:none" @change="selectFile">
    <div class="uc-narrative-buttons">
      <button v-if="offer?.mirrorUrl && !state.installed" type="button" data-pack-download="sandbox"
        :disabled="sandboxPackBusy || state.hydrating || locked" @click="downloadPack">
        下载并安装 · {{ (offer.bytes / 1_000_000).toFixed(1) }} MB
      </button>
      <button v-if="cancelling" type="button" @click="cancelling.abort()">取消下载</button>
      <a v-if="offer?.releaseUrl && !state.installed" :href="offer.releaseUrl" target="_blank" rel="noopener noreferrer">用浏览器下载 ZIP</a>
      <button v-if="!integrated && !state.bundled" type="button" :disabled="sandboxPackBusy || state.hydrating" @click="input?.click()">{{ state.installed ? '更换' : '安装' }}立体沙盘 ZIP</button>
      <template v-if="state.installed">
        <button type="button" data-sandbox-toggle :aria-pressed="state.enabled" :disabled="sandboxPackBusy || locked" @click="perform(() => api!.setEnabled(!state!.enabled))">{{ state.enabled ? '停用' : '启用' }}</button>
        <button v-if="!state.bundled" type="button" :disabled="sandboxPackBusy || locked" @click="perform(() => api!.remove())">移除</button>
      </template>
    </div>
    <p class="uc-narrative-notice">启用后，地图上会出现“立体”按钮。</p>
    <p v-if="notice" class="uc-narrative-notice" role="status" :title="errorDetail || undefined">{{ notice }}</p>
  </section>
</template>
