<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue';
import {saveDevicePrivacy} from '../phone-device-settings';
import {phoneRequestId} from './request-id';
import {art,cardFace} from './art';
import {type ShellActions,type ShellModel} from '../types';
import {gameDayFromISO,gameCalendar} from '../../runtime/game-calendar';
import {protagonistNames,SAVINGS_ANNUAL_RATE_PERCENT,type PhoneAppearance,type PhoneCommand} from '../../runtime/protagonist-world';
import {type FictionalCardId} from '../../runtime/dual-protagonists';
import {useHandset,minuteLabel,dayLabel} from './session';
import Avatar from './Avatar.vue';
import Glyph from './Glyph.vue';
import {shopProductIcon, shopProductPhoto, shopProductSymbol} from './shop-product-icons';
import ShopProductDetail from './ShopProductDetail.vue';
import {shopArrivalMinute} from '../../runtime/phone-commerce';
const props=defineProps<{model:ShellModel;actions:ShellActions;page:string}>();const emit=defineEmits<{chatgpt:[]; stock:[string]; previewTheme:[PhoneAppearance['theme']]}>();
const {api,act,binding,run,error,working}=useHandset(props);
// Only mounted applications request a detailed snapshot. The clock/badge never subscribes to it.
const data=computed(()=>{void props.model.state;return api.read();});
const cards={gpt:'GPT 储蓄卡',claude:'Claude 联名卡',gemini:'Gemini 零钱卡'};
const bankBackground=(key:FictionalCardId)=>`linear-gradient(90deg,#0006,transparent),url("${cardFace(data.value.owner,key)}")`;
const card=ref<FictionalCardId>('gpt'),toCard=ref<FictionalCardId>('claude'),amount=ref<number>(),payee=ref(''),address=ref(data.value.locationId),title=ref(''),day=ref(data.value.calendarDate.iso),time=ref('19:00'),duration=ref(30);
const money=(c:number)=>'¥'+(c/100).toFixed(2), stamp=(m:number)=>gameCalendar(Math.floor(m/1440)+1).iso+' '+minuteLabel(m);
// A card cannot pay itself: choosing it as the source moves the destination elsewhere.
watch(card,from=>{if(toCard.value===from)toCard.value=(Object.keys(cards) as FictionalCardId[]).find(key=>key!==from)!;});
const total=computed(()=>Object.values(data.value.cards).reduce((sum,value)=>sum+value,0));
const appearance=ref({...data.value.appearance,lockOnOpen:data.value.appearance.lockOnOpen!==false}),locked=ref(data.value.locked),share=ref(data.value.share);
watch(()=>appearance.value.theme,theme=>{if(props.page==='settings')emit('previewTheme',theme);});
const themes={light:'日间',dark:'夜间',system:'跟随系统'},layouts={daily:'日常',focus:'专注'},walls={signature:'专属壁纸',plain:'纯色'},shares={none:'不共享',read:'只读',write:'允许操作'};
// Capture scalar permissions at opening; never replace this baseline on unrelated world updates.
const permissionSnapshot = ({binding,owner,locked,share}:ReturnType<typeof api.read>)=>({binding,owner,locked,share});
let permissionBase=permissionSnapshot(data.value);
const saved=ref('');
function savePrivacy(){saved.value='';return run(async()=>{const next=await saveDevicePrivacy(api,permissionBase,locked.value,share.value);permissionBase=permissionSnapshot(next);saved.value='权限已保存';});}
function saveAppearance(){saved.value='';return run(async()=>{await act({type:'appearance',appearance:{...appearance.value}});saved.value='外观已保存';});}
const pending=ref<{command:PhoneCommand;label:string;revision:number;id:string}|null>(null);
function propose(command:PhoneCommand,label:string){saved.value='';pending.value={command,label,revision:data.value.revision,id:phoneRequestId()};}
function pay() {
  const transaction = pending.value;
  if (!transaction) return;
  void run(async () => {
    await api.act({binding, revision:transaction.revision, requestId:transaction.id, owner:data.value.owner, command:transaction.command});
    pending.value = null;
    if (transaction.command.type === 'order') {
      if (transaction.command.kind === 'shop') showOrders();
      saved.value = '已下单，可在“我的订单”里查看';
    } else {
      amount.value = undefined;
      saved.value = '转账完成';
    }
  });
}
function transfer(){const cents=Math.round(Number(amount.value)*100);
  propose(payee.value?{type:'send_transfer',to:payee.value,from:card.value,cents}:{type:'transfer',from:card.value,to:toCard.value,cents},
    '从'+cards[card.value]+'向'+(payee.value?[...data.value.others,...data.value.npcPhone.contacts].find(p=>p.id===payee.value)?.name:cards[toCard.value])+'转账 '+money(cents));}

