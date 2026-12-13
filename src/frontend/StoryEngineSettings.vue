<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import ImageSearchSettings from './ImageSearchSettings.vue';
import LongTermMemorySettings from './LongTermMemorySettings.vue';
import { auxiliaryRouteIdentity, DEFAULT_STORY_API, loadStoryApiKey, loadStoryApiSettings, requestStoryFromCustomApi, saveStoryApiKey, saveStoryApiSettings } from '../runtime/story-api';
import type { StoryApiSettings } from '../runtime/story-api';

defineProps<{ memoryScope?: string }>();
const settings = ref<StoryApiSettings>(loadStoryApiSettings());
const secret = ref(loadStoryApiKey());
const savedRoute = ref(auxiliaryRouteIdentity(settings.value));
const notice = ref('');
const testing = ref(false);
let pendingTest: AbortController | undefined;
function message(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败，请检查本机浏览器存储。';
}
function save(): boolean {
  notice.value = '';
  try {
    saveStoryApiSettings(settings.value);
    saveStoryApiKey(secret.value.trim());
    savedRoute.value = auxiliaryRouteIdentity();
    notice.value = '辅助模型已保存，下次请求生效。';
    return true;
  } catch (error) {
    notice.value = message(error);
    return false;
  }
}
async function test() {
  if (testing.value || settings.value.mode !== 'custom' || !save()) return;
  const controller = new AbortController();
  pendingTest = controller;
  testing.value = true;
  notice.value = '正在验证独立 API；这会产生一次模型请求。';
  try {
    const answer = await requestStoryFromCustomApi(
      settings.value, '请回复「连接成功」。', '这是一条独立 API 连通性测试，不需要剧情或游戏行动。请回复「连接成功」。',
      controller.signal,
    );
    if (!controller.signal.aborted) notice.value = answer.trim() ? '独立 API 已返回可读取的文本。' : '模型未返回文本。';
  } catch (error) { if (!controller.signal.aborted) notice.value = message(error); }
  finally { if (pendingTest === controller) pendingTest = undefined; testing.value = false; }
}
function reset() {
  pendingTest?.abort();
  settings.value = { ...DEFAULT_STORY_API };
  secret.value = '';
  save();
}
onBeforeUnmount(() => pendingTest?.abort());
</script>

<template>
  <section class="uc-narrative-settings" data-story-api-settings aria-label="辅助模型">
    <div class="uc-narrative-heading"><h2>辅助模型</h2><small>小说正文始终使用酒馆当前模型</small></div>
    <p class="uc-narrative-note">用于 Xitter、短视频、短信、手账、七日回顾等生成。选择自定义 API 后，这些功能所需的上下文会发给你填写的服务。</p>
    <label>辅助功能使用
      <select v-model="settings.mode" data-story-api-mode>
        <option value="tavern">跟随酒馆当前模型</option>
        <option value="custom">使用自定义 API</option>
      </select>
    </label>
    <template v-if="settings.mode === 'custom'">
      <p class="uc-narrative-note">直接从当前设备请求接口，需要服务端允许跨域（CORS）；不会静默回退到主模型。</p>
      <label>接口格式
        <select v-model="settings.format" data-story-api-format>
          <option value="chat">OpenAI Chat Completions</option>
          <option value="responses">OpenAI Responses</option>
        </select>
      </label>
      <label>API 地址
        <input v-model="settings.endpoint" data-story-api-endpoint inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://example.com/v1" />
      </label>
      <label>模型 ID
        <input v-model="settings.model" data-story-api-model autocomplete="off" spellcheck="false" placeholder="模型标识符" />
      </label>
      <label>API Key（仅在当前标签页会话中保存）
        <input v-model="secret" data-story-api-key type="password" autocomplete="off" spellcheck="false" placeholder="可留空（无需认证的接口）" />
      </label>
    </template>
    <div class="uc-narrative-buttons">
      <button type="button" data-story-api-save @click="save">保存设置</button>
      <button v-if="settings.mode === 'custom'" type="button" data-story-api-test :disabled="testing" @click="test">{{ testing ? '测试中…' : '测试 API（消耗一次请求）' }}</button>
      <button type="button" data-story-api-reset :disabled="testing" @click="reset">恢复酒馆模型</button>
    </div>
    <p v-if="notice" class="uc-narrative-notice" role="status">{{ notice }}</p>
    <LongTermMemorySettings :scope="memoryScope || ''" :auxiliary-route="savedRoute" />
  </section>
  <ImageSearchSettings />
</template>