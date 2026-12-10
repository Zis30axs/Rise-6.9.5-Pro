<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { activeProtagonist } from '../../runtime/protagonist-world';
import {
  EDOGAWA,
  SOYO_BASS,
  benchInstruments,
  conditionLabels,
  isStringed,
  partLabel,
  setupKey,
  slots,
  statKeys,
  statLabels,
  toneStats,
  workshopQuote,
  variantId,
  type WorkshopDraft,
} from '../../runtime/edogawa';
import { runInteraction } from '../interaction-action';
import type { ShellActions, ShellModel } from '../types';
import { playBenchSample } from './bench-audio';
import BenchModel from './BenchModel.vue';
const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const owner = computed(() => activeProtagonist(props.model.state));
const instruments = computed(() => benchInstruments(props.model.state, owner.value));
const target = ref(''),
  draft = ref('0000'),
  care = ref(false),
  focus = ref(0),
  paying = ref(false),
  receipt = ref('');
const picked = computed(() => instruments.value.find((i) => i.id === target.value) ?? instruments.value[0]);
watch(
  () => [picked.value?.id, picked.value?.build, picked.value?.condition, owner.value],
  () => {
    target.value = picked.value?.id ?? '';
    draft.value = picked.value?.build ?? '0000';
    care.value = false;
  },
  { immediate: true },
);
const order = computed<WorkshopDraft>(() => ({
  type: 'instrument_work',
  target: picked.value?.id ?? '',
  before: picked.value ? setupKey(picked.value) : '',
  build: draft.value,
  care: care.value,
}));
const quote = computed(() => workshopQuote(props.model.state, owner.value, order.value));
const before = computed(() => toneStats(picked.value?.build ?? '0000', picked.value?.condition ?? 2));
const after = computed(() => toneStats(draft.value, quote.value.condition));
const digit = computed(() => Number(draft.value[focus.value]));
const editable = computed(() => picked.value && isStringed(picked.value.base));
function selectDigit(value: number) {
  draft.value = draft.value.slice(0, focus.value) + value + draft.value.slice(focus.value + 1);
  receipt.value = '';
}
let audio: AudioContext | undefined;
async function audition(modified: boolean) {
  if (!picked.value) return;
  try {
    if (audio) await audio.close();
    audio = new AudioContext();
    await audio.resume();
    playBenchSample(audio, modified ? after.value : before.value, picked.value.base.startsWith('online-'));
  } catch {
    receipt.value = '暂时无法播放试听。';
  }
}
onBeforeUnmount(() => {
  if (audio && audio.state !== 'closed') void audio.close();
});
async function confirm() {
  if (paying.value || props.model.busy || quote.value.blocked || !picked.value) return;
  const q = quote.value,
    current = picked.value,
    chosen = { ...order.value, price: q.total };
  paying.value = true;
  try {
    if (!(await runInteraction(props.model, props.actions, chosen))) return;
    receipt.value = current.name + ' · 整备完成 · ¥' + q.total.toLocaleString() + ' · ' + q.minutes + ' 分钟';
    target.value = current.id === SOYO_BASS ? SOYO_BASS : variantId(current.base, chosen.build, q.condition);
  } finally {
    paying.value = false;
  }
}
</script>
<template>
  <section class="instrument-bench" v-if="model.state.interior?.roomId === EDOGAWA">
    <label class="bench-target"
      >送修乐器<select v-model="target" v-if="instruments.length" @change="receipt = ''">
        <option v-for="i in instruments" :key="i.id" :value="i.id">
          {{ i.name }} · {{ conditionLabels[i.condition]
          }}{{
            i.build === '0000'
              ? ''
              : ' · ' +
                i.build
                  .split('')
                  .map((n, k) => (n === '0' ? '' : partLabel(k, +n)))
                  .filter(Boolean)
                  .join(' / ')
          }}
        </option>
      </select></label
    >
    <p v-if="!picked">带一件乐器来，或先去柜台挑选。</p>
    <template v-else>
      <h2>{{ picked.name }}</h2>
      <template v-if="editable">
        <BenchModel
          :build="draft"
          :guitar="picked.base.startsWith('online-')"
          :generic="picked.base !== SOYO_BASS"
          :focus="focus"
          @select="focus = $event"
        />
        <div class="bench-tabs" aria-label="部件槽位">
          <button v-for="(slot, i) in slots" :key="slot.id" :aria-pressed="focus === i" @click="focus = i">
            {{ slot.name }}
          </button>
        </div>
        <div class="bench-options">
          <button
            v-for="(v, i) in slots[focus].voices"
            :key="v.name"
            :aria-pressed="Math.floor(digit / 3) === i"
            @click="selectDigit(i * 3 + (digit % 3))"
          >
            {{ v.name }}
          </button>
        </div>
        <div class="bench-grade">
          <span>调校等级</span
          ><button
            v-for="(name, i) in ['标准', '精调', '演出级']"
            :key="name"
            :aria-pressed="digit % 3 === i"
            @click="selectDigit(Math.floor(digit / 3) * 3 + i)"
          >
            {{ name }}
          </button>
        </div>
        <div v-if="picked.id === SOYO_BASS" class="bench-spec">三色渐变 · 四弦 · 枫木指板</div>
        <div class="bench-audio">
          <button @click="audition(false)">试听当前装配</button
          ><button @click="audition(true)">试听试配音色</button>
        </div>
        <div class="bench-stats" aria-label="改装前后变化">
          <div v-for="key in statKeys" :key="key">
            <span>{{ statLabels[key] }}</span
            ><small
              >{{ before[key] }} → <b>{{ after[key] }}</b></small
            ><strong :class="{ up: after[key] > before[key], down: after[key] < before[key] }">{{
              after[key] === before[key]
                ? '—'
                : (after[key] > before[key] ? '+' : '') + (after[key] - before[key])
            }}</strong>
          </div>
        </div>
      </template>
      <label class="bench-care"
        ><input type="checkbox" v-model="care" :disabled="picked.condition === 3" />全面保养
        <small>{{ conditionLabels[picked.condition] }}{{ care ? ' → 最佳' : '' }} · ¥1,300</small></label
      >
      <div class="bench-quote">
        <h3>施工明细</h3>
        <div v-for="line in quote.lines" :key="line.name">
          <span>{{ line.name }}</span
          ><small>材料 ¥{{ line.parts.toLocaleString() }} ＋ 工费 ¥{{ line.labor.toLocaleString() }}</small>
        </div>
        <div class="bench-total">
          <span>应付合计</span><strong>¥{{ quote.total.toLocaleString() }}</strong>
        </div>
        <small>{{ quote.minutes }} 分钟 · 余额 ¥{{ model.state.player.balance.toLocaleString() }}</small>
      </div>
      <p v-if="quote.blocked && quote.lines.length" role="status">{{ quote.blocked }}</p>
      <footer>
        <button
          @click="
            draft = picked.build;
            care = false;
            receipt = '';
          "
        >
          撤销试配</button
        ><button :disabled="model.busy || paying || !!quote.blocked" @click="confirm">确认施工并付款</button>
      </footer>
    </template>
    <p v-if="receipt" role="status">{{ receipt }}</p>
  </section>
</template>
<style src="./bench.css"></style>
