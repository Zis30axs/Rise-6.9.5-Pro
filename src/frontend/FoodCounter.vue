<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { getCampusInterior } from '../runtime/campus-interiors';
import { atMealTable, currentTableMeal } from '../runtime/table-meal';
import { diningMenu, dishPhoto } from '../runtime/dining';
import { travelLocalClock } from '../runtime/california';
import { getLocationStatus } from '../runtime/location-services';
import { locations } from '../runtime/model';
import { marketStreet } from '../runtime/market-street';
import { activeProtagonist } from '../runtime/protagonist-world';
import { diningPicture, servingGesture, servingPortions, tableServing } from './dining-art';
import DiningFolio from './DiningFolio.vue';
import InteractionOverlay from './InteractionOverlay.vue';
import { makeOrder, restoreTableOrder, recheckOrder, settleTableOrder, tableRows, tableSeat, type TableRow, type OrderMethod, type TableOrder } from './dining-order';
import { formatGameNumber } from './format-game-number';
import { signedServiceEffect } from './location-service-action';
import { errorMessage } from './error-message';
import ReceiptClose from './ReceiptClose.vue';
import ActivityReceiptBody from './ActivityReceiptBody.vue';
import type { ReceiptContent } from './activity-receipt';
import StoreProductImage from './StoreProductImage.vue';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions; receipt: ReceiptContent | null; resume?: TableOrder }>();
const emit = defineEmits<{
  receipt: [receipt: ReceiptContent | null]; dismiss: []; minimize: []; share: [order: TableOrder, text: string]; resumed: [];
}>();
const table = ref<HTMLElement>();
const returningToTable = !!props.resume || !!restoreTableOrder(props.model);
const outstanding=computed(()=>currentTableMeal(props.model.state));
const away=computed(()=>outstanding.value && !atMealTable(props.model.state,outstanding.value) ? outstanding.value : undefined);
const originalVenue=computed(()=>away.value && (getCampusInterior(away.value.roomId ?? undefined)?.label ??
  locations.find(l=>l.id===away.value!.locationId)?.name ?? '原来的店'));
const state = computed(() => props.model.state);
const seat = computed(() => tableSeat(props.model));
const mountedScope=props.model.memoryScope;
const room = computed(() => getCampusInterior(state.value.interior?.roomId));
const status = computed(() => getLocationStatus(state.value.locationId, state.value.clock));
const market = computed(() => state.value.locationId === marketStreet.id);
const venue = computed(() => room.value?.id === 'takao-teahouse' ? room.value.label
  : status.value?.label ?? locations.find(place => place.id === state.value.locationId)?.name ?? '点单');
const localClock = computed(() => travelLocalClock(state.value.locationId,state.value.clock));
const time = computed(() => [localClock.value.hour,localClock.value.minute].map(n=>String(n).padStart(2,'0')).join(':'));
const menu = computed(() => tableRows(state.value));
const feature = computed(() => {
  const picks = ['matcha-parfait','market-takoyaki','margo-caramel-pudding','drink-latte','eat-meal','diner-hamburg','bookcafe-sandwich'];
  return picks.map(id=>menu.value.find(r=>r.id===id)).find(Boolean) ?? menu.value[0];
});
const folioTone = computed(() => market.value ? 'brick' : menu.value.some(r=>r.cup) ? 'rose'
  : state.value.locationId==='matcha-shop' || room.value?.id==='takao-teahouse' || feature.value?.course==='饮品' ? 'jade' : 'navy');
const folioTitle = computed(() => market.value ? '沿街小摊' : folioTone.value==='rose' ? '咖啡与甜点'
  : feature.value?.course==='饮品' ? '饮品与茶点' : '今日供应');
