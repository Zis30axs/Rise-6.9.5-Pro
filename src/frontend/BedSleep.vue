<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import { bedSleepAccess, bedSleepPresets, bedSleepQuote, MAX_SLEEP_MINUTES, MIN_SLEEP_MINUTES, sleepTimeLabel } from '../runtime/bed-sleep';
import { travelLocalClock } from '../runtime/california';
import { energyDifference } from '../runtime/energy';
import { hotelCheckoutLabel } from '../runtime/lodging';
import type { PlayerState, ShellActions, ShellModel, WorldState } from './types';
import { formatGameNumber } from './format-game-number';
import { runInteraction } from './interaction-action';
import BedSleepArt from './BedSleepArt.vue';

const props = defineProps<{ model: ShellModel; actions: ShellActions; roomId: string }>();
const emit = defineEmits<{ close: []; settled: [before: Readonly<PlayerState>, minutes: number] }>();
const dialog = ref<HTMLDialogElement>();
const confirmButton = ref<HTMLButtonElement>();
const cancelButton = ref<HTMLButtonElement>();
const awakeButton = ref<HTMLButtonElement>();
const access = computed(() => bedSleepAccess(props.model.state, props.roomId));
const selected = ref(Math.max(MIN_SLEEP_MINUTES, Math.min(90, access.value.maximum)));
const input = ref(String(selected.value));
const quote = computed(() => bedSleepQuote(props.model.state, selected.value, props.roomId));
const choices = computed(() => bedSleepPresets.map(preset => ({
  preset, quote: bedSleepQuote(props.model.state, preset.minutes, props.roomId),
})));
const pending = shallowRef<ReturnType<typeof bedSleepQuote>>();
const result = shallowRef<{ minutes: number; energyAfter: number; energyRecovered: number; wake: WorldState['clock'] }>();
const failure = ref('');
const actor = activeProtagonist(props.model.state);
const name = protagonistName(props.model.state, actor);
let mounted = true;
let cancelled = false;

const phase = computed(() => result.value ? 'awake' : pending.value ? 'sleep' : 'choose');
const failedSave = computed(() => !!pending.value && props.model.interaction?.phase === 'error');
const progress = computed(() => Math.min(100, Math.max(0, Math.round(props.model.interaction?.progress ?? 0))));
const roomLabel = computed(() => {
  const current = pending.value ?? access.value;
  return current.stay ? `${current.room?.label ?? '旅馆客房'} · ${current.stay.roomNumber} 号房` : current.room?.label ?? '床边';
});
const kind = computed(() => (pending.value ?? access.value).stay ? 'hotel' : props.roomId === 'dorm-room' ? 'dorm' : 'home');
const start = computed(() => (pending.value ?? access.value).start);
const wake = computed(() => result.value?.wake ?? (pending.value ?? quote.value).wake);
const maximum = computed(() => Math.max(MIN_SLEEP_MINUTES, access.value.maximum));
const slider = computed(() => Math.min(maximum.value, Math.max(MIN_SLEEP_MINUTES, Number.isSafeInteger(selected.value) ? selected.value : MIN_SLEEP_MINUTES)));
const rangeLabel = computed(() => durationLabel(Math.min(MAX_SLEEP_MINUTES, maximum.value)));

function durationLabel(minutes: number) {
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return `${hours} 小时${rest ? ` ${rest} 分` : ''}`;
}
function wakeLabel(end: WorldState['clock']) {
  return `${end.day > start.value.day ? '次日 ' : '今天 '}${sleepTimeLabel(end)}`;
}
function energyLabel(energy: number) {
  return (energy > 0 ? '+' : '') + formatGameNumber(energy);
}
function select(minutes: number) {
  input.value = String(minutes);
  selected.value = minutes;
  failure.value = '';
}
function custom(event: Event) {
  const field = event.target as HTMLInputElement;
  input.value = field.value;
  selected.value = field.valueAsNumber;
  failure.value = '';
}
function normalize() {
  if (!quote.value.blockedReason) input.value = String(selected.value);
}
function dismiss() {
  if (phase.value === 'sleep') {
    if (!props.actions.cancelInteraction) return;
    cancelled = true;
    props.actions.cancelInteraction();
    return;
  }
  emit('close');
}
function cancelSave() {
  dismiss();
}
async function confirm() {
  if (!mounted || phase.value !== 'choose' || props.model.busy || quote.value.blockedReason) return;
  const plan = quote.value;
  const before = { ...props.model.state.player };
  pending.value = plan;
  failure.value = '';
  cancelled = false;
  let saved = false;
  try {
    saved = await runInteraction(props.model, props.actions, {
      type: 'interior_rest', roomId: props.roomId, minutes: plan.minutes,
    });
  } catch {
    if (mounted) failure.value = '没有完成睡眠，可以重试。';
  }
  if (!mounted) return;
  if (!saved) {
    pending.value = undefined;
    if (!cancelled && !failure.value) failure.value = props.model.notice || '没有完成睡眠，可以重试。';
    await nextTick();
    confirmButton.value?.focus({ preventScroll: true });
    return;
  }
  const state = props.model.state;
  result.value = { minutes: plan.minutes, energyAfter: state.player.energy, energyRecovered: energyDifference(state.player.energy, before.energy),
    wake: travelLocalClock(props.roomId, state.clock) };
  emit('settled', before, plan.minutes);
}

watch([phase, failedSave], async ([step, issue]) => {
  await nextTick();
  if (!mounted) return;
  if (step === 'sleep') (issue ? cancelButton.value : dialog.value)?.focus({ preventScroll: true });
  if (step === 'awake') awakeButton.value?.focus({ preventScroll: true });
});
onMounted(() => {
  const el = dialog.value;
  if (typeof el?.showModal === 'function') el.showModal();
  else el?.setAttribute('open', ''); // Hosts without native dialog methods can still render the selector.
  el?.focus({ preventScroll: true });
});
onBeforeUnmount(() => {
  mounted = false;
  if (dialog.value?.open && typeof dialog.value.close === 'function') dialog.value.close();
});
</script>

