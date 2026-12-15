<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { gameCalendar } from '../runtime/game-calendar';
import { INSTRUMENT_SKILL_CAP, LIVEHOUSE_SHOW_MINUTES, instrumentSkill } from '../runtime/livehouse-visit';
import { CIRCLE_STAFF_NAME } from '../runtime/circle-venue';
import { getLocationServices, getLocationServiceQuote, getLocationStatus, type LocationServiceQuote } from '../runtime/location-services';
import { isRingRoom } from '../runtime/ring-venue';
import { completeLocationService, serviceEffects, signedServiceEffect as signed } from './location-service-action';
import ActivityReceiptBody from './ActivityReceiptBody.vue';
import type { ActivityReceipt } from './activity-receipt';
import type { ShellModel, ShellActions } from './types';
import RingStageArt from './RingStageArt.vue';
import styles from './ring-stage.css?inline';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const emit = defineEmits<{ more: [] }>();
const state = computed(() => props.model.state);
const status = computed(() => getLocationStatus(state.value.locationId, state.value.clock));
const calendar = computed(() => gameCalendar(state.value.clock.day));
const minute = computed(() => state.value.clock.hour * 60 + state.value.clock.minute);
const time = (n: number) => [Math.floor(n / 60) % 24, n % 60].map(v => String(v).padStart(2, '0')).join(':');
const yen = (n: number) => '¥' + n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });

const modes = [
  { id: 'show', label: '今晚演出', prefix: 'ring-watch-', icon: 'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2' },
  { id: 'studio', label: '排练室', prefix: 'ring-practice-', icon: 'M8 17V6l12-3v11M8 9l12-3M8 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 14a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0' },
  { id: 'crew', label: '场务班', prefix: 'ring-desk-shift', icon: 'M5 20V9a7 7 0 0 1 14 0v8q0 4-7 4M5 11H3v6h5v-6zm14 0h2v6h-5v-6z' },
] as const;
// The desk has all three counters. The door sells tickets only; the studio only rents rooms.
const offers = computed(() => {
  const s = state.value;
  if (!isRingRoom(s.locationId) || (s.interior && s.interior.roomId !== s.locationId)) return [];
  return getLocationServices(s).filter(item => item.id.startsWith('ring-'))
    .map(item => ({ id: item.id, quote: getLocationServiceQuote(s, item.id) }));
});
const counters = computed(() => modes.filter(m => offers.value.some(item => item.id.startsWith(m.prefix))));
const selectedId = ref('');
const chosen = computed(() => offers.value.find(x => x.id === selectedId.value));
const counter = computed(() => counters.value.find(m => chosen.value?.id.startsWith(m.prefix)));
const choices = computed(() => offers.value.filter(item => counter.value && item.id.startsWith(counter.value.prefix)));
const quote = computed(() => chosen.value?.quote);
const facts = computed(() => quote.value?.livehouse);
const show = computed(() => facts.value?.show);
const partners = computed(() => facts.value?.partners.filter(p => p.eligible) ?? []);
const staff = computed(() => {
  const duty = offers.value.find(row => row.quote.livehouse)?.quote.livehouse;
  return [duty?.takiOnDuty && '椎名立希', duty?.marinaOnDuty && CIRCLE_STAFF_NAME].filter(Boolean).join('、');
});
const cue = computed(() => show.value?.actId ?? counter.value?.id);
const scope = computed(() => [props.model.memoryScope, state.value.protagonists?.accounts.active, state.value.locationId, state.value.clock.day].join('|'));
const pending = ref(false);
const locked = computed(() => pending.value || props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist);
const receipt = shallowRef<ActivityReceipt | null>(null);
const receiptEl = ref<HTMLElement>();
const root = ref<HTMLElement>();
const failed = ref(false);
let disposed = false;

