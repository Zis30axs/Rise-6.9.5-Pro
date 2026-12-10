<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { activeProtagonist } from '../../runtime/protagonist-world';
import {
  EDOGAWA,
  SOYO_BASS,
  benchInstruments,
  conditionLabels,
  gradeNames,
  isStringed,
  partLabel,
  setupKey,
  slots,
  statKeys,
  statLabels,
  toneStats,
  workshopQuote,
  variantId,
  type Instrument,
  type WorkshopDraft,
} from '../../runtime/edogawa';
import { runInteraction } from '../interaction-action';
import type { ShellActions, ShellModel } from '../types';
import { playBenchSample } from './bench-audio';
import { benchImage } from './bench-art';
import BenchModel from './BenchModel.vue';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const owner = computed(() => activeProtagonist(props.model.state));
const instruments = computed(() => benchInstruments(props.model.state, owner.value));
const target = ref(''),
  draft = ref('0000'),
  care = ref(false),
  focus = ref(0);
const inspect = ref(false),
  paying = ref(false),
  receipt = ref('');
const dialog = ref<HTMLDialogElement>(),
  sheet = ref<'quote' | 'audio'>('quote');
const picked = computed(() => instruments.value.find((i) => i.id === target.value) ?? instruments.value[0]);
const editable = computed(() => picked.value && isStringed(picked.value.base));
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
const installedPart = computed(() => Math.floor(Number(picked.value?.build[focus.value] ?? 0) / 3));
const slot = computed(() => slots[focus.value]);
const lines = computed(() => quote.value.lines);
const partsCost = computed(() => lines.value.reduce((sum, line) => sum + line.parts, 0));
const money = (v: number) => '¥' + v.toLocaleString('zh-CN');