// Shopping ships goods home by the next morning; delivery brings a meal from an open eatery.
type Product=(typeof data.value.shop)[number]|(typeof data.value.delivery)[number]['items'][number];
const tab=ref<'goods'|'orders'>('goods'),aisle=ref(''),storeId=ref('');
const shownAisles=computed(()=>(Object.keys(data.value.aisles) as (keyof typeof data.value.aisles)[]).filter(key=>data.value.shop.some(i=>i.aisle===key)));
const shownShop = computed(() => data.value.shop
  .filter(item => !aisle.value || item.aisle === aisle.value)
  .map(item => ({ item, photo: shopProductPhoto(item.id), icon: shopProductIcon(item.id), symbol: shopProductSymbol(item.id) })));
const root = ref<HTMLElement>();
watch(pending, transaction => {
  if (transaction && props.page === 'worldshop') {
    void nextTick(() => root.value?.querySelector<HTMLElement>('.hs-confirm .hs-primary')?.focus({preventScroll:true}));
  }
});
const productId = ref('');
const selectedProduct = computed(() => productId.value ? data.value.shop.find(item => item.id === productId.value) : undefined);
const arrival = computed(() => '明天 ' + minuteLabel(shopArrivalMinute(data.value.now)));
let catalogScroll = 0;
let aisleScroll = 0;
let lastProductId = '';
function openProduct(id: string) {
  catalogScroll = root.value?.parentElement?.scrollTop ?? 0;
  aisleScroll = root.value?.querySelector('.ga-chips')?.scrollLeft ?? 0;
  lastProductId = id;
  saved.value = '';
  error.value = '';
  productId.value = id;
  void nextTick(() => {
    if (root.value?.parentElement) root.value.parentElement.scrollTop = 0;
    root.value?.querySelector<HTMLElement>('.shop-detail')?.focus({preventScroll:true});
  });
}
function showCatalog() {
  productId.value = '';
  tab.value = 'goods';
  error.value = '';
  saved.value = '';
  void nextTick(() => {
    const container = root.value;
    if (!container) return;
    const chips = container.querySelector('.ga-chips');
    if (chips) chips.scrollLeft = aisleScroll;
    if (container.parentElement) container.parentElement.scrollTop = catalogScroll;
    container.querySelector<HTMLElement>(`[data-shop-id="${lastProductId}"]`)?.focus({preventScroll:true});
  });
}
function showOrders() {
  if (pending.value) return;
  productId.value = '';
  tab.value = 'orders';
  void nextTick(() => { if (root.value?.parentElement) root.value.parentElement.scrollTop = 0; });
}
function back() {
  if (props.page !== 'worldshop') return false;
  if (pending.value) {
    if (!working.value) { pending.value = null; error.value = ''; }
    return true;
  }
  if (!selectedProduct.value && tab.value !== 'orders') return false;
  showCatalog();
  return true;
}
const detailOpen = computed(() => !!selectedProduct.value);
defineExpose({ back, detailOpen, showOrders });
// Open eateries first; closed ones stay visible with their hours.
const eateries=computed(()=>[...data.value.delivery].sort((a,b)=>Number(b.isOpen)-Number(a.isOpen)));
const eatery=computed(()=>eateries.value.find(e=>e.id===storeId.value)??null);
const kind=computed(()=>props.page==='worldshop'?'shop' as const:'delivery' as const);
const myOrders=computed(()=>data.value.orders.filter(o=>o.kind===kind.value));
const openOrders=computed(()=>myOrders.value.filter(o=>o.status==='paid'||o.status==='delivered').length);
const orderStatus={paid:'配送中',delivered:'已送达',received:'已领取',cancelled:'已取消'},orderTone={paid:'warn',delivered:'ok',received:'muted',cancelled:'danger'};
const storeName=(id:string)=>data.value.delivery.find(e=>e.id===id)?.label??'';
function order(i:Product){
  if(kind.value==='shop') propose({type:'order',kind:'shop',storeId:data.value.shopId,itemId:i.id,quantity:1,card:card.value,address:data.value.home.id},`${i.name} · ¥${i.price} · ${arrival.value} 送到${data.value.home.name}`);
  else if(eatery.value) propose({type:'order',kind:'delivery',storeId:eatery.value.id,itemId:i.id,quantity:1,card:card.value,address:address.value},`${eatery.value.label} · ${i.name} · ¥${i.price+data.value.deliveryFee}（含配送费 ¥${data.value.deliveryFee}）`);
}

