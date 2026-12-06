<script lang="ts">
import type { ActivityReceipt } from './activity-receipt';

export type BassPracticeEntry =
  | { line: string; phase: 'intro' | 'playing' }
  | { line: string; phase: 'result'; receipt: ActivityReceipt };

const lines = [
  '嗯……刚才换弦的声音有点大。那两小节，再来一次吧。',
  '要是立希在，刚才抢的那半拍，她肯定听见了。',
  '每次弹到这里，脑子里都会自己冒出灯的声音呢。',
  '刚才明明还记得要翻谱的……算了，这一页我好像也能背下来。',
  '还是把音量调小一点吧。这么低的音，隔着墙也听得见呢。',
  '原来是这个音一直在响啊。左手稍微放松一点……嗯，这样就好了。',
  '爱音要是问我练了几遍……就说，稍微弹了一会儿吧。',
  '以前在谱子上画了这么大一个圈。现在弹过去，都忘了这里本来有多难。',
];

export function nextBassPracticeLine(previous: string): string {
  const choices = lines.filter(line => line !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}
</script>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import ActivityReceiptBody from './ActivityReceiptBody.vue';
import illustration from '../../assets/story-cg/soyo-bass-practice.webp?inline';

const props = defineProps<{ entry: BassPracticeEntry }>();
const emit = defineEmits<{ confirm: []; close: [] }>();
const nextButton = ref<HTMLButtonElement>();
const scroller = ref<HTMLElement>();
onMounted(() => nextButton.value?.focus({ preventScroll: true }));
watch(() => props.entry.phase, phase => {
  if (phase === 'result' && scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight;
  if (phase !== 'playing') nextButton.value?.focus({ preventScroll: true });
}, { flush: 'post' });
</script>

<template>
  <article class="soyo-bass-practice" :data-phase="entry.phase" aria-label="素世的贝斯练习">
    <div ref="scroller" class="soyo-bass-thread">
      <img class="soyo-bass-art" :src="illustration" alt="素世穿着月之森校服，在公寓的音乐角弹贝斯。" />
      <div class="soyo-bass-dialogue">
        <strong class="novel-speaker">长崎素世</strong>
        <p class="novel-speech">“{{ entry.line }}”</p>
      </div>
      <div v-if="entry.phase === 'result'" class="soyo-bass-receipt" data-bass-receipt role="status">
        <ActivityReceiptBody :receipt="entry.receipt" :details-open="true" />
      </div>
      <slot v-if="entry.phase === 'playing'" />
    </div>
    <footer v-if="entry.phase !== 'playing'" class="soyo-bass-controls">
      <button v-if="entry.phase === 'intro'" type="button" class="soyo-bass-back" @click="emit('close')">返回</button>
      <button ref="nextButton" type="button" class="soyo-bass-next" @click="entry.phase === 'intro' ? emit('confirm') : emit('close')">
        {{ entry.phase === 'intro' ? '继续' : '回到故事' }} <span aria-hidden="true">›</span>
      </button>
    </footer>
  </article>
</template>
