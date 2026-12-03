<script setup lang="ts">
import { computed, ref } from 'vue';
import { FICTIONAL_CARDS, type FictionalCardId } from '../../../runtime/dual-protagonists';
import { accountSummary } from '../../../runtime/stock-market/market.mjs';
import { errorMessage } from '../../error-message';
import type { ShellActions, ShellModel } from '../../types';
import { useHandset } from '../session';
import { phoneRequestId } from '../request-id';

type StockSnapshot = ReturnType<NonNullable<ShellActions['phoneApi']>['stock']>;
const props = defineProps<{ model: ShellModel; actions: ShellActions; stock: StockSnapshot; canTrade: boolean }>();
const emit = defineEmits<{ done:[message:string] }>();
const {api, binding, owner} = useHandset(props);
const cards: Record<FictionalCardId,string> = {gpt:'GPT 储蓄卡',claude:'Claude 联名卡',gemini:'Gemini 零钱卡'};
const card = ref<FictionalCardId>(FICTIONAL_CARDS.find(c=>props.stock.cards[c]>=100) ?? 'gpt');
const direction = ref<'deposit'|'withdraw'>('deposit');
const deposit = computed(()=>direction.value==='deposit');
const amount = ref(''), feedback = ref(''), sending = ref(false);
const cash = computed(()=>accountSummary(props.stock.state).availableCash);
const balance = computed(()=>Math.floor(props.stock.cards[card.value]/100));
const limit = computed(()=>Math.min(20000000, deposit.value ? balance.value : cash.value));
const yen = (n:number)=>'¥'+n.toLocaleString('en-US');
const value = computed(()=>/^[1-9]\d{0,7}$/.test(amount.value) ? Number(amount.value) : 0);
const problem = computed(()=>{
  if (!props.canTrade) return '现在无法操作这个账户。';
  if (amount.value && !value.value) return '请输入整日元金额。';
  if (value.value>20000000) return '每次最多可以转 20,000,000 日元。';
  if (value.value>limit.value) return deposit.value ? '所选钱包卡余额不足。' : '证券账户可转出的余额不足。';
  return '';
});
function stamp() {
  const {binding, phoneRevision, state} = props.stock;
  return {binding, phoneRevision, minute: state.minute, revision: state.revision};
}
let reviewed = stamp();
function edit() { reviewed=stamp(); feedback.value=''; }
function choose(side:'deposit'|'withdraw') { direction.value=side; amount.value=''; edit(); }
function transfer() {
  if (sending.value || !value.value || problem.value) return;
  const current = stamp();
  if (current.binding!==binding || reviewed.binding!==binding) { feedback.value='当前账户已切换，请重新打开钱包。'; return; }
  if (reviewed.phoneRevision!==current.phoneRevision || reviewed.revision!==current.revision || reviewed.minute!==current.minute) {
    reviewed=current; feedback.value='余额或时间已更新，请核对后再确认。'; return;
  }
  const amountYen=value.value, dir=direction.value;
  sending.value=true; feedback.value='';
  try {
    api.actStock({binding, owner, revision:current.phoneRevision, requestId:phoneRequestId(),
      command:{type:'stock_funds', direction:dir, card:card.value, yen:amountYen, minute:current.minute, revision:current.revision}});
    emit('done', (dir==='deposit'?'已转入证券账户 ':'已转回钱包 ')+yen(amountYen));
  } catch (error) { sending.value=false; feedback.value=errorMessage(error); reviewed=stamp(); }
}
</script>
<template>
  <div class="tp-app hs-stock-funds">
    <form class="tp-mainpad" @submit.prevent="transfer">
      <div class="tp-account-tabs" aria-label="转账方向">
        <button type="button" :aria-pressed="deposit" @click="choose('deposit')">从钱包转入</button>
        <button type="button" :aria-pressed="!deposit" @click="choose('withdraw')">转回钱包</button>
      </div>
      <label>{{ deposit?'从哪张卡转入':'转到哪张卡' }}
        <select v-model="card" @change="edit"><option v-for="c in FICTIONAL_CARDS" :key="c" :value="c">{{ cards[c] }} · {{ yen(Math.floor(stock.cards[c]/100)) }}</option></select>
      </label>
      <label>金额（日元）
        <input v-model="amount" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="8" placeholder="输入金额" @input="edit">
      </label>
      <div class="tp-facts">
        <div><span>钱包卡余额</span><b>{{ yen(balance) }}</b></div>
        <div><span>证券账户可用</span><b>{{ yen(cash) }}</b></div>
      </div>
      <p class="tp-sheet-error" role="status">{{ feedback || problem }}</p>
      <button type="submit" class="tp-primary tp-confirm" :disabled="sending || !value || !!problem">{{ sending?'正在确认…':deposit?'确认转入':'确认转回钱包' }}</button>
    </form>
  </div>
</template>
