<script lang="ts">
import type { BassPracticeMode } from '../runtime/campus-interiors';
import type { activityStatSummary } from './activity-receipt';

export const sakikoPianoLines = [
  '左手再轻一点，旋律就听得清了',
  '这里别急着踩踏板，先听两个音怎么接',
  '手指一松，刚才硬过不去的那一小节就过去了',
  '尾音还在，再等一下',
  '这一遍没赶拍，倒比刚才顺得多',
  '小时候非要弹到一遍不错，现在肯停下来听了',
  '刚才那个和弦，再听一遍就收琴',
  '只想弹一小段，没想到都弹到结尾了',
] as const;
export function nextSakikoPianoLine(previous: string): string {
  const choices = sakikoPianoLines.filter(line => line !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}

export type BassPracticeEntry =
  | {
    line: string; phase: 'piano'; minutes: number;
    changes: ReturnType<typeof activityStatSummary>; energy: string; endedAt: string;
  }
  | { line: string; phase: 'intro' | 'playing' }
  | ({
      line: string;
      phase: 'result';
      minutes: number;
      changes: ReturnType<typeof activityStatSummary>;
      energy: string;
      endedAt: string;
    } & (
      | { practiceMode: BassPracticeMode; homeActivity?: never }
      | { homeActivity: SoyoHomeActivity; practiceMode?: never }
    ));

export type SoyoTeaActivity = 'soyo-brew-tea' | 'soyo-mother-chat';
export type SoyoHomeActivity = SoyoTeaActivity | 'soyo-sofa-rest';
export function isSoyoHomeActivity(id: string): id is SoyoHomeActivity {
  return id === 'soyo-brew-tea' || id === 'soyo-mother-chat' || id === 'soyo-sofa-rest';
}

export const soyoTeaLines = [
  '嗯……等它凉一点，佛手柑的香气反而更清楚了。',
  '第一口先不加糖吧。我想试试今天泡得怎么样。',
  '杯子还暖着呢。再坐一小会儿也没关系吧。',
  '这次泡得稍微浓了点……再添一点热水好了。',
  '刚才还在想要做什么来着……算了，喝完再说吧。',
  '每次闻到这个味道，总觉得总算到家了。',
  '这只杯子拿着正好。难怪每次都下意识拿它。',
  '啊，茶叶忘了滤出来。还好，还没有泡得太涩。',
] as const;

export const soyoSofaLines = [
  '只躺一小会儿，剩下的事等起来再说',
  '这个靠枕放得刚刚好，再往这边挪一点就更好了',
  '手机先扣过来吧，亮起来就又想看了',
  '……我刚才真的睡着了吗',
  '好像听见楼下有车开过去，之后就什么也不记得了',
  '本来只想闭一下眼，结果连刚才在想什么都忘了',
  '不用现在就起来吧，再靠一会儿',
  '醒了，手倒是还压在靠枕下面呢',
] as const;

export function nextSoyoHomeLine(activity: SoyoHomeActivity, previous: string): string {
  const choices = (activity === 'soyo-sofa-rest' ? soyoSofaLines : soyoTeaLines).filter(line => line !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}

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
import StoryText from './StoryText';
import { computed, onMounted, ref, watch } from 'vue';
import ConsumableEffect from './ConsumableEffect.vue';
import illustration from '../../assets/story-cg/soyo-bass-practice.webp?inline';
// 用户选定的品茶图，保留原构图，仅转换为轻量 WebP。
import teaIllustration from '../../assets/story-cg/soyo-tea.webp?inline';
import sofaIllustration from '../../assets/story-cg/soyo-sofa-rest.webp?inline';

import pianoIllustration from '../../assets/story-cg/sakiko-piano.webp?inline';

const props = defineProps<{ entry: BassPracticeEntry }>();
const homeActivity = computed(() => props.entry.phase === 'result' ? props.entry.homeActivity : undefined);
const isSofa = computed(() => homeActivity.value === 'soyo-sofa-rest');
const emit = defineEmits<{ confirm: [mode: BassPracticeMode]; close: [] }>();
const nextButton = ref<HTMLButtonElement>();
const scroller = ref<HTMLElement>();
onMounted(() => nextButton.value?.focus({ preventScroll: true }));
watch(() => props.entry.phase, phase => {
  if ((phase === 'result' || phase === 'piano') && scroller.value) scroller.value.scrollTop = 0;
  if (phase !== 'playing') nextButton.value?.focus({ preventScroll: true });
}, { flush: 'post' });
</script>

<template>
  <article class="soyo-bass-practice" :data-phase="entry.phase" :aria-label="entry.phase === 'piano' ? '祥子的钢琴' : isSofa ? '素世小憩' : homeActivity ? '素世品茶' : '素世的贝斯练习'">
    <div ref="scroller" class="soyo-bass-thread">
      <template v-if="entry.phase === 'result' || entry.phase === 'piano'">
        <div class="soyo-coda-scene" :class="{ 'soyo-sofa-scene': isSofa, 'sakiko-piano-scene': entry.phase === 'piano' }">
          <img v-if="entry.phase === 'piano'" data-sakiko-piano-cg :src="pianoIllustration" alt="丰川祥子在会客厅低头弹奏三角钢琴。" />
          <img v-else-if="isSofa" data-soyo-sofa-cg :src="sofaIllustration" alt="素世侧靠在沙发上小憩，双脚落地。" />
          <img v-else-if="homeActivity" data-soyo-tea-cg :src="teaIllustration" alt="穿着月之森冬服的素世端起茶杯。" />
          <img v-else :src="illustration" alt="穿着月之森校服的素世坐在窗边，手指搭在贝斯琴弦上。" />
          <div class="soyo-coda-voice">
            <strong>{{ entry.phase === 'piano' ? '丰川祥子' : '长崎素世' }}</strong>
            <p class="dialogue-paper"><StoryText :text="'“' + entry.line + '”'" :speaker="entry.phase === 'piano' ? '丰川祥子' : '长崎素世'" /></p>
          </div>
        </div>
        <section class="soyo-coda-record" :data-bass-receipt="homeActivity || entry.phase === 'piano' ? undefined : ''" :data-piano-receipt="entry.phase === 'piano' ? '' : undefined"
          :data-sofa-receipt="isSofa ? homeActivity : undefined" :data-tea-receipt="isSofa ? undefined : homeActivity" :aria-label="isSofa ? '本次小憩效果' : homeActivity ? '本次茶歇效果' : '本次练习效果'">
          <header class="soyo-coda-heading">
            <h2>{{ entry.phase === 'piano' ? '钢琴练习结束' : isSofa ? '小憩结束' : homeActivity ? '茶歇结束' : '练习结束' }}</h2>
            <span><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.1"/><path d="M10 5.6V10l3.2 1.8"/></svg>{{ entry.minutes }} 分钟</span>
          </header>
          <dl v-if="entry.changes.primary.length" class="soyo-coda-metrics">
            <div v-for="chip in entry.changes.primary" :key="chip.label" :data-tone="chip.tone">
              <dt>{{ chip.label }}</dt><dd>{{ chip.text }}</dd>
            </div>
          </dl>
          <ConsumableEffect v-if="homeActivity && !isSofa" variant="tea" />
          <details open class="soyo-coda-details">
            <summary>{{ entry.phase === 'piano' ? '钢琴练习详情' : isSofa ? '小憩详情' : homeActivity ? '茶歇详情' : entry.practiceMode === 'score' ? '照谱练习详情' : '指法练习详情' }}</summary>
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
          <p class="novel-speech dialogue-paper"><StoryText :text="'“' + entry.line + '”'" speaker="长崎素世" /></p>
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