function choose(id: string) {
  if (locked.value || !offers.value.some(row => row.id === id)) return;
  selectedId.value = id;
  receipt.value = null;
  failed.value = false;
}
function firstOption(prefix: string) {
  const list = offers.value.filter(row => row.id.startsWith(prefix));
  return (list.find(row => !row.quote.blockedReason) ?? list[0])?.id ?? '';
}
watch(scope, () => {
  receipt.value = null;
  failed.value = false;
  selectedId.value = firstOption(counters.value[0]?.prefix ?? '');
}, { immediate: true });
function ticketLabel(q: LocationServiceQuote) {
  if (q.blockedCode === 'already_watched') return '已观看';
  if (q.blockedCode === 'show_ended') return '已散场';
  if (q.blockedCode === 'show_started') return '已开演';
  return q.blockedReason ? '不可购票' : '售票中';
}
async function confirm() {
  const id = chosen.value?.id, context = scope.value;
  if (locked.value || !id || receipt.value) return;
  const before = state.value;
  const q = getLocationServiceQuote(before, id);
  if (!q.service || q.blockedReason) return;
  const isPractice = q.livehouse?.commit?.type === 'practice';
  const skill = instrumentSkill(before);
  pending.value = true;
  failed.value = false;
  try {
    const saved = await completeLocationService(props.model, props.actions, id);
    if (disposed || context !== scope.value) return;
    if (!saved) { failed.value = true; return; }
    const after = state.value;
    const detail: string[] = [];
    if (isPractice) {
      const level = instrumentSkill(after);
      detail.push('乐器熟练度 ' + level + '（' + signed(level - skill) + '）');
      for (const p of q.livehouse?.commit?.partners ?? []) {
        const contact = after.contacts.find(row => row.id === p.contactId);
        if (contact) detail.push(contact.name + ' · 好感 ' + signed(contact.affinity - p.affinityBefore));
      }
    }
    receipt.value = { ...saved, details: [...detail, ...saved.details] };
    await nextTick();
    receiptEl.value?.focus({ preventScroll: true });
    receiptEl.value?.scrollIntoView?.({ block: 'nearest' });
  } finally { pending.value = false; }
}
onMounted(() => root.value?.focus({ preventScroll: true }));
onBeforeUnmount(() => { disposed = true; });
</script>

