<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { getPurchaseQuote, type ShopFront } from '../runtime/convenience-store';
import { runInteraction } from './interaction-action';
import { useReceipt } from './use-receipt';
import InventoryPanel from './InventoryPanel.vue';
import OtomeDisplayArt from './OtomeDisplayArt.vue';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions; shop: ShopFront }>();
const selected = ref(0);
const closeUp = ref(false);
const quantity = ref(1);
const paying = ref(false);
const receipt = ref('');
const failure = ref('');
const { visible } = useReceipt(receipt);
const owner = computed(() => props.model.state.protagonists?.accounts.active ?? 'soyo');
const current = computed(() => props.shop.items[selected.value]);
const quote = computed(() => getPurchaseQuote(props.model.state, current.value.id, quantity.value));
const locked = computed(() => paying.value || props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist);
const yen = (amount: number) => '¥' + amount.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
const shortNames: Record<string, string> = { 'goods-acrylic-stand': '立牌', 'goods-badge-blind': '盲盒' };
const caseEl = ref<HTMLElement>();

watch([selected, quantity, owner, () => props.model.memoryScope], () => { failure.value = ''; });
watch([owner, () => props.model.memoryScope], () => {
  selected.value = 0;
  quantity.value = 1;
  closeUp.value = false;
  receipt.value = '';
});

function position(index: number) {
  const delta = (index - selected.value + props.shop.items.length) % props.shop.items.length;
  return delta === 0 ? 'center' : delta === 1 ? 'right' : 'left';
}

function choose(index: number) {
  if (locked.value) return;
  if (selected.value === index) {
    closeUp.value = !closeUp.value;
    return;
  }
  selected.value = index;
  closeUp.value = false;
  receipt.value = '';
}

function move(offset: number, focus = false) {
  if (locked.value) return;
  const count = props.shop.items.length;
  selected.value = (selected.value + offset + count) % count;
  receipt.value = '';
  if (focus) void nextTick(() => caseEl.value?.querySelector<HTMLElement>('[data-piece="' + selected.value + '"]')?.focus({ preventScroll: true }));
}