const folioEdition = computed(() => menu.value.length+' 款 · '+(market.value?'现点现吃':'当日供应'));
const tabs = computed(() => ['全部',...new Set(menu.value.map(row=>row.course))]);
const tab = ref('全部');
const rows = computed(() => menu.value.filter(row=>tab.value==='全部' || row.course===tab.value));
const stage = ref<'cover'|'menu'|'check'|'served'>('cover');
const selected = ref('');
const choice = computed(() => menu.value.find(row=>row.id===selected.value));
const order = shallowRef<TableOrder>();
const settled = shallowRef<ReceiptContent|null>(null);
const message = ref('');
const pending = ref(false);
const readyPicture = ref('');
const shutter = ref(0);
const taste = ref(0);
const tasting = ref(false);
let tasteTimer: number | undefined;
let tasteWindow: Window | undefined;
const eaten = computed(()=>order.value?.eaten ?? 0);
const portions = computed(()=>order.value ? servingPortions(order.value.id) : 0);
const tableAction = computed(()=>props.model.interaction?.tableSettlement ? props.model.interaction : null);
const biteVerb = computed(()=>servingGesture(order.value?.id ?? '',eaten.value+1)==='sip'?'喝':'吃');
const biteLabel = computed(()=>`${biteVerb.value}${eaten.value===portions.value-1?'最后一口':'一口'}${choice.value?.name ?? ''}`);
const placeKey = computed(()=>JSON.stringify([props.model.memoryScope,activeProtagonist(state.value),state.value.locationId,state.value.interior?.roomId]));
const unavailable = computed(() => pending.value || props.model.busy || !!props.model.interaction || !!props.model.switchingProtagonist);
const current = computed(() => order.value && recheckOrder(props.model,order.value));
const owned = (id: string) => state.value.inventory.find(row => row.itemId === id)?.quantity ?? 0;
const price = (n:number) => '¥' + formatGameNumber(n);
const shown = (row:TableRow) => row.cup?.kind==='daily' ? '每日特调' : row.cup?.kind==='emma' ? '只做给艾玛' : row.course;
let alive = true;

function stopTaste() {
  if (tasteTimer!==undefined) tasteWindow?.clearTimeout(tasteTimer);
  tasteTimer=undefined; tasteWindow=undefined; tasting.value=false;
}
function clearServing() {
  stopTaste(); order.value=undefined; selected.value=''; message.value=''; readyPicture.value=''; shutter.value=0; taste.value=0;
}
function showMenu() {
  if (pending.value) return;
  if (outstanding.value) {emit('minimize'); return;}
  clearServing(); stage.value='menu';
}
function select(row:TableRow) {
  if (unavailable.value) return;
  selected.value = selected.value===row.id ? '' : row.id;
  message.value='';
  void nextTick(() => table.value?.querySelector<HTMLElement>('[data-selected]')?.scrollIntoView?.({block:'nearest'}));
}
function check(row:TableRow, method:OrderMethod) {
  if (unavailable.value || stage.value!=='menu' || row.id!==selected.value) return;
  const live = menu.value.find(candidate=>candidate.id===row.id);
  const ticket = live && makeOrder(props.model,live,method);
  if (!ticket) return;
  order.value = ticket; stage.value='check'; message.value='';
}
function confirm() {
  if (unavailable.value || !current.value || stage.value!=='check') return;
  if (order.value?.method!=='dine') { void settle(); return; }
  readyPicture.value = ''; taste.value=0; shutter.value=0; stage.value='served';
}
function capture() {
  const ticket=order.value;
  if (unavailable.value || tasting.value || eaten.value || !ticket || stage.value!=='served' || !current.value || readyPicture.value!==ticket.id) return;
  const photo=dishPhoto(ticket.id);
  if (photo) {order.value={...ticket,photo}; shutter.value++;}
}
function share() {
  const ticket=order.value;
  if (!ticket?.photo || unavailable.value || tasting.value || !current.value || stage.value!=='served') return;
  emit('share', ticket, `${venue.value} · ${current.value.name}`);
}
function bite() {
  const ticket=order.value;
  if (!ticket || ticket.method!=='dine' || stage.value!=='served' || unavailable.value || tasting.value || !current.value || eaten.value>=portions.value) return;
  if (!props.actions.saveTableBite?.(ticket)) {
    message.value=props.model.notice || '这口还没记下，请再试一次。'; return;
  }
  const served={...ticket,eaten:(ticket.eaten ?? 0)+1};
  order.value=served; taste.value++; message.value='';
  const last=served.eaten===portions.value;
  tasting.value=true; // Guard rapid pointer/keyboard repeats before Vue has painted.
  tasteWindow=table.value?.ownerDocument.defaultView ?? undefined;
  const duration=tasteWindow?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 115 : 295;
  const finish=()=>{
    stopTaste();
    if(order.value!==served || !alive || !last) return;
    if(!current.value || unavailable.value){
      message.value='这桌账单还在，稍后可以继续结账。';
      return;
    }
    void settle();
  };
  if(tasteWindow) tasteTimer=tasteWindow.setTimeout(finish,duration);
  else finish();
}
function guardRepeat(event:KeyboardEvent) { if(event.repeat) event.preventDefault(); }
async function settle() {
  const ticket = order.value;
  if (!ticket || unavailable.value || !current.value || stage.value!==(ticket.method==='dine'?'served':'check') ||
      (ticket.method==='dine' && ticket.eaten!==servingPortions(ticket.id))) return;
  const place=placeKey.value;
  pending.value=true;
  emit('receipt',null); message.value='';
  try {
    const result = await settleTableOrder(props.model,props.actions,ticket);
    if (!alive || ticket!==order.value) return;
    if (placeKey.value!==place || (!result && ticket.seat!==seat.value)) {
      clearServing(); stage.value='cover'; return;
    }
    if (!result) {
      message.value=props.model.notice || '这桌还没结账，可以再试一次。';
      return;
    }
    // Successful commits consume the local ticket before controls can become active again.
    clearServing(); stage.value='menu';
    settled.value=result; emit('receipt',result);
  } catch(error) {
    if (!alive || placeKey.value!==place || ticket!==order.value) return;
    message.value=errorMessage(error);
  }
  finally { pending.value=false; }
}
function restoreMeal() {
  const held=restoreTableOrder(props.model);
  if (!held) return false;
  selected.value=held.id; order.value=held; stage.value='served'; return true;
}
onMounted(()=>{
  if (!restoreMeal() && props.resume?.method==='dine' && recheckOrder(props.model,props.resume)) {
    selected.value=props.resume.id; order.value=props.resume; stage.value='served';
  }
  if (props.resume) emit('resumed');
});
onBeforeUnmount(()=>{
  alive=false; stopTaste();
  if(pending.value && tableAction.value) props.actions.cancelInteraction?.();
});
watch(seat, () => {
  if (pending.value) return; // The successful meal itself advances the clock.
  clearServing(); tab.value='全部'; stage.value='cover'; settled.value=null;
  if (props.model.memoryScope===mountedScope) restoreMeal();
}, {flush:'sync'});
watch(stage, () => { void nextTick(()=>{
  table.value?.querySelector<HTMLElement>('[data-table-scroll]')?.scrollTo?.(0,0);
  table.value?.querySelector<HTMLElement>('[data-table-title], [data-counter-open]')?.focus?.({preventScroll:true});
}); });
watch(() => tableAction.value?.phase, phase => {
  if(phase) void nextTick(()=> table.value?.querySelector<HTMLElement>('[data-table-transaction]')?.scrollIntoView?.({block:'nearest'}));
});
</script>

