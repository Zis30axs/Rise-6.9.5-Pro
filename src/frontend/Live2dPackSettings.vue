<script lang="ts">
import { onScopeDispose, ref, shallowRef, watch } from 'vue';
import { remoteAssetPacks } from '../runtime/remote-asset-packs';
import { live2dPack, ourNotesCatalog, ourNotesPeople } from '../runtime/live2d-pack';
import { clearOurNotesCache, downloadOurNotesModel, hasOurNotesModel, pruneOurNotesCache } from './live2d-ournotes-assets';

// Keep an ongoing import visible if the player closes and reopens settings.
export const live2dPackBusy = ref(false);
const notice = ref('');
const errorDetail = ref('');
const cancelling = shallowRef<AbortController>();
</script>

<script setup lang="ts">
const api = live2dPack();
const remote = remoteAssetPacks();
const offer = remote?.offers.live2d;
const state = shallowRef(api?.status());
const input = ref<HTMLInputElement>();
void pruneOurNotesCache();
const selectedPerson = ref<keyof typeof ourNotesPeople>('soyo');
const downloaded = ref(new Map<string,string>());
const people = Object.entries(ourNotesPeople);
const sourceModels = () => ourNotesCatalog.filter(row => row.person===selectedPerson.value);
watch(selectedPerson, async()=>{
  for(const row of sourceModels())if(!row.offline&&!downloaded.value.has(row.key)&&await hasOurNotesModel(row.key))downloaded.value.set(row.key,'已缓存');
}, {immediate:true});
function preload(key:string) {
  void perform(async()=>{
    const controller = new AbortController(); cancelling.value=controller;
    try {
      const result=await downloadOurNotesModel(key,controller.signal,(n,total)=>{notice.value=`下载衣装 ${n}/${total}`;});
      downloaded.value.set(key,result.persistent?'已离线保存':'本次已缓存');
    } finally {cancelling.value=undefined;}
  });
}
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
  if (!api || !offer?.mirrorUrl || !remote || state.value?.hydrating || state.value?.installed) return;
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
  <section v-if="api && state" class="uc-narrative-settings" aria-label="Live2D 素材">
    <div class="uc-narrative-heading"><h2>Live2D 素材</h2></div>
    <input v-if="!state.installed" ref="input" type="file" accept=".zip,application/zip" style="display:none" @change="selectFile">
    <div class="uc-narrative-buttons">
      <button v-if="offer?.mirrorUrl && !state.installed" type="button" data-pack-download="live2d"
        :disabled="live2dPackBusy || state.hydrating" @click="downloadPack">
        下载并安装 · {{ (offer.bytes / 1_000_000).toFixed(1) }} MB
      </button>
      <button v-if="cancelling" type="button" @click="cancelling.abort()">取消下载</button>
      <a v-if="offer?.releaseUrl && !state.installed" :href="offer.releaseUrl" target="_blank" rel="noopener noreferrer">用浏览器下载 ZIP</a>
      <button v-if="!state.installed" type="button" :disabled="live2dPackBusy || state.hydrating" @click="input?.click()">安装 Live2D 素材 ZIP</button>
      <template v-if="state.installed">
        <button type="button" :disabled="live2dPackBusy" @click="perform(() => api!.setEnabled(!state!.enabled))">{{ state.enabled ? '停用' : '启用' }}</button>
        <button type="button" :disabled="live2dPackBusy" @click="perform(async () => { await api!.remove(); await clearOurNotesCache(); downloaded.clear(); })">移除</button>
      </template>
    </div>
    <details v-if="state.installed" class="uc-ournotes-catalog">
      <summary>Our Notes 常用衣装 · {{ ourNotesCatalog.length }} 个模型</summary>
      <p>原素材包中的衣装保持离线可用。其余款式首次使用或在这里下载后缓存。</p>
      <label>角色 <select v-model="selectedPerson" aria-label="Our Notes 角色">
        <option v-for="[id,label] in people" :key="id" :value="id">{{ label }}</option>
      </select></label>
      <ul class="uc-ournotes-models">
        <li v-for="row in sourceModels()" :key="row.key">
          <div><strong>{{ row.label }}</strong><small>{{ row.key }}</small></div>
          <span v-if="row.offline">离线包已包含</span>
          <span v-else-if="downloaded.has(row.key)">{{ downloaded.get(row.key) }}</span>
          <button v-else type="button" :disabled="live2dPackBusy || !state.enabled" @click="preload(row.key)">下载</button>
        </li>
      </ul>
    </details>
    <p v-if="notice" class="uc-narrative-notice" role="status" :title="errorDetail || undefined">{{ notice }}</p>
  </section>
</template>

<style scoped>
.uc-ournotes-catalog{margin-top:12px;min-width:0;padding:12px;border:1px solid rgba(127,127,127,.28);border-radius:12px}
.uc-ournotes-catalog summary{font-weight:600;cursor:pointer}.uc-ournotes-catalog p{font-size:.8rem;line-height:1.45;opacity:.8;margin:10px 0}
.uc-ournotes-catalog label{display:flex;gap:8px;align-items:center}.uc-ournotes-catalog select{min-width:0;flex:1;max-width:100%;padding:5px;background:transparent;color:inherit;border:1px solid currentColor;border-radius:6px}
.uc-ournotes-models{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:5px;max-height:45vh;overflow:auto}
.uc-ournotes-models li{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px;border-bottom:1px solid rgba(127,127,127,.22);font-size:.78rem}
.uc-ournotes-models li>div{min-width:0}.uc-ournotes-models strong,.uc-ournotes-models small{display:block;overflow-wrap:anywhere}.uc-ournotes-models small{opacity:.6}.uc-ournotes-models li>button,.uc-ournotes-models li>span{flex-shrink:0}
</style>