<template>
  <section ref="root" class="rg-house" tabindex="-1" data-ring-stage :data-cue="cue" aria-label="池袋 RiNG">
    <component :is="'style'">{{ styles }}</component>
    <div class="rg-page">
      <RingStageArt :headline="show?.actName ?? (counter?.id === 'crew' ? 'STAGE CREW' : 'STUDIO')"
        :sub="show?.label ?? (counter?.id === 'crew' ? 'FRONT DESK' : 'REHEARSAL')" :closed="!status?.isOpen" />
      <div class="rg-dateline">
        <span><strong>{{ calendar.month }}.{{ String(calendar.date).padStart(2, '0') }}</strong> {{ calendar.weekdayLabel }}　{{ time(minute) }}</span>
        <span :class="{ 'is-closed': !status?.isOpen }" data-location-open-status>{{ status?.statusLabel }} · <span data-location-hours>{{ status?.hoursLabel }}</span></span>
      </div>
      <div class="rg-body">
        <nav v-if="counters.length > 1" class="rg-tabs" aria-label="RiNG 柜台">
          <button v-for="m in counters" :key="m.id" type="button" :data-ring-mode="m.id"
            :disabled="locked" :aria-pressed="counter?.id === m.id" @click="choose(firstOption(m.prefix))">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="m.icon" /></svg>{{ m.label }}
          </button>
        </nav>
        <template v-if="quote?.service && counter">
          <div class="rg-bill" :class="{ 'rg-bill-single': choices.length === 1 }" role="group" :aria-label="counter.label">
            <button v-for="({ id, quote: q }, index) in choices" :key="id" type="button" class="rg-slot"
              :disabled="locked" :data-ring-option="id" :aria-pressed="id === selectedId" @click="choose(id)">
              <template v-if="q.livehouse?.show">
                <span class="rg-slot-line"><b>{{ q.livehouse.show.label }}</b><small>{{ ticketLabel(q) }}</small></span>
                <strong>{{ q.livehouse.show.actName }}</strong>
              </template>
              <template v-else>
                <span class="rg-slot-line"><b>{{ q.minutes / 60 }}h</b><small>{{ q.payout ? '报酬 ' + yen(q.payout) : yen(q.price) }}</small></span>
                <strong>{{ q.payout ? '前台场务' : id.endsWith('-band') ? 'MyGO 合练' : '个人练习' }}</strong>
              </template>
              <i aria-hidden="true">0{{ index + 1 }}</i>
            </button>
          </div>
          <div v-if="receipt" ref="receiptEl" class="rg-stub" tabindex="-1" role="status" data-location-service-receipt>
            <div class="rg-stub-side" aria-hidden="true">RiNG</div>
            <div class="rg-stub-body">
              <strong v-if="show" class="rg-stub-title">{{ show.actName }} · 票根</strong>
              <ActivityReceiptBody :receipt="receipt" details-open />
            </div>
            <button type="button" @click="receipt = null" aria-label="收好回执">收好</button>
          </div>
          <section v-else class="rg-detail" :data-location-service="selectedId" aria-live="polite">
            <template v-if="show">
              <h2>{{ show.actName }}<small>{{ show.label }} 开演 · {{ LIVEHOUSE_SHOW_MINUTES }} 分钟</small></h2>
              <p>{{ show.atmosphere }}。</p>
              <p v-if="show.members.length" class="rg-credits">
                <span v-for="member in show.members" :key="member.id">{{ member.name }} <small>{{ member.inAudience ? '观众席' : member.role }}</small></span>
              </p>
            </template>
            <template v-else-if="facts">
              <h2>{{ selectedId.endsWith('-band') ? '一起排练' : '个人练习' }}<small>乐器熟练度 {{ facts.skillBefore }} / {{ INSTRUMENT_SKILL_CAP }}</small></h2>
              <template v-if="!quote.blockedReason">
                <div class="rg-meter" aria-hidden="true">
                  <i :style="{ width: facts.skillBefore / INSTRUMENT_SKILL_CAP * 100 + '%' }"></i>
                  <i :style="{ width: facts.skillGain / INSTRUMENT_SKILL_CAP * 100 + '%' }"></i>
                </div>
                <p>预计练到 {{ facts.skillAfter }}（{{ signed(facts.skillGain) }}）<template v-if="selectedId.endsWith('-band')"> · 可合练：{{ partners.map(p => p.name).join('、') }}</template></p>
              </template>
            </template>
            <template v-else>
              <h2>{{ quote.service.label }}<small>报酬 {{ yen(quote.payout) }}</small></h2>
              <p>{{ quote.service.description }}</p>
            </template>
            <p v-if="staff" data-ring-duty>前台值班 · {{ staff }}</p>
            <p v-if="quote.blockedReason" class="rg-blocked" data-location-service-blocked>{{ quote.blockedReason }}</p>
            <p v-else class="rg-effects" data-location-service-preview>
              <span v-for="effect in serviceEffects(quote)" :key="effect.key" :class="{ cost: effect.harmful }">{{ effect.label }} {{ signed(effect.value) }}{{ effect.unit }}</span>
            </p>
            <p v-if="failed && model.notice" class="rg-blocked" data-location-service-error role="alert">{{ model.notice }}</p>
          </section>
        </template>
        <p v-else class="rg-blocked">此处暂停服务。</p>
        <button type="button" class="rg-more" @click="emit('more')" :disabled="locked">同地人物与相邻去处 ↗</button>
      </div>
    </div>
    <footer v-if="quote?.service && !receipt" class="rg-pay">
      <div><small>余额 {{ yen(state.player.balance) }}</small>
        <strong v-if="!quote.blockedReason">{{ quote.minutes }} 分钟 · 至 {{ time(minute + quote.minutes) }}</strong>
        <strong v-else>{{ show ? ticketLabel(quote) : '暂不可用' }}</strong>
        <small v-if="show && !quote.blockedReason && quote.minutes > LIVEHOUSE_SHOW_MINUTES">含候场 {{ quote.minutes - LIVEHOUSE_SHOW_MINUTES }} 分钟</small>
      </div>
      <button type="button" :disabled="locked || !!quote.blockedReason" :data-use-location-service="selectedId" @click="confirm">
        <strong>{{ show ? '买票入场' : quote.payout ? '接下场务班' : '租下排练室' }}</strong>
        <span>{{ quote.payout ? '+' + yen(quote.payout) : yen(quote.price) }}</span>
      </button>
    </footer>
  </section>
</template>
