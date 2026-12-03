<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { GAME_START_DATE } from '../../runtime/game-calendar';
import { protagonistNames } from '../../runtime/protagonist-world';
import type { ShellActions, ShellModel } from '../types';
import StockPanel from '../StockPanel.vue';
import Glyph from './Glyph.vue';
import { useHandset } from './session';
import { phoneRequestId } from './request-id';
import StockFunds from './stocks/StockFunds.vue';
import { mountPocketStocks, type PocketStockAdapter, type StockService } from './stocks/pocket.mjs';

const props = defineProps<{ model: ShellModel; actions: ShellActions; initialCode?: string }>();
const {api, binding, owner} = useHandset(props);
const root = ref<HTMLElement>();
const service = ref<StockService | null>(null);
const serviceBack = ref<HTMLButtonElement>();
let view: ReturnType<typeof mountPocketStocks> | undefined;

// The phone API reads the committed state outside Vue. Subscribe to the model's
// replacement once and share one detached projection between all the rows.
const stock = computed(() => {
  void props.model.state;
  return api.stock();
});
const canTrade = computed(() => stock.value.canTrade && !props.model.busy && !props.model.switchingProtagonist);
const snapshot = computed(() => ({
  ownerKey: stock.value.binding, ownerName: protagonistNames[owner],
  account: stock.value.state, favorites: stock.value.favorites, canTrade: canTrade.value,
}));
const epoch = Date.parse(GAME_START_DATE + 'T00:00:00Z');
const weekdays = ['周日','周一','周二','周三','周四','周五','周六'];

const adapter: PocketStockAdapter = {
  read: () => snapshot.value,
  subscribe: listener => watch(snapshot, listener),
  formatDate(minute) {
    // The chart can show market history from before the first playable day.
    const d = new Date(epoch + Math.floor(minute / 1440) * 86400000);
    const month = d.getUTCMonth() + 1, day = d.getUTCDate();
    return { short: d.toISOString().slice(5,10).replace('-','/'), label: month+'月'+day+'日 '+weekdays[d.getUTCDay()] };
  },
  async setFavorite(code, following) {
    api.actStock({binding, owner, revision: stock.value.phoneRevision, requestId: phoneRequestId(),
      command: {type: 'stock_watch', code, following}});
  },
  async submit(command, context) {
    const trade = command.trade;
    if (context.ownerKey !== binding || stock.value.binding !== binding) throw Error('当前账户已切换，请重新打开股票。');
    if (!canTrade.value || trade.type !== 'submit') throw Error('当前无法买卖。');
    const after = api.actStock({binding, owner, revision: stock.value.phoneRevision, requestId: context.requestId, command});
    if (after.binding !== binding) throw Error('当前账户已切换。');
    const id = 'UC'+String(context.orderNumber).padStart(6,'0');
    const order = after.state.orders.find(row => row.id === id);
    if (!order || order.code !== trade.code || order.side !== trade.side || !order.filled)
      throw Error('请在买卖记录中查看这笔交易的结果。');
    return {code: order.code, side: order.side, quantity: order.filled, gross: order.gross, fee: order.fee};
  },
  openService(which) {
    service.value = which;
    void nextTick(() => serviceBack.value?.focus({preventScroll:true}));
  },
};

function closeService(message?: string) {
  const previous = service.value;
  service.value = null;
  void nextTick(() => {
    const trigger = root.value?.querySelector<HTMLElement>(previous==='funds'?'[data-do="funds"]':'[data-do="desk"]');
    (trigger ?? root.value?.querySelector<HTMLElement>('.tp-flow'))?.focus({preventScroll:true});
    if (message) view?.notify(message);
  });
}
function back() {
  if (service.value) { closeService(); return true; }
  return view?.back() ?? false;
}
defineExpose({back});
onMounted(() => { if (root.value) view = mountPocketStocks(root.value, adapter, {initialCode:props.initialCode}); });
onBeforeUnmount(() => { view?.destroy(); view=undefined; });
</script>
<template>
  <div class="hs-stocks">
    <div v-show="!service" ref="root" class="hs-stocks-view" />
    <section v-if="service" class="hs-stocks-service">
      <header class="hs-nav">
        <button ref="serviceBack" type="button" class="hs-back" aria-label="返回东都证券" @click="closeService()"><Glyph name="back"/></button>
        <strong>{{ service === 'funds' ? '钱包与证券账户' : '委托与日程' }}</strong>
      </header>
      <div class="hs-stocks-service-body">
        <StockFunds v-if="service==='funds'" :model="model" :actions="actions" :stock="stock" :can-trade="canTrade" @done="closeService"/>
        <StockPanel v-else :model="model" :actions="actions" :initial-code="initialCode"/>
      </div>
    </section>
  </div>
</template>
