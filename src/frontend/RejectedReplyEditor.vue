<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const draft = ref('');
const input = ref<HTMLTextAreaElement | null>(null);

// A fresh refusal opens with the original text; later failures keep the player's edits.
watch(() => props.model.rejectedReply, (reply, previous) => {
  if (!reply || reply === previous) return;
  draft.value = reply.text;
  void nextTick(() => input.value?.focus({ preventScroll: true }));
}, { immediate: true });

async function submit() {
  const reply = props.model.rejectedReply;
  if (!reply || reply.working || !draft.value.trim()) return;
  await props.actions.submitRejectedReply?.(draft.value);
}
function dismiss() {
  if (!props.model.rejectedReply?.working) props.actions.dismissRejectedReply?.();
}
function restore() {
  const reply = props.model.rejectedReply;
  if (reply && !reply.working) draft.value = reply.text;
}
</script>

<template>
  <div v-if="model.rejectedReply" class="story-editor-mask rejected-reply-mask" data-rejected-reply>
    <section class="story-editor-dialog rejected-reply-dialog" role="dialog" aria-modal="true"
      :aria-label="`修改未通过的${model.rejectedReply.title}`" @keydown.ctrl.enter.prevent="submit" @keydown.meta.enter.prevent="submit">
      <header>
        <h2>{{ model.rejectedReply.scratch ? `自己写这条${model.rejectedReply.title}` : `修改未通过的${model.rejectedReply.title}` }}</h2>
        <button type="button" aria-label="放弃这条回复" :disabled="model.rejectedReply.working" @click="dismiss">×</button>
      </header>
      <p class="rejected-reply-reason" role="alert">{{ model.rejectedReply.reason }}</p>
      <p class="story-editor-advice">
        {{ model.rejectedReply.scratch
          ? '没有收到可用的回复。可以按同样的格式自己写一条，提交后与正常回复一样生效。'
          : '下面是收到的原文。改好后提交，会按同样的规则重新检查，通过后与正常回复一样生效。' }}
      </p>
      <label for="uc-rejected-reply-input">回复原文</label>
      <textarea id="uc-rejected-reply-input" ref="input" v-model="draft" data-rejected-reply-input rows="12"
        spellcheck="false" autocapitalize="off" autocomplete="off" :readonly="model.rejectedReply.working"></textarea>
      <footer>
        <span>{{ draft.length }} 字</span>
        <button type="button" :disabled="model.rejectedReply.working || draft === model.rejectedReply.text" @click="restore">还原</button>
        <button type="button" :disabled="model.rejectedReply.working" @click="dismiss">放弃</button>
        <button type="button" class="story-editor-save" :disabled="model.rejectedReply.working || !draft.trim()" @click="submit">
          {{ model.rejectedReply.working ? '检查中…' : '提交' }}
        </button>
      </footer>
    </section>
  </div>
</template>
