<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { getPurchaseQuote, type ShopFront } from '../runtime/convenience-store';
import { getLocationStatus } from '../runtime/location-services';
import { runInteraction } from './interaction-action';
import AkihabaraArcade from './AkihabaraArcade.vue';
import InventoryPanel from './InventoryPanel.vue';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions; shop: ShopFront }>();
const CARTRIDGE = 'goods-retro-cartridge';
const PAD = 'goods-game-controller';
const CAPSULE = 'goods-capsule-toy';
const placards: Record<string, { name: string; detail: string }> = {
  [CARTRIDGE]: { name: '游戏卡带', detail: '中古 · 附说明书' },
  [PAD]: { name: '有线手柄', detail: '复刻 · 有线' },
  [CAPSULE]: { name: '扭蛋机', detail: '随机款 · 密封' },
};
const yen = (price: number) => '¥' + price.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
const venue = computed(() => getLocationStatus(props.shop.locationId, props.model.state.clock));
const wallet = computed(() => props.model.state.player.balance);
const index = ref(0);
const item = computed(() => props.shop.items[index.value] ?? props.shop.items[0]);
const quantity = ref(1);
const quote = computed(() => getPurchaseQuote(props.model.state, item.value.id, quantity.value));
const paying = ref(false);
const locked = computed(() => props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist || paying.value);
const drawer = ref(false);
const scroller = ref<HTMLElement>();
const bag = ref<HTMLButtonElement>();
const receipt = ref('');
const failure = ref('');
const order = ref(0);
const delivered = ref(0);
function toggleBag() {
  delivered.value = 0; // Returning to the counter must not animate a previous purchase again.
  drawer.value = !drawer.value;
  nextTick(() => bag.value?.focus({ preventScroll: true }));
}
function display(i: number) {
  if (locked.value || i === index.value) return;
  index.value = i;
  quantity.value = 1;
  receipt.value = '';
  failure.value = '';
  delivered.value = 0;
  if (scroller.value) scroller.value.scrollTop = 0;
}
function step(delta: number) {
  const size = props.shop.items.length;
  display((index.value + delta + size) % size);
}
async function buy() {
  if (locked.value) return;
  const offer = getPurchaseQuote(props.model.state, item.value.id, quantity.value);
  if (!offer.item || offer.blockedReason) return;
  paying.value = true;
  receipt.value = '';
  failure.value = '';
  delivered.value = 0;
  try {
    const saved = await runInteraction(props.model, props.actions, {
      type: 'buy_item', itemId: offer.item.id, quantity: offer.quantity,
    });
    if (!saved) {
      failure.value = props.model.notice || '这次没有结账。';
      return;
    }
    // The machine dispenses only after the existing transaction (including its optional event) succeeds.
    order.value++;
    delivered.value = offer.item.id === CAPSULE ? offer.quantity : 0;
    receipt.value = offer.item.name + ' × ' + offer.quantity + '，共 ' + yen(offer.totalPrice) + '，已放入背包。';
    if (scroller.value) scroller.value.scrollTop = 0;
  } catch {
    failure.value = '未能确认结账，请先核对余额和背包。';
  } finally {
    paying.value = false;
  }
}
</script>