// Drag left/right to browse the shelf. Close-up keeps the package sealed and only tilts the print.
let start: { x: number; y: number; id: number } | undefined;
let suppressClick = false;
function begin(event: PointerEvent) {
  if (locked.value || !event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  start = { x: event.clientX, y: event.clientY, id: event.pointerId };
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}
function tilt(event: PointerEvent) {
  if (!closeUp.value || !event.isPrimary || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const el = event.currentTarget as HTMLElement;
  const rect = el.getBoundingClientRect();
  const axis = (value: number) => Math.min(1, Math.max(-1, 2 * value - 1));
  const x = axis((event.clientX - rect.left) / rect.width);
  const y = axis((event.clientY - rect.top) / rect.height);
  el.style.setProperty('--otome-ry', x * 17 + 'deg');
  el.style.setProperty('--otome-rx', -y * 10 + 'deg');
  el.style.setProperty('--otome-shine', 86 + x * 123 + 'px');
}
function resetTilt(event: PointerEvent) {
  const el = event.currentTarget as HTMLElement;
  for (const variable of ['--otome-ry', '--otome-rx', '--otome-shine']) el.style.removeProperty(variable);
}
function finish(event: PointerEvent) {
  if (!start || start.id !== event.pointerId) return;
  const dx = event.clientX - start.x, dy = event.clientY - start.y;
  start = undefined;
  resetTilt(event);
  if (event.type === 'pointercancel') return;
  suppressClick = Math.hypot(dx, dy) > 10;
  if (!closeUp.value && Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
}
function pick(event: MouseEvent, index: number) {
  if (!suppressClick || !event.detail) choose(index);
  suppressClick = false;
}

async function buy() {
  if (locked.value) return;
  const order = getPurchaseQuote(props.model.state, current.value.id, quantity.value);
  if (order.blockedReason || !order.item) return;
  const buyer = owner.value;
  const session = props.model.memoryScope;
  paying.value = true;
  failure.value = '';
  receipt.value = '';
  try {
    const saved = await runInteraction(props.model, props.actions, {
      type: 'buy_item', itemId: order.item.id, quantity: order.quantity,
    });
    if (owner.value !== buyer || props.model.memoryScope !== session) return;
    if (saved) {
      receipt.value = order.item.name + ' × ' + order.quantity + order.item.purchaseUnit + '，共 ' + yen(order.totalPrice) + '，已放入背包。';
    } else {
      failure.value = props.model.notice || '这次没有结账。';
    }
  } catch {
    if (owner.value === buyer && props.model.memoryScope === session) failure.value = '未能确认付款，请先看一下余额和背包。';
  } finally {
    paying.value = false;
  }
}
</script>

<template>
  <div class="otome" data-otome-store>
    <div class="otome-shop" :data-close-up="closeUp">
      <header class="otome-sign">
        <div class="otome-wordmark">
          <svg viewBox="0 0 48 44" width="43" height="40" fill="none" aria-hidden="true">
            <path d="M21 18Q5 0 3 12Q-2 31 15 24L7 38L15 36L19 41L24 24L29 41L33 36L41 38L33 24Q50 31 45 12Q43 0 27 18Z" fill="#f3799e" stroke="#8f3b68" stroke-width="2" stroke-linejoin="round"/>
            <path d="M5 16Q6 8 13 14M43 16Q42 8 35 14M3 24Q4 16 20 20M45 24Q44 16 28 20" stroke="#ffd7dc" stroke-width="3" stroke-linecap="round"/>
            <path d="M24 12L27 17L33 18L29 23L30 29L24 26L18 29L19 23L15 18L21 17Z" fill="#fff2ad" stroke="#9b4f71" stroke-width="1.5"/>
          </svg>
          <div><b aria-hidden="true">Otome Road</b><small>{{ shop.tagline }}</small></div>
        </div>
        <div class="otome-wallet"><span>可用余额</span><strong data-store-balance>{{ yen(model.state.player.balance) }}</strong></div>
      </header>

      <div ref="caseEl" class="otome-case" role="group" aria-label="周边展台"
        @keydown.left.prevent="move(-1, true)" @keydown.right.prevent="move(1, true)">
        <div class="otome-arch" aria-hidden="true"></div>
        <svg class="otome-hanger" viewBox="0 0 390 207" aria-hidden="true" fill="none">
          <path d="M35 0V37M77 0V64M319 0V42M361 0V59" stroke="#fff8ff" stroke-width="2" stroke-dasharray="2 2"/>
          <path d="M35 23L40 33L51 35L43 43L45 54L35 49L25 54L27 43L19 35L30 33Z" fill="#fff0ae" stroke="#fff" stroke-width="3"/>
          <path d="M77 54C60 44 59 61 77 71C95 61 94 44 77 54Z" fill="#ff93b2" stroke="#fff" stroke-width="2"/>
          <path d="M315 25C287 33 312 68 330 43Q310 48 315 25Z" fill="#fff0ae" stroke="#fff" stroke-width="3"/>
          <path d="M361 44Q363 56 373 59Q363 61 361 74Q359 61 349 59Q359 56 361 44Z" fill="#fff4cb" stroke="#fff" stroke-width="2"/>
          <path d="M103 60Q106 78 117 80Q106 82 103 99Q100 82 89 80Q100 78 103 60ZM273 95Q276 107 285 110Q276 113 273 125Q270 113 261 110Q270 107 273 95Z" fill="white"/>
          <path d="M62 82L59 91M52 80L47 85M332 83L338 89M323 91L325 96" stroke="#fff9f8" stroke-width="3" stroke-linecap="round"/>
        </svg>
        <div class="otome-plinth" aria-hidden="true"></div>
        <button v-for="(item, index) in shop.items" :key="item.id" type="button" class="otome-piece"
          :data-position="position(index)" :data-product-id="item.id" :data-piece="index"
          :aria-label="index === selected ? (closeUp ? '放回' : '近看') + item.name : item.name + '详情'"
          :aria-pressed="index === selected" :disabled="locked" :hidden="closeUp && index !== selected"
          @pointerdown="begin" @pointermove="tilt" @pointerup="finish" @pointerleave="resetTilt"
          @pointercancel="finish" @click="pick($event, index)">
          <span class="otome-object"><OtomeDisplayArt :item-id="item.id"/></span>
          <span class="otome-tag" aria-hidden="true">
            <template v-if="index === selected">
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
                <circle cx="8.5" cy="8.5" r="6"/><path d="M13 13L18 18M6 8.5H11"/><path v-if="!closeUp" d="M8.5 6V11"/>
              </svg>
              {{ closeUp ? '放回' : '近看' }}
            </template>
            <template v-else>{{ shortNames[item.id] ?? item.name }}</template>
          </span>
        </button>
        <template v-if="closeUp">
          <button type="button" class="otome-arrow" aria-label="上一件" :disabled="locked" @click="move(-1)">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5L8 12L15 19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button type="button" class="otome-arrow otome-next" aria-label="下一件" :disabled="locked" @click="move(1)">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5L16 12L9 19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </template>
      </div>

      <div class="otome-slip" :data-otome-detail="current.id">
        <div class="otome-row otome-source">
          <span>{{ current.brand }}</span>
          <span data-product-owned>背包里有 {{ quote.owned }} {{ current.useUnit }}</span>
        </div>
        <div class="otome-row otome-name" aria-live="polite" aria-atomic="true">
          <h2>{{ current.name }}</h2>
          <span><strong>{{ yen(current.price) }}</strong> / {{ current.purchaseUnit }}</span>
        </div>
        <p class="otome-description">{{ current.description }}</p>
        <div class="otome-checkout">
          <div class="otome-amounts" role="group" aria-label="购买数量">
            <button v-for="amount in [1, 3, 5]" :key="amount" type="button" :disabled="locked"
              :data-store-quantity="amount" :aria-pressed="amount === quantity"
              @click="quantity = amount; receipt = ''">{{ amount }}{{ current.purchaseUnit }}</button>
          </div>
          <button type="button" class="otome-buy" data-otome-buy data-store-buy :disabled="locked || !!quote.blockedReason"
            :aria-label="'购买' + current.name + '，' + quantity + current.purchaseUnit + '，共' + quote.totalPrice + '日元'" @keydown.enter="$event.repeat && $event.preventDefault()" @click="buy">
            <span>{{ paying ? '结账中' : '购买' }}</span><strong>{{ yen(quote.totalPrice) }}</strong>
          </button>
        </div>
        <p v-if="quote.blockedReason || failure" class="otome-block" role="status" data-store-blocked>{{ quote.blockedReason || failure }}</p>
        <p v-if="visible" class="otome-receipt" role="status" data-purchase-receipt>{{ receipt }}</p>
      </div>
    </div>

    <details class="otome-bag">
      <summary>
        <svg width="19" height="21" viewBox="0 0 22 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
          <rect x="3" y="5" width="16" height="17" rx="5"/><path d="M7 6V5A4 4 0 0115 5V6M6 22V16Q6 13 9 13H13Q16 13 16 16V22M9 17H13"/>
        </svg>
        随身背包
        <svg class="otome-caret" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6L8 11L13 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>
      </summary>
      <InventoryPanel :model="model" :actions="actions" />
    </details>
  </div>
</template>
