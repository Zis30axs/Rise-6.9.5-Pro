<script lang="ts">
import type { BassPracticeMode } from '../runtime/campus-interiors';
import type { activityStatSummary } from './activity-receipt';

export type BassPracticeEntry =
  | { line: string; phase: 'intro' | 'playing' }
  | {
      line: string;
      phase: 'result';
      minutes: number;
      practiceMode: BassPracticeMode;
      changes: ReturnType<typeof activityStatSummary>;
      energy: string;
      endedAt: string;
    };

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
import illustration from '../../assets/story-cg/soyo-bass-practice.webp?inline';

const props = defineProps<{ entry: BassPracticeEntry }>();
const emit = defineEmits<{ confirm: [mode: BassPracticeMode]; close: [] }>();
const nextButton = ref<HTMLButtonElement>();
const scroller = ref<HTMLElement>();
onMounted(() => nextButton.value?.focus({ preventScroll: true }));
watch(() => props.entry.phase, phase => {
  if (phase === 'result' && scroller.value) scroller.value.scrollTop = 0;
  if (phase !== 'playing') nextButton.value?.focus({ preventScroll: true });
}, { flush: 'post' });
</script>

<template>
  <article class="soyo-bass-practice" :data-phase="entry.phase" aria-label="素世的贝斯练习">
    <div ref="scroller" class="soyo-bass-thread">
      <template v-if="entry.phase === 'result'">
        <div class="soyo-coda-scene">
          <img :src="illustration" alt="穿着月之森校服的素世坐在窗边，手指搭在贝斯琴弦上。" />
          <div class="soyo-coda-voice">
            <strong>长崎素世</strong>
            <p>“{{ entry.line }}”</p>
          </div>
        </div>
        <section class="soyo-coda-record" data-bass-receipt aria-label="本次练习效果">
          <header class="soyo-coda-heading">
            <h2>练习结束</h2>
            <span><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.1"/><path d="M10 5.6V10l3.2 1.8"/></svg>{{ entry.minutes }} 分钟</span>
          </header>
          <dl v-if="entry.changes.primary.length" class="soyo-coda-metrics">
            <div v-for="chip in entry.changes.primary" :key="chip.label" :data-tone="chip.tone">
              <dt>{{ chip.label }}</dt><dd>{{ chip.text }}</dd>
            </div>
          </dl>
          <details open class="soyo-coda-details">
            <summary>{{ entry.practiceMode === 'score' ? '照谱练习详情' : '指法练习详情' }}</summary>
            <dl>
              <div v-for="chip in entry.changes.secondary" :key="chip.label"><dt>{{ chip.label }}</dt><dd>{{ chip.text }}</dd></div>
              <div><dt>当前精力</dt><dd>{{ entry.energy }}</dd></div>
              <div><dt>结束时间</dt><dd>{{ entry.endedAt }}</dd></div>
            </dl>
          </details>
        </section>
      </template>
      <template v-else>
        <img class="soyo-bass-art" :src="illustration" alt="素世穿着月之森校服，在公寓的音乐角弹贝斯。" />
        <div class="soyo-bass-dialogue">
          <strong class="novel-speaker">长崎素世</strong>
          <p class="novel-speech">“{{ entry.line }}”</p>
        </div>
        <slot v-if="entry.phase === 'playing'" />
      </template>
    </div>
    <footer v-if="entry.phase !== 'playing'" class="soyo-bass-controls">
      <button v-if="entry.phase === 'intro'" type="button" class="soyo-bass-back" @click="emit('close')">返回</button>
      <div v-if="entry.phase === 'intro'" class="soyo-bass-choices" aria-label="练习方式" role="group">
        <button ref="nextButton" type="button" class="soyo-bass-technique" data-practice-mode="fingering" @click="emit('confirm', 'fingering')">练指法</button>
        <button type="button" class="soyo-bass-next" data-practice-mode="score" @click="emit('confirm', 'score')">照谱练习</button>
      </div>
      <button v-else ref="nextButton" type="button" class="soyo-bass-next" @click="emit('close')">
        回到故事 <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5"/></svg>
      </button>
    </footer>
  </article>
</template>
