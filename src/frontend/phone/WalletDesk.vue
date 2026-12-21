<script setup lang="ts">
import {computed,ref} from 'vue';
import {gameCalendar} from '../../runtime/game-calendar';
import {loanFeeCents,fixedInterestCents,FIXED_DEPOSIT_MIN_CENTS,FIXED_DEPOSIT_MAX_CENTS,GEMINI_LOAN_MIN_CENTS,GEMINI_LOAN_MAX_CENTS,FINANCE_WEEK_MINUTES,FIXED_DEPOSIT_ANNUAL_RATE_PERCENT,GEMINI_LOAN_FEE_PERCENT,type FinanceCommand,type financeView} from '../../runtime/phone-finance';
import type {offerRows} from '../../runtime/phone-offers';
import type {PhoneCommand} from '../../runtime/protagonist-world';
import {minuteLabel} from './session';
const props=defineProps<{page:'finance'|'offers';book:ReturnType<typeof financeView>;offers:ReturnType<typeof offerRows>;now:number;hidden:boolean;busy:boolean;gpt:number;gemini:number}>();
const emit=defineEmits<{review:[PhoneCommand,string];close:[]}>();
const product=ref<'deposit'|'loan'>('deposit'),amount=ref<number>();
const money=(c:number)=>'¥'+(c/100).toLocaleString('zh-CN',{maximumFractionDigits:2});
const shown=(c:number)=>props.hidden?'••••':money(c);
const stamp=(at:number)=>gameCalendar(Math.floor(at/1440)+1).iso+' '+minuteLabel(at);
const loan=computed(()=>product.value==='loan');
const cents=computed(()=>Math.round((amount.value||0)*100));
const min=computed(()=>loan.value?GEMINI_LOAN_MIN_CENTS:FIXED_DEPOSIT_MIN_CENTS);
const max=computed(()=>loan.value?GEMINI_LOAN_MAX_CENTS:FIXED_DEPOSIT_MAX_CENTS);
const valid=computed(()=>Number.isSafeInteger(cents.value)&&cents.value>=min.value&&cents.value<=max.value&&Number.isInteger(Number(amount.value)));
const expected=computed(()=>valid.value?(loan.value?loanFeeCents(cents.value):fixedInterestCents(cents.value)):0);
const due=computed(()=>stamp(props.now+FINANCE_WEEK_MINUTES));
const openDeposits=computed(()=>props.book.deposits.filter(d=>d.paidAt===null));
const openLoans=computed(()=>props.book.loans.filter(d=>d.paidAt===null));
const currentPlans=computed(()=>props.book.installments.filter(d=>d.cancelledAt===null&&d.parts.some(p=>p.paidAt===null)));
function review(){
 if(!valid.value||props.busy)return;
 const command:FinanceCommand={type:loan.value?'finance_loan':'finance_deposit',cents:cents.value};
 emit('review',command,loan.value?'借入 '+money(cents.value)+' 至 Gemini 零钱卡；'+due.value+' 应还 '+money(cents.value+expected.value)+'（含一次性费用 '+money(expected.value)+'）。先扣 Gemini，不足时使用 GPT 和 Claude。':'从 GPT 储蓄卡存入 '+money(cents.value)+'；'+due.value+' 本息共 '+money(cents.value+expected.value)+' 返还原卡，期间不能提前取出。');
}
</script>
<template>
<section class="pocket-desk" :aria-label="page==='offers'?'我的券包':'储蓄与账单'">
 <header><button class="hs-chip" type="button" @click="emit('close')">‹ 钱包</button><span>APPIE PAY</span></header>
 <template v-if="page==='offers'">
  <div class="desk-title"><small>THIS WEEK</small><h2>我的券包</h2><p>每个游戏周可各领一次，收银时自己选用。取消订单后已用券不返还。</p></div>
  <article v-for="c in offers" :key="c.id" class="desk-ticket"><small>{{c.issuer}} · 第 {{c.week}} 周</small><h3>{{c.title}}</h3><b>{{c.summary}}</b><button class="hs-chip" :disabled="busy||c.status!=='available'" @click="emit('review',{type:'claim_offer',offer:c.id},'领取'+c.title+'：'+c.summary+'；本游戏周有效。')">{{c.status==='claimed'?'已入券包':c.status==='used'?'本周已用':'领取此券'}}</button></article>
 </template>
 <template v-else>
  <div class="desk-title"><small>WALLET SERVICES</small><h2>储蓄与账单</h2><p>按游戏时钟结算 · GPT 活期余额 {{shown(gpt)}}</p></div>
  <div class="hs-segment"><button :aria-pressed="!loan" @click="product='deposit'">七日存单</button><button :aria-pressed="loan" @click="product='loan'">七日周转金</button></div>
  <form class="desk-product hs-form" @submit.prevent="review">
   <small>{{loan?'GEMINI / 周转':'GPT / 定期'}}</small><h3>{{loan?'一次性费用 '+GEMINI_LOAN_FEE_PERCENT+'%':'年利率 '+FIXED_DEPOSIT_ANNUAL_RATE_PERCENT+'%'}}</h3>
   <p>{{loan?'款项进零钱卡，只能用于消费。到期先扣 Gemini，再扣 GPT 和 Claude；不足则待还，不收逾期费用。':'从 GPT 活期转入，七天内不可支取。到期本金与利息自动回到 GPT，期间不另计活期利息。'}}</p>
   <label>金额（日元）<input v-model.number="amount" type="number" inputmode="numeric" step="1" :min="min/100" :max="max/100" :placeholder="money(min)+' 至 '+money(max)"></label>
   <span v-if="valid">{{loan?'应还合计':'到期本息'}} {{money(cents+expected)}} · {{due}}</span>
   <button class="hs-primary" :disabled="busy||!valid">核对{{loan?'借款':'存单'}}</button>
  </form>
  <h3>进行中的账单</h3>
  <p v-if="!openDeposits.length&&!openLoans.length&&!currentPlans.length" class="hs-empty">还没有存单、借款或分期账单。</p>
  <article v-for="d in openDeposits" :key="d.id" class="desk-row"><b>七日存单 {{shown(d.principalCents)}}</b><span>{{stamp(d.dueAt)}} 到期，本息 {{shown(d.principalCents+d.interestCents)}}</span></article>
  <article v-for="d in openLoans" :key="d.id" class="desk-row"><b>{{d.overdue?'待补还':'周转金'}} · {{shown(d.principalCents+d.feeCents)}}</b><span>{{stamp(d.dueAt)}} 到期</span><button class="hs-chip" :disabled="busy" @click="emit('review',{type:'finance_repay',id:d.id},'还清这笔周转金 '+money(d.principalCents+d.feeCents)+'，依次使用 Gemini、GPT、Claude。')">还清此笔</button></article>
  <article v-for="plan in currentPlans" :key="plan.id" class="desk-row"><b>购物三期 · {{shown(plan.totalCents)}}</b><span v-for="(p,i) in plan.parts" :key="i">第 {{i+1}} 期 {{shown(p.cents)}} · {{stamp(p.dueAt)}} · {{p.paidAt!==null?'已付':p.overdue?'待补扣':'待扣'}}</span></article>
 </template>
</section>
</template>
