<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, useId, watch } from 'vue';
import { travelLocalClock } from '../runtime/california';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import PickupArtwork from './PickupArtwork.vue';
import { pickupOrders, pickupPlace, type PickupKind, type PickupOrder } from './pickup-orders';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{
  model: ShellModel;
  actions: ShellActions;
  placeLabel: string;
  surface: 'scene' | 'inline';
  blocked?: boolean;
}>();
const kinds = ['delivery', 'shop'] as const;
const names = { delivery: '外卖', shop: '快递' };
const uid = useId() + '-pickup';
const section = ref<HTMLElement>();
const dialog = ref<HTMLDialogElement>();
const confirm = ref<HTMLButtonElement>();
const closeButton = ref<HTMLButtonElement>();
const selected = shallowRef<PickupOrder>();
const phase = ref<'inspect' | 'ready' | 'received'>('inspect');
const pull = ref(0);
const error = ref('');
const added = ref(0);
const submitting = ref(false);
const owner = computed(() => activeProtagonist(props.model.state));
const ownerName = computed(() => protagonistName(props.model.state, owner.value));
const generation = computed(() => props.model.memoryScope);
const ready = computed(() => pickupOrders(props.model.state));
const groups = computed(() => ({
  delivery: ready.value.filter(r => r.order.kind === 'delivery'),
  shop: ready.value.filter(r => r.order.kind === 'shop'),
}));
const place = computed(() => pickupPlace(props.model.state));
const fixture = computed(() => ({ home: '住处置物台', lobby: '前台收货处', curb: '约定交接处' })[place.value]);
const night = computed(() => {
  const { hour } = travelLocalClock(props.model.state.locationId, props.model.state.clock);
  return hour < 6 || hour >= 18;
});
const unavailable = computed(() => !!(props.blocked || props.model.busy || props.model.interaction
  || props.model.switchingProtagonist || !props.actions.performPhoneCommand));
const remainingOfKind = computed(() => selected.value ? groups.value[selected.value.order.kind] : []);
const selectedIndex = computed(() => remainingOfKind.value.findIndex(row => row.order.id === selected.value?.order.id));
let contact: { pointer: number; x: number; y: number } | undefined;
let anchor: HTMLElement | undefined;
function resetGesture() { contact = undefined; pull.value = 0; }
function choose(row: PickupOrder) {
  selected.value = row;
  phase.value = 'inspect';
  error.value = '';
  added.value = 0;
  resetGesture();
}
async function open(kind: PickupKind, event: MouseEvent) {
  const row = groups.value[kind][0];
  if (!row || selected.value || unavailable.value) return;
  anchor = event.currentTarget as HTMLElement;
  choose(row);
  await nextTick();
  const el = dialog.value;
  if (!el || !selected.value) return;
  // Native top layer works inside the card's ShadowRoot too.
  if (!el.open) {
    if (typeof el.showModal === 'function') el.showModal();
    else el.setAttribute('open','');
  }
  closeButton.value?.focus({ preventScroll: true });
}
function dismiss(restore = true) {
  if (submitting.value || !selected.value) return;
  const prior = anchor;
  anchor = undefined;
  if (dialog.value?.open) {
    if (typeof dialog.value.close === 'function') dialog.value.close();
    else dialog.value.removeAttribute('open');
  }
  selected.value = undefined;
  resetGesture();
  if (restore) void nextTick(() => {
    if (prior?.isConnected) prior.focus({ preventScroll: true });
    else (section.value?.querySelector<HTMLElement>('[data-pickup-object]') ??
      (prior?.getRootNode() as ShadowRoot | Document | undefined)?.querySelector<HTMLElement>('[data-nav-item][aria-pressed="true"]'))?.focus({ preventScroll: true });
  });
}
function onDialogKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault(); event.stopPropagation(); dismiss();
  }
  if (event.key !== 'Tab' || !dialog.value) return;
  // Native dialogs already trap the pointer; keep keyboard cycling inside the scene.
  const buttons = Array.from(dialog.value.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
  const first = buttons[0], last = buttons.at(-1);
  if (event.shiftKey && event.target === first && last) { event.preventDefault(); last.focus(); }
  if (!event.shiftKey && event.target === last && first) { event.preventDefault(); first.focus(); }
}
function inspect() {
  if (phase.value !== 'inspect' || unavailable.value || !selected.value) return;
  phase.value = 'ready';
  resetGesture();
  void nextTick(() => confirm.value?.focus({ preventScroll: true }));
}
function start(event: PointerEvent) {
  if (phase.value !== 'inspect' || unavailable.value || contact || event.button > 0) return;
  contact = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}
function move(event: PointerEvent) {
  if (!contact || contact.pointer !== event.pointerId) return;
  const dx = event.clientX - contact.x, dy = event.clientY - contact.y;
  pull.value = Math.max(0, Math.min(75, selected.value?.order.kind === 'delivery' ? -dy : Math.abs(dx)));
}
function end(event: PointerEvent) {
  if (!contact || contact.pointer !== event.pointerId) return;
  move(event);
  const slipped = pull.value >= 27;
  resetGesture();
  if (slipped) inspect();
}
function changeOrder(delta: number) {
  const rows = remainingOfKind.value;
  if (rows.length < 2 || selectedIndex.value < 0) return;
  choose(rows[(selectedIndex.value + rows.length + delta) % rows.length]);
}
function collect() {
  if (submitting.value || unavailable.value || phase.value !== 'ready' || !selected.value) return;
  const row = ready.value.find(r => r.order.id === selected.value?.order.id);
  if (!row) { dismiss(); return; }
  submitting.value = true;
  error.value = '';
  // Update the order and inventory atomically. Animations depict a successful
  // handoff, but their timing never causes a database write.
  try {
    const before = props.model.state.inventory.find(x => x.itemId === row.item.id)?.quantity ?? 0;
    const result = props.actions.performPhoneCommand!(owner.value, { type: 'receive_order', id: row.order.id });
    if (!result.ok) { error.value = result.error; return; }
    if (!props.model.state.protagonists?.orders.some(o => o.id === row.order.id && o.status === 'received')) {
      error.value = '没能收下这单，请核对后再试。'; return;
    }
    const after = props.model.state.inventory.find(x => x.itemId === row.item.id)?.quantity ?? before;
    added.value = Math.max(0, after - before);
    phase.value = 'received';
    void nextTick(() => closeButton.value?.focus({ preventScroll: true }));
  } finally { submitting.value = false; }
}
watch([() => props.model.state.locationId, owner, generation, () => props.blocked], () => dismiss(false));
watch(ready, rows => {
  if (selected.value && phase.value !== 'received' && !rows.some(r => r.order.id === selected.value?.order.id)) dismiss(false);
});
onBeforeUnmount(() => { dismiss(false); });
</script>