// Calendar.
const monthOffset=ref(0),selected=ref(data.value.calendarDate.iso),adding=ref(false);
const month=computed(()=>new Date(Date.UTC(data.value.calendarDate.year,data.value.calendarDate.month-1+monthOffset.value,1)));
const year=computed(()=>month.value.getUTCFullYear()),monthNumber=computed(()=>month.value.getUTCMonth()+1);
const blanks=computed(()=>(month.value.getUTCDay()+6)%7),days=computed(()=>new Date(Date.UTC(year.value,monthNumber.value,0)).getUTCDate());
const isoOf=(n:number)=>`${year.value}-${String(monthNumber.value).padStart(2,'0')}-${String(n).padStart(2,'0')}`;
const eventDay=(start:number)=>gameCalendar(Math.floor(start/1440)+1).iso;
const marked=computed(()=>new Set(data.value.calendar.map(e=>eventDay(e.start))));
const events=computed(()=>[...data.value.calendar].sort((a,b)=>a.start-b.start));
const agenda=computed(()=>events.value.filter(e=>eventDay(e.start)===selected.value)),elsewhere=computed(()=>events.value.filter(e=>eventDay(e.start)!==selected.value));
const plans=computed(()=>selected.value===data.value.calendarDate.iso?data.value.dailyPlans:[]);
const place=(id:string)=>data.value.destinations.find(p=>p.id===id)?.name??'';
function moveMonth(step:number){monthOffset.value+=step;selected.value=monthOffset.value===0?data.value.calendarDate.iso:isoOf(1);}
watch(selected,value=>day.value=value);
function saveDate(){return run(async()=>{if(!/^\d\d:\d\d$/.test(time.value))throw Error('请选择开始时间');const [h,m]=time.value.split(':').map(Number);await act({type:'calendar_save',id:phoneRequestId(),locationId:address.value,title:title.value,start:(gameDayFromISO(day.value)-1)*1440+h*60+m,duration:duration.value});title.value='';adding.value=false;});}
</script>
<template><div ref="root" class="hs-page ga" :class="{ 'ga-detail-open': detailOpen }" :data-ga="page"><p v-if="error&&!pending" role="alert">{{error}}</p><p v-if="saved" class="hs-note" role="status">{{saved}}</p>
<div v-if="pending" class="hs-sheet"><div class="hs-confirm" role="group" aria-label="确认交易"><p>{{pending.label}}</p><p v-if="error" role="alert">{{error}}</p><button class="hs-primary" :disabled="working" @click="pay">确认支付</button><button :disabled="working" @click="pending=null;error=''">取消</button></div></div>