<template>
  <dialog ref="dialog" class="sleep-sheet" tabindex="-1" data-bed-rest-picker data-shell-native-dialog
    aria-labelledby="bed-sleep-title" @click.self="dismiss" @cancel.prevent="dismiss" @wheel.stop>
    <section class="sleep-sheet-inner">
      <header class="sleep-title">
        <div>
          <small>{{ roomLabel }}</small>
          <h2 id="bed-sleep-title">{{ phase === 'choose' ? '想睡多久？' : phase === 'sleep' ? '灯熄了' : '睡醒了' }}</h2>
        </div>
        <button v-if="phase !== 'sleep'" type="button" class="sleep-close" aria-label="关闭睡眠" @click="dismiss">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>
        </button>
      </header>
      <div class="sleep-scene">
        <BedSleepArt :phase="phase" :kind="kind" :protagonist="actor" :start-hour="start.hour" :end-hour="wake.hour" />
        <div class="sleep-scene-caption">
          <span>{{ name }} <b>{{ phase === 'awake' ? '刚醒' : phase === 'sleep' ? '睡着了' : '准备睡觉' }}</b></span>
          <span>{{ phase === 'awake' ? wakeLabel(wake) : sleepTimeLabel(start) }}</span>
        </div>
      </div>

      <template v-if="phase === 'choose'">
        <div class="sleep-compare" aria-label="比较睡眠时长">
          <button v-for="choice in choices" :key="choice.preset.id" type="button" :data-rest-option="choice.preset.id"
            :aria-pressed="selected === choice.preset.minutes" :disabled="!!choice.quote.blockedReason || model.busy"
            @click="select(choice.preset.minutes)">
            <span>{{ choice.preset.label }}</span><strong>{{ durationLabel(choice.preset.minutes) }}</strong>
            <small v-if="!choice.quote.blockedReason">{{ wakeLabel(choice.quote.wake) }}<br>精力 {{ energyLabel(choice.quote.energyRecovered) }}</small>
            <small v-else>{{ access.stay ? '来不及退房' : '暂不可选' }}</small>
          </button>
        </div>
        <div class="sleep-custom">
          <div><label for="bed-sleep-minutes">自选时长</label><small v-if="access.stay">{{ hotelCheckoutLabel(access.stay) }} 退房</small></div>
          <label class="sleep-number" aria-label="睡眠分钟数">
            <input id="bed-sleep-minutes" :value="input" type="number" inputmode="numeric" step="1" :min="MIN_SLEEP_MINUTES" :max="maximum"
              :disabled="!!access.blockedReason" aria-label="睡眠分钟数" @input="custom" @blur="normalize"><span>分钟</span>
          </label>
          <input type="range" aria-label="调整睡眠时长" :min="MIN_SLEEP_MINUTES" :max="maximum" step="1" :value="slider"
            :disabled="!!access.blockedReason || maximum === MIN_SLEEP_MINUTES"
            :aria-valuetext="durationLabel(slider)" @input="select(($event.target as HTMLInputElement).valueAsNumber)">
        </div>
        <p v-if="access.blockedReason || failure" class="sleep-error" role="alert">{{ access.blockedReason || failure }}</p>
        <p v-else-if="quote.blockedReason" class="sleep-error" role="status">可选 15 分钟至 {{ rangeLabel }}。</p>
        <footer class="sleep-summary">
          <div class="sleep-summary-metrics" v-if="!quote.blockedReason" aria-live="polite">
            <div><small>预计醒来</small><strong>{{ wakeLabel(wake) }}</strong></div>
            <div><small>预计精力 {{ energyLabel(quote.energyRecovered) }}</small><strong>{{ formatGameNumber(quote.energyAfter) }} <small>/ 100</small></strong></div>
          </div>
          <button ref="confirmButton" type="button" class="sleep-primary" data-bed-rest-confirm :disabled="model.busy || !!quote.blockedReason" @click="confirm">开始睡觉</button>
        </footer>
      </template>

      <section v-else-if="phase === 'sleep'" class="sleep-playback">
        <template v-if="failedSave">
          <p class="sleep-error" role="alert">{{ model.interaction?.error || '这次睡眠没有完成。' }}</p>
          <div class="sleep-playback-actions">
            <button type="button" class="sleep-secondary" ref="cancelButton" @click="cancelSave">取消</button>
            <button type="button" class="sleep-primary" @click="actions.resolveInteraction?.(false)">重试</button>
          </div>
        </template>
        <template v-else>
          <p aria-live="polite">预计 {{ wakeLabel(wake) }} 醒来</p>
          <div class="sleep-progress" role="progressbar" aria-label="睡眠进度" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="progress">
            <span :style="{ width: progress + '%' }"></span>
          </div>
          <button v-if="actions.cancelInteraction" type="button" class="sleep-secondary" @click="dismiss">取消睡眠</button>
        </template>
      </section>

      <footer v-else-if="result" class="sleep-summary">
        <div class="sleep-summary-metrics" role="status">
          <div><small>睡了多久</small><strong>{{ durationLabel(result.minutes) }}</strong></div>
          <div><small>精力 {{ energyLabel(result.energyRecovered) }}</small><strong>{{ formatGameNumber(result.energyAfter) }} <small>/ 100</small></strong></div>
        </div>
        <button ref="awakeButton" type="button" class="sleep-primary" data-bed-rest-awake @click="dismiss">起床</button>
      </footer>
    </section>
  </dialog>
</template>