<template>
  <section v-if="ready.length || selected" ref="section" class="pickup-station" :data-pickup-surface="surface"
    :data-pickup-setting="place" :aria-label="placeLabel+' · '+fixture">
    <div v-if="ready.length" class="pickup-station-front" :inert="unavailable">
      <div class="pickup-station-artbox" :data-pickup-layout="groups.delivery.length && groups.shop.length ? 'both' : 'one'">
        <PickupArtwork :place="place" :night="night" :delivery="!!groups.delivery.length" :shop="!!groups.shop.length" :steam="groups.delivery.some(row => row.steam)" />
        <button v-for="kind in kinds.filter(k => groups[k].length)" :key="kind" type="button" class="pickup-object"
          :data-pickup-object="kind" :disabled="unavailable" :aria-label="'查看待取'+names[kind]+'，'+groups[kind].length+'单'" @click="open(kind,$event)">
          <span>{{ names[kind] }}<b v-if="groups[kind].length > 1">{{ groups[kind].length }}</b></span>
        </button>
      </div>
      <div class="pickup-station-tab"><i aria-hidden="true"></i><strong>{{ fixture }}</strong><span>{{ ready.length }} 单待取</span></div>
    </div>
    <dialog v-if="selected" ref="dialog" class="pickup-dialog" data-shell-native-dialog :data-pickup-dialog="phase"
      :aria-labelledby="uid+'-title'" :aria-describedby="uid+'-place'" @cancel.prevent="dismiss()" @keydown="onDialogKey"
      @click.self="dismiss()">
      <article class="pickup-case">
        <header class="pickup-title">
          <div><p :id="uid+'-place'">{{ placeLabel }} <i>／</i> {{ fixture }}</p>
            <h2 :id="uid+'-title'">{{ phase==='received' ? '这一单收好了' : names[selected.order.kind]+'待取' }}</h2></div>
          <button type="button" ref="closeButton" class="pickup-close" aria-label="关闭收货" data-pickup-close @click="dismiss()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
          </button>
        </header>
        <div class="pickup-case-artbox">
          <PickupArtwork :place="place" :night="night" :delivery="false" :shop="false"
            :detail="selected.order.kind" :phase="phase" :steam="selected.steam" :pull="pull" />
          <button v-if="phase==='inspect'" type="button" class="pickup-object pickup-inspect" :data-pickup-inspect="selected.order.kind"
            :aria-label="selected.order.kind==='delivery' ? '核对袋口封签' : '扫描包裹运单'"
            @pointerdown="start" @pointermove="move" @pointerup="end" @pointercancel="resetGesture" @lostpointercapture="resetGesture" @click="inspect">
            <i aria-hidden="true"></i><span>{{ selected.order.kind==='delivery' ? '上提封签或轻点' : '扫过运单或轻点' }}</span>
          </button>
          <div v-else class="pickup-case-checked" role="status">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            {{ phase==='received' ? '已领取' : selected.order.kind==='delivery' ? '封签完整' : '运单已核对' }}
          </div>
          <div v-if="remainingOfKind.length > 1 && phase !== 'received'" class="pickup-order-nav" aria-label="切换同类订单">
            <button type="button" aria-label="上一单" data-pickup-prev @click="changeOrder(-1)">‹</button>
            <span>{{ selectedIndex + 1 }} / {{ remainingOfKind.length }}</span>
            <button type="button" aria-label="下一单" data-pickup-next @click="changeOrder(1)">›</button>
          </div>
        </div>
        <div class="pickup-waybill">
          <div class="pickup-waybill-top">
            <div><p>{{ selected.shop }}</p><h3>{{ selected.item.name }}</h3></div>
            <span>×{{ selected.order.quantity }}</span>
          </div>
          <dl>
            <div><dt>收货人</dt><dd>{{ ownerName }}</dd></div>
            <div><dt>送达</dt><dd>{{ selected.delivered }}</dd></div>
          </dl>
        </div>
        <p v-if="error" class="pickup-error" role="alert">{{ error }}</p>
        <footer class="pickup-actions">
          <span v-if="phase==='received'" data-pickup-receipt role="status">已放入背包<template v-if="added"> · +{{ added }}</template></span>
          <span v-else>{{ phase==='ready' ? '可以收进背包了' : '先核对这一单' }}</span>
          <button v-if="phase==='received'" type="button" class="pickup-confirm" @click="dismiss()">返回</button>
          <button v-else type="button" ref="confirm" class="pickup-confirm" data-pickup-confirm
            :disabled="phase!=='ready' || submitting || unavailable" @click="collect">收下{{ names[selected.order.kind] }}</button>
        </footer>
      </article>
    </dialog>
  </section>
</template>