<template>
  <section ref="table" class="food-counter" data-food-counter :data-table-stage="stage" :aria-label="venue+'点单'">
    <header class="fc-bar">
      <span class="fc-open"><i :class="{ closed:status && !status.isOpen }"></i>{{ time }} · {{ status?.statusLabel || '店内' }}</span>
      <span>余额 <b data-counter-balance>¥{{ state.player.balance.toFixed(2) }}</b></span>
    </header>
    <div v-if="away" class="fc-table" data-table-away>
      <p>「{{ diningMenu.get(away.id)?.name }}」还在{{ originalVenue }}，回到原桌可以继续。</p>
      <button type="button" class="fc-outline" @click="emit('minimize')">收起</button>
    </div>
    <DiningFolio v-else-if="stage==='cover'" :key="seat" :venue="venue" :hours="status?.hoursLabel" :title="folioTitle"
      :edition="folioEdition" :tone="folioTone" :night="localClock.hour>=18 || localClock.hour<6"
      :image="feature ? diningPicture(feature.id) : ''" :feature="feature?.name" :disabled="unavailable" @opened="showMenu" />

    <template v-else-if="stage==='menu'">
      <div class="fc-menu-top">
        <h2 data-table-title tabindex="-1">菜单 <small>{{ menu.length }}</small></h2>
        <button type="button" @click="stage='cover';selected=''">收起菜单</button>
      </div>
      <div v-if="tabs.length>2" class="fc-tabs" aria-label="菜单分类">
        <button v-for="t in tabs" :key="t" type="button" :aria-pressed="tab===t" :data-menu-kind="t" @click="tab=t;selected=''">{{ t }}</button>
      </div>
      <div v-if="receipt && receipt===settled" class="food-counter-receipt" data-counter-receipt role="status">
        <ReceiptClose @dismiss="emit('dismiss')" /><ActivityReceiptBody :receipt="receipt" />
      </div>
      <div data-table-scroll class="fc-menu-list fc-scroll" data-counter-menu :data-cafe-menu="menu.some(r=>r.cup)?'':undefined">
        <p v-if="status && !status.isOpen" class="fc-warning">暂停营业，{{ status.minutesUntilOpen }} 分钟后开门。</p>
        <p v-if="!rows.length" class="fc-warning">暂时没有可以点的餐饮。</p>
        <article v-for="row in rows" :key="row.id" class="fc-row" :data-counter-item="row.id"
          :data-cafe-drink="row.cup?.purchaseId" :data-cafe-kind="row.cup?.kind" :data-cafe-sold-out="row.cup?(row.cup.soldOut?'yes':'no'):undefined"
          :data-selected="row.id===selected?'':undefined">
          <button type="button" class="fc-pick" :aria-expanded="row.id===selected" :data-counter-select="row.id" :disabled="unavailable" @click="select(row)">
            <StoreProductImage v-if="row.cup" :item-id="row.cup.itemId" :name="row.name" />
            <img v-else-if="diningPicture(row.id)" :src="diningPicture(row.id)" alt="" loading="lazy">
            <span><b>{{ row.name }}</b><small>{{ shown(row) }} · {{ row.cup?'带走':row.minutes+' 分钟' }}{{ row.blockedReason ? ' · 暂不可点' : '' }}</small></span>
            <strong>{{ price(row.price) }}</strong>
          </button>
          <section v-if="selected===row.id" class="fc-details">
            <p>{{ row.description }}</p>
            <p v-if="row.blockedReason" class="fc-warning" :data-cafe-sold-out-note="row.cup?.soldOut?'':undefined">{{ row.blockedReason }}</p>
            <div v-else-if="row.effects.length" class="fc-effects" data-counter-preview>
              <span v-for="e in row.effects" :key="e.key" :class="{harmful:e.harmful}">{{ e.key==='foodEnergy'?'热量':e.label }} {{ signedServiceEffect(e.value) }}{{ e.unit }}</span>
            </div>
            <div class="fc-actions">
              <button v-if="row.cup" type="button" class="fc-primary" :data-buy-cafe-drink="row.cup.purchaseId" :disabled="!!row.blockedReason||unavailable" @click="check(row,'cup')">{{ row.cup.soldOut?'今日已售罄':'买一杯带走' }}</button>
              <button v-else type="button" class="fc-primary" :data-counter-dine="row.id" :disabled="!!row.blockedReason||unavailable" @click="check(row,'dine')">{{ market?'现场点单':'堂食点单' }}</button>
              <button v-if="row.takeaway" type="button" class="fc-outline" :data-counter-pack="row.id" :disabled="!!row.takeaway.blockedReason||unavailable" @click="check(row,'pack')">打包 {{ price(row.takeaway.totalPrice) }}</button>
            </div>
            <p v-if="row.takeaway?.blockedReason && row.takeaway.blockedReason!==row.blockedReason" class="fc-warning">打包：{{ row.takeaway.blockedReason }}</p>
            <small v-if="row.takeaway?.item && owned(row.takeaway.item.id)">背包里有 {{ owned(row.takeaway.item.id) }} {{ row.takeaway.item.useUnit }}</small>
          </section>
        </article>
      </div>
    </template>

    <template v-else-if="choice && order">
      <div class="fc-scroll fc-table" data-table-scroll>
        <div class="fc-head"><h2 data-table-title tabindex="-1">{{ stage==='served'?'请慢用':'核对订单' }}</h2><b>{{ pending && stage==='served'?'结算中':'待结算' }}</b></div>
        <div v-if="stage==='served'" class="fc-photo fc-served" :class="{arriving:!returningToTable}" :data-serving-id="choice.id" :data-served-portions="portions" :data-eaten-portions="eaten">
          <button type="button" class="fc-serving" data-table-eat :aria-label="biteLabel" :aria-disabled="unavailable || tasting || eaten===portions"
            :data-gesture="servingGesture(choice.id,Math.max(1,eaten))" @keydown.enter="guardRepeat" @keydown.space="guardRepeat" @click="bite">
            <img :src="tableServing(choice.id,eaten)" alt="" draggable="false" @load="readyPicture=choice.id" @error="readyPicture=''">
            <span v-if="!eaten" class="fc-touch-guide" aria-hidden="true"><i></i><i></i><i></i></span>
            <span v-if="taste" :key="taste" class="fc-taste" aria-hidden="true" :data-taste="servingGesture(choice.id,eaten)">
              <svg viewBox="0 0 184 122">
                <g class="fc-taste-ripple"><ellipse cx="88" cy="52" rx="50" ry="40"/><ellipse cx="88" cy="52" rx="63" ry="49" opacity=".45"/></g>
                <g class="fc-taste-crumb"><path d="M85 47l-6 8m25-9 2 6M78 73l-5 5m38-2 5 2M63 51l3 3" stroke-width="3"/></g>
                <g class="fc-taste-chop"><path d="M173 23L83 48M180 37L84 55" stroke="#3c1f19" stroke-width="6"/><path d="M174 21L83 46M181 35L84 53" stroke="#eed3a0" stroke-width="4"/></g>
                <g class="fc-taste-spoon"><path d="M172 30L103 54" stroke="#534433" stroke-width="11"/><path d="M172 28L102 51" stroke="#fff7d8" stroke-width="7"/>
                  <ellipse cx="89" cy="56" rx="18" ry="9" transform="rotate(-19 89 56)" fill="#e9d2a3" stroke="#fff8da" stroke-width="2"/></g>
              </svg>
            </span>
            <span class="fc-serving-hint">{{ eaten===portions?'见底了':eaten===portions-1?'最后一口':eaten ? (biteVerb+'一口') : (biteVerb==='喝'?'点杯子喝一口':'点菜吃一口') }}</span>
          </button>
          <span v-if="shutter" :key="shutter" class="fc-flash" aria-hidden="true"></span>
        </div>
        <div v-else class="fc-photo">
          <StoreProductImage v-if="choice.cup" :item-id="choice.cup.itemId" :name="choice.name" />
          <img v-else-if="diningPicture(choice.id)" :src="diningPicture(choice.id)" :alt="choice.name+'餐桌插画'">
        </div>
        <div class="fc-bill">
          <div class="fc-title"><h3>{{ choice.name }}</h3><strong>{{ price(order.price) }}</strong></div>
          <p v-if="order.method==='dine'">{{ market?'现吃':'堂食' }} · {{ order.minutes }} 分钟 · {{ choice.course==='饮品'?'喝完':'吃完' }}后结算</p>
          <p v-else-if="order.method==='pack'">外带 · 含包装费 {{ price(choice.takeaway?.packagingFee ?? 0) }} · 放入背包</p>
          <p v-else>杯装带走 · 放入背包</p>
          <p v-if="stage==='check'" class="fc-caption">{{ choice.description }}</p>
          <div class="fc-portion" v-if="stage==='served'">
            <span aria-hidden="true"><i v-for="i in portions" :key="i" :class="{finished:i<=eaten}"></i></span>
            <p role="status" aria-live="polite" data-table-taste-count>{{ eaten===portions ? '已用完' : '还剩 '+(portions-eaten)+' 口' }}</p>
          </div>
          <div v-if="stage==='served' && ((!eaten && readyPicture===choice.id) || order.photo)" class="fc-actions fc-camera">
            <button v-if="!order.photo" type="button" class="fc-outline" data-table-photo :disabled="unavailable || tasting" @click="capture">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>拍一张
            </button>
            <template v-else>
              <span class="fc-photo-caption">上桌留影 · 插画</span>
              <button v-if="!eaten" type="button" class="fc-outline fc-reshoot" :disabled="unavailable" @click="capture">重拍</button>
              <button v-if="actions.openDiningPost && actions.phoneApi && model.externalPhoneAvailable" type="button" class="fc-outline" data-table-share :disabled="unavailable || tasting" @click="share">写 Xitter 动态</button>
            </template>
          </div>
        </div>
        <div v-if="tableAction" class="fc-transaction" data-table-transaction>
          <InteractionOverlay inline :model="model" :actions="actions" />
        </div>
        <p v-if="message" role="alert" class="fc-warning">{{ message }}</p>
        <p v-else-if="!unavailable && !current" role="alert" class="fc-warning">{{ outstanding ? (choice.blockedReason || '这桌账单仍在，稍后可以继续。') : '这份订单已失效，请重新点单。' }}</p>
      </div>
      <footer class="fc-foot fc-actions" :class="{ 'fc-foot-served':stage==='served' }">
        <button type="button" :disabled="unavailable" class="fc-outline" data-table-cancel @click="showMenu">{{ eaten?'暂时收起':stage==='served'?'离席':'返回菜单' }}</button>
        <button v-if="stage==='check'" type="button" class="fc-primary" data-table-confirm :disabled="unavailable || !current" @click="confirm">{{ order.method==='dine'?'确认点单':'确认付款' }} · {{ price(order.price) }}</button>
        <button v-else-if="eaten===portions && !pending && !tasting" type="button" class="fc-primary" data-table-pay :disabled="unavailable || !current" @click="settle">结账 · {{ price(order.price) }}</button>
        <span v-else>{{ pending?'正在结算这份订单':eaten?'这桌会为你留着':'未动筷可离席' }}</span>
      </footer>
    </template>
  </section>
</template>
