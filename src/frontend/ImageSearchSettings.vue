<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { loadImageSearchKey, saveImageSearchKey, testImageSearchApi } from './phone/online-image-search';

const configured = ref(!!loadImageSearchKey());
const draft = ref('');
const notice = ref('');
const testing = ref(false);
let testRequest: AbortController | undefined;

function save(clear = false) {
  try {
    saveImageSearchKey(clear ? '' : draft.value);
    draft.value = '';
    configured.value = !!loadImageSearchKey();
    notice.value = clear ? '已清除密钥，继续使用必应搜图。' : '密钥已保存，下次搜图生效。';
  } catch (error) {
    notice.value = error instanceof Error ? error.message : '保存失败。';
  }
}

async function test() {
  if (testing.value) return;
  const controller = new AbortController();
  testRequest = controller;
  testing.value = true;
  notice.value = '正在用“城市公园”测试搜图…';
  try {
    const count = await testImageSearchApi(draft.value.trim() || loadImageSearchKey(), controller.signal);
    if (controller.signal.aborted) return;
    notice.value = count ? 'Fathom 返回了 ' + count + ' 个缩略图链接。' + (draft.value.trim() ? '保存密钥后生效。' : '')
      : '接口已响应，未找到可用的缩略图。';
  } catch (error) {
    if (!controller.signal.aborted) notice.value = error instanceof Error ? error.message : '测试失败。';
  } finally {
    testing.value = false;
    testRequest = undefined;
  }
}
onBeforeUnmount(() => testRequest?.abort());
</script>

<template>
  <section class="uc-narrative-settings" data-image-search-settings aria-label="图片搜索">
    <div class="uc-narrative-heading"><h2>图片搜索</h2><small>{{ configured ? 'Fathom 优先' : '使用必应' }}</small></div>
    <p class="uc-narrative-note">Xitter 和短视频只发送公开配图关键词。保存密钥后优先用 Fathom Search，可能消耗搜索额度。未设置或搜不到可用图片时使用必应。</p>
    <label>Fathom API Key（仅当前标签页）
      <input v-model="draft" type="password" autocomplete="off" spellcheck="false" :disabled="testing"
        :placeholder="configured ? '已保存，输入新密钥可替换' : 'ft-…'" @input="notice = ''" />
    </label>
    <div class="uc-narrative-buttons">
      <button type="button" :disabled="testing || !draft.trim()" @click="save()">保存密钥</button>
      <button type="button" :disabled="testing || (!draft.trim() && !configured)" @click="test">{{ testing ? '测试中…' : '测试搜图（消耗一次请求）' }}</button>
      <button v-if="configured" type="button" :disabled="testing" @click="save(true)">清除密钥</button>
    </div>
    <p v-if="notice" class="uc-narrative-notice" role="status">{{ notice }}</p>
  </section>
</template>