<template v-if="page==='appie'">
  <header class="ga-total"><small>{{data.name}}的钱包</small><strong>{{money(total)}}</strong></header>
  <div class="ga-cards"><button v-for="(label,key) in cards" :key="key" type="button" class="hs-bank" :data-card-owner="data.owner" :aria-pressed="card===key" :style="{backgroundImage:bankBackground(key)}" @click="card=key"><small>{{label}}</small><strong>{{money(data.cards[key])}}</strong></button></div>
  <p class="ga-fee" data-savings-rate>GPT 储蓄卡年利率 {{SAVINGS_ANNUAL_RATE_PERCENT}}%，每周一 08:00 按卡内余额结息。</p>
  <button v-if="card==='gpt'" type="button" class="hs-chip" @click="emit('chatgpt')">问问 ChatGPT</button>
  <form class="hs-form hs-card" @submit.prevent="transfer">
    <label>转出卡<select v-model="card"><option v-for="(label,key) in cards" :key="key" :value="key">{{label}}</option></select></label>
    <label>收款人<select v-model="payee"><option value="">我的另一张卡</option><option v-for="p in [...data.others,...data.npcPhone.contacts]" :key="p.id" :value="p.id">{{p.name}}</option></select></label>
    <label v-if="!payee">转入卡<select v-model="toCard"><option v-for="(label,key) in cards" :key="key" :value="key">{{label}}</option></select></label>
    <label>金额<input v-model.number="amount" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="0.00" required></label>
    <button class="hs-primary">转账</button></form>
  <h3>最近流水</h3>
  <ul v-if="data.ledger.length" class="hs-list"><li v-for="l in [...data.ledger].reverse()" :key="l.id"><i class="ga-flow" :data-in="l.deltaCents>0"><Glyph :name="l.deltaCents>0?'income':'send'"/></i><div><b>{{l.note}}</b><small>{{cards[l.card]}}</small></div><strong class="ga-money" :data-in="l.deltaCents>0">{{l.deltaCents>0?'+':'−'}}{{money(Math.abs(l.deltaCents))}}</strong></li></ul>
  <p v-else class="hs-empty">还没有流水。</p>
</template>

