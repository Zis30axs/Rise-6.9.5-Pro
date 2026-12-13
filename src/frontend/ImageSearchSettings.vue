<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { testImageSearchApi } from './phone/image-search-api';
import {
  imageSearchNames, loadImageSearchKey, loadImageSearchSettings, needsImageSearchKey,
} from './phone/image-search-settings';
import { saveImageSearchSettings } from './phone/online-image-search';

const saved = ref(loadImageSearchSettings());
const form = ref(loadImageSearchSettings());
const custom = computed(() => form.value.custom);
const needsKey = computed(() => needsImageSearchKey(form.value));
const hasKey = computed(() => !!loadImageSearchKey(form.value));
const active = computed(() => {
  const current = saved.value;
  const configured = needsImageSearchKey(current) ? !!loadImageSearchKey(current) : !!current.custom.endpoint;
  return configured ? imageSearchNames[current.provider] + ' 优先' : '使用必应';
});
const draft = ref('');
const notice = ref('');
const testing = ref(false);
const canUse = computed(() => !testing.value && (!needsKey.value || !!draft.value.trim() || hasKey.value)
  && (form.value.provider !== 'custom' || !!custom.value.endpoint.trim()));
let testRequest: AbortController | undefined;

// Never take even an unsaved key along when switching services or changing a custom destination.
watch(() => [form.value.provider, custom.value.endpoint, custom.value.method, custom.value.auth], () => {
  draft.value = '';
  notice.value = '';
}, { flush: 'sync' });

function save(clear = false) {
  try {
    saveImageSearchSettings(clear ? saved.value : form.value, clear ? '' : draft.value.trim() || undefined);
    saved.value = loadImageSearchSettings();
    form.value = loadImageSearchSettings();
    draft.value = '';
    notice.value = clear ? '已清除当前服务的密钥，继续使用必应搜图。' : '已保存，下次搜图生效。';
  } catch (error) {
    notice.value = error instanceof Error ? error.message : '保存失败。';
  }
}

async function test() {
  if (!canUse.value) return;
  const controller = new AbortController();
  testRequest = controller;
  testing.value = true;
  notice.value = '正在用“城市公园”测试搜图…';
  try {
    const key = draft.value.trim() || loadImageSearchKey(form.value);
    const count = await testImageSearchApi(form.value, key, controller.signal);
    if (controller.signal.aborted) return;
    notice.value = count ? imageSearchNames[form.value.provider] + ' 返回了 ' + count + ' 个图片链接。'
      : '接口已响应，未找到可用的图片链接。';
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
  <section class="uc-narrative-settings" data-image-search-settings aria-label="图片搜索" @input="notice = ''">
    <div class="uc-narrative-heading"><h2>图片搜索</h2><small>{{ active }}</small></div>
    <p class="uc-narrative-note">Xitter 和短视频用公开关键词搜图。只请求选中的服务，可能消耗额度。未配置或找不到可用图片时改用必应。设置与密钥仅保存在当前标签页。</p>
    <label>搜索服务
      <select v-model="form.provider" data-image-search-provider :disabled="testing">
        <option v-for="(name, id) in imageSearchNames" :key="id" :value="id">{{ name }}</option>
      </select>
    </label>
    <template v-if="form.provider === 'custom'">
      <label>接口地址
        <input v-model="custom.endpoint" data-image-search-endpoint :disabled="testing" type="url" inputmode="url"
          autocomplete="off" spellcheck="false" placeholder="https://example.com/search" />
      </label>
      <label>请求方式
        <select v-model="custom.method" data-image-search-method :disabled="testing">
          <option value="GET">GET · 网址参数</option>
          <option value="POST">POST · JSON</option>
        </select>
      </label>
      <label>鉴权方式
        <select v-model="custom.auth" data-image-search-auth :disabled="testing">
          <option value="none">无需密钥</option>
          <option value="bearer">Authorization · Bearer</option>
          <option value="x-api-key">X-API-KEY</option>
        </select>
      </label>
      <label>关键词字段
        <input v-model.trim="custom.queryField" :disabled="testing" autocomplete="off" spellcheck="false"
          :placeholder="custom.method === 'GET' ? '默认 q' : '默认 query'" />
      </label>
      <label>附加参数（可选）
        <textarea v-model.trim="custom.params" :disabled="testing" rows="2" autocomplete="off" spellcheck="false"
          placeholder='{"limit":10,"format":"json"}'></textarea>
      </label>
      <label>结果列表路径
        <input v-model.trim="custom.resultsPath" :disabled="testing" autocomplete="off" spellcheck="false" placeholder="留空自动识别，例如 data.images" />
      </label>
      <label>每项的图片地址字段
        <input v-model.trim="custom.imagePath" :disabled="testing" autocomplete="off" spellcheck="false" placeholder="留空自动识别，例如 thumbnail.url" />
      </label>
    </template>
    <p v-if="form.provider !== 'fathom'" class="uc-narrative-note">图片会从搜索结果中的网站直接加载。{{ form.provider === 'custom' ? '请只使用可信接口，将密钥填在专用输入框中。' : '' }}</p>
    <label v-if="needsKey">{{ imageSearchNames[form.provider] }} API Key
      <input v-model="draft" type="password" autocomplete="off" spellcheck="false" :disabled="testing"
        :placeholder="hasKey ? '已保存，留空继续使用' : '请输入当前服务的密钥'" />
    </label>
    <div class="uc-narrative-buttons">
      <button type="button" data-image-search-save :disabled="!canUse" @click="save()">保存并使用</button>
      <button type="button" data-image-search-test :disabled="!canUse" @click="test">{{ testing ? '测试中…' : '测试搜图（消耗一次请求）' }}</button>
      <button v-if="hasKey && form.provider === saved.provider" type="button" :disabled="testing" @click="save(true)">清除密钥</button>
    </div>
    <p v-if="notice" class="uc-narrative-notice" role="status">{{ notice }}</p>
  </section>
</template>
