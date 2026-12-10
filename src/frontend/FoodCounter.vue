<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import ReceiptClose from './ReceiptClose.vue';
import ActivityReceiptBody from './ActivityReceiptBody.vue';
import type { ReceiptContent } from './activity-receipt';
import StoreProductImage from './StoreProductImage.vue';
import { formatGameNumber } from './format-game-number';
import { runInteraction } from './interaction-action';
import { completeLocationService, packageLocationService, serviceEffects, signedServiceEffect } from './location-service-action';
import { PACKAGING_FEE } from '../runtime/convenience-store';
import { getCounterServices, getLocationServiceQuote, getLocationStatus, getTakeawayQuote } from '../runtime/location-services';
import { atMargoCafe, getCafeMenu, type CafeMenuEntry } from '../runtime/margo-cafe-menu';
import { locations } from '../runtime/model';
import { marketSnackKinds } from '../runtime/market-snacks';
import { marketStreet } from '../runtime/market-street';
import type { ShellActions, ShellModel } from './types';

/** One counter per venue: eat in now, pack a portion, or buy a cup for the backpack. */
const props = defineProps<{ model: ShellModel; actions: ShellActions; receipt: ReceiptContent | null }>();
const emit = defineEmits<{ receipt: [receipt: ReceiptContent | null]; dismiss: [] }>();

const status = computed(() => getLocationStatus(props.model.state.locationId, props.model.state.clock));
const market = computed(() => props.model.state.locationId === marketStreet.id);
const margo = computed(() => atMargoCafe(props.model.state));
const venue = computed(() => margo.value ? '玛格咖啡馆'
  : status.value?.label ?? locations.find(place => place.id === props.model.state.locationId)?.name ?? '点单');
const cups = computed(() => margo.value ? getCafeMenu(props.model.state) : []);
const dishes = computed(() => getCounterServices(props.model.state).map(service => {
  const quote = getLocationServiceQuote(props.model.state, service.id);
  const takeaway = getTakeawayQuote(props.model.state, service.id);
  return { service, quote, takeaway, effects: serviceEffects(quote), name: takeaway.item?.name.replace(/^打包/, '') ?? service.label.replace(/^(?:喝|吃)/u, '') };
}));
const owned = (itemId: string) => props.model.state.inventory.find(row => row.itemId === itemId)?.quantity ?? 0;
const attempted = ref(false);
// The shared receipt slot also carries other activities; show only what this counter settled.
const settled = shallowRef<ReceiptContent | null>(null);

async function settle(run: () => Promise<ReceiptContent | null>) {
  if (props.model.busy) return;
  emit('receipt', null);
  attempted.value = true;
  const text = await run();
  if (!text) return;
  attempted.value = false;
  settled.value = text;
  emit('receipt', text);
}
function dine(serviceId: string) {
  const quote = getLocationServiceQuote(props.model.state, serviceId);
  if (quote.blockedReason) return;
  void settle(() => completeLocationService(props.model, props.actions, serviceId));
}
function pack(serviceId: string) {
  const quote = getTakeawayQuote(props.model.state, serviceId);
  if (quote.blockedReason || !quote.item) return;
  void settle(() => packageLocationService(props.model, props.actions, serviceId));
}
function cupReceipt(entry: CafeMenuEntry) {
  return entry.kind === 'emma'
    ? '粉樱热可可已放入背包。玛格说：菜单上没有这杯。甜度我压过了，别告诉别人我偏心。'
    : entry.kind === 'daily' ? `今日特调「${entry.name}」已放入背包。` : `${entry.name}已放入背包。`;
}
function buyCup(purchaseId: string) {
  const entry = getCafeMenu(props.model.state).find(row => row.purchaseId === purchaseId);
  if (!entry || entry.soldOut || entry.blockedReason) return;
  void settle(async () => await runInteraction(props.model, props.actions, { type: 'buy_item', itemId: purchaseId, quantity: 1 }) ? cupReceipt(entry) : null);
}
watch(() => [props.model.state.locationId, props.model.state.protagonists?.accounts.active], () => { attempted.value = false; });
</script>