<template v-else-if="page==='worldshop'||page==='worlddelivery'">
  <ShopProductDetail v-if="selectedProduct" tabindex="-1" :product="selectedProduct" :aisle="data.aisles[selectedProduct.aisle]"
    :home="data.home.name" :arrival="arrival" :cards="cards" :balances="data.cards" v-model:card="card" :working="working"
    :photo="shopProductPhoto(selectedProduct.id)" :icon="shopProductIcon(selectedProduct.id)" :symbol="shopProductSymbol(selectedProduct.id)"
    :inert="!!pending" @order="selectedProduct && order(selectedProduct)"/>
  <template v-else>
  <div class="hs-segment"><button :aria-pressed="tab==='goods'" @click="tab='goods'">{{kind==='shop'?'逛商品':'点外卖'}}</button><button :aria-pressed="tab==='orders'" @click="tab='orders'">我的订单<b v-if="openOrders" class="hs-badge">{{openOrders}}</b></button></div>
  <template v-if="tab==='goods'&&kind==='shop'">
    <nav class="ga-chips" aria-label="商品分类"><button class="hs-chip" :aria-pressed="!aisle" @click="aisle=''">全部</button><button v-for="key in shownAisles" :key="key" class="hs-chip" :aria-pressed="aisle===key" @click="aisle=key">{{data.aisles[key]}}</button></nav>
    <ul class="ga-goods ga-shop-grid"><li v-for="{item, photo, icon, symbol} in shownShop" :key="item.id" class="hs-card">
      <button type="button" class="ga-open-product" :aria-label="'查看' + item.name + '详情'" :data-shop-id="item.id" @click="openProduct(item.id)">
        <span class="ga-thumb" :data-category="item.category">
          <img v-if="photo" class="ga-product-photo" :src="photo" alt="" loading="lazy">
          <img v-else-if="icon" class="ga-product-icon" :src="icon" alt="">
          <span v-else-if="symbol" class="ga-product-symbol" aria-hidden="true">{{symbol}}</span>
          <Glyph v-else :name="item.category"/>
        </span>
        <span class="ga-shop-brand">{{item.brand}}</span><strong>{{item.name}}</strong>
        <span class="ga-shop-price">¥{{item.price.toLocaleString('zh-CN')}} <small>/ {{item.purchaseUnit}}</small></span>
      </button>
    </li></ul>
  </template>
  <template v-else-if="tab==='goods'&&!eatery">
    <div class="hs-form hs-card ga-delivery"><label>送到<select v-model="address"><option v-for="p in data.destinations" :key="p.id" :value="p.id">{{p.name}}</option></select></label><label>付款卡<select v-model="card"><option v-for="(label,key) in cards" :key="key" :value="key">{{label}} · {{money(data.cards[key])}}</option></select></label></div>
    <p class="ga-fee">每单配送费 ¥{{data.deliveryFee}} · 约 30 分钟送达</p>
    <ul class="hs-list"><li v-for="e in eateries" :key="e.id"><button type="button" class="ga-eatery" :disabled="!e.isOpen" @click="storeId=e.id"><div><b>{{e.label}}</b><small>{{e.hoursLabel}} · {{e.items.length}} 种</small></div><span class="hs-tag" :data-tone="e.isOpen?'ok':'muted'">{{e.isOpen?'营业中':'休息中'}}</span></button></li></ul>
  </template>
  <template v-else-if="tab==='goods'&&eatery">
    <header class="ga-day"><button class="hs-chip" @click="storeId=''"><Glyph name="back"/>全部店铺</button><strong>{{eatery.label}}</strong><span>{{eatery.isOpen?'营业中':'休息中'}} · {{eatery.hoursLabel}}</span></header>
    <p class="ga-fee">送到 {{place(address)}} · 配送费 ¥{{data.deliveryFee}}</p>
    <ul class="ga-goods"><li v-for="i in eatery.items" :key="i.id" class="hs-card"><i class="ga-thumb" :data-category="i.category"><Glyph :name="i.category"/></i><strong>{{i.name}}</strong><footer><span><b>¥{{i.price}}</b> / {{i.purchaseUnit}}</span><button class="hs-primary" :disabled="!eatery.isOpen" @click="order(i)">下单</button></footer></li></ul>
  </template>
  <template v-else>
    <article v-for="o in [...myOrders].reverse()" :key="o.id" class="hs-card ga-order"><header><strong>{{data.catalog.find(i=>i.id===o.itemId)?.name}}</strong><span class="hs-tag" :data-tone="orderTone[o.status]">{{orderStatus[o.status]}}</span></header>
      <p>{{money(o.totalCents)}}<template v-if="o.kind==='delivery'&&storeName(o.storeId)"> · {{storeName(o.storeId)}}</template> · 送到{{place(o.address)}}</p><p><small>{{o.kind==='shop'?'预计送达':'送达时间'}} {{stamp(o.due)}}</small></p>
      <button v-if="o.status==='paid'" class="hs-chip" @click="run(()=>act({type:'cancel_order',id:o.id}))">取消并退款</button><button v-if="o.status==='delivered'" class="hs-primary" @click="run(()=>act({type:'receive_order',id:o.id}))">领取</button></article>
    <p v-if="!myOrders.length" class="hs-empty">还没有订单。</p>
  </template>
  </template>
</template>