function instrumentLabel(instrument: Instrument) {
  const changes = Array.from(instrument.build).flatMap((v, i) => (v === '0' ? [] : [partLabel(i, +v)]));
  return [instrument.name, conditionLabels[instrument.condition], ...changes].join('，');
}
function revert() {
  draft.value = picked.value?.build ?? '0000';
  care.value = false;
}
watch(
  [() => picked.value?.id, () => picked.value?.build, () => picked.value?.condition, owner],
  () => {
    target.value = picked.value?.id ?? '';
    revert();
    inspect.value = false;
    dialog.value?.close();
  },
  { immediate: true },
);
function selectDigit(value: number) {
  draft.value = draft.value.slice(0, focus.value) + value + draft.value.slice(focus.value + 1);
  receipt.value = '';
}
function openSheet(value: 'quote' | 'audio') {
  sheet.value = value;
  if (!dialog.value?.open) dialog.value?.showModal();
}
let audio: AudioContext | undefined;
let sampleTimer: ReturnType<typeof setTimeout> | undefined;
const playing = ref<'current' | 'draft' | null>(null);
function stopSample() {
  clearTimeout(sampleTimer);
  playing.value = null;
  const ctx = audio;
  audio = undefined;
  if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
}
async function audition(key: 'current' | 'draft') {
  const same = key === playing.value;
  stopSample();
  if (same || !picked.value) return;
  try {
    const ctx = new AudioContext();
    audio = ctx;
    playing.value = key;
    await ctx.resume();
    if (ctx !== audio) return;
    playBenchSample(
      ctx,
      key === 'draft' ? after.value : before.value,
      picked.value.base.startsWith('online-'),
    );
    sampleTimer = setTimeout(stopSample, 2600);
  } catch {
    stopSample();
    receipt.value = '暂时无法播放试听。';
    dialog.value?.close();
  }
}
onBeforeUnmount(stopSample);
async function confirm() {
  if (paying.value || props.model.busy || quote.value.blocked || !picked.value) return;
  const q = quote.value,
    current = picked.value,
    chosen = { ...order.value, price: q.total };
  paying.value = true;
  try {
    if (!(await runInteraction(props.model, props.actions, chosen))) {
      receipt.value = props.model.notice || '这次未能完成，请重新查看报价。';
      dialog.value?.close();
      return;
    }
    target.value = current.id === SOYO_BASS ? SOYO_BASS : variantId(current.base, chosen.build, q.condition);
    receipt.value = current.name + '已整备好，共 ' + money(q.total) + '，用时 ' + q.minutes + ' 分钟。';
    dialog.value?.close();
  } finally {
    paying.value = false;
  }
}
</script>
<template>
  <section
    v-if="model.state.interior?.roomId === EDOGAWA"
    class="instrument-bench"
    :class="{ inspection: inspect && editable }"
  >
    <header class="topbar">
      <div class="brand">
        <svg class="mark" viewBox="0 0 26 30" fill="none" aria-hidden="true">
          <g transform="rotate(18 13 15)" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M9 4v10a4 4 0 0 0 8 0V4M13 18v7" />
            <circle cx="13" cy="26" r="1" fill="currentColor" />
          </g>
        </svg>
        <select
          v-if="instruments.length > 1"
          v-model="target"
          :disabled="paying"
          aria-label="选择送修乐器"
          @change="receipt = ''"
        >
          <option v-for="i in instruments" :key="i.id" :value="i.id">{{ instrumentLabel(i) }}</option>
        </select>
        <b v-else>乐器工作台</b>
      </div>
      <nav v-if="editable" aria-label="工作台视图">
        <button type="button" :aria-pressed="!inspect" @click="inspect = false">换配件</button>
        <button type="button" :aria-pressed="inspect" @click="inspect = true">看琴</button>
      </nav>
    </header>
    <p v-if="!picked" class="empty">带一件乐器来，或先去柜台挑选。</p>
    <template v-else>
      <template v-if="editable">
        <BenchModel
          :key="picked.id"
          :build="draft"
          :focus="focus"
          :inspect="inspect"
          :name="picked.name"
          :guitar="picked.base.startsWith('online-')"
          :generic="picked.base !== SOYO_BASS"
          :condition="'状态' + conditionLabels[picked.condition]"
          @select="focus = $event"
        />
        <section v-show="!inspect" class="rack" aria-label="配件与调校">
          <div class="parts">
            <div class="rack-heading">
              <div class="section-title">
                <h2>{{ slot.name }}</h2>
              </div>
            </div>
            <div class="options">
              <button
                v-for="(part, i) in slot.voices"
                :key="part.name"
                type="button"
                class="option"
                :class="{ selected: Math.floor(digit / 3) === i }"
                :aria-pressed="Math.floor(digit / 3) === i"
                @click="selectDigit(3 * i + (digit % 3))"
              >
                <span v-if="Math.floor(digit / 3) === i && installedPart !== i" class="selected-mark"
                  >试装中</span
                >
                <img :src="benchImage(slot.id + '-' + i)" alt="" /><strong>{{ part.name }}</strong>
                <span class="price">{{ i === installedPart ? '正在使用' : money(part.cost) }}</span>
              </button>
            </div>
            <div class="grade">
              <span>调校</span>
              <div class="grades" role="group" aria-label="调校">
                <button
                  v-for="(name, i) in gradeNames"
                  :key="name"
                  type="button"
                  :aria-pressed="digit % 3 === i"
                  @click="selectDigit(Math.floor(digit / 3) * 3 + i)"
                >
                  {{ name }}
                </button>
              </div>
            </div>
          </div>
          <div class="specs">
            <div class="rack-heading">
              <div class="section-title"><h2>音色与手感</h2></div>
            </div>
            <table class="comparison" aria-label="音色与手感">
              <thead>
                <tr>
                  <th scope="col">特性</th>
                  <th scope="col">现在</th>
                  <th scope="col">试装后</th>
                  <th scope="col">变化</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="key in statKeys" :key="key">
                  <th scope="row">{{ statLabels[key] }}</th>
                  <td>{{ before[key] }}</td>
                  <td>{{ after[key] }}</td>
                  <td :class="{ pos: after[key] > before[key], neg: after[key] < before[key] }">
                    {{
                      after[key] === before[key]
                        ? '—'
                        : (after[key] > before[key] ? '+' : '') + (after[key] - before[key])
                    }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>
      <div v-else class="care-only">
        <h2>{{ picked.name }}</h2>
        <p>状态{{ conditionLabels[picked.condition] }}。这件乐器可以在店内保养。</p>
      </div>
      <p v-if="receipt" class="receipt" role="status">{{ receipt }}</p>
      <footer class="checkout">
        <div class="checkout-inner">
          <button v-if="editable" type="button" class="secondary" @click="openSheet('audio')">
            试听音色
          </button>
          <div class="total">
            <small>预估费用</small><strong>{{ money(quote.total) }}</strong>
          </div>
          <button type="button" class="primary" @click="openSheet('quote')">查看报价</button>
        </div>
      </footer>
      <dialog
        ref="dialog"
        :aria-label="sheet === 'quote' ? '琴行报价' : '试听音色'"
        @close="stopSample"
        @click.self="dialog?.close()"
        @keydown.esc.stop
      >
        <div class="dialog-shell">
          <div class="dialog-head">
            <h2>{{ sheet === 'quote' ? '琴行报价' : '试听音色' }}</h2>
            <button class="icon-btn" type="button" aria-label="关闭" @click="dialog?.close()">×</button>
          </div>
          <template v-if="sheet === 'quote'">
            <p v-if="!lines.length" class="empty">
              {{ editable ? '还没有要更换或调校的配件。' : '可选择全面保养。' }}
            </p>
            <div v-for="line in lines" :key="line.name" class="lineitem">
              <div>
                <strong>{{ line.name }}</strong
                ><small>材料 {{ money(line.parts) }}，工费 {{ money(line.labor) }}</small>
              </div>
              <b>{{ money(line.parts + line.labor) }}</b>
            </div>
            <label class="care"
              ><input type="checkbox" v-model="care" :disabled="paying || picked.condition === 3" />{{
                picked.condition === 3 ? '已完成全面保养' : '全面保养与校准'
              }}<small>{{ picked.condition === 3 ? '状态最佳' : '¥1,300，约 18 分钟' }}</small></label
            >
            <div class="fees">
              <span>部件与耗材</span><b>{{ money(partsCost) }}</b>
            </div>
            <div class="fees">
              <span>工费</span><b>{{ money(quote.total - partsCost) }}</b>
            </div>
            <div class="fees">
              <span>现有余额</span><b>{{ money(model.state.player.balance) }}</b>
            </div>
            <div class="sumline">
              <span
                >合计 <small>（约 {{ quote.minutes }} 分钟）</small></span
              ><strong>{{ money(quote.total) }}</strong>
            </div>
            <p v-if="quote.blocked && lines.length" class="blocked" role="status">{{ quote.blocked }}</p>
            <div class="dialog-actions">
              <button
                type="button"
                class="secondary"
                :disabled="paying || !lines.length"
                @click="
                  revert();
                  dialog?.close();
                "
              >
                取消改动
              </button>
              <button
                type="button"
                class="primary"
                :disabled="paying || model.busy || !!quote.blocked"
                @click="confirm"
              >
                {{ care && draft === picked.build ? '确认保养并付款' : '确认安装并付款' }}
              </button>
            </div>
          </template>
          <template v-else
            ><div v-for="key in ['current', 'draft'] as const" :key="key" class="audrow">
              <div>
                <strong>{{ key === 'draft' ? '试装后的音色' : '现在的音色' }}</strong
                ><small>{{
                  partLabel(focus, Number((key === 'draft' ? draft : picked.build)[focus]))
                }}</small>
              </div>
              <button
                type="button"
                class="audbtn"
                :class="{ playing: playing === key }"
                @click="audition(key)"
              >
                {{ playing === key ? '停止' : '播放' }}
              </button>
            </div></template
          >
        </div>
      </dialog>
    </template>
  </section>
</template>