<template>
  <section class="food-counter" data-food-counter :aria-label="`${venue}点单`">
    <header class="store-heading">
      <div><small>{{ status ? `${status.statusLabel} · ${status.hoursLabel}` : '点单' }}</small><h2>{{ venue }}</h2></div>
      <div class="store-wallet"><span>可用余额</span><strong data-counter-balance>¥{{ model.state.player.balance.toFixed(2) }}</strong></div>
    </header>
    <p v-if="status && !status.isOpen" class="food-counter-closed" role="status">此刻暂停营业，{{ status.minutesUntilOpen }} 分钟后开门。</p>
    <div v-if="receipt && receipt === settled" class="food-counter-receipt" data-counter-receipt role="status"><ReceiptClose @dismiss="emit('dismiss')" /><ActivityReceiptBody :receipt="receipt" /></div>
    <p v-if="attempted && model.notice" class="food-counter-error" role="alert">{{ model.notice }}<span>这次点单尚未保存，可以重试。</span></p>

    <section v-if="cups.length" class="food-counter-section" data-cafe-menu aria-labelledby="food-counter-cups">
      <header><h3 id="food-counter-cups">今日菜单 · 杯装</h3><p>买下放进背包，想喝的时候再从背包取用。</p></header>
      <div class="food-counter-cups">
        <article v-for="entry in cups" :key="entry.purchaseId" class="food-counter-cup" :data-cafe-drink="entry.purchaseId" :data-cafe-kind="entry.kind" :data-cafe-sold-out="entry.soldOut ? 'yes' : 'no'">
          <StoreProductImage :item-id="entry.itemId" :name="entry.name" />
          <div class="food-counter-cup-body">
            <small>{{ entry.kind === 'daily' ? '每日特调' : entry.kind === 'emma' ? '只做给艾玛' : '杯装' }}</small>
            <h4>{{ entry.name }}</h4>
            <p>{{ entry.description }}</p>
            <p v-if="entry.soldOut" class="food-counter-blocked" data-cafe-sold-out-note>今日特调已经卖完了。</p>
            <p v-else-if="entry.blockedReason" class="food-counter-blocked">{{ entry.blockedReason }}</p>
          </div>
          <button type="button" class="food-counter-buy" :data-buy-cafe-drink="entry.purchaseId" :aria-label="`买一杯${entry.name}，${entry.price}日元`" :disabled="model.busy || entry.soldOut || !!entry.blockedReason" @click="buyCup(entry.purchaseId)">
            <span>{{ entry.soldOut ? '今日已售罄' : '买一杯' }}</span><strong>¥{{ formatGameNumber(entry.price) }}</strong>
          </button>
        </article>
      </div>
    </section>

    <section v-if="dishes.length" class="food-counter-section" data-counter-menu aria-labelledby="food-counter-dishes">
      <header><h3 id="food-counter-dishes">{{ cups.length ? '店内现点' : '菜单' }}</h3><p>{{ market ? '摊位供应小份咸食、甜点和饮品，都是现点现吃。' : '坐下享用会当场结算。能打包的品项可另付包装费，带走后再用。' }}</p></header>
      <ul class="food-counter-list">
        <li v-for="{ service, quote, takeaway, effects, name } in dishes" :key="service.id" class="food-counter-item" :data-counter-item="service.id">
          <div class="food-counter-item-head"><h4>{{ name }}</h4><strong>¥{{ formatGameNumber(service.price) }}</strong></div>
          <p class="food-counter-desc"><template v-if="marketSnackKinds.has(service.id)">{{ marketSnackKinds.get(service.id) }} · </template>{{ service.description }}</p>
          <p v-if="!quote.blockedReason" class="food-counter-effects" data-counter-preview>
            <template v-for="(effect, index) in effects" :key="effect.key"><span :class="{ harmful: effect.harmful }">{{ effect.key === 'foodEnergy' ? '热量' : effect.label }} {{ signedServiceEffect(effect.value) }}{{ effect.unit }}</span><template v-if="index < effects.length - 1"> · </template></template>
          </p>
          <p v-else class="food-counter-blocked">{{ quote.blockedReason }}</p>
          <div class="food-counter-actions">
            <button type="button" class="food-counter-dine" :data-counter-dine="service.id" :disabled="model.busy || !!quote.blockedReason" @click="dine(service.id)">
              <span>{{ market ? '现场享用' : '坐下享用' }}</span><small>¥{{ formatGameNumber(quote.price) }} · {{ quote.minutes }} 分钟</small>
            </button>
            <button v-if="takeaway.item" type="button" class="food-counter-pack" :data-counter-pack="service.id" :disabled="model.busy || !!takeaway.blockedReason" :title="takeaway.blockedReason ?? undefined" @click="pack(service.id)">
              <span>打包带走</span><small>¥{{ formatGameNumber(takeaway.totalPrice) }} · 含包装 ¥{{ PACKAGING_FEE }}</small>
            </button>
          </div>
          <p v-if="takeaway.item && takeaway.blockedReason && takeaway.blockedReason !== quote.blockedReason" class="food-counter-blocked">打包：{{ takeaway.blockedReason }}</p>
          <small v-if="takeaway.item && owned(takeaway.item.id)" class="food-counter-owned">背包里有 {{ owned(takeaway.item.id) }} {{ takeaway.item.useUnit }}</small>
        </li>
      </ul>
    </section>

    <p v-if="!cups.length && !dishes.length" class="food-counter-closed">这里没有可以点的东西。</p>
  </section>
</template>