<template v-else-if="page==='worldcalendar'">
  <section class="hs-card ga-month"><header><button aria-label="上个月" @click="moveMonth(-1)"><Glyph name="back"/></button><strong>{{year}} 年 {{monthNumber}} 月</strong><button aria-label="下个月" @click="moveMonth(1)"><Glyph name="next"/></button></header>
    <div class="ga-days"><small v-for="d in ['一','二','三','四','五','六','日']" :key="d">{{d}}</small><span v-for="i in blanks" :key="'b'+i" aria-hidden="true"/>
      <button v-for="n in days" :key="n" :aria-label="isoOf(n)" :aria-pressed="selected===isoOf(n)" :aria-current="data.calendarDate.iso===isoOf(n)?'date':undefined" :data-marked="marked.has(isoOf(n))||undefined" @click="selected=isoOf(n)">{{n}}</button></div></section>
  <header class="ga-day"><strong>{{selected===data.calendarDate.iso?'今天':selected}}</strong><span v-if="selected===data.calendarDate.iso">{{data.calendarDate.iso}} · {{data.weather.label}}</span><button class="hs-chip" :aria-expanded="adding" @click="adding=!adding"><Glyph name="plus"/>添加日程</button></header>
  <form v-if="adding" class="hs-form hs-card" @submit.prevent="saveDate"><label>新日程<input v-model="title" required maxlength="100" placeholder="想做什么？"></label><div class="ga-pair"><label>日期<input v-model="day" type="date" required></label><label>时间<input v-model="time" type="time" required></label></div><label>时长（分钟）<input v-model.number="duration" type="number" min="1" max="1440" required></label><label>地点<select v-model="address"><option v-for="p in data.destinations" :key="p.id" :value="p.id">{{p.name}}</option></select></label><button class="hs-primary">保存日程</button></form>
  <article v-for="p in plans" :key="p.id" class="hs-card ga-event" data-plan><time>{{p.time}}</time><div><b>{{p.title}}</b><small>日常安排</small></div></article>
  <template v-for="(group,index) in [agenda,elsewhere]" :key="index"><h3 v-if="index&&group.length">其他日程</h3>
    <article v-for="e in group" :key="e.id" class="hs-card ga-event"><time>{{minuteLabel(e.start)}}<small v-if="index">{{dayLabel(e.start,data.now)}}</small></time><div><b>{{e.title}}</b><small>{{e.duration}} 分钟<template v-if="place(e.locationId)"> · {{place(e.locationId)}}</template></small>
      <p class="ga-event-actions"><button v-if="e.stockCode" class="hs-chip" @click="$emit('stock',e.stockCode)">打开东都证券</button><button v-if="e.stockCode && e.start<=data.now && !e.reviewed" class="hs-chip" @click="run(()=>act({type:'stock_review',id:e.id}))">记录回顾</button><button class="hs-chip hs-danger" @click="run(()=>act({type:'calendar_delete',id:e.id}))">删除日程</button></p></div></article></template>
  <p v-if="!agenda.length&&!plans.length" class="hs-empty">这一天还没有安排。</p>
</template>

<template v-else>
  <header class="hs-card ga-profile"><Avatar :name="data.name" :src="art.avatars[data.owner]"/><div><strong>{{data.name}}</strong><small>这部手机的机主</small></div></header>
  <h3>外观</h3>
  <form class="hs-form hs-card" @submit.prevent="saveAppearance">
    <fieldset><legend>主题</legend><div class="hs-segment"><label v-for="(label,key) in themes" :key="key"><input v-model="appearance.theme" type="radio" name="uc-phone-theme" :value="key"><span>{{label}}</span></label></div></fieldset>
    <fieldset><legend>壁纸</legend><div class="ga-walls"><label v-for="(label,key) in walls" :key="key" :data-wallpaper="key"><input v-model="appearance.wallpaper" type="radio" name="uc-phone-wallpaper" :value="key"><i aria-hidden="true"></i><span>{{label}}</span></label></div></fieldset>
    <fieldset><legend>桌面排列</legend><div class="hs-segment"><label v-for="(label,key) in layouts" :key="key"><input v-model="appearance.layout" type="radio" name="uc-phone-layout" :value="key"><span>{{label}}</span></label></div></fieldset>
    <label class="hs-switch"><span>打开手机时显示锁屏</span><input v-model="appearance.lockOnOpen" class="hs-toggle" type="checkbox" role="switch"></label><button class="hs-primary" :disabled="working">保存外观</button></form>
  <h3>隐私</h3>
  <form class="hs-form hs-card" @submit.prevent="savePrivacy"><label class="hs-switch"><span>锁定设备</span><input v-model="locked" class="hs-toggle" type="checkbox" role="switch"></label>
    <fieldset><legend>共享许可</legend><div class="hs-segment"><label v-for="(label,key) in shares" :key="key"><input v-model="share" type="radio" name="uc-phone-share" :value="key"><span>{{label}}</span></label></div></fieldset><button class="hs-primary" :disabled="working">保存权限</button></form>
  <h3>访问记录</h3>
  <ul v-if="data.audit.length" class="hs-list"><li v-for="r in [...data.audit].reverse()" :key="r.id"><div><b>{{protagonistNames[r.actor]}}</b><small>{{r.at}}</small></div><span class="hs-tag" :data-tone="r.authorized?'ok':'danger'">{{r.authorized?'已授权':'未授权'}}</span></li></ul>
  <p v-else class="hs-empty">没有访问记录。</p>
</template>
</div></template>
