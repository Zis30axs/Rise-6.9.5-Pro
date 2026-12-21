<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import StoryText from './StoryText';
import { parseNovelDialogue } from './novel-dialogue';
import { storyDisplayText } from './story-text';

const props = defineProps<{ text: string; viewpoint: string }>();
const emit = defineEmits<{ close: [] }>();
const segments = computed(() => parseNovelDialogue(storyDisplayText(props.text)));
const closeButton = ref<HTMLButtonElement | null>(null);
onMounted(() => closeButton.value?.focus({ preventScroll: true }));
</script>

<template>
  <div class="phone-perspective-mask" data-phone-perspective @click.self="emit('close')">
    <section class="phone-perspective-panel dialogue-paper" role="dialog" aria-modal="true"
      aria-labelledby="uc-phone-perspective-title" @keydown.esc.stop.prevent="emit('close')">
      <header class="phone-perspective-header">
        <div><small>另一边的故事</small><h2 id="uc-phone-perspective-title">与此同时 · {{ viewpoint }}</h2></div>
        <button ref="closeButton" type="button" data-phone-perspective-close @click="emit('close')">返回短信</button>
      </header>
      <div class="phone-perspective-reader" role="document">
        <template v-for="(segment, index) in segments" :key="index">
          <article v-if="segment.speaker" class="phone-perspective-dialogue">
            <strong>{{ segment.speaker }}</strong><p><StoryText :text="segment.text" :speaker="segment.speaker" :viewpoint="viewpoint" /></p>
          </article>
          <p v-else class="phone-perspective-narration"><StoryText :text="segment.text" /></p>
        </template>
      </div>
    </section>
  </div>
</template>