<template>
  <section class="aki-counter" aria-label="中古游戏与配件" data-akihabara-store>
    <header class="aki-top">
      <div class="aki-sign">
        <svg aria-hidden="true" viewBox="0 0 34 32" fill="currentColor">
          <path d="M4 3h5v4h4v4h8V7h4V3h5v22h-5v4H9v-4H4z" />
          <path fill="#152336" d="M9 15h4v6H9zm12 0h4v6h-4zm-6 6h4v3h-4z"/>
        </svg>
        <div><h2>{{ shop.tagline }}</h2><small>{{ venue?.hoursLabel }}</small></div>
      </div>
      <div class="aki-wallet"><small>可用余额</small><strong data-store-balance>{{ yen(wallet) }}</strong></div>
      <button type="button" ref="bag" class="aki-bag-toggle" :aria-expanded="drawer" :disabled="locked" @click="toggleBag">
        <svg v-if="drawer" viewBox="0 0 24 24" aria-hidden="true"><path d="m13 6-6 6 6 6m-6-6h13" /></svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5V3h6v2M5 20V10a7 7 0 1 1 14 0v10H5Zm3 0v-6h8v6M9 9h6" /></svg>
        {{ drawer ? '柜台' : '背包' }}
      </button>
    </header>

    <div v-if="drawer" class="aki-bag">
      <InventoryPanel :model="model" :actions="actions" />
    </div>
    <template v-else>
      <div ref="scroller" class="aki-goods">
        <AkihabaraArcade :key="item.id" :item="item" :locked="locked" :order="order" :delivered="delivered" @step="step" />
        <nav class="aki-rail" :aria-label="shop.label + '商品'">
          <button v-for="(product, i) of shop.items" :key="product.id" :data-product-id="product.id" type="button"
            :aria-label="product.name + '详情'" :aria-pressed="product.id === item.id" :disabled="locked" @click="display(i)">
            <svg viewBox="0 0 48 40" aria-hidden="true">
              <g v-if="product.id === CARTRIDGE" transform="rotate(-9 24 20)">
                <path d="M8 3h27l6 6v28H8z" fill="#536379" stroke="#111727" stroke-width="2"/>
                <path d="M9 4h25l5 5v25H9z" fill="#ebdfc0"/>
                <path d="M12 8h20v2H12zm2 4h21v16H14z" fill="#30364e"/>
                <path d="M15 23l7-6 3 3 4-6 5 6v7H15z" fill="#ff6e48"/>
                <path d="M20 30h9l-4 3z" fill="#786e67"/>
              </g>
              <g v-else-if="product.id === PAD" transform="rotate(8 24 20)">
                <rect x="2" y="10" width="44" height="23" rx="11" fill="#86889a" stroke="#162236" stroke-width="2"/>
                <rect x="3" y="9" width="42" height="21" rx="10" fill="#f4ecdc"/>
                <path d="M11 13h5v4h4v5h-4v4h-5v-4H7v-5h4z" fill="#1d2e46"/>
                <circle cx="32" cy="21" r="4" fill="#00a197"/><circle cx="38" cy="17" r="4" fill="#ef5343"/>
              </g>
              <g v-else-if="product.id === CAPSULE" transform="rotate(-16 24 20)">
                <circle cx="24" cy="20" r="16" fill="#f6e2b0" stroke="#192539" stroke-width="2"/>
                <path d="M8 19a16 16 0 0 1 32 0z" fill="#ff6644"/><path d="M9 20h31" stroke="#172836" stroke-width="3"/>
                <path d="M14 15q3-6 9-6" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" />
              </g>
            </svg>
            <span>{{ placards[product.id]?.name ?? product.name }}<small>{{ yen(product.price) }}</small></span>
          </button>
        </nav>
        <article class="aki-ticket" aria-live="polite" :data-aki-preview="item.id">
          <div class="aki-label"><small>{{ placards[item.id]?.detail ?? item.brand }}</small>
            <span data-product-owned>背包里有 {{ quote.owned }} {{ item.useUnit }}</span>
          </div>
          <div class="aki-title"><h3>{{ item.name }}</h3><span>{{ yen(item.price) }}<small> / {{ item.purchaseUnit }}</small></span></div>
          <p>{{ item.description }}</p>
          <small class="aki-keepsake">随身珍藏 · 可以留作纪念，也可以送人</small>
        </article>
      </div>
      <footer class="aki-till">
        <div v-if="receipt" :key="order" class="aki-stamp" role="status" data-purchase-receipt>
          <span>{{ receipt }}</span>
          <button type="button" aria-label="收起小票" @click="receipt = ''">×</button>
        </div>
        <p v-if="quote.blockedReason || failure" class="aki-blocked" data-store-blocked role="status">{{ quote.blockedReason || failure }}</p>
        <div class="aki-controls">
          <div class="aki-amount" role="group" aria-label="每次购买数量">
            <button v-for="amount in [1, 3, 5]" :key="amount" :data-store-quantity="amount" type="button" :disabled="locked"
              :aria-pressed="amount === quantity" :aria-label="amount + item.purchaseUnit" @click="quantity = amount; receipt = ''; failure = ''">{{ amount }}</button>
          </div>
          <button type="button" class="aki-buy" data-aki-buy data-store-buy :disabled="locked || !!quote.blockedReason || !quote.item"
            :aria-label="`购买${item.name}，${quantity}${item.purchaseUnit}，共${quote.totalPrice}日元`" @click="buy">
            <span>购买 {{ quantity }} {{ item.purchaseUnit }}</span><strong>{{ yen(quote.totalPrice) }}</strong>
          </button>
        </div>
      </footer>
    </template>
  </section>
</template>
